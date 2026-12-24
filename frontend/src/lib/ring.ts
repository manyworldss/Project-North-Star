// A sentence, drawn as a ring of sand dunes seen from above.
// Each word owns a stretch of the ring, so a stretch can be taken away again.

export type Ring = {
  /** grain positions, from -1 to 1 */
  x: Float32Array;
  y: Float32Array;
  /** how far around the sentence each grain sits, from 0 to 1 */
  at: Float32Array;
  /** a random number per grain, for size and timing */
  r: Float32Array;
};

const TAU = Math.PI * 2;

function seeded(text: string) {
  let h = 2166136261;
  for (let i = 0; i < text.length; i++) h = Math.imul(h ^ text.charCodeAt(i), 16777619);
  return () => {
    h = (h + 0x6d2b79f5) | 0;
    let t = Math.imul(h ^ (h >>> 15), 1 | h);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

/** Where each word starts and ends around the ring, from 0 to 1. Longer words take more room. */
export function wordSpans(text: string): [number, number][] {
  const size = text.split(" ").map((w) => w.length + 2);
  const total = size.reduce((a, b) => a + b, 0);
  let at = 0;
  return size.map((s) => [at / total, (at += s) / total]);
}

/** The stretch of the ring that belongs to a phrase inside the sentence. */
export function phraseSpan(text: string, phrase: string): [number, number] {
  const spans = wordSpans(text);
  const first = text.slice(0, text.indexOf(phrase)).split(" ").length - 1;
  const last = first + phrase.split(" ").length - 1;
  return [spans[first][0], spans[last][1]];
}

export function makeRing(text: string, count: number): Ring {
  const rand = seeded(text);
  const words = text.split(" ");
  const spans = wordSpans(text);
  // Three numbers per word: how wide the dunes are there, how far they lean out, how they drift.
  const knots = words.map((w, i) => {
    const loud = /\d/.test(w) || w.length > 7 || (i > 0 && /^[A-Z]/.test(w));
    return { at: (spans[i][0] + spans[i][1]) / 2, wide: 0.1 + 0.1 * rand() + (loud ? 0.09 : 0), lean: (rand() - 0.5) * 0.09 + (loud ? 0.025 : 0), drift: (rand() - 0.5) * 1.1 };
  });
  const STEPS = 720;
  const wide = new Float32Array(STEPS), lean = new Float32Array(STEPS), drift = new Float32Array(STEPS);
  for (let s = 0; s < STEPS; s++) {
    let sum = 0;
    for (const k of knots) {
      let d = Math.abs(s / STEPS - k.at);
      d = Math.min(d, 1 - d);
      const g = Math.exp(-((d / 0.05) ** 2));
      sum += g;
      wide[s] += g * k.wide;
      lean[s] += g * k.lean;
      drift[s] += g * k.drift;
    }
    wide[s] /= sum || 1; lean[s] /= sum || 1; drift[s] /= sum || 1;
  }
  const p = Array.from({ length: 8 }, () => rand() * TAU);
  const turns = rand() < 0.5 ? 2 : 3;

  // The height of the sand at any point: a round bank with wind-blown dunes on top.
  const height = (x: number, y: number) => {
    const r = Math.hypot(x, y);
    if (r < 0.28 || r > 1) return 0;
    const t = (Math.atan2(x, -y) / TAU + 1) % 1;
    const a = t * TAU;
    const s = (t * STEPS) | 0;
    const off = r - 0.655 - lean[s];
    const bank = Math.max(0, 1 - (off / (wide[s] * 1.25)) ** 2);
    if (bank === 0) return 0;
    let wave = off / (0.092 + 0.024 * Math.sin(2 * a + p[0])) + turns * t + drift[s] * 0.8;
    wave += 0.42 * Math.sin(3 * a + r * 11 + p[1]) + 0.24 * Math.sin(7 * a - r * 19 + p[2]) + 0.09 * Math.sin(19 * a + r * 31 + p[3]);
    wave -= Math.floor(wave);
    const dune = wave < 0.72 ? wave / 0.72 : (1 - wave) / 0.28;
    const big = 0.55 + 0.45 * Math.sin(4 * a + r * 8 + p[4]);
    return bank ** 0.7 * (0.35 + dune * big) + 0.012 * Math.sin(r * 210 + 6 * Math.sin(5 * a + p[5]) + a * 9);
  };
  const N = count < 10000 ? 300 : 420;
  const h = new Float32Array(N * N);
  for (let j = 0; j < N; j++) for (let i = 0; i < N; i++) h[j * N + i] = height((i / N) * 2 - 1, (j / N) * 2 - 1);

  const ring: Ring = { x: new Float32Array(count), y: new Float32Array(count), at: new Float32Array(count), r: new Float32Array(count) };
  for (let n = 0, tries = 0; n < count && tries < count * 60; tries++) {
    const u = 1 + rand() * (N - 3), v = 1 + rand() * (N - 3);
    const k = (v | 0) * N + (u | 0);
    if (h[k] <= 0.02) continue;
    // Light from the upper left, low in the sky.
    const slope = (h[k + 1] - h[k - 1]) * 0.62 + (h[k + N] - h[k - N]) * 0.78;
    const shade = Math.min(1, Math.max(0, (-slope * 5.2 * N) / 420 + 0.09));
    if (rand() > shade * Math.min(1, h[k] * 4)) continue;
    const x = (u / N) * 2 - 1, y = (v / N) * 2 - 1;
    ring.x[n] = x;
    ring.y[n] = y;
    ring.at[n] = (Math.atan2(x, -y) / TAU + 1) % 1;
    ring.r[n] = rand();
    n++;
  }
  return ring;
}
