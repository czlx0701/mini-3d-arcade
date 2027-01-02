import { ShaderChunk } from "../candy-tail-3d/vendor/three.module.min.js";

// The origin follows the swimmer. Keep the wave field periodic over 32 m,
// including the domain warp, so crossing a grid boundary is invisible.
export const waterLevel = 3.45;
export const wavePeriod = 32;
export const optics = `
uniform sampler2D tiles;
uniform vec3 sunlight, sunRay, waterColor;
uniform vec2 tide;
uniform float clock, haze;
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
// One view path: absorption removes red faster, scattering replaces
// radiance with the local water colour. No second Three fog pass.
vec3 throughWater(vec3 c,float d){
  float mist=haze*d;
  vec3 trans=exp(-vec3(.061,.019,.009)*d-mist*mist);
  return c*trans+waterColor*(1.-exp(-mist*mist-.026*d));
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
    float contrast=lit*exp(-.13*sunPath)*(1.-smoothstep(5.,14.,viewPath));
    float caustic=1.+contrast*(1.37*focusLight(focusUV)-.34);
    // Below the sunlit reef both skylight and the direct beam lose energy.
    float below=max(0.,level-submergedPoint.y-5.);
    vec3 deepLight=exp(-vec3(.31,.18,.092)*below);
    reflectedLight.indirectDiffuse*=deepLight;
    reflectedLight.indirectSpecular*=deepLight;
    vec3 direct=deepLight*exp(-vec3(.093,.032,.016)*sunPath)*caustic;
    reflectedLight.directDiffuse*=direct;
    reflectedLight.directSpecular*=direct;
    reflectedLight.indirectDiffuse*=${kind === "sand" ? "1." : "mix(.54,1.,smoothstep(-.05,.48,submergedPoint.y))"};
    `,
        )
        .replace(
          "#include <opaque_fragment>",
          `
      outgoingLight*= ${kind === "sand" ? "vec3(2.10,2.22,2.34)" : kind === "coral" ? "vec3(1.95,1.69,1.55)" : "vec3(1.54,1.38,1.24)"};
      outgoingLight=mix(lagoonTone(throughWater(outgoingLight,viewPath)),waterColor,smoothstep(11.,19.,viewPath));
      // Deep downward sightlines scatter very little skylight. At the
      // horizontal visibility limit fade back to the same open-water haze.
      float down=clamp((cameraPosition.y-submergedPoint.y)/max(.01,viewPath),0.,1.);
      // Beyond visibility use the same optical depth along the ray for all
      // surfaces, so a distant rock cannot silhouette against the seafloor.
      float column=mix(below, max(0.,down*20.-4.),smoothstep(10.,19.,viewPath));
      float abyss=smoothstep(.16,.88,down)*smoothstep(0.,15.,column);
      outgoingLight*=mix(vec3(1.),vec3(.012,.026,.071),abyss);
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
varying vec3 world;
void main(){
 vec3 delta=world-cameraPosition;
 float d=length(delta);
 vec3 ray=delta/d;
 vec2 q=waterUV(world.xz);
 vec2 baseWave=swell(q);
 vec2 ripples=texture2D(tiles,q*5.+clock*.017+.042*baseWave).gb-.5;
 vec2 n=.046*baseWave+.047*swell(q*3.+.021*ripples)+.078*ripples;
 n+=(1.-smoothstep(1.,4.,d))*(.033*swell(q*12.+.025*ripples)+.019*swell(q*29.+.036*baseWave));
 n+=.083*(texture2D(tiles,q*6.+clock*.015).gb-texture2D(tiles,q.yx*8.-clock*.019).bg);
 vec3 N=normalize(vec3(n.x,-1.,n.y));
 float cosine=max(0.,-dot(ray,N));
 float k=1.-(1.-cosine*cosine)/(.75*.75);
 float edge=clamp(fwidth(k),.012,.09);
 float window=smoothstep(-edge,edge,k);
 vec3 air=refract(ray,N,1./.75);
 float fres=.0204+.9796*pow(1.-sqrt(max(0.,k)),5.);
 float alignment=max(dot(air,sunlight),0.);
 vec2 crest=2.*ripples;
 vec3 sky=mix(vec3(.75,.94,.98),vec3(.135,.56,.94),max(air.y,0.));
 sky+=.032*(crest.x+crest.y);
 sky+=vec3(1.,.96,.8)*(.20*pow(alignment,12.)+.54*pow(alignment,86.)+6.*pow(alignment,850.));
 vec3 mirror=reflect(ray,N);
 float glint=focusLight(q+mirror.xz*.105);
 vec3 reflected=mix(waterColor,vec3(.038,.53,.56),clamp(-mirror.y,0.,1.))*(.82+.27*glint+.78*n.y+.14*crest.x);
 vec3 col=mix(reflected,sky,window*(1.-fres));
 gl_FragColor=vec4(mix(lagoonTone(throughWater(col,d)),waterColor,smoothstep(11.,19.,d)),1.);
 #include <colorspace_fragment>
}`;
