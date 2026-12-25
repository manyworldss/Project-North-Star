"use client";

import { useEffect, useRef } from "react";
import { makeRing, type Ring } from "@/lib/ring";

const AI = "#ff5b1f";
const INK = "#140805";
const cache = new Map<string, Ring>();

function ringFor(text: string, count: number) {
  const key = `${count} ${text}`;
  let ring = cache.get(key);
  if (!ring) {
    ring = makeRing(text, count);
    if (cache.size > 40) cache.clear();
    cache.set(key, ring);
  }
  return ring;
}

/** Fewer grains on small screens, where the ring is smaller and the processor is slower. */
const grainCount = () => (window.innerWidth < 1024 ? 9000 : 20000);

export const stillPlease = () => window.matchMedia("(prefers-reduced-motion: reduce)").matches;

/** A number that looks random but is the same each time for the same grain. */
const noise = (n: number) => {
  const v = Math.sin(n * 127.1) * 43758.5453;
  return v - Math.floor(v);
};

/** The top edge of each dune along the bottom of the screen, back to front. 0 is the highest it can be, 1 is the floor. */
export function crest(layer: number, x: number) {
  const a = x * Math.PI * 2;
  return layer === 0 ? 0.26 + 0.2 * Math.sin(a * 0.9 + 0.6) + 0.06 * Math.sin(a * 2.3)
    : layer === 1 ? 0.5 + 0.17 * Math.sin(a * 0.8 + 3.4) + 0.04 * Math.sin(a * 2.9 + 1)
    : 0.74 + 0.12 * Math.sin(a * 1.1 + 5.2);
}
export const duneHeight = (dunes: number, h: number) => Math.min(dunes, h * 0.36);

/** Where a grain rests when the AI is quiet. */
function floor(j: number, w: number, h: number, tall: number): [number, number] {
  const layer = j % 3;
  const x = noise(j + 0.5);
  return [x * w, h - tall * (1 - crest(layer, x) - 0.38 * noise(j * 1.7 + 3) ** 2.6)];
}

/** How long the AI takes to say something, and when each part of the sentence lands. */
export const SPEAK_START = 380;
export const speakTime = (text: string) => text.split(" ").length * 52;

type Props = {
  /** the sentence to draw, or null to let the sand rest */
  text: string | null;
  /** sentences that may come next, one per line, worked out ahead of time so they start without a hitch */
  next?: string;
  lit: boolean;
  /** the box the ring sits in */
  box: React.RefObject<HTMLElement | null>;
  /** how high the resting dunes are, in pixels */
  dunes: number;
  /** the share of the sand that stays in the dunes while the ring is up */
  bed?: number;
  /** land the grains in the order of the words */
  speaking: boolean;
};

/** The sand on the AI's screen. It moves only when the AI starts or stops talking. */
export default function Sand({ text, next, lit, box, dunes, bed = 0, speaking }: Props) {
  const canvas = useRef<HTMLCanvasElement>(null);
  const grains = useRef<{ n: number; x: Float32Array; y: Float32Array } | null>(null);

  useEffect(() => {
    const el = canvas.current;
    const g = el?.getContext("2d");
    if (!el || !g) return;
    let frame = 0, w = 0, h = 0, spot = "";
    const where = () => {
      const b = box.current?.getBoundingClientRect(), a = el.getBoundingClientRect();
      return b ? [b.left - a.left, b.top - a.top, b.width, b.height].map(Math.round).join() : "";
    };

    const run = (move: boolean) => {
      cancelAnimationFrame(frame);
      const now = el.getBoundingClientRect();
      w = now.width;
      h = now.height;
      if (!w || !h) return;
      spot = where();
      const dpr = Math.min(2, window.devicePixelRatio || 1);
      el.width = Math.round(w * dpr);
      el.height = Math.round(h * dpr);

      const n = grainCount();
      const tall = duneHeight(dunes, h);
      let at = grains.current;
      if (!at || at.n !== n) {
        at = grains.current = { n, x: new Float32Array(n), y: new Float32Array(n) };
        for (let j = 0; j < n; j++) [at.x[j], at.y[j]] = floor(j, w, h, tall);
      }
      const b = box.current?.getBoundingClientRect();
      const radius = b ? (Math.min(b.width, b.height) / 2) * 0.98 : 0;
      const ring = text && b && radius > 20 ? ringFor(text, n) : null;
      const cx = b ? b.left - now.left + b.width / 2 : 0;
      const cy = b ? b.top - now.top + b.height / 2 : 0;
      const size = ring ? Math.min(1.7, Math.sqrt((0.56 * radius * radius) / (n * (1 - bed)))) : 1.15;

      const x0 = at.x.slice(), y0 = at.y.slice();
      const x1 = new Float32Array(n), y1 = new Float32Array(n), wait = new Float32Array(n);
      const flight = speaking ? 640 : 520;
      const talk = text ? speakTime(text) : 0;
      let end = 0;
      for (let j = 0; j < n; j++) {
        if (ring && noise(j + 21) >= bed) {
          x1[j] = cx + ring.x[j] * radius;
          y1[j] = cy + ring.y[j] * radius;
          wait[j] = speaking ? Math.max(0, SPEAK_START + ring.at[j] * talk - flight + ring.r[j] * 200) : ring.r[j] * 160;
        } else {
          [x1[j], y1[j]] = floor(j, w, h, tall);
          wait[j] = noise(j) * 220;
        }
        end = Math.max(end, wait[j] + flight);
      }

      const draw = (t: number) => {
        g.setTransform(dpr, 0, 0, dpr, 0, 0);
        g.clearRect(0, 0, w, h);
        g.fillStyle = lit ? (t < 140 && speaking ? AI : INK) : t < 240 ? INK : AI;
        for (let j = 0; j < n; j++) {
          const p = Math.min(1, Math.max(0, (t - wait[j]) / flight));
          const e = p < 0.5 ? 4 * p * p * p : 1 - (-2 * p + 2) ** 3 / 2;
          const far = Math.min(1, (Math.abs(x1[j] - x0[j]) + Math.abs(y1[j] - y0[j])) / 60);
          const swing = far * Math.sin(e * Math.PI) * (18 + 30 * noise(j + 9));
          const x = (at.x[j] = x0[j] + (x1[j] - x0[j]) * e + swing);
          const y = (at.y[j] = y0[j] + (y1[j] - y0[j]) * e - swing * 0.4);
          const s = size * (0.65 + 0.7 * noise(j + 4));
          g.fillRect(x, y, s, s);
        }
      };
      if (!move || stillPlease()) return draw(end + 1000);
      const began = performance.now();
      const tick = (time: number) => {
        const t = time - began;
        draw(Math.max(0, t));
        if (t < end) frame = requestAnimationFrame(tick);
      };
      frame = requestAnimationFrame(tick);
    };

    // Wait a frame, so the words above the ring have taken their final size.
    frame = requestAnimationFrame(() => run(true));
    const watch = new ResizeObserver(() => {
      const r = el.getBoundingClientRect();
      if (Math.abs(r.width - w) > 1 || Math.abs(r.height - h) > 1 || (w && where() !== spot)) run(false);
    });
    watch.observe(el);
    if (box.current) watch.observe(box.current);
    // One at a time, once the opening movement is over.
    const lines = next?.split("\n") ?? [];
    const ahead = lines.map((line, i) => window.setTimeout(() => ringFor(line, grainCount()), (lines.length > 1 ? 1300 : 600) + i * 160));
    return () => {
      cancelAnimationFrame(frame);
      ahead.forEach(clearTimeout);
      watch.disconnect();
    };
  }, [text, next, lit, speaking, dunes, bed, box]);

  return <canvas ref={canvas} aria-hidden="true" className="absolute inset-0 h-full w-full" />;
}

/** One small ring. With a gap, the sand in that stretch falls out when the ring comes into view. */
export function RingMark({ text, gap, ink = false, className }: { text: string; gap?: [number, number]; ink?: boolean; className: string }) {
  const canvas = useRef<HTMLCanvasElement>(null);
  const from = gap?.[0], to = gap?.[1];
  useEffect(() => {
    const el = canvas.current;
    const g = el?.getContext("2d");
    if (!el || !g) return;
    const { width: w, height: h } = el.getBoundingClientRect();
    if (!w || !h) return;
    const dpr = Math.min(2, window.devicePixelRatio || 1);
    el.width = Math.round(w * dpr);
    el.height = Math.round(h * dpr);
    const radius = Math.min(w, h) / 2 - (gap ? 14 : 0);
    // Tiny rings need heavier sand to stay readable.
    const tiny = radius < 30;
    const size = tiny ? 0.8 : Math.min(1.2, 0.5 + radius / 350);
    const n = Math.round(((tiny ? 1 : 0.56) * radius * radius) / (size * size));
    const ring = ringFor(text, n);
    const cx = w / 2, cy = h / 2;
    // The loose sand lands in a heap under the gap.
    const middle = from !== undefined && to !== undefined ? cx + Math.sin((from + to) * Math.PI) * radius * 0.65 : cx;
    const spread = 34 + radius * 0.16;
    const loose = (j: number) => from !== undefined && to !== undefined && Math.abs(ring.at[j] + (noise(j + 6) - 0.5) * 0.022 - (from + to) / 2) < (to - from) / 2;
    const draw = (t: number) => {
      g.setTransform(dpr, 0, 0, dpr, 0, 0);
      g.clearRect(0, 0, w, h);
      g.fillStyle = ink ? INK : AI;
      for (let j = 0; j < n; j++) {
        let x = cx + ring.x[j] * radius, y = cy + ring.y[j] * radius;
        if (loose(j)) {
          const s = Math.max(0, t - ring.r[j] * 700) / 1000;
          const side = noise(j) + noise(j + 1) + noise(j + 2) - 1.5;
          const heapX = Math.min(w - 2, Math.max(1, middle + side * spread * 1.5));
          const heapY = h - 1 - noise(j + 3) ** 0.8 * (3 + 30 * Math.cos(Math.min(1.5, Math.abs(side) * 1.15)) ** 2);
          const down = Math.min(1, (900 * s * s) / Math.max(1, heapY - y));
          x += (heapX - x) * down * down;
          y += (heapY - y) * down;
        }
        const s = size * (0.65 + 0.7 * ring.r[j]);
        g.fillRect(x, y, s, s);
      }
    };
    if (from === undefined || stillPlease()) return draw(9999);
    draw(0);
    let frame = 0;
    const seen = new IntersectionObserver(([e]) => {
      if (!e.isIntersecting) return;
      seen.disconnect();
      const began = performance.now() + 450;
      const tick = (time: number) => {
        draw(Math.max(0, time - began));
        if (time - began < 1600) frame = requestAnimationFrame(tick);
      };
      frame = requestAnimationFrame(tick);
    }, { threshold: 0.7 });
    seen.observe(el);
    return () => {
      cancelAnimationFrame(frame);
      seen.disconnect();
    };
  }, [text, from, to, gap, ink]);
  return <canvas ref={canvas} aria-hidden="true" className={className} />;
}
