import * as T from '../candy-tail-3d/vendor/three.module.min.js';
import { group, PI, sin } from './toys.mjs';

// Snapshot only visible parts. Models can point to other objects through
// userData, and the real item stays hidden in its original scene while packed.
function miniature(model) {
  const copy = new T.Group();
  function visit(node, parent) {
    if (!node.visible) return;
    const part = node.isMesh ? new T.Mesh(node.geometry, node.material) : new T.Group();
    part.position.copy(node.position);
    part.quaternion.copy(node.quaternion);
    part.scale.copy(node.scale);
    parent.add(part);
    for (const child of node.children) visit(child, part);
  }
  for (const child of model.children) visit(child, copy);
  copy.rotation.set(0.23, -0.23, 0);
  const box = new T.Box3().setFromObject(copy);
  const size = box.getSize(new T.Vector3());
  copy.position.copy(box.getCenter(new T.Vector3())).negate();
  return { copy, width: size.x, span: Math.max(size.x, size.y, size.z, 0.001) };
}

export function hands(camera) {
  const paws = camera.getObjectByName('paws');
  const [left, right] = paws.children;
  const parcel = group(paws);
  let current = null,
    shape = null,
    stroking = -Infinity,
    lift = 0;

  function tick(item, time, dt) {
    if (item !== current) {
      parcel.clear();
      current = item;
      shape = item ? miniature(item.model) : null;
      if (shape) parcel.add(shape.copy);
      lift = 0;
    }
    // eyes.frame resets both paws before every tick. Measure in fractions
    // of the view at paw depth, so portrait and landscape share a grip.
    const v = 0.26 * Math.tan((camera.fov * PI) / 360);
    if (shape) {
      lift += (1 - lift) * (1 - Math.exp(-dt * 15));
      const diameter = Math.min(0.41, camera.aspect * 0.63);
      const halfWidth = (diameter * 0.5 * shape.width) / shape.span;
      const depth = 0.285;
      const unit = (v * depth) / 0.26;
      parcel.scale.setScalar((unit * diameter) / shape.span);
      parcel.position.set(0, unit * (-1.18 + lift * 0.465 + 0.01 * sin(3 * time)), -depth);
      parcel.rotation.z = 0.023 * sin(2.6 * time);
      const grip = v * halfWidth + left.scale.x * 0.67;
      left.position.x += (-grip - left.position.x) * lift;
      right.position.x += (grip - right.position.x) * lift;
      left.position.y += v * lift * 0.116;
      right.position.y += v * lift * 0.116;
    }
    const t = (time - stroking) / 0.78;
    if (t >= 0 && t < 1) {
      const reach = sin(PI * t);
      right.position.x *= 1 - reach * 0.82;
      right.position.z -= 0.105 * reach;
      right.position.y += v * reach * (0.53 + 0.13 * sin(4 * PI * t));
      right.rotation.x -= reach * 0.81;
      right.rotation.z += reach * 0.39;
    }
  }
  return {
    tick,
    pet(time) {
      stroking = time;
    },
  };
}
