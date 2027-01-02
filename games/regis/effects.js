import {
  EffectComposer,
  RenderPass,
  EffectPass,
  Effect,
  EffectAttribute,
  BlendFunction,
  BloomEffect,
  FXAAEffect,
} from "./vendor/postprocessing.js";

// Opposite depth samples cancel on a slope. Reject distant silhouettes.
// Reuse scene depth to avoid another full geometry pass on mobile.
const contact = `
uniform float contactStrength;
float recess(vec2 uv, vec2 shift, float center) {
  float a = getViewZ(readDepth(uv+shift))-center;
  float b = getViewZ(readDepth(uv-shift))-center;
  float edge = 1.0-smoothstep(0.14,0.56,max(abs(a),abs(b)));
  return edge*smoothstep(0.012,0.16,a+b);
}
void mainImage(const in vec4 color,const in vec2 uv,const in float depth,out vec4 result) {
  if(contactStrength==0.){result=color;return;}
  float z=getViewZ(depth);
  vec2 d=texelSize*clamp(resolution.y*0.11/max(1.0,-z),1.0,10.0);
  float shade=recess(uv,vec2(d.x,0.),z)+recess(uv,vec2(0.,d.y),z)
    +recess(uv,d*.72,z)+recess(uv,vec2(-d.x,d.y)*.72,z);
  result=vec4(color.rgb*(1.0-contactStrength*shade),color.a);
}`;
export function createEffects(renderer, scene, camera) {
  const composer = new EffectComposer(renderer, { multisampling: 0 });
  const strength = { value: 0.075 };
  const shadows = new Effect("Contact", contact, {
    attributes: EffectAttribute.DEPTH,
    uniforms: new Map([["contactStrength", strength]]),
    blendFunction: BlendFunction.NORMAL,
  });
  const glow = new BloomEffect({
    intensity: 0.16,
    luminanceThreshold: 0.86,
    luminanceSmoothing: 0.13,
    mipmapBlur: true,
    levels: 3,
    resolutionScale: 0.5,
  });
  composer.addPass(new RenderPass(scene, camera));
  composer.addPass(new EffectPass(camera, shadows, glow, new FXAAEffect()));
  composer.selectScene = (world, underwater) => {
    composer.setMainScene(world);
    // On receding sand, depth curvature/quantization produces false lines
    // even on a continuous surface. The reef uses world-space bedContacts.
    strength.value = underwater ? 0 : 0.075;
    glow.luminanceMaterial.threshold = underwater ? 0.95 : 0.86;
    glow.luminanceMaterial.smoothing = underwater ? 0.045 : 0.13;
    glow.intensity = underwater ? 0.105 : 0.16;
  };
  return composer;
}
