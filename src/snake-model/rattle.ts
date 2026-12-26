// Copyright 2026 James Trefry
// SPDX-License-Identifier: MIT
//
// The rattle: hollow rings of horn, each hooked loosely over the one before.
//
// A real rattle is taller than it is wide, with a groove down both flat
// sides. The ring next to the tail is the newest and largest. They get smaller
// towards the button, the small round one the snake was born with.

import type { SDFModel } from "animal:core/sdf/sdf.js";
import type { Traits } from "../client/snake-skin.ts";

const clamp = (x: number, lo: number, hi: number) => Math.min(hi, Math.max(lo, x));

/** How many rings a snake shows. A newborn has only its button. */
export const ringCount = (look: Traits) => look.stage === "newborn" ? 1 : clamp(Number(look.rattleCount) || 5, 3, 8);

// Average ring widths in millimeters from the button on, measured on western
// diamondbacks (Fitch and Pisani 1993).
const WIDTHS = [6.8, 8.2, 9.5, 11.1, 12.3, 13.7, 14.3, 15.0];

/** Where each ring starts and how large it is, in half heights of the first.
 * `starts` has one more number than there are rings: the end of the button. */
export function ringsOf(count: number) {
  const sizes: number[] = [], starts = [0];
  for (let i = 0; i < count; i++) {
    sizes.push(count === 1 ? .9 : WIDTHS[count - 1 - i] / WIDTHS[count - 1]);
    starts.push(starts[i] + sizes[i] * (count === 1 ? 2.1 : i === count - 1 ? 1.25 : .74));
  }
  return { sizes, starts };
}

// Two rattles on one tail lean apart by this much.
export const LEAN = .15, APART = .40;

/** How wide a ring is along its length, 1 at its widest: a steep rim towards
 * the tail, a dome, and a slope that goes in under the next ring. */
function swell(t: number, button: boolean) {
  if (button && t > .36) return Math.sqrt(Math.max(.0004, 1 - ((t - .36) / .64) ** 2.3));
  const x = t < .36 ? (.36 - t) / .36 : (t - .36) / .64;
  return 1 - .25 * x ** (t < .36 ? 5 : 2.5) - .022 * Math.exp(-(((t - .74) / .06) ** 2));
}

const sizeOf = (end: Vec, tail: number, count: number, split: boolean | undefined) => {
  const high = tail * (split ? 1.12 : 1.42);
  return { high, y0: Math.max(end[1], high + .0003), z0: end[2] - tail * .52, long: ringsOf(count).starts[count] * high };
};

/** Where the rattle begins, how high its middle is, and the unit of its rings: half the height of the first. */
export function rattleAt(end: Vec, tail: number, count: number, split: boolean | undefined) {
  const { high, y0, z0 } = sizeOf(end, tail, count, split);
  return { near: z0, middle: y0, unit: high };
}

/** The space the rattle takes up. */
export function rattleBox(end: Vec, tail: number, count: number, split: boolean | undefined) {
  const { high, y0, z0, long } = sizeOf(end, tail, count, split), wide = high * .8 + (split ? high * APART + LEAN * long : 0);
  return { bmin: [-wide, y0 - high * 1.15, z0 - long - high * .2], bmax: [wide, y0 + high * 1.15, z0 + high * .2] };
}

/** The distance to a rattle, in half heights of its first ring. `s` runs from where the rattle
 * begins to its button, and `x` and `y` are measured from its middle line. `side` is 1 or -1 for
 * one of two rattles, which hang differently. */
function measure(count: number, side: number) {
  const { sizes, starts } = ringsOf(count);
  const ring = (i: number, x: number, y: number, s: number) => {
    const from = starts[i], size = sizes[i], len = starts[i + 1] - from, button = i === count - 1;
    // Every ring sits a little crooked, as they hang loose.
    const a = Math.sin(i * 12.9 + 1.7 + side), b = Math.sin(i * 7.3 + .6 + side), mid = s - from - len / 2;
    const px = x - .035 * a * size - .05 * b * mid, py = y - .03 * b * size - .055 * a * mid;
    const t = (s - from) / len, wide = size * swell(clamp(t, 0, 1), button);
    // Two lobes, one over the other. The groove is where they meet.
    const lobe = (up: number) => {
      const qx = px / (.64 * wide), qy = (py - up * .37 * wide) / (.63 * wide), k0 = Math.hypot(qx, qy);
      return k0 * (k0 - 1) / Math.max(1e-6, Math.hypot(qx / (.64 * wide), qy / (.63 * wide)));
    };
    const p = lobe(1), q = lobe(-1), k = .10 * size, h = Math.max(k - Math.abs(p - q), 0) / k;
    return Math.max(Math.min(p, q) - h * h * k * .25, Math.max(from - s, s - starts[i + 1]));
  };
  return (x: number, y: number, s: number) => {
    let d = 1e9;
    for (let i = 0; i < count; i++) if (s > starts[i] - .8 && s < starts[i + 1] + .8) d = Math.min(d, ring(i, x, y, s));
    if (d === 1e9) d = Math.max(-s, s - starts[count], Math.hypot(x, y) - 1);
    // A core that joins the rings.
    if (count > 1) d = Math.min(d, Math.max(Math.hypot(x / .40, y / .62) - sizes[count - 1], -s, s - starts[count - 1] - .2) * .40);
    return d;
  };
}

/** How far the horn reaches from the middle of the rattle at `s`, when looking around it by `turn`, 0 at the top. */
export function reachOf(count: number, side: number) {
  const far = measure(count, side), { sizes, starts } = ringsOf(count);
  return (s: number, turn: number) => {
    // Just inside of a ring's end, where the next one has not begun.
    const at = clamp(s, .01, starts[count] - .01), i = Math.max(0, starts.findLastIndex(start => start <= at));
    let inside = 0, outside = sizes[Math.min(i, count - 1)] * 1.3;
    for (let step = 0; step < 14; step++) {
      const middle = (inside + outside) / 2;
      if (far(Math.sin(turn) * middle, Math.cos(turn) * middle, at) < 0) inside = middle; else outside = middle;
    }
    return inside;
  };
}

/** Adds the rattle behind `end`, the end of the tail, whose half width is `tail`. */
export function sculptRattle(model: SDFModel, bone: string, end: Vec, tail: number, count: number, split: boolean | undefined) {
  const { high, y0, z0, long } = sizeOf(end, tail, count, split);
  const rattle = (side: number) => {
    const shape = model.ell({ bone, part: "rattle", group: "rattle", tag: "rattle", c: [0, y0, z0 - long / 2], r: [long, long, long], k: 0 }), far = measure(count, side);
    shape.measure = (px, py, pz) => {
      const s = (z0 - pz) / high;
      return far(px / high - side * (APART + LEAN * Math.max(0, s)), (py - y0) / high, s) * high * .72;
    };
  };
  if (split) { rattle(1); rattle(-1); } else rattle(0);
  // The tail takes the shape of the first ring, and its last scales lap over it.
  const from = end[2] + tail * 5.5, to = z0 - high * .20, long_ = from - to;
  const sleeve = model.ell({ bone, tag: "tailtip", c: [0, y0, (from + to) / 2], r: [high * 2, high * 2, long_], k: tail * .3 });
  sleeve.measure = (x, y, z) => {
    const t = clamp((from - z) / long_, 0, 1), ease = t * t * (3 - 2 * t), lip = Math.max(0, t - .93) / .07;
    // From the round of the body to two lobes high and narrow, then in over the ring.
    const wide = (tail * (1.04 + (split ? .62 : -.02) * ease)) * (1 - .10 * lip * lip), tall = (tail + (high * 1.03 - tail) * ease) * (1 - .06 * lip * lip);
    const mid = end[1] + (y0 - end[1]) * ease, qx = x / wide, qy = (y - mid) / tall, k0 = Math.hypot(qx, qy);
    const side = k0 * (k0 - 1) / Math.max(1e-6, Math.hypot(qx / wide, qy / tall));
    return Math.max(side, z - from, to - z) * .8;
  };
}
