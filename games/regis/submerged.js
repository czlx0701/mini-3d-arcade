import { ShaderChunk } from "../candy-tail-3d/vendor/three.module.min.js";

// The origin follows the swimmer. Keep the wave field periodic over 32 m,
// including the domain warp, so crossing a grid boundary is invisible.
export const waterLevel = 3.45;
export const wavePeriod = 32;
export const optics = `
uniform sampler2D tiles;
uniform vec3 sunlight, sunRay, waterColor;
uniform vec2 tide;
uniform float clock;
const float level=${waterLevel};
vec2 waterUV(vec2 world) { return (world+tide)/${wavePeriod}.0; }
vec2 swell(vec2 q) {
  vec2 a=6.2831853*vec2(dot(q,vec2(7.,11.)),dot(q,vec2(-13.,5.)));
  return sin(a+clock*vec2(.93,-.78)+.64*cos(a.yx+clock*.4));
}
float focusLight(vec2 q) {
  vec2 warp=.012*swell(q);
  vec2 a=q*3.+warp+clock*vec2(.009,-.005);
  vec2 b=mat2(3.,-2.,2.,3.)*q-warp+clock*vec2(-.007,.011);
  vec2 ca=texture2D(tiles,a).rg;
  float cb=texture2D(tiles,b+.018*ca.y).r;
  return ca.x*(.62+.76*cb)+.54*cb;
}
// Beer-Lambert over the actual eye segment. The source of scattered
// light is brighter near the surface, sampled at the segment midpoint.
vec3 throughWater(vec3 c,float d,float depth){
  float eyeDepth=max(0.,level-cameraPosition.y);
  vec3 trans=exp(-d*vec3(.102,.043,.028));
  float middle=.5*(depth+eyeDepth);
  vec3 scatter=waterColor*exp(-vec3(.094,.046,.026)*middle);
  return c*trans+scatter*(1.-trans);
}
`;
// Apply the same shoulder in linear light before both LDR render paths.
export const grade =
  ShaderChunk.tonemapping_pars_fragment.replace(
    "uniform float toneMappingExposure;",
    "const float toneMappingExposure=1.16;",
  ) +
  `
vec3 lagoonTone(vec3 c){return NeutralToneMapping(max(c,vec3(0.)));}
`;

export function immerse(material, uniforms, kind = "coral") {
  const compile = material.onBeforeCompile;
  const key = material.customProgramCacheKey();
  material.customProgramCacheKey = () => key + "-lagoon-" + kind;
  material.fog = false;
  material.onBeforeCompile = (shader) => {
    compile.call(material, shader);
    Object.assign(shader.uniforms, uniforms);
    shader.vertexShader =
      "varying vec3 submergedPoint;\n" +
      shader.vertexShader.replace(
        "#include <project_vertex>",
        `
    vec4 waterVertex=vec4(transformed,1.);
    #ifdef USE_INSTANCING
      waterVertex=instanceMatrix*waterVertex;
    #endif
    submergedPoint=(modelMatrix*waterVertex).xyz;
    #include <project_vertex>`,
      );
    if (kind === "scales") {
      shader.vertexShader =
        "varying vec3 scaleAxis;\n" +
        shader.vertexShader.replace(
          "#include <project_vertex>",
          "scaleAxis=normalize(modelViewMatrix[0].xyz);\n#include <project_vertex>",
        );
      shader.fragmentShader =
        "varying vec3 scaleAxis;\n" + shader.fragmentShader;
    }
    shader.fragmentShader =
      optics +
      grade +
      "varying vec3 submergedPoint;\n" +
      shader.fragmentShader
        .replace(
          "#include <lights_fragment_end>",
          `
    #include <lights_fragment_end>
    float viewPath=length(vViewPosition);
    float sunPath=max(0.,level-submergedPoint.y)/sunRay.y;
    vec2 focusUV=waterUV(submergedPoint.xz+sunPath*sunRay.xz);
    vec3 toSun=mat3(viewMatrix)*sunRay;
    float lit=max(0.,dot(normal,toSun));
    ${
      kind === "scales"
        ? `
    vec3 halfWay=normalize(toSun+normalize(vViewPosition));
    float shine=pow(max(0.,dot(halfWay,normal)),18.);
    float streak=dot(halfWay,scaleAxis);
    reflectedLight.directSpecular+=vec3(.14,.19,.21)*shine*exp(-22.*streak*streak)*lit;
    `
        : ""
    }
    float depthM=max(0.,level-submergedPoint.y);
    float contrast=lit*exp(-.082*sunPath)*(1.-smoothstep(10.,27.,viewPath));
    float caustic=1.+contrast*(2.03*focusLight(focusUV)-.49);
    // Each lighting component travels one incident path, then one eye path.
    vec3 skyLight=exp(-vec3(.096,.044,.032)*depthM);
    vec3 beam=exp(-vec3(.107,.038,.022)*sunPath)*caustic;
    reflectedLight.indirectDiffuse*=skyLight;
    reflectedLight.indirectSpecular*=skyLight;
    reflectedLight.directDiffuse*=beam;
    reflectedLight.directSpecular*=beam;
    `,
        )
        .replace(
          "#include <opaque_fragment>",
          `
      outgoingLight*= ${kind === "sand" ? "vec3(2.33,2.39,2.4)" : kind === "coral" ? "vec3(1.95,1.69,1.55)" : "vec3(1.54,1.38,1.24)"};
      outgoingLight=lagoonTone(throughWater(outgoingLight,viewPath,depthM));
      // Only the sliding geometry boundary needs a fade. A downward
      // sightline can exceed the patch radius without crossing that edge.
      float rangeXZ=length(cameraPosition.xz-submergedPoint.xz);
      outgoingLight=mix(outgoingLight,waterColor,smoothstep(${kind === "sand" ? "19.,34." : "10.,15."},rangeXZ));
      // Reserve the top of the LDR bloom range for surface glints.
      outgoingLight*=.94/max(.94,max(outgoingLight.r,max(outgoingLight.g,outgoingLight.b)));
      #include <opaque_fragment>`,
        );
  };
}

// Refract the eye ray into air, switching to total internal reflection
// outside the critical cone. Approximate the reflected lagoon analytically.
export const surfaceFragment =
  optics +
  grade +
  `
uniform sampler2D bedMask;
uniform vec2 bedShift;
uniform float shelfDepth;
varying vec3 world;
void main(){
 vec3 delta=world-cameraPosition;
 float d=length(delta);
 vec3 ray=delta/d;
 vec2 q=waterUV(world.xz);
 vec2 baseWave=swell(q);
 vec2 ripples=texture2D(tiles,q*5.+clock*.017+.042*baseWave).gb-.5;
 vec2 n=.033*baseWave+.024*swell(q*3.+.011*ripples)+.033*ripples;
 n+=(1.-smoothstep(1.,4.,d))*(.028*swell(q*13.+.014*ripples)+.017*swell(q*27.+.009*baseWave));
 n+=.052*(texture2D(tiles,q*6.+clock*.015).gb-texture2D(tiles,q.yx*8.-clock*.019).bg);
 vec3 N=normalize(vec3(n.x,-1.,n.y));
 float cosine=max(0.,-dot(ray,N));
 float k=1.-(1.-cosine*cosine)/(.75*.75);
 float edge=clamp(1.35*fwidth(k),.036,.135);
 float window=smoothstep(-edge,edge,k);
 // Continue the transmitted direction to the horizon at the anti-aliased rim.
 vec3 air=(ray+N*cosine)/.75-N*sqrt(max(k,0.));
 // Unpolarised water-to-air Fresnel. Approach total reflection
 // continuously at the critical angle, including a pixel footprint.
 float ct=sqrt(max(0.,k));
 vec2 reflectedAmp=(vec2(cosine,.75*cosine)-vec2(.75*ct,ct))
   /max(vec2(.001),vec2(cosine,.75*cosine)+vec2(.75*ct,ct));
 float fres=.5*dot(reflectedAmp,reflectedAmp);
 float alignment=max(dot(air,sunlight),0.);
 vec2 crest=2.*ripples;
 vec3 sky=mix(vec3(.75,.94,.98),vec3(.135,.56,.94),max(air.y,0.));
 sky+=.032*(crest.x+crest.y);
 sky+=vec3(1.,.96,.8)*(.20*pow(alignment,12.)+.54*pow(alignment,86.)+6.*pow(alignment,850.));
 vec3 mirror=reflect(ray,N);
 // Intersect the reflected ray with the local mean bottom. Fade before
 // the rolling bed mask ends and lose sand contrast in deeper water.
 float path=shelfDepth/max(.14,-mirror.y);
 vec2 hit=world.xz+mirror.xz*path;
 float reef=texture2D(bedMask,(hit-bedShift)/40.+.5).r;
 float flash=texture2D(tiles,waterUV(hit)*3.+clock*vec2(.009,-.005)).r;
 float clear=(1.-smoothstep(4.,14.,path))*(1.-smoothstep(10.,14.,length(hit)));
 vec3 sandTint=vec3(.115,.57,.51)*(.94+.24*flash-.49*reef);
 vec3 reflected=mix(waterColor*(.9+.45*n.y+.12*crest.x),sandTint,clear);
 vec3 col=mix(reflected,sky,window*(1.-fres));
 gl_FragColor=vec4(mix(lagoonTone(throughWater(col,d,0.)),waterColor,smoothstep(11.,19.,d)),1.);
 #include <colorspace_fragment>
}`;
