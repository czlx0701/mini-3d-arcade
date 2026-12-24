import { group, ball, ring, bake, sin, PI } from './toys.mjs';

// Ripples at the edge of the beach invite a tap. A little fish jumps
// through the spot and leaves a second ripple where it re-enters.
export function shore(scene) {
  const fish = group(scene);
  ball(fish, 0xff883f, 0, 0, 0, 0.46, 0.3, 0.23);
  ball(fish, 0xffdd88, 0.07, -0.09, 0, 0.36, 0.21, 0.23);
  ball(fish, 0xf85234, -0.12, 0.24, 0, 0.18, 0.15, 0.07);
  for (const s of [-1, 1]) {
    ball(fish, 0xff603e, -0.5, 0.1 * s, 0, 0.2, 0.1, 0.08).rotation.z = -s * 0.68;
    ball(fish, 0x312345, 0.24, 0.04, 0.2 * s, 0.048);
  }
  bake(fish).castShadow = false;
  const ripple = ring(scene, 0xd0fffa, 0, -0.97, 0, 1, 0.034);
  ripple.rotation.x = -PI / 2;
  ripple.castShadow = false;
  let start = -10,
    spot;
  return {
    jump(p, t) {
      spot = p;
      start = t;
    },
    update(t, portrait) {
      const phase = (t - start) / 0.93;
      const idle = phase > 1.5;
      const origin = idle ? (portrait ? { x: -10.3, z: 2.1 } : { x: 9.7, z: 2.8 }) : spot;
      const slide = idle ? 0 : phase < 1 ? (phase - 0.5) * 1.45 : 0.725;
      const x = origin.x + (portrait ? 0 : slide),
        z = origin.z + (portrait ? slide : 0);
      fish.visible = phase < 1;
      if (fish.visible) {
        fish.position.set(x, -1.23 + 6 * phase * (1 - phase), z);
        fish.rotation.set(0, portrait ? -PI / 2 : 0, 1.28 - 2.56 * phase, 'YXZ');
      }
      const size = idle ? 0.24 + (t % 2) * 0.35 : phase < 1 ? phase * 3 : (phase - 1) * 1.6;
      ripple.visible = size < 0.81;
      ripple.position.set(x, -0.97, z);
      ripple.scale.setScalar(size);
    },
  };
}
