// Comet Courier — small seeded random helpers. The game seeds its runs so
// a staged screenshot can be reproduced exactly; live play seeds from time.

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

export function range(rng, min, max) {
  return min + rng() * (max - min);
}

export function pick(rng, list) {
  return list[Math.floor(rng() * list.length)];
}

export function chance(rng, p) {
  return rng() < p;
}

// A polygon outline for one rock: radii jittered around a base radius so
// every rock reads as a distinct chunk of stone, not a circle.
export function rockOutline(rng, points, baseRadius) {
  const outline = [];
  for (let i = 0; i < points; i++) {
    const angle = (i / points) * Math.PI * 2;
    const r = baseRadius * range(rng, 0.72, 1.18);
    outline.push({ angle, r });
  }
  return outline;
}
