import { group, ball, tube, ring, blossom, bake, cream, leaf, ink, sin, cos, PI } from './toys.mjs';

const colors = { redPlanter: 0xff435e, whitePlanter: 0xfff9ed, yellowPlanter: 0xffce22 };
export const gardenPositions = [
  ['redPlanter', -6.3, -1],
  ['whitePlanter', -4.9, -1],
  ['yellowPlanter', -3.5, -0.3],
  ['can', -5.55, 1],
];
export const gardenIcons = { redPlanter: '🌹', whitePlanter: '🌼', yellowPlanter: '🌻' };
const distance = (a, b) => Math.hypot(a.x - b.x, a.z - b.z);
const isPot = (i) => Object.hasOwn(colors, i.kind);
function mix(a, b) {
  if (a.kind !== 'redPlanter' && b.kind !== 'redPlanter') return 0xffe987;
  if (a.kind === 'whitePlanter' || b.kind === 'whitePlanter') return 0xff8aca;
  return 0xff8026;
}

export function buildGarden(g, kind) {
  if (!Object.hasOwn(colors, kind)) return false;
  const c = colors[kind];
  tube(g, 0xe17e50, 0, 0.245, 0, 0.43, 0.47, 0.32);
  ring(g, 0xf69c63, 0, 0.47, 0, 0.431, 0.065).rotation.x = PI / 2;
  ball(g, 0x825139, 0, 0.47, 0, 0.414, 0.072, 0.414);
  ring(g, cream, 0, 0.125, 0, 0.35, 0.018).rotation.x = PI / 2;
  blossom(g, c, 0, 0.292, 0.395, 0.124).rotation.x = -0.21;
  bake(g);
  const seed = ball(g, 0xffcd72, 0, 0.594, 0, 0.084, 0.139, 0.078);
  const plant = group(g, 0, 0.53, 0);
  tube(plant, leaf, 0, 0.341, 0, 0.042, 0.69);
  for (const s of [-1, 1]) {
    ball(
      plant,
      s === 1 ? leaf : 0x8ad638,
      s * 0.174,
      0.34 + s * 0.111,
      0,
      0.245,
      0.109,
      0.092,
    ).rotation.z = s * 0.47;
  }
  bake(plant);
  const bud = ball(plant, c, 0, 0.723, 0, 0.145, 0.187, 0.13);
  const flower = blossom(plant, c, 0, 0.737, 0, 0.371);
  bake(flower);
  const hint = group(g, 0, 1.02, 0);
  ball(hint, 0x47cfff, 0, 0, 0, 0.092, 0.109, 0.092);
  tube(hint, 0x47cfff, 0, 0.086, 0, 0.001, 0.178, 0.084);
  ball(hint, cream, -0.03, 0.015, 0.08, 0.022, 0.03, 0.014);
  bake(hint).castShadow = false;
  g.userData.planter = { plant, seed, bud, flower, hint };
  return true;
}

function butterfly(scene) {
  const body = group(scene);
  ball(body, ink, 0, 0, 0, 0.042, 0.129, 0.045);
  ball(body, ink, 0, 0.12, 0, 0.062);
  const wings = [-1, 1].map((side) => {
    const wing = group(body);
    ball(wing, 0x944ee9, side * 0.135, 0.096, 0, 0.143, 0.161, 0.046).rotation.z = -side * 0.44;
    ball(wing, 0xf77fc4, side * 0.098, -0.09, 0, 0.103, 0.111, 0.038);
    for (const z of [-0.04, 0.04]) ball(wing, cream, 0.16 * side, 0.135, z, 0.044);
    bake(wing);
    return wing;
  });
  body.visible = false;
  return { body, wings };
}

export function garden({ scene, items, animals, play, save, react, burst }) {
  const pots = items.filter(isPot),
    cans = items.filter((i) => i.kind === 'can');
  const { body, wings } = butterfly(scene);
  const drops = Array.from({ length: 7 }, () => {
    const drop = ball(scene, 0x44cdff, 0, 0, 0, 0.046, 0.062, 0.046);
    drop.visible = drop.castShadow = drop.receiveShadow = false;
    return drop;
  });
  let stream = null;
  const insect = { x: 0, z: 0 };
  let now = 0,
    rainTime = 0,
    flight = null,
    nextVisit = 3;
  const available = (i) => i.g.visible && i.owner == null;
  function nearby(list, origin, range) {
    let best = null;
    for (const i of list)
      if (available(i) && distance(origin, i) < range) {
        best = i;
        range = distance(origin, i);
      }
    return best;
  }
  function showHybrid(pot) {
    const view = pot.model.userData.planter;
    if (view.sprig) return;
    const sprig = group(view.plant, 0.02, 0, 0.091);
    tube(sprig, leaf, 0.17, 0.246, 0, 0.032, 0.59).rotation.z = -0.61;
    blossom(sprig, pot.garden.hybrid, 0.356, 0.483, 0, 0.241);
    bake(sprig);
    view.sprig = sprig;
    sprig.scale.setScalar(0.01);
  }
  for (const pot of pots) {
    pot.garden ??= { stage: 0 };
    if (pot.garden.hybrid) showHybrid(pot);
    pot.model.userData.planter.plant.scale.setScalar(0.01);
  }

  function visit(from) {
    const others = pots.filter((p) => p !== from && p.garden.stage === 3);
    const to =
      nearby(
        others.filter((p) => !p.garden.hybrid),
        from,
        4.3,
      ) || nearby(others, from, 4.3);
    flight = { from, to, start: now };
    body.visible = true;
  }
  function grow(pot, can) {
    const state = pot.garden;
    if (can) {
      can.pour = now + 0.73;
      stream = { can, pot, start: now };
    }
    if (state.stage === 3) {
      visit(pot);
      play('bird');
      return;
    }
    state.stage++;
    pot.bounce = now + 0.47;
    play(can ? 'water' : state.stage === 1 ? 'pick' : 'water');
    if (state.stage === 3) {
      burst(pot, undefined, 6, 1.2);
      play('chime');
      visit(pot);
    }
  }
  function tap(i) {
    if (isPot(i)) {
      const stage = i.garden.stage;
      const can = stage === 1 || stage === 2 ? nearby(cans, i, 3.4) : null;
      if (stage > 0 && stage < 3 && !can) {
        i.wantsWater = now + 2;
        i.bounce = now + 0.47;
        play('pick');
      } else grow(i, can);
      return true;
    }
    if (i.kind !== 'can') return false;
    const targets = pots.filter((p) => p.garden.stage < 3);
    const pot =
      nearby(
        targets.filter((p) => p.garden.stage > 0),
        i,
        3.4,
      ) || nearby(targets, i, 3.4);
    if (!pot) return false;
    grow(pot, i);
    return true;
  }
  function accepts(i, j) {
    return (i.kind === 'can' || i.kind === 'seed') && isPot(j);
  }
  function combine(i, j) {
    if (!accepts(i, j)) return false;
    if (i.kind === 'can') grow(j, i);
    else if (!j.garden.stage) grow(j);
    else {
      j.bounce = now + 0.47;
      play('pick');
    }
    return true;
  }

  function flutter(t) {
    const { from, to, start } = flight;
    const age = t - start;
    if (age > 5.3 || !available(from) || (to && !available(to))) {
      body.visible = false;
      flight = null;
      nextVisit = t + 9;
      return;
    }
    const u = Math.min(1, Math.max(0, (age - 1.5) / 1.8));
    const f = u * u * (3 - 2 * u);
    const end = to || from;
    const arc = Math.max(0, 1 - age) + Math.max(0, age - 4.3);
    const x = from.x + (end.x - from.x) * f + 0.26 * sin(4 * age) - arc;
    const z = from.z + (end.z - from.z) * f + 0.24 * cos(3 * age);
    const y = 1.78 + 0.13 * sin(5 * age) + 0.45 * sin(PI * u) + arc;
    body.position.set(x, y, z);
    insect.x = x;
    insect.z = z;
    body.scale.setScalar(1 - arc);
    body.rotation.set(-0.47, 0.5 * cos(t * 3), -0.26 * cos(age * 4));
    wings[0].rotation.y = 0.72 * sin(t * 20);
    wings[1].rotation.y = -wings[0].rotation.y;
    if (!flight.seen && age > 0.8) {
      flight.seen = true;
      const pet = nearby(
        animals.filter((a) => !a.sleep && !a.pose && !(a.until > t)),
        from,
        4.4,
      );
      if (pet) {
        pet.interest = insect;
        pet.interestEnd = t + 1.17;
        react(pet, 'happy', 0.62);
      }
    }
    if (to && age > 3.28 && !to.garden.hybrid && distance(from, to) < 4.3) {
      to.garden.hybrid = mix(from, to);
      showHybrid(to);
      burst(to, undefined, 5, 1);
      play('chime');
      save();
    }
  }
  function tick(t, dt, rain = false) {
    now = t;
    if (stream) {
      const { can, pot, start } = stream;
      const age = t - start;
      drops.forEach((drop, index) => {
        const u = (age - 0.055 * index) / 0.41;
        drop.visible = u > 0 && u < 1 && available(pot) && available(can) && distance(can, pot) < 4;
        if (!drop.visible) return;
        const spout = can.x - 0.93;
        drop.position.set(
          spout + (pot.x - spout) * u + 0.12 * u * cos(index * 3),
          0.73 - 0.13 * u + 0.88 * sin(PI * u),
          can.z + (pot.z - can.z) * u + 0.15 * u * sin(index * 2),
        );
      });
      if (age >= 0.75) stream = null;
    }
    rainTime = rain ? rainTime + dt : 0;
    if (rainTime >= 3) {
      rainTime = 0;
      const sprout = pots.find((p) => available(p) && p.garden.stage > 0 && p.garden.stage < 3);
      if (sprout) {
        grow(sprout);
        save();
      }
    }
    for (const pot of pots) {
      const { plant, seed, bud, flower, hint, sprig } = pot.model.userData.planter;
      const { stage } = pot.garden;
      const phase = t * 2.8 + pot.id;
      seed.visible = stage === 0;
      seed.position.y = 0.62 + 0.054 * sin(phase);
      seed.rotation.z = 0.39 * sin(phase);
      plant.visible = stage > 0;
      bud.visible = stage === 2;
      flower.visible = stage === 3;
      hint.visible = stage > 0 && stage < 3 && (pot.wantsWater > t || sin(phase * 0.6) > 0.1);
      hint.position.y = stage * 0.31 + 1.06 + 0.061 * sin(phase);
      const ease = 1 - Math.exp(-dt * 6);
      plant.scale.setScalar(plant.scale.x + ([0, 0.47, 0.77, 1][stage] - plant.scale.x) * ease);
      plant.rotation.z = 0.074 * sin(phase);
      if (sprig) sprig.scale.setScalar(sprig.scale.x + (1 - sprig.scale.x) * ease);
    }
    if (!flight && t >= nextVisit) {
      const first = pots.find((p) => available(p) && p.garden.stage === 3);
      if (first) visit(first);
      else nextVisit = t + 3;
    }
    if (flight) flutter(t);
  }
  return { tap, accepts, combine, tick };
}
