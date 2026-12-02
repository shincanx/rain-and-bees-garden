// Kebun Hujan & Lebah — seeded random numbers (mulberry32).
// One clear job: deterministic randomness so a seed always replays the same days.

export function mulberry32(seed) {
  let a = seed >>> 0;
  return function next() {
    a |= 0;
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

// A fresh stream for one (seed, day) pair, so weather never depends on play order.
export function rngFor(seed, day, salt) {
  return mulberry32((seed * 1000003 + day * 9176 + salt * 131) >>> 0);
}

export function pickWeighted(rng, weights) {
  let total = 0;
  for (const key of Object.keys(weights)) total += weights[key];
  let roll = rng() * total;
  for (const key of Object.keys(weights)) {
    roll -= weights[key];
    if (roll <= 0) return key;
  }
  return Object.keys(weights)[0];
}

export function pickIndex(rng, n) {
  return Math.floor(rng() * n);
}
