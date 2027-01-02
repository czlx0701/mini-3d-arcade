import * as T from "../candy-tail-3d/vendor/three.module.min.js";

// Repack only visible instances. The collision world and patch source
// remain complete even while looking away. Shell picking uses its own list.
export function reefBatches() {
  const clip = new T.Matrix4(),
    frustum = new T.Frustum();
  const groups = [];
  function rebuild(meshes) {
    groups.length = 0;
    for (const mesh of meshes) {
      const rows = [];
      const geo = mesh.geometry;
      if (!geo.boundingSphere) geo.computeBoundingSphere();
      for (let i = 0; i < mesh.count; i++) {
        const matrix = new T.Matrix4();
        mesh.getMatrixAt(i, matrix);
        const bounds = geo.boundingSphere.clone().applyMatrix4(matrix);
        const color = mesh.instanceColor ? new T.Color() : null;
        if (color) mesh.getColorAt(i, color);
        rows.push({ matrix, color, bounds });
      }
      groups.push({ mesh, rows, previous: [] });
    }
  }
  function select(camera, patch) {
    clip
      .multiplyMatrices(camera.projectionMatrix, camera.matrixWorldInverse)
      .multiply(patch.matrixWorld);
    frustum.setFromProjectionMatrix(clip);
    for (const { mesh, rows, previous } of groups) {
      let count = 0,
        changed = false;
      for (const row of rows) {
        // The water shader reaches uniform haze at 15 horizontal metres.
        // Reject only whole colonies beyond it; keep their collision shapes.
        const { center, radius } = row.bounds;
        const dx = center.x + patch.position.x - camera.position.x;
        const dz = center.z + patch.position.z - camera.position.z;
        if (
          dx * dx + dz * dz > (15 + radius) ** 2 ||
          !frustum.intersectsSphere(row.bounds)
        )
          continue;
        if (previous[count] !== row) {
          changed = true;
          previous[count] = row;
          mesh.setMatrixAt(count, row.matrix);
          if (row.color) mesh.setColorAt(count, row.color);
        }
        count++;
      }
      mesh.count = count;
      if (!changed) continue;
      mesh.instanceMatrix.needsUpdate = true;
      if (mesh.instanceColor) mesh.instanceColor.needsUpdate = true;
    }
  }
  return { rebuild, select };
}

// A single 64 KiB map holds soft contact footprints for a 40 m patch.
// Bake only when the rolling window changes, never from the moving camera.
export function bedContacts() {
  const n = 256,
    scale = n / 40,
    pixels = new Uint8Array(n * n);
  const map = new T.DataTexture(pixels, n, n, T.RedFormat);
  map.magFilter = map.minFilter = T.LinearFilter;
  function stamp(x, z, radius) {
    const cx = n / 2 + x * scale - 0.5,
      cz = n / 2 + z * scale - 0.5,
      r = radius * scale + 1;
    for (
      let i = Math.max(0, Math.floor(cx - r));
      i <= Math.min(n - 1, cx + r);
      i++
    )
      for (
        let j = Math.max(0, Math.floor(cz - r));
        j <= Math.min(n - 1, cz + r);
        j++
      ) {
        const fall = Math.max(0, 1 - ((i - cx) ** 2 + (j - cz) ** 2) / (r * r));
        const k = j * n + i;
        pixels[k] = Math.max(pixels[k], 255 * fall * fall);
      }
  }
  return {
    map,
    stamp,
    clear() {
      pixels.fill(0);
      map.needsUpdate = true;
    },
  };
}
