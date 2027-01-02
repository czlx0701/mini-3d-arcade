// Project one wave field onto moving skin, shell, fins and the reef.
// The sun vector points towards air. Snell's law bends it towards vertical.
export function immerse(material, uniforms, animal = false) {
  const compile = material.onBeforeCompile;
  const key = material.customProgramCacheKey();
  material.customProgramCacheKey = () => key + "-lagoon-" + animal;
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
    shader.fragmentShader =
      "varying vec3 submergedPoint;uniform sampler2D tiles;uniform vec3 sunlight;uniform vec2 tide;uniform float clock;\n" +
      shader.fragmentShader.replace(
        "#include <lights_fragment_end>",
        `
    #include <lights_fragment_end>
    {
    vec3 sunRay=-refract(-sunlight,vec3(0.,1.,0.),.75);
    vec2 p=(submergedPoint.xz+tide-submergedPoint.y*sunRay.xz/sunRay.y)*.084;
    vec2 warp=.016*vec2(sin(21.*p.y+clock),cos(17.*p.x-.85*clock));
    float pool=texture2D(tiles,p+warp+clock*.011).r+texture2D(tiles,p.yx-warp-clock*.014).r;
    float depth=max(0.,3.45-submergedPoint.y);
    float path=depth/sunRay.y+length(vViewPosition);
    vec3 transmission=exp(-vec3(.078,.025,.011)*path);
    float lit=clamp(dot(normal,mat3(viewMatrix)*sunRay),0.,1.);
    float caustic=.91+lit*min(1.45,.96*pool*pool);
    vec3 waterTint=transmission*${animal ? "vec3(1.46,1.26,1.18)" : "vec3(1.75,1.45,1.32)"};
    reflectedLight.directDiffuse*=waterTint*caustic;
    reflectedLight.directSpecular*=transmission*caustic;
    reflectedLight.indirectDiffuse*=waterTint*mix(.59,1.,smoothstep(-.06,.51,submergedPoint.y));
    }
    `,
      );
  };
}
