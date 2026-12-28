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
  pairing,
  meet,
  inView,
  showInvite,
  limitX,
  limitZ,
}) {
  const jobs = new Map(),
    quiet = new Map();
  let player,
    next = 1.15,
    turn = 0,
    lastSound = -1;

  let visit = null,
    round = 0,
    lastGuest = null,
    now = 0;
  function interrupt(t) {
    if (visit?.moving) save();
    visit = null;
    showInvite(null);
    next = t + 2.6;
  }
  function pause(item, t) {
    interrupt(t);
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
        distance(a, source) <
          (source.kind === 'picnicTable' || source.owner != null ? 9.5 : music ? 8 : 7) &&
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
  // One invitation at a time. A friend can walk into view, but never
  // steer the player, pull a seated pet out of a chair or move a fresh drop.
  function idle(t, hero) {
    next = t + 3;
    const awake = animals.filter(
      (a) =>
        free(a, t) && !water(a) && !jobs.has(a) && !(a.until > t || a.wish > t || a.interestEnd > t),
    );
    const pairs = [];
    for (const b of animals) {
      if (
        (!inView(b) && b !== hero) ||
        (!awake.includes(b) && !(b.sleep && b.owner == null && !water(b)))
      )
        continue;
      for (const a of awake) {
        if (a === hero || a === b || (!inView(b) && !inView(a))) continue;
        const d = distance(a, b);
        if (d > 8.5 || (d > 2.7 && quiet.get(a) > t)) continue;
        // Keep a pair together; rotate who starts the next game.
        const score =
          d +
          (a === lastGuest ? 4 : 0) +
          (b === hero ? 0 : 1) +
          (b.sleep ? -2 : 0) -
          Math.min(0.8, (a.memory?.friends?.[b.kind] || 0) * 0.2);
        pairs.push({ a, b, score });
      }
    }
    for (const pair of pairs.sort((a, b) => a.score - b.score)) {
      const { a, b } = pair;
      const d = distance(a, b);
      const path = [];
      if (d > 2.7) {
        const end = { x: b.x + ((a.x - b.x) * 2.05) / d, z: b.z + ((a.z - b.z) * 2.05) / d };
        if (water(end)) continue;
        path.push(...route(a, end, obstacles(a), limitX, limitZ));
        if (!path.length || distance(path.at(-1), b) > 2.7) continue;
      }
      visit = { a, b, path, start: t + 0.54, expires: t + 8, asleep: b.sleep };
      lastGuest = a;
      nearby(a, b, t);
      react(a, 'throw', 0.52);
      if (!b.sleep) nearby(b, a, t);
      return;
    }
    // With no reachable partner, investigate a favourite object instead.
    const guests = awake.filter((a) => a !== hero && inView(a));
    if (!guests.length) return;
    const a = guests[turn++ % guests.length];
    const options = items.filter(
      (i) => hobbies[a.kind].includes(i.kind) && available(i) && distance(a, i) < 4.4,
    );
    if (options.length) {
      const target = options[turn % options.length];
      schedule(a, target, target, t, 0.55, false);
    }
  }
  function perform(t) {
    const { a, b, kind, ball } = visit;
    showInvite(null);
    const third =
      kind === 'rally'
        ? animals.find(
            (c) =>
              c !== a &&
              c !== b &&
              free(c, t) &&
              inView(c) &&
              !water(c) &&
              distance(c, b) < 4 &&
              distance(c, ball) < 5,
          )
        : null;
    pairing.start(kind, a, b, t, ball, third);
    if (third && !visit.played) meet(b, third);
    if (!visit.played) {
      meet(a, b);
      save();
    }
    visit.played = true;

    if (kind === 'dance') {
      for (const pet of animals) {
        if (pet !== a && pet !== b && free(pet, t) && distance(pet, a) < 4.8) react(pet, 'happy', 1.4);
      }
    }
  }
  function accept() {
    if (!visit?.kind || pairing.busy) return;
    visit.replay = !!visit.played;
    perform(now);
  }
  function visitFriend(t, dt, hero) {
    const v = visit;
    const { a, b, ball } = v;
    if (
      a === hero ||
      (!inView(b) && !inView(a)) ||
      b.sleep !== v.asleep ||
      water(a) ||
      water(b) ||
      (!pairing.busy && (!free(a, t) || (!b.sleep && !free(b, t)))) ||
      (ball && !available(ball))
    )
      return interrupt(t);
    if (v.played) {
      if (pairing.busy) return;
      v.end ??= t + 3;
      if (t > v.end || v.replay) return interrupt(t);
      showInvite(inView(a) ? a : b, v.kind, true);
      return;
    }
    if (t > v.expires) return interrupt(t);
    if (t < v.start) return;
    if (v.kind) {
      if (t >= v.begin) perform(t);
      return;
    }
    if (distance(a, b) > 2.7) {
      const p = v.path[0];
      if (!p) return interrupt(t);
      const d = distance(a, p);
      if (d < 0.04) {
        v.path.shift();
        return;
      }
      const f = Math.min(1, (dt * 1.85) / d);
      const dest = { x: a.x + (p.x - a.x) * f, z: a.z + (p.z - a.z) * f };
      if (water(dest) || !advance(a, dest)) return interrupt(t);
      v.moving = true;
      nearby(a, b, t);
      react(a, 'walk', 0.15);
      return;
    }
    const toy = items.find(
      (i) =>
        i.kind === 'ball' &&
        available(i) &&
        i.owner == null &&
        !water(i) &&
        !i.roll &&
        !i.push &&
        Math.min(distance(a, i), distance(b, i)) < 4.7,
    );
    const games = toy ? ['rally', 'brush', 'dance'] : ['dance', 'brush'];
    v.kind = b.sleep ? 'tuck' : games[round++ % games.length];
    v.ball = v.kind === 'rally' ? toy : null;
    v.begin = t + 1.35;
    v.expires = t + 3;
    nearby(a, v.ball || b, t);
    if (!b.sleep) nearby(b, a, t);
    react(a, 'throw', 0.58);
    if (v.ball) v.ball.bounce = t + 0.63;
    if (!b.sleep) play(['dog', 'duck', 'cat'].includes(a.kind) ? a.kind : 'pick');
    showInvite(inView(a) ? a : b, v.kind, false);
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
    now = t;
    if (visit) visitFriend(t, dt, hero);
    else if (t >= next && !pairing.busy && !jobs.size) idle(t, hero);
    for (const [a, job] of jobs) {
      const { target: i, source: s } = job;
      if (!free(a, t) || t > job.expires || !available(i) || !available(s) || distance(a, i) > 11) {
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
        (!job.invited && animals.some((b) => b !== a && distance(a, b) < 3.1));
      const reach = s.kind === 'drum' ? 2.6 : seats.includes(i.kind) ? 1.65 : 1.42;
      if (stay || d <= reach) {
        if (d <= reach + 0.6 || s.kind === 'drum') arrive(a, job, t, hero);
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
  return { tick, pause, invite, interrupt, accept };
}
