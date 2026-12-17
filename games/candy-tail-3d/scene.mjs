import * as T from './vendor/three.module.min.js';
import { RoundedBoxGeometry } from './vendor/RoundedBoxGeometry.js';
import { planSnakeSwim } from './snake-grid.mjs';
import { VictoryFireworks } from './fireworks.mjs';

export const palette = [0xf34d72, 0x1cbaad, 0xf6ad23, 0xa343dd, 0x348eec, 0x67b539, 0xf87833, 0xee58bc, 0x515aca];
export const names = ['珊瑚红', '青绿', '金黄', '葡萄紫', '天蓝', '草绿', '橙色', '桃粉', '靛蓝'];
const GRID = 7.20;
const TOP = 0.02;
const gapColor = new T.Color(0xffe5ac);
const sphere = new T.SphereGeometry(1, 24, 16);
const flat = new T.PlaneGeometry(1, 1).rotateX(-Math.PI / 2);
const dark = new T.MeshStandardMaterial({ color: 0x270d40, roughness: 0.33 });
const white = new T.MeshBasicMaterial({ color: 0xfff7ff });

function material(color, roughness = 0.43) {
  return new T.MeshStandardMaterial({ color, roughness });
}

function glossy(color) {
  return new T.MeshPhysicalMaterial({ color, roughness: 0.29, clearcoat: 0.6, clearcoatRoughness: 0.28 });
}

function mesh(geometry, surface, parent, x = 0, y = 0, z = 0) {
  const object = new T.Mesh(geometry, surface);
  object.position.set(x, y, z);
  parent.add(object);
  return object;
}

function roundedOutline(extentX, extentZ, radius) {
  const outline = new T.Shape();
  outline.moveTo(-extentX + radius, -extentZ);
  outline.lineTo(extentX - radius, -extentZ);
  outline.quadraticCurveTo(extentX, -extentZ, extentX, -extentZ + radius);
  outline.lineTo(extentX, extentZ - radius);
  outline.quadraticCurveTo(extentX, extentZ, extentX - radius, extentZ);
  outline.lineTo(-extentX + radius, extentZ);
  outline.quadraticCurveTo(-extentX, extentZ, -extentX, extentZ - radius);
  outline.lineTo(-extentX, -extentZ + radius);
  outline.quadraticCurveTo(-extentX, -extentZ, -extentX + radius, -extentZ);
  return outline;
}

function roundedSlab(width, height, depth, corner, bevel) {
  const body = height - bevel * 2;
  const shape = roundedOutline(width / 2 - bevel, depth / 2 - bevel, corner);
  const geometry = new T.ExtrudeGeometry(shape, { depth: body, bevelEnabled: true, bevelThickness: bevel, bevelSize: bevel, bevelSegments: 3, curveSegments: 5 });
  return geometry.translate(0, 0, -body / 2).rotateX(-Math.PI / 2);
}

function slab(parent, width, height, depth, corner, bevel, color, y) {
  return mesh(roundedSlab(width, height, depth, corner, bevel), material(color), parent, 0, y, 0);
}

function canvasTexture(paint) {
  const canvas = document.createElement('canvas');
  canvas.width = canvas.height = 128;
  paint(canvas.getContext('2d'));
  const texture = new T.CanvasTexture(canvas);
  texture.colorSpace = T.SRGBColorSpace;
  return texture;
}

function shadowTexture() {
  return canvasTexture(context => {
    const fade = context.createRadialGradient(64, 64, 14, 64, 64, 62);
    fade.addColorStop(0, '#2f105fe0');
    fade.addColorStop(0.54, '#48296982');
    fade.addColorStop(1, '#48296900');
    context.fillStyle = fade;
    context.fillRect(0, 0, 128, 128);
  });
}

function symbolTexture(index) {
  return canvasTexture(context => {
    context.translate(64, 64);
    const color = new T.Color(palette[index]).lerp(new T.Color(0xffffff), 0.49);
    context.fillStyle = `#${color.getHexString()}`;
    context.shadowColor = '#331b575f';
    context.shadowOffsetY = 5;
    context.shadowBlur = 5;
    context.beginPath();
    const polygon = (sides, radius, inner = radius) => {
      for (let step = 0; step < sides; step++) {
        const angle = -Math.PI / 2 + step * 2 * Math.PI / sides;
        const r = step % 2 ? inner : radius;
        context.lineTo(Math.cos(angle) * r, Math.sin(angle) * r);
      }
      context.closePath();
    };
    switch (index) {
      case 0: context.arc(-18, 0, 13, 0, 2 * Math.PI); context.moveTo(31, 0); context.arc(18, 0, 13, 0, 2 * Math.PI); break;
      case 1: polygon(3, 41); break;
      case 2: polygon(4, 39); break;
      case 3: polygon(10, 43, 23); break;
      case 4:
        for (let petal = 0; petal < 5; petal++) {
          const angle = petal * 2 * Math.PI / 5;
          context.moveTo(Math.sin(angle) * 23 + 16, Math.cos(angle) * 23);
          context.arc(Math.sin(angle) * 23, Math.cos(angle) * 23, 16, 0, 2 * Math.PI);
        }
        context.moveTo(22, 0);
        context.arc(0, 0, 22, 0, 2 * Math.PI);
        break;
      case 5: polygon(6, 36); break;
      case 6: context.roundRect(-34, -23, 68, 46, 10); break;
      case 7: context.arc(0, 0, 34, 0, 2 * Math.PI); context.moveTo(18, 0); context.arc(0, 0, 18, 0, 2 * Math.PI, true); break;
      default: context.roundRect(-33, -10, 66, 20, 6); context.roundRect(-10, -33, 20, 66, 6);
    }
    context.fill();
  });
}

// Short tangent arcs keep the game lines centered even on tight turns.
function routeCurve(points, radius) {
  const curve = new T.CurvePath();
  let previous = points[0];
  for (let index = 1; index < points.length - 1; index++) {
    const point = points[index];
    const before = points[index - 1].clone().sub(point).normalize();
    const after = points[index + 1].clone().sub(point).normalize();
    if (before.dot(after) < -0.9) continue;
    const start = point.clone().addScaledVector(before, radius);
    const end = point.clone().addScaledVector(after, radius);
    curve.add(new T.LineCurve3(previous, start));
    curve.add(new T.QuadraticBezierCurve3(start, point, end));
    previous = end;
  }
  curve.add(new T.LineCurve3(previous, points.at(-1)));
  return curve;
}

function makeRibbonGeometry(segments, sides) {
  const geometry = new T.BufferGeometry();
  for (const attribute of ['position', 'normal']) {
    geometry.setAttribute(attribute, new T.BufferAttribute(new Float32Array((segments + 1) * (sides + 1) * 3), 3).setUsage(T.DynamicDrawUsage));
  }
  const indices = [];
  for (let ring = 0; ring < segments; ring++) {
    for (let side = 0; side < sides; side++) {
      const index = ring * (sides + 1) + side;
      const next = index + sides + 1;
      indices.push(index, index + 1, next, next, index + 1, next + 1);
    }
  }
  geometry.setIndex(indices);
  return geometry;
}

function sampleCircuit(points, slot, position, tangent) {
  const corner = Math.round(slot);
  const offset = slot - corner;
  const index = (corner % points.length + points.length) % points.length;
  const point = points[index];
  const prior = points[(index + points.length - 1) % points.length];
  const next = points[(index + 1) % points.length];
  const inX = point.x - prior.x;
  const inZ = point.z - prior.z;
  const outX = next.x - point.x;
  const outZ = next.z - point.z;
  const round = .25;
  if (Math.abs(offset) >= round) {
    tangent.set(offset < 0 ? inX : outX, 0, offset < 0 ? inZ : outZ);
    position.copy(point).addScaledVector(tangent, offset);
    return;
  }
  const t = (offset + round) / (2 * round);
  const u = 1 - t;
  position.set(point.x + round * (t * t * outX - u * u * inX), point.y, point.z + round * (t * t * outZ - u * u * inZ));
  tangent.set(u * inX + t * outX, 0, u * inZ + t * outZ);
}

class Snake {
  constructor(circuit, start, length, unit, color, parent, shadowMaterial) {
    this.group = new T.Group();
    parent.add(this.group);
    this.unit = unit;
    this.circuit = circuit;
    this.start = start;
    this.length = length;
    this.segments = 37;
    this.sides = 10;
    this.surface = glossy(color);
    this.geometry = makeRibbonGeometry(this.segments, this.sides);
    this.body = mesh(this.geometry, this.surface, this.group);
    this.body.frustumCulled = false;
    this.shadow = mesh(flat, shadowMaterial, this.group);
    this.head = new T.Group();
    this.group.add(this.head);
    mesh(sphere, this.surface, this.head).scale.set(.22, .17, .24);
    for (const sign of [-1, 1]) {
      mesh(sphere, dark, this.head, sign * .102, .125, .118).scale.set(.038, .044, .036);
      mesh(sphere, white, this.head, sign * .102 - .009, .15, .14).scale.setScalar(.011);
    }
    const smileCurve = new T.QuadraticBezierCurve3(new T.Vector3(-.046, .107, .177), new T.Vector3(0, .023, .261), new T.Vector3(.046, .107, .177));
    this.smileGeometry = new T.TubeGeometry(smileCurve, 8, .009, 6, false);
    mesh(this.smileGeometry, dark, this.head);
    this.point = new T.Vector3();
    this.tangent = new T.Vector3();
  }

  draw(travel, growth) {
    this.group.visible = growth > 0;
    if (growth <= 0) return;
    const head = this.start + travel;
    const position = this.geometry.attributes.position;
    const normal = this.geometry.attributes.normal;
    const unit = this.unit;
    for (let ring = 0; ring <= this.segments; ring++) {
      const fraction = ring / this.segments;
      const slot = head - fraction * this.length;
      sampleCircuit(this.circuit, slot, this.point, this.tangent);
      const magnitude = Math.hypot(this.tangent.x, this.tangent.z);
      const rightX = -this.tangent.z / magnitude;
      const rightZ = this.tangent.x / magnitude;
      const wave = Math.sin(slot * .9 - travel * 2.2) * unit * .031 * fraction;
      const x = this.point.x + rightX * wave;
      const z = this.point.z + rightZ * wave;
      const radius = (.142 * Math.pow(1 - fraction, .54) + .012) * unit * growth;
      const y = TOP + radius * .88 + unit * .022;
      if (ring === 0) {
        this.head.position.set(x, y + unit * .018, z);
        this.head.rotation.y = Math.atan2(this.tangent.x, this.tangent.z);
        this.head.scale.setScalar(unit * growth);
        this.shadow.position.set(x, TOP + .005, z);
        const shadowSize = unit * growth * .66;
        this.shadow.scale.set(shadowSize, 1, shadowSize);
      }
      for (let side = 0; side <= this.sides; side++) {
        const angle = side * Math.PI * 2 / this.sides;
        const nx = rightX * Math.cos(angle);
        const ny = Math.sin(angle);
        const nz = rightZ * Math.cos(angle);
        const index = ring * (this.sides + 1) + side;
        position.setXYZ(index, x + nx * radius, y + ny * radius * .9, z + nz * radius);
        normal.setXYZ(index, nx, ny, nz);
      }
    }
    position.needsUpdate = normal.needsUpdate = true;
  }

  dispose() {
    this.group.removeFromParent();
    this.geometry.dispose();
    this.smileGeometry.dispose();
    this.surface.dispose();
  }
}

export class BoardScene {
  constructor(canvas, stage) {
    this.canvas = canvas;
    this.renderer = new T.WebGLRenderer({ canvas, alpha: true, antialias: true, powerPreference: 'low-power' });
    this.renderer.setClearColor(0, 0);
    this.renderer.toneMapping = T.NeutralToneMapping;
    this.renderer.toneMappingExposure = 1.07;
    this.scene = new T.Scene();
    this.camera = new T.OrthographicCamera(-5, 5, 5, -5, .1, 60);
    this.camera.position.set(0, 15, 7.6);
    this.camera.lookAt(0, -.2, .13);
    this.scene.add(new T.HemisphereLight(0xfff3ff, 0xb9a1dd, 1.95));
    const key = new T.DirectionalLight(0xfff2f5, 2.7);
    key.position.set(-3.5, 7, -4.8);
    this.scene.add(key);
    const fill = new T.DirectionalLight(0xe0ebff, .9);
    fill.position.set(4, 3, 4);
    this.scene.add(fill);
    this.shadowMap = shadowTexture();
    const floorShadow = mesh(flat, new T.MeshBasicMaterial({ map: this.shadowMap, transparent: true, opacity: .54, depthWrite: false }), this.scene, 0, -.82, .48);
    floorShadow.scale.set(10.3, 1, 9.8);
    slab(this.scene, 7.88, .57, 7.88, .47, .13, 0x9867ce, -.41);
    slab(this.scene, 7.91, .23, 7.91, .46, .072, 0xc389ec, -.134);
    slab(this.scene, 7.48, .085, 7.48, .29, .025, 0x8560b4, -.052);
    const points = roundedOutline(3.82, 3.82, .43).getPoints(10).map(point => new T.Vector3(point.x, -.015, point.y));
    this.scene.add(new T.LineLoop(new T.BufferGeometry().setFromPoints(points), new T.LineBasicMaterial({ color: 0xdbaefa, transparent: true, opacity: .82 })));
    this.colors = palette.map(glossy);
    this.prints = palette.map((_, index) => new T.MeshBasicMaterial({ map: symbolTexture(index), transparent: true, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -1 }));
    this.coinShadow = new T.MeshBasicMaterial({ map: this.shadowMap, transparent: true, opacity: .48, depthWrite: false });
    this.tileMaterial = material(0xffffff, .54);
    const profile = [[0, .025], [.238, .025], [.308, .039], [.345, .084], [.357, .13], [.342, .194], [.291, .237], [.211, .253], [0, .254]];
    this.coinGeometry = new T.LatheGeometry(profile.map(point => new T.Vector2(...point)), 36);
    this.pointer = new T.Raycaster();
    this.hitPlane = new T.Plane(new T.Vector3(0, 1, 0), -.153);
    this.cursor = mesh(new T.RingGeometry(.415, .466, 32).rotateX(-Math.PI / 2), new T.MeshBasicMaterial({ color: 0x6e48b3, transparent: true, opacity: .85, depthWrite: false }), this.scene);
    this.cursor.visible = false;
    this.reduced = matchMedia('(prefers-reduced-motion: reduce)');
    this.fireworks = new VictoryFireworks(stage);
    this.frame = 0;
    this.snakes = [];
    this.sceneSize = { width: 0, height: 0 };
    new ResizeObserver(() => this.resize()).observe(stage);
    this.reduced.addEventListener('change', () => this.invalidate());
    canvas.addEventListener('webglcontextrestored', () => this.invalidate());
    this.resize();
  }

  resize() {
    const width = this.canvas.clientWidth;
    const height = this.canvas.clientHeight;
    if (!width || !height || (width === this.sceneSize.width && height === this.sceneSize.height)) return;
    this.sceneSize = { width, height };
    this.renderer.setPixelRatio(Math.min(2, window.devicePixelRatio || 1));
    this.renderer.setSize(width, height, false);
    this.fireworks.resize();
    const aspect = width / height;
    const halfWidth = Math.max(4.39, 3.92 * aspect);
    this.camera.left = -halfWidth;
    this.camera.right = halfWidth;
    this.camera.top = halfWidth / aspect;
    this.camera.bottom = -halfWidth / aspect;
    this.camera.updateProjectionMatrix();
    this.invalidate();
  }

  center(cell, y = TOP) {
    return new T.Vector3(-GRID / 2 + (cell % this.size + .5) * this.unit, y, -GRID / 2 + (Math.floor(cell / this.size) + .5) * this.unit);
  }

  setPuzzle(puzzle) {
    this.stopCelebration();
    if (this.level) {
      for (const line of this.lines) line?.geometry.dispose();
      this.tiles.geometry.dispose();
      this.level.removeFromParent();
    }
    this.size = puzzle.size;
    this.unit = GRID / puzzle.size;
    this.level = new T.Group();
    this.scene.add(this.level);
    this.lines = Array(puzzle.pairs.length).fill(null);
    this.endpointGroups = [];
    const width = this.unit * .949;
    this.tiles = new T.InstancedMesh(roundedSlab(width, .14, width, .12 * this.unit, .035), this.tileMaterial, puzzle.size ** 2);
    this.level.add(this.tiles);
    const matrix = new T.Matrix4();
    for (let cell = 0; cell < this.tiles.count; cell++) {
      const center = this.center(cell, TOP - .07);
      this.tiles.setMatrixAt(cell, matrix.makeTranslation(center.x, center.y, center.z));
      this.tint(cell, -1);
    }
    puzzle.pairs.forEach((pair, color) => {
      for (const cell of pair) {
        const group = new T.Group();
        group.position.copy(this.center(cell));
        group.scale.setScalar(this.unit);
        this.level.add(group);
        this.endpointGroups.push(group);
        const shadow = mesh(flat, this.coinShadow, group, 0, .008, .02);
        shadow.scale.set(.91, 1, .91);
        mesh(this.coinGeometry, this.colors[color], group);
        mesh(flat, this.prints[color], group, 0, .255, 0).scale.set(.46, 1, .46);
      }
    });
    this.hitPlane.constant = -(TOP + this.unit * .126);
    this.setCursor(-1);
    this.invalidate();
  }

  tint(cell, color) {
    const base = new T.Color((Math.floor(cell / this.size) + cell % this.size) % 2 ? 0xe6d2f3 : 0xefddf8);
    if (color >= 0) base.lerp(new T.Color(palette[color]), .21);
    this.tiles.setColorAt(cell, base);
  }

  showGaps(owners) {
    owners.forEach((owner, cell) => {
      if (owner < 0) this.tiles.setColorAt(cell, gapColor);
    });
    this.tiles.instanceColor.needsUpdate = true;
    this.invalidate();
  }

  setPaths(paths, owners, updated = -1) {
    for (let cell = 0; cell < this.tiles.count; cell++) this.tint(cell, owners[cell]);
    this.tiles.instanceColor.needsUpdate = true;
    paths.forEach((path, color) => {
      if (updated >= 0 && updated !== color) return;
      this.lines[color]?.removeFromParent();
      this.lines[color]?.geometry.dispose();
      this.lines[color] = null;
      if (path.length < 1) return;
      const group = new T.Group();
      group.position.y = TOP;
      this.level.add(group);
      const points = path.map(cell => this.center(cell, this.unit * .119));
      const radius = this.unit * .135;
      const curve = path.length > 1 ? routeCurve(points, this.unit * .249) : null;
      const geometry = curve ? new T.TubeGeometry(curve, Math.max(12, path.length * 10), radius, 12, false) : new T.BufferGeometry();
      group.add(new T.Mesh(geometry, this.colors[color]));
      group.geometry = geometry;
      if (path.length > 1) {
        const cap = mesh(sphere, this.colors[color], group);
        cap.position.copy(points.at(-1));
        cap.scale.setScalar(radius);
      }
      this.lines[color] = group;
    });
    this.invalidate();
  }

  setCursor(cell) {
    this.cursor.visible = cell >= 0 && !this.winStart;
    if (cell >= 0) {
      this.cursor.position.copy(this.center(cell, TOP + .009));
      this.cursor.scale.setScalar(this.unit);
    }
    this.invalidate();
  }

  locate(clientX, clientY) {
    const rect = this.canvas.getBoundingClientRect();
    this.pointer.setFromCamera(new T.Vector2(2 * (clientX - rect.left) / rect.width - 1, 1 - 2 * (clientY - rect.top) / rect.height), this.camera);
    return this.pointer.ray.intersectPlane(this.hitPlane, new T.Vector3());
  }

  cellAt(point) {
    if (!point) return -1;
    const column = Math.floor((point.x + GRID / 2) / this.unit);
    const row = Math.floor((point.z + GRID / 2) / this.unit);
    return row >= 0 && row < this.size && column >= 0 && column < this.size ? row * this.size + column : -1;
  }

  celebrate(paths) {
    this.winStart = performance.now();
    this.setCursor(-1);
    this.fireworks.start();
    const swim = planSnakeSwim(paths, this.size);
    const circuit = swim.cycle.map(cell => this.center(cell));
    this.snakes = swim.starts.map((start, color) => new Snake(circuit, start, swim.lengths[color], this.unit, palette[color], this.scene, this.coinShadow));
    const geometry = new RoundedBoxGeometry(.13, .105, .21, 1, .041);
    this.confettiMaterial = material(0xffffff, .29);
    this.confetti = new T.InstancedMesh(geometry, this.confettiMaterial, 45);
    this.confetti.frustumCulled = false;
    this.scene.add(this.confetti);
    this.pieces = Array.from({ length: this.confetti.count }, (_, index) => {
      this.confetti.setColorAt(index, new T.Color(palette[index % paths.length]));
      const angle = Math.random() * Math.PI * 2;
      return { x: Math.cos(angle), z: Math.sin(angle), speed: 1.0 + Math.random() * 2.4, height: 1.8 + Math.random() * 3.2, delay: Math.random() * .2 };
    });
    this.invalidate();
  }

  stopCelebration() {
    this.winStart = 0;
    this.fireworks.stop();
    for (const snake of this.snakes) snake.dispose();
    this.snakes = [];
    if (this.confetti) this.removeConfetti();
    for (const object of [...(this.endpointGroups ?? []), ...(this.lines ?? [])]) {
      if (!object) continue;
      object.visible = true;
      object.scale.setScalar(this.endpointGroups.includes(object) ? this.unit : 1);
    }
    this.invalidate();
  }

  removeConfetti() {
    this.confetti.removeFromParent();
    this.confetti.geometry.dispose();
    this.confettiMaterial.dispose();
    this.confetti = null;
  }

  drawCelebration(timestamp) {
    const reduced = this.reduced.matches;
    const elapsed = reduced ? 0.8 : Math.max(0, (timestamp - this.winStart) / 1000);
    this.fireworks.draw(elapsed, reduced);
    const outgoing = Math.max(0, 1 - elapsed * 3.45);
    for (const endpoint of this.endpointGroups) {
      endpoint.visible = outgoing > 0;
      if (outgoing > 0) endpoint.scale.setScalar(this.unit * outgoing);
    }
    for (const line of this.lines) {
      if (!line) continue;
      line.visible = outgoing > 0;
      if (outgoing > 0) line.scale.y = Math.max(.03, outgoing);
    }
    const growth = Math.min(1, Math.max(0, (elapsed - .12) * 2.9));
    const travel = reduced ? 0 : Math.max(0, elapsed - .43) * 2.35;
    for (const snake of this.snakes) snake.draw(travel, growth);
    if (this.confetti && (elapsed > 1.38 || reduced)) this.removeConfetti();
    if (!this.confetti) return;
    const transform = new T.Object3D();
    this.pieces.forEach((piece, index) => {
      const age = elapsed - piece.delay;
      const height = piece.height * (age * 2.7 - age ** 2 * 2.8);
      const spread = .32 + age * piece.speed;
      transform.position.set(spread * piece.x, height, spread * piece.z);
      transform.rotation.set(index + age * 4, age * 5, index + age * 7);
      transform.scale.setScalar(age > 0 && height > -.02 ? Math.max(.05, 1 - Math.max(0, age - .67) * 2.5) : 0);
      transform.updateMatrix();
      this.confetti.setMatrixAt(index, transform.matrix);
    });
    this.confetti.instanceMatrix.needsUpdate = true;
  }

  invalidate() {
    if (this.frame) return;
    this.frame = requestAnimationFrame(timestamp => {
      this.frame = 0;
      if (this.winStart) this.drawCelebration(timestamp);
      this.renderer.render(this.scene, this.camera);
      if (this.winStart && !this.reduced.matches) this.invalidate();
    });
  }
}
