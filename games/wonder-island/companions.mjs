import { group, ball, box, bake, blossom, cream, sin, PI } from './toys.mjs';

function makeBrush(scene) {
  const brush = group(scene);
  box(brush, 0xff8959, -0.2, 0, 0, 0.65, 0.14, 0.14, 0.065);
  ball(brush, 0xff637b, 0.14, 0.01, 0, 0.27, 0.15, 0.17);
  for (let n = -2; n <= 2; n++) box(brush, cream, 0.14 + 0.079 * n, -0.15, 0, 0.064, 0.19, 0.17, 0.03);
  blossom(brush, cream, 0.14, 0.03, 0.16, 0.095);
  bake(brush);
  brush.visible = false;
  return brush;
}

function quilt(parent) {
  const blanket = group(parent, 0, 0.31, 0.24);
  box(blanket, 0x5593e7, 0, 0, 0, 1.14, 0.57, 0.72, 0.21);
  box(blanket, 0xfdf2dd, 0, 0.22, 0.07, 1.15, 0.2, 0.69, 0.09);
  for (const x of [-0.35, 0, 0.35])
    blossom(blanket, x === 0 ? 0xffbc44 : cream, x, -0.04, 0.377, 0.095);
  bake(blanket);
  return blanket;
}

// One short, interruptible exchange. Ownership and landing positions already
// live in the save; only the animation and the little chase are transient.
export function companions(scene, { play, save, advance, water }) {
  const brush = makeBrush(scene);
  let game = null;
  function stop() {
    if (!game) return;
    const { a, b, moved, third } = game;
    if (third) third.pose = null;
    for (const pet of [a, b]) pet.pose = null;
    brush.visible = false;
    game = null;
    if (moved) save();
  }
  function start(kind, a, b, t, prop = null, third = null) {
    stop();
    game = { kind, a, b, prop, t, beat: -1, third };
    if (kind === 'rally') game.passes = [prop, a, b, third || a, prop];
    a.walk = b.walk = null;
    a.wish = b.wish = 0;
  }
  function tick(t, dt) {
    if (!game) return;
    const { kind, a, b, prop } = game;
    const age = t - game.t;
    if (
      a.owner != null ||
      b.owner != null ||
      a.sleep ||
      b.sleep !== (kind === 'tuck') ||
      water(a) ||
      water(b) ||
      Math.hypot(a.x - b.x, a.z - b.z) > 4.8
    )
      return stop();
    const beat = Math.floor(age / 0.68);
    const [giver, receiver] = beat % 2 ? [b, a] : [a, b];
    if (kind === 'dance' && age < 2.04) {
      const side = giver.x < receiver.x ? 1 : -1;
      giver.pose = { action: 'brush', side, stroke: sin(age * 14) };
      receiver.pose = { action: 'happy', side: -side };
      if (beat !== game.beat) {
        play('drum');
        game.beat = beat;
      }
      return;
    }
    if (kind === 'rally' && age < 2.72) {
      const from = game.passes[beat],
        to = game.passes[beat + 1];
      for (const pet of game.passes) {
        if (pet === prop) continue;
        pet.pose = {
          action: pet === from ? 'throw' : pet === to ? 'happy' : 'idle',
          side: pet.x < to.x ? 1 : -1,
        };
      }
      if (beat !== game.beat) {
        play('drop');
        game.beat = beat;
      }
      return;
    }
    if (kind === 'brush' && beat < 2) {
      const u = age / 0.68 - beat;
      const side = giver.x < receiver.x ? 1 : -1;
      const stroke = sin(u * PI * 4);
      giver.pose = { action: 'brush', side, stroke };
      receiver.pose = { action: 'relax', side: -side, stroke };
      brush.visible = true;
      brush.scale.set(side, 1, 1).multiplyScalar(Math.min(1, 8 * u, 8 * (1 - u)));
      brush.position.set(
        receiver.x - side * (0.4 + 0.08 * stroke),
        1.59 + 0.13 * stroke,
        receiver.z + 0.31,
      );
      brush.rotation.z = side * (0.61 + 0.2 * stroke);
      if (game.beat !== beat) {
        play('pick');
        game.beat = beat;
      }
      return;
    }
    if (kind === 'tuck' && age < 0.91) {
      a.pose = { action: 'brush', side: a.x < b.x ? 1 : -1, stroke: sin(age * PI * 3) };
      return;
    }
    if (kind === 'hat' && age < 0.69) {
      a.pose = { action: 'happy' };
      b.pose = { action: 'happy' };
      return;
    }
    if (kind === 'ball' && age < 2.38) {
      if (beat < 3) {
        giver.pose = { action: 'throw', side: giver.x < receiver.x ? 1 : -1 };
        receiver.pose = { action: 'happy' };
        if (beat !== game.beat) {
          game.beat = beat;
          play(beat === 0 && a.kind === 'dog' ? 'dog' : 'drop');
        }
      } else {
        for (const pet of [a, b]) {
          const dx = prop.x - pet.x,
            dz = prop.z - pet.z,
            d = Math.hypot(dx, dz);
          const step = Math.min(d - 1.08, dt * 2.6);
          if (step <= 0) {
            pet.pose = { action: 'happy' };
            continue;
          }
          const p = { x: pet.x + (step * dx) / d, z: pet.z + (step * dz) / d };
          if (!water(p) && advance(pet, p)) {
            pet.pose = { action: 'walk' };
            game.moved = true;
          }
        }
      }
      return;
    }
    if (kind !== 'tuck') a.love = t + 1.06;
    b.love = t + 1.16;
    if (game.third) game.third.love = t + 1.25;
    play(kind === 'tuck' ? 'pick' : 'chime');
    stop();
  }
  function draw(t) {
    if (!game?.prop) return;
    const { a, b, kind, prop } = game;
    const age = t - game.t;
    // Borrow a nearby ball and return it to the exact same spot.
    if (kind === 'rally') {
      const points = game.passes;
      const n = Math.min(3, Math.floor(age / 0.68)),
        u = age / 0.68 - n;
      const from = points[n],
        to = points[n + 1];
      prop.g.position.set(
        from.x + (to.x - from.x) * u,
        (from === prop ? 0 : 0.9) * (1 - u) + (to === prop ? 0 : 0.9) * u + 3.6 * u * (1 - u),
        from.z + (to.z - from.z) * u + 0.48 * sin(PI * u),
      );
      prop.g.rotation.z = t * 5;
      return;
    }
    const hat = kind === 'hat';
    const beat = hat ? 0 : Math.floor(age / 0.68);
    if (beat > 2) return;
    const from = beat === 1 ? b : a;
    const to = beat === 2 ? prop : beat === 1 ? a : b;
    const u = Math.min(1, age / (hat ? 0.69 : 0.68) - beat);
    const y = hat ? 1.59 : 0.94;
    prop.g.position.set(
      from.x + (to.x - from.x) * u,
      y * (beat === 2 ? 1 - u : 1) + (hat ? 0.89 : 0.8) * 4 * u * (1 - u),
      from.z + (to.z - from.z) * u + (hat ? 0 : 0.55 * (beat === 2 ? 1 - u : 1)),
    );
    prop.g.rotation.z = (to.x > from.x ? -1 : 1) * (hat ? 0.25 * sin(u * PI) : 2 * PI * u);
  }
  function cover(pet, near, dt) {
    const show = pet.sleep && pet.owner == null && !water(pet) && near;
    if (show && !pet.quilt) {
      pet.quilt = quilt(pet.g);
      pet.quilt.scale.setScalar(0.001);
    }
    if (!pet.quilt) return;
    const q = pet.quilt;
    q.visible = !!show;
    q.scale.setScalar(show ? Math.min(1, q.scale.x + dt * 2.5) : 0.001);
  }
  return {
    start,
    stop,
    tick,
    draw,
    cover,
    get busy() {
      return !!game;
    },
  };
}
