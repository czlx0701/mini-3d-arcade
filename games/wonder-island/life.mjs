import { favorite, foods, response } from './feeding.mjs';
import { route } from './navigation.mjs';

const distance = (a, b) => Math.hypot(a.x - b.x, a.z - b.z);
const seats = ['chair', 'mat', 'swing'];
const hobbies = {
  rabbit: ['redPlanter', 'whitePlanter', 'yellowPlanter', 'seed', 'carrot'],
  bear: ['honey', 'basket', 'picnicTable'],
  squirrel: ['acorn', 'basket'],
  duck: ['boat', 'pear', 'can'],
  cat: ['fish', 'ball', 'redPlanter', 'whitePlanter', 'yellowPlanter'],
  dog: ['ball', 'bone'],
};

// A visitor glances over before taking a few steps. Only an explicit invitation
// (placing a seat or snack) can change ownership. Never take a child's food.
export function life({
  animals,
  items,
  react,
  play,
  advance,
  water,
  save,
  seat,
  burst,
  obstacles,
  limitX,
  limitZ,
}) {
  const jobs = new Map(),
    quiet = new Map();
  let player,
    next = 5,
    turn = 0,
    lastSound = -1;

  function pause(item, t) {
    if (!item) return;
    for (const [a, job] of jobs)
      if (item === a || item === job.target || item === job.source) jobs.delete(a);
    if (item.animal) quiet.set(item, t + 24);
  }
  function free(a, t) {
    return (
      !a.sleep &&
      !a.pose &&
      !a.walk &&
      a.owner == null &&
      !(a.fall > t) &&
      !(a.action === 'eat' && a.until > t) &&
      !(a.action === 'decline' && a.until > t)
    );
  }
  function nearby(a, b, t) {
    a.interest = b;
    a.interestEnd = t + 1.14;
  }
  function available(i) {
    return (
      !i.unused &&
      !i.eaten &&
      i.g.visible &&
      (i.owner == null || items[i.owner]?.kind === 'picnicTable')
    );
  }
  function vacant(i) {
    return seats.includes(i.kind) && available(i) && !water(i) && !items.some((j) => j.owner === i.id);
  }
  function schedule(a, source, target, t, delay, invited) {
    jobs.set(a, { source, target, start: t + delay, expires: t + delay + 11, invited });
    nearby(a, source, t);
  }
  function invite(source, t) {
    if (!source || !available(source)) return;
    const food = foods.includes(source.kind);
    const music = source.kind === 'drum';
    if (
      !food &&
      !music &&
      !seats.includes(source.kind) &&
      !['picnicTable', 'parasol', 'ball'].includes(source.kind)
    )
      return;
    const guests = animals.filter(
      (a) =>
        free(a, t) &&
        distance(a, source) < (source.kind === 'picnicTable' || source.owner != null ? 9.5 : music ? 8 : 7) &&
        (!food || response(a.kind, source.kind) !== 'decline'),
    );
    const score = (a) =>
      (a === player || quiet.get(a) > t ? 12 : 0) +
      distance(a, source) -
      (favorite(a.kind) === source.kind ? 3 : 0);
    guests.sort((a, b) => score(a) - score(b));
    const places = items
      .filter((i) => vacant(i) && distance(i, source) < 3.9)
      .sort((a, b) => distance(a, source) - distance(b, source));
    guests.slice(0, music ? 4 : 2).forEach((a, k) => {
      const target =
        music || source.kind === 'ball' || a === player || quiet.get(a) > t
          ? source
          : (places.shift() ?? source);
      schedule(a, source, target, t, 0.48 + 0.28 * k, true);
    });
  }
  // Ambient actions remain local. A close pair greets each other in place;
  // lonely friends investigate a favourite object, never wandering off-screen.
  function idle(t, hero) {
    next = t + 4.8;
    const nearbyPets = animals.filter(
      (a) =>
        a !== hero &&
        free(a, t) &&
        !jobs.has(a) &&
        distance(a, hero) < 10 &&
        !(a.until > t || a.wish > t || a.interestEnd > t),
    );
    if (!nearbyPets.length) return;
    const a = nearbyPets[turn++ % nearbyPets.length];
    const buddy = animals.find((b) => a !== b && distance(a, b) < 3.1 && free(b, t) && !jobs.has(b));
    const options = items.filter(
      (i) => hobbies[a.kind].includes(i.kind) && available(i) && distance(a, i) < 4.4,
    );
    const target = buddy ?? (options.length ? options[turn % options.length] : null);
    if (target) schedule(a, target, target, t, 0.7, false);
  }
  function arrive(a, job, t, hero) {
    const { source: s, target: i, invited } = job;
    jobs.delete(a);
    nearby(a, s, t);
    let sound;
    if (s.kind === 'drum') {
      react(a, 'happy', 1.6);
      a.bounce = t + 0.51;
      sound = 'drum';
    } else if (i.animal) {
      if (free(i, t) && !jobs.has(i) && distance(a, i) < 3.25) {
        nearby(i, a, t);
        react(a, 'throw', 0.48);
        a.bounce = t + 0.53;
        react(i, 'happy', 0.84);
        a.love = t + 0.92;
        i.love = t + 1.23;
      }
    } else {
      if (invited && a !== hero && vacant(i) && distance(a, i) < 2.05 && !(quiet.get(a) > t)) {
        if (!seat(a, i)) return;
        burst(i, undefined, 4, 0.86);
      }
      if (foods.includes(s.kind) && favorite(a.kind) === s.kind) {
        a.wish = t + 1.86;
        a.wishSide = s.x < a.x ? 1 : -1;
      }
      if (s.kind === 'ball' && a.kind === 'dog') {
        s.bounce = t + 0.63;
        sound = 'dog';
      }
      react(a, a.kind === 'bear' && i.kind !== 'honey' ? 'relax' : 'happy', 0.74);
      if (invited) a.love = t + 1.13;
    }
    if (sound && distance(a, hero) < 10 && t - lastSound > 0.42) {
      play(sound);
      lastSound = t;
    }
    if (job.moved || a.owner != null) save();
  }
  function tick(t, dt, hero) {
    player = hero;
    if (t >= next) idle(t, hero);
    for (const [a, job] of jobs) {
      const { target: i, source: s } = job;
      if (
        !free(a, t) ||
        t > job.expires ||
        !available(i) ||
        !available(s) ||
        distance(a, i) > 11 ||
        (i.animal && !free(i, t))
      ) {
        jobs.delete(a);
        continue;
      }
      if (t < job.start) continue;
      const d = distance(a, i);
      const stay =
        a === hero ||
        quiet.get(a) > t ||
        water(a) ||
        water(i) ||
        i.animal ||
        (!job.invited && (t < 18 || animals.some((b) => b !== a && distance(a, b) < 3.1)));
      const reach = s.kind === 'drum' ? 2.6 : seats.includes(i.kind) ? 1.65 : 1.42;
      if (stay || d <= reach) {
        if (d <= reach + 0.6 || i.animal || s.kind === 'drum') arrive(a, job, t, hero);
        else jobs.delete(a);
        continue;
      }
      if (!job.path) {
        const goal = {
          x: i.x + ((a.x - i.x) * (reach - 0.08)) / d,
          z: i.z + ((a.z - i.z) * (reach - 0.08)) / d,
        };
        job.path = route(a, goal, obstacles(a), limitX, limitZ);
      }
      const point = job.path[0];
      if (!point) {
        if (d < reach + 0.53) arrive(a, job, t, hero);
        else jobs.delete(a);
        continue;
      }
      const dist = distance(a, point);
      if (dist < 0.025) {
        job.path.shift();
        continue;
      }
      const f = Math.min(1, (dt * (a.kind === 'bear' ? 1.2 : 1.85)) / dist);
      const p = { x: a.x + (point.x - a.x) * f, z: a.z + (point.z - a.z) * f };
      if (water(p) || !advance(a, p)) {
        jobs.delete(a);
        continue;
      }
      job.moved = true;
      react(a, 'walk', 0.13);
      nearby(a, i, t);
    }
  }
  return { tick, pause, invite };
}
