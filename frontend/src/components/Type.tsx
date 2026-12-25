"use client";

import { useLayoutEffect, useRef, useState } from "react";
import { crest, duneHeight } from "@/components/Sand";

// The wider the letters, the surer the voice. The AI always talks at full width.
// The player's own words are as wide as they are sure.

const NARROW = 50, WIDE = 150;
const setting = (wide: number, heavy: number) => `"wdth" ${wide.toFixed(1)}, "wght" ${heavy}`;

/** Measures text in the display type, off screen, at 100px. */
function ruler(near: HTMLElement) {
  const probe = document.createElement("span");
  probe.className = "type";
  probe.setAttribute("aria-hidden", "true");
  probe.style.cssText = "position:absolute;visibility:hidden;white-space:pre;font-size:100px;transition:none;left:0;top:0";
  near.append(probe);
  return {
    width: (text: string, wide: number, heavy: number) => {
      probe.style.fontVariationSettings = setting(wide, heavy);
      probe.textContent = text;
      return probe.getBoundingClientRect().width / 100;
    },
    done: () => probe.remove(),
  };
}

/** Runs now, again once the typeface has loaded, and whenever the box changes width. */
function whenSized(el: HTMLElement, run: () => void) {
  let last = 0, live = true;
  const go = (force: boolean) => {
    const w = el.clientWidth;
    if (!live || !w || (!force && Math.abs(w - last) < 1)) return;
    last = w;
    run();
  };
  go(true);
  const type = el.matches(".type") ? el : el.querySelector(".type") ?? el;
  document.fonts.load(`900 40px ${getComputedStyle(type).fontFamily}`).then(() => go(true), () => {});
  document.fonts.ready.then(() => go(true));
  const watch = new ResizeObserver(() => go(false));
  watch.observe(el);
  return () => {
    live = false;
    watch.disconnect();
  };
}

/** The width setting that gives a letter or a line the length we want. Lengths are measured at 50, 100 and 150. */
function solve([a, b, c]: number[], want: number) {
  const wide = want < b ? NARROW + ((want - a) / (b - a)) * 50 : 100 + ((want - b) / (c - b)) * 50;
  return Math.max(NARROW, Math.min(WIDE, wide));
}
const length = ([a, b, c]: number[], wide: number) => (wide < 100 ? a + ((b - a) * (wide - 50)) / 50 : b + ((c - b) * (wide - 100)) / 50);

/** One line that stretches toward the width of its box. `fill` is how far it reaches, from 0 to 1. */
export function Stretch({ text, on, fill = 1, className = "" }: { text: string; on: boolean; fill?: number; className?: string }) {
  const box = useRef<HTMLSpanElement>(null);
  const [wide, setWide] = useState(NARROW);
  useLayoutEffect(() => {
    const el = box.current;
    if (!el) return;
    return whenSized(el, () => {
      const r = ruler(el);
      const size = parseFloat(getComputedStyle(el).fontSize);
      const at = [NARROW, 100, WIDE].map((w) => r.width(text, w, 900));
      r.done();
      setWide(solve(at, (el.clientWidth * fill * 0.985) / size));
    });
  }, [text, fill]);
  return (
    <span ref={box} className={`type relative block w-full whitespace-nowrap ${className}`} style={{ fontVariationSettings: on ? setting(wide, 900) : setting(NARROW, 500) }}>
      {text}
    </span>
  );
}

type Line = { text: string; size: number };

/** Breaks a short sentence so that every line can fill the width at close to the size we want. */
function breakUp(text: string, el: HTMLElement, share: number, roof: number): Line[] {
  const w = el.clientWidth, ideal = Math.min(w * share, window.innerHeight * roof);
  const bits = text.split(" ").flatMap((word) => word.split(/(?<=-)/).map((t, i, all) => (i < all.length - 1 ? t : `${t} `)));
  const r = ruler(el);
  let best: Line[] = [], least = Infinity;
  for (let cut = 0; cut < 1 << (bits.length - 1); cut++) {
    const lines = [""];
    bits.forEach((b, i) => {
      if (i > 0 && cut & (1 << (i - 1))) lines.push("");
      lines[lines.length - 1] += b;
    });
    if (lines.length > 4) continue;
    const sized = lines.map((t) => ({ text: t, size: Math.min(ideal * 1.75, (w * 0.985) / r.width(t.trimEnd(), WIDE, 900)) }));
    const cost = sized.reduce((sum, l) => sum + Math.log(l.size / ideal) ** 2, 0) + lines.length * 0.03;
    if (cost < least) [best, least] = [sized, cost];
  }
  r.done();
  return best;
}

/**
 * A sentence that fills its box, line by line, as wide as the letters go. This is how the AI sounds.
 * `share` is how tall a line should be next to the width of the box, and `roof` caps it against the height of the window.
 */
export function Poster({ text, share = 0.155, roof = 0.14, grow = false, delay = 0, className = "" }: { text: string; share?: number; roof?: number; grow?: boolean; delay?: number; className?: string }) {
  const box = useRef<HTMLSpanElement>(null);
  const [lines, setLines] = useState<Line[]>([{ text, size: 0 }]);
  useLayoutEffect(() => {
    const el = box.current;
    if (el) return whenSized(el, () => setLines(breakUp(text, el, share, roof)));
  }, [text, share, roof]);
  return (
    <span ref={box} className={`relative block ${className}`}>
      {lines.map((l, i) => (
        <span
          key={i}
          className={`type block leading-[1.04] whitespace-pre ${grow ? "animate-widen" : ""}`}
          style={{ fontVariationSettings: setting(WIDE, 900), fontSize: l.size || undefined, animationDelay: `${delay + i * 90}ms` }}
        >
          {l.text}
        </span>
      ))}
    </span>
  );
}

const NAME = [..."NORTH STAR"];
const SPACE = 0.2, GAP = 0.022;
const nameWide = (i: number) => 56 + i * 10;
const nameHeavy = (i: number) => 420 + i * 53;

/** The name: letters that start thin and unsure and end wide and certain, standing in the sand. They lean toward a pointer. */
export function Wordmark({ up, dunes, size = "h-[33%] lg:h-[27%]" }: { up: boolean; dunes: number; size?: string }) {
  const field = useRef<HTMLDivElement>(null);
  const plot = useRef<HTMLDivElement>(null);
  useLayoutEffect(() => {
    const land = field.current, el = plot.current;
    if (!land || !el) return;
    const row = el.firstElementChild as HTMLElement;
    const letters = [...row.children] as HTMLElement[];
    let sizes: number[][] = [], full = 0;

    const place = (x: number | null) => {
      // Letters near the pointer widen, and the others make room, so the name always fills the same width.
      const spread = (push: number) => {
        let sum = 0, left = 0;
        const out = letters.map((_, i) => {
          if (NAME[i] === " ") {
            left += SPACE;
            sum += SPACE;
            return 0;
          }
          const plain = length(sizes[i], nameWide(i)) + GAP;
          const pull = x === null ? 0 : 75 * Math.exp(-((((left + plain / 2) / full - x) / 0.13) ** 2));
          left += plain;
          const wide = Math.max(NARROW, Math.min(WIDE, nameWide(i) + pull + push));
          sum += length(sizes[i], wide) + GAP;
          return wide;
        });
        return { sum, out };
      };
      let lo = -100, hi = 100;
      for (let k = 0; k < 14 && x !== null; k++) {
        const mid = (lo + hi) / 2;
        if (spread(mid).sum > full) hi = mid;
        else lo = mid;
      }
      spread(x === null ? 0 : lo).out.forEach((wide, i) => (letters[i].style.fontVariationSettings = setting(wide, nameHeavy(i))));
    };

    const stop = whenSized(el, () => {
      const r = ruler(el);
      sizes = NAME.map((c, i) => [NARROW, 100, WIDE].map((w) => (c === " " ? 0 : r.width(c, w, nameHeavy(i)))));
      r.done();
      full = sizes.reduce((sum, s, i) => sum + (NAME[i] === " " ? SPACE : length(s, nameWide(i)) + GAP), 0);
      const size = el.clientWidth / full;
      row.style.fontSize = `${size}px`;
      row.style.transform = `scaleY(${el.clientHeight / (size * 0.7)})`;
      place(null);
      // The front dune covers the feet of the letters.
      const w = land.clientWidth, h = land.clientHeight, tall = duneHeight(dunes, h);
      const edge = Array.from({ length: 41 }, (_, k) => `${(w * (40 - k)) / 40}px ${h - tall * (1 - crest(2, (40 - k) / 40))}px`);
      land.style.clipPath = `polygon(0 0, 100% 0, ${edge.join(", ")})`;
    });

    let frame = 0;
    const screen = land.parentElement!;
    const lean = (e: PointerEvent) => {
      cancelAnimationFrame(frame);
      frame = requestAnimationFrame(() => {
        const b = el.getBoundingClientRect();
        place((e.clientX - b.left) / b.width);
      });
    };
    const rest = () => {
      cancelAnimationFrame(frame);
      place(null);
    };
    screen.addEventListener("pointermove", lean);
    screen.addEventListener("pointerleave", rest);
    screen.addEventListener("pointercancel", rest);
    return () => {
      stop();
      cancelAnimationFrame(frame);
      screen.removeEventListener("pointermove", lean);
      screen.removeEventListener("pointerleave", rest);
      screen.removeEventListener("pointercancel", rest);
    };
  }, [dunes]);

  return (
    <div ref={field} aria-hidden="true" className="absolute inset-0">
      <div ref={plot} data-up={up} className={`wordmark absolute inset-x-5 bottom-3 sm:inset-x-9 lg:bottom-6 ${size}`}>
        <div className="type absolute bottom-0 left-0 flex origin-bottom-left whitespace-pre text-ink" style={{ lineHeight: 0.74 }}>
          {NAME.map((c, i) => (
            <span key={i} style={c === " " ? { width: `${SPACE}em` } : { marginRight: `${GAP}em` }}>{c}</span>
          ))}
        </div>
      </div>
    </div>
  );
}
