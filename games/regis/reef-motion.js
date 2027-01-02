// Rapier 3D 0.19.3 (Apache 2.0, see vendor/rapier.LICENSE).
// Keep queries in the same local frame as the instanced reef, not at
// unbounded ocean coordinates. Rebuild only on a patch transition.
import R from "./vendor/rapier3d.mjs";
import { swimHull } from "./wildlife.js";
const initialized = R.init();
const identity = { x: 0, y: 0, z: 0, w: 1 };
export async function createReefPhysics() {
  await initialized;
  let world;
  const hulls = new Map();
  function rebuild(crowns) {
    world?.free();
    world = new R.World({ x: 0, y: 0, z: 0 });
    for (const c of crowns) {
      const bottom = c.bottom ?? 0;
      world.createCollider(
        R.ColliderDesc.cylinder(
          (c.top - bottom) * 0.5,
          c.radius,
        ).setTranslation(c.x, (c.top + bottom) * 0.5, c.z),
      );
    }
    world.step();
  }
  function hull(key) {
    if (!hulls.has(key)) {
      const [radius, halfHeight] = swimHull(key);
      hulls.set(key, new R.Cylinder(halfHeight, radius));
    }
    return hulls.get(key);
  }
  function blocked(point, key) {
    return world.intersectionWithShape(point, identity, hull(key)) !== null;
  }
  function sweep(point, delta, key) {
    const hit = world.castShape(
      point,
      identity,
      delta,
      hull(key),
      0.01,
      1,
      true,
    );
    return hit ? Math.max(0, hit.time_of_impact - 0.002) : 1;
  }
  return { rebuild, blocked, sweep };
}
