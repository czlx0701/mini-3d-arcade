const DOMAIN_LIMIT = 192;
const SEARCH_LIMIT = 32;

function routeDomain(path, neighbors, endpoints, bits) {
  const start = Math.min(path[0], path.at(-1));
  const end = Math.max(path[0], path.at(-1));
  const steps = new Int8Array(neighbors.length).fill(-1);
  const queue = [end];
  steps[end] = 0;
  for (let head = 0; head < queue.length; head++) {
    const cell = queue[head];
    for (const next of neighbors[cell]) {
      if (steps[next] >= 0 || (endpoints.has(next) && next !== start)) continue;
      steps[next] = steps[cell] + 1;
      queue.push(next);
    }
  }

  const masks = [];
  const starts = new Set();
  const finishes = new Set();
  function visit(cell, first, previous, used) {
    if (masks.length >= DOMAIN_LIMIT) return;
    if (cell === end) {
      masks.push(used);
      starts.add(first);
      finishes.add(previous);
      return;
    }
    for (const next of neighbors[cell]) {
      if (steps[next] === steps[cell] - 1) visit(next, cell === start ? next : first, cell, used | bits[next]);
    }
  }
  visit(start, start, start, bits[start]);
  return { masks, flexibleEnds: Number(starts.size > 1) + Number(finishes.size > 1) };
}

function deductions(domains) {
  while (true) {
    const required = domains.map(options => options.reduce((shared, mask) => shared & mask));
    let reserved = 0n;
    for (const mask of required) {
      if (reserved & mask) return null;
      reserved |= mask;
    }
    const remaining = domains.map((options, color) => {
      const blocked = reserved ^ required[color];
      return options.filter(mask => !(mask & blocked));
    });
    if (remaining.some(options => !options.length)) return null;
    if (remaining.every((options, color) => options.length === domains[color].length)) return remaining;
    domains = remaining;
  }
}

function countBits(mask) {
  let count = 0;
  while (mask) {
    mask &= mask - 1n;
    count++;
  }
  return count;
}

// All accepted boards have a shortest-route certificate, so valid solutions can be studied
// entirely in terms of each color's shortest routes. The search budget affects ranking only.
export function rateRoutes(paths, neighbors) {
  const endpoints = new Set(paths.flatMap(path => [path[0], path.at(-1)]));
  const bits = neighbors.map((_, index) => 1n << BigInt(index));
  const routes = paths.map(path => routeDomain(path, neighbors, endpoints, bits));
  const domains = routes.map(route => route.masks);
  const entropy = options => options.reduce((total, domain) => total + Math.log2(domain.length), 0);
  let used = 0n;
  let contested = 0n;
  for (const options of domains) {
    const possible = options.reduce((combined, mask) => combined | mask, 0n);
    contested |= used & possible;
    used |= possible;
  }
  const openings = routes.reduce((total, route) => total + route.flexibleEnds, 0);
  const initial = entropy(domains) + openings * .9 + countBits(contested) * .47;
  if (domains.some(options => options.length === DOMAIN_LIMIT)) return initial + 15;

  const remaining = deductions(domains);
  const unresolved = entropy(remaining);
  let explored = 0;
  let deadEndWeight = 0;
  function inspect(options, depth) {
    let choice = -1;
    for (let color = 0; color < options.length; color++) {
      if (options[color].length > 1 && (choice < 0 || options[color].length < options[choice].length)) choice = color;
    }
    if (choice < 0) return;
    for (const route of options[choice]) {
      if (explored >= SEARCH_LIMIT) return;
      explored++;
      const branch = deductions(options.map((domain, color) => color === choice ? [route] : domain));
      if (branch) inspect(branch, depth + 1);
      else deadEndWeight += depth;
    }
  }
  inspect(remaining, 1);
  return initial + unresolved * 1.8 + Math.log2(1 + deadEndWeight) * 3;
}
