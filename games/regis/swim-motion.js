// Surface swimming only. Pitch changes where the child looks, not depth.
// An eased thumb curve gives precise low speed and a sustained full-stick glide.
export function createSwimMotion() {
  let vx = 0,
    vz = 0,
    hold = 0;
  function reset() {
    vx = vz = hold = 0;
  }
  function advance(input, dt, journey) {
    const x = input?.x ?? 0,
      z = input?.z ?? 0;
    const amount = Math.min(1, Math.hypot(x, z));
    hold = amount > 0.89 ? Math.min(2, hold + dt) : Math.max(0, hold - 3 * dt);
    const gain =
      (1.32 + 1.25 * amount + 0.26 * hold) / Math.max(1, Math.hypot(x, z));
    const ease = 1 - Math.exp(-dt / (amount ? 0.115 : 0.085));
    vx += (x * gain - vx) * ease;
    vz += (z * gain - vz) * ease;
    if (!amount && vx * vx + vz * vz < 0.0001) {
      reset();
      return;
    }
    journey.move(vx * dt, vz * dt);
  }
  return { advance, reset };
}
