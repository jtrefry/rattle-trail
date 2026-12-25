// Copyright 2026 James Trefry
// SPDX-License-Identifier: MIT
//
// A map of a snake's skin: along it from the snout to the rattle, and around
// it from the belly by way of the back to the belly again. The colors and the
// markings are painted on this map, not on the corners of the body. So a snake
// has the same markings, and just as sharp, however few triangles it is made of.

import { BODY, clamp, painter } from "./paint.ts";
import type { Wash } from "./paint.ts";
import { lineOf } from "./scales.ts";
import type { Measures } from "./scales.ts";
import type { Places, Shape } from "./skin.ts";
import type { Traits } from "../client/snake-skin.ts";

/** Points along and around. The head gets more of them for its length, because its marks are small. */
export const WIDE = 1024, HIGH = 128, HEAD = 192;
/** How far from a marking's edge the map still tells apart, in meters of a snake 1.3 meters long. */
export const REACH = .012;

/** Each is the whole map, and then the same at half the size, again and again. */
export interface SkinMap {
  /** The skin, and in its last number how far away the edge of a marking is. */
  under: Uint8Array[];
  /** The color of the marking, and in its last number how much of the dot it covers. */
  over: Uint8Array[];
}

/** One surface laid out flat, with some numbers for each of its points. */
export interface Unrolled { wide: number; high: number; from: number; to: number; numbers: Float32Array[] }

/**
 * Lay the faces of a shape out flat, from `from` to `to` behind the head and
 * all the way round. Where one lies over another, the outer one counts. Each of
 * `read` gives one number of a corner. The first of them has to be how far out it is.
 */
export function unroll({ pos }: Pick<Shape, "pos">, faces: ArrayLike<number>, neck: number, line: (s: number) => number, { from, to, wide, high }: { from: number; to: number; wide: number; high: number }, read: ((corner: number) => number)[]): Unrolled {
  const numbers = read.map(() => new Float32Array(wide * high)), [out] = numbers, full = new Uint8Array(wide * high);
  const u = [0, 0, 0], v = [0, 0, 0], three = new Float64Array(3 * read.length);
  for (let i = 0; i < faces.length; i += 3) {
    let turned = 0;
    for (let k = 0; k < 3; k++) {
      const c = faces[i + k] * 3, s = neck - pos[c + 2];
      u[k] = (s - from) / (to - from) * wide - .5;
      v[k] = (Math.atan2(pos[c], pos[c + 1] - line(s)) / (2 * Math.PI) + .5) * high - .5;
      // Go on over the edge of the map, and not back over all of it.
      if (k) v[k] -= Math.round((v[k] - v[0]) / high) * high;
      turned = Math.max(turned, Math.abs(v[k] - v[0]));
    }
    // A face right across the tip of the snout has no place of its own.
    if (turned > high * .3) continue;
    const area = (u[1] - u[0]) * (v[2] - v[0]) - (u[2] - u[0]) * (v[1] - v[0]);
    if (Math.abs(area) < 1e-9) continue;
    for (let n = 0; n < read.length; n++) for (let k = 0; k < 3; k++) three[n * 3 + k] = read[n](faces[i + k]);
    const left = Math.max(0, Math.ceil(Math.min(...u))), right = Math.min(wide - 1, Math.floor(Math.max(...u))), low = Math.ceil(Math.min(...v)), top = Math.floor(Math.max(...v));
    for (let x = left; x <= right; x++) for (let y = low; y <= top; y++) {
      const b = ((x - u[0]) * (v[2] - v[0]) - (u[2] - u[0]) * (y - v[0])) / area, c = ((u[1] - u[0]) * (y - v[0]) - (x - u[0]) * (v[1] - v[0])) / area, a = 1 - b - c;
      if (a < -1e-4 || b < -1e-4 || c < -1e-4) continue;
      const cell = ((y % high) + high) % high * wide + x, far = a * three[0] + b * three[1] + c * three[2];
      if (full[cell] && out[cell] >= far) continue;
      full[cell] = 1;
      for (let n = 0; n < read.length; n++) numbers[n][cell] = a * three[n * 3] + b * three[n * 3 + 1] + c * three[n * 3 + 2];
    }
  }
  // What no face covers is as its neighbor is, first around and then along.
  for (let x = 0; x < wide; x++) {
    const has: number[] = [];
    for (let y = 0; y < high; y++) if (full[y * wide + x]) has.push(y);
    if (!has.length || has.length === high) continue;
    for (let y = 0; y < high; y++) if (!full[y * wide + x]) {
      let best = has[0], least = high;
      for (const other of has) { const far = Math.abs(other - y), gap = Math.min(far, high - far); if (gap < least) { least = gap; best = other; } }
      for (const list of numbers) list[y * wide + x] = list[best * wide + x];
    }
    full[x] = 2;
  }
  const whole = (x: number) => full[x] > 0;
  for (let x = 0; x < wide; x++) if (!whole(x)) {
    let near = -1;
    for (let gap = 1; gap < wide && near < 0; gap++) near = x - gap >= 0 && whole(x - gap) ? x - gap : x + gap < wide && whole(x + gap) ? x + gap : -1;
    if (near >= 0) for (const list of numbers) for (let y = 0; y < high; y++) list[y * wide + x] = list[y * wide + near];
  }
  return { wide, high, from, to, numbers };
}

/** From a linear color to the number for it that a picture holds. */
const LIGHT = Uint8Array.from({ length: 4096 }, (_, i) => { const c = i / 4095; return Math.round(255 * (c <= .0031308 ? c * 12.92 : 1.055 * c ** (1 / 2.4) - .055)); });

const edge = (away: number) => Math.round((clamp(away / REACH, -1, 1) + 1) * 127.5);

/** How much of a dot of the map a marking covers. From afar many dots become one, and the mean of this is still true, while the mean of a distance is not. */
const cover = (away: number) => Math.round(255 * clamp(.5 - away * (WIDE - HEAD) / BODY, 0, 1));

/** Paint this snake's map. `skin` are the faces of its head outside of the mouth. */
export function paintMap(shape: Shape, { neck, long, nose, real }: Places, skin: ArrayLike<number>, measures: Measures, look: Traits, finish?: Wash): SkinMap {
  const under = new Uint8Array(4 * WIDE * HIGH), over = new Uint8Array(4 * WIDE * HIGH), { pos, nrm } = shape, grow = BODY / real, line = lineOf(measures);
  // Half the width of the body along its length: its middle is .64 of that high.
  const half = halves(measures).map(wide => wide * grow), high = nose / .56 * grow;
  const { body, head } = painter(look, finish, { long: long * grow, high, wide: high * 1.9, half: s => half[clamp(Math.round(s / BODY * RINGS), 0, RINGS)] });
  const at = (corner: number, k: number) => pos[corner * 3 + k], dark = (part: number) => LIGHT[Math.round(clamp(part, 0, 1) * 4095)];
  const face = unroll(shape, skin, neck, line, { from: -long, to: 0, wide: HEAD, high: HIGH }, [c => Math.hypot(at(c, 0), at(c, 1) - line(neck - at(c, 2))), c => at(c, 0), c => at(c, 1), c => nrm[c * 3 + 1]]);
  const [, across, up, facing] = face.numbers;
  for (let y = 0; y < HIGH; y++) for (let x = 0; x < HEAD; x++) {
    const i = y * HEAD + x, o = 4 * (y * WIDE + x), { base, mark, away } = head(across[i] * grow, up[i] * grow, (1 - (x + .5) / HEAD) * long * grow, facing[i] > .5);
    under[o] = dark(base.r); under[o + 1] = dark(base.g); under[o + 2] = dark(base.b); under[o + 3] = edge(away);
    over[o] = dark(mark.r); over[o + 1] = dark(mark.g); over[o + 2] = dark(mark.b); over[o + 3] = cover(away);
  }
  // The markings of the body are larger, so it is asked for every other row. The rows between lie between them.
  const rows = HIGH / 2, row = Float32Array.from({ length: 7 * rows });
  for (let x = HEAD; x < WIDE; x++) {
    for (let y = 0; y < rows; y++) {
      const { base, mark, away } = body((x + .5 - HEAD) / (WIDE - HEAD) * BODY, ((y + .5) / rows - .5) * 2 * Math.PI), o = 7 * y;
      row[o] = base.r; row[o + 1] = base.g; row[o + 2] = base.b; row[o + 3] = mark.r; row[o + 4] = mark.g; row[o + 5] = mark.b; row[o + 6] = clamp(away, -REACH, REACH);
    }
    for (let y = 0; y < HIGH; y++) {
      const mine = 7 * (y >> 1), next = 7 * (((y >> 1) + (y & 1 ? 1 : rows - 1)) % rows), o = 4 * (y * WIDE + x), mixed = (k: number) => .75 * row[mine + k] + .25 * row[next + k];
      for (let k = 0; k < 3; k++) { under[o + k] = dark(mixed(k)); over[o + k] = dark(mixed(3 + k)); }
      under[o + 3] = edge(mixed(6)); over[o + 3] = cover(mixed(6));
    }
  }
  return shrink(under, over);
}

/** From the number for a color in a picture back to the linear color. */
const DARK = Float32Array.from({ length: 256 }, (_, i) => { const c = i / 255; return c <= .04045 ? c / 12.92 : ((c + .055) / 1.055) ** 2.4; });

/**
 * The same map for further away. The graphics card could halve it by itself, but
 * it would mix in the skin that is hidden under the markings, and from afar
 * every snake would turn pale. So both pictures become what one sees of the two
 * together, from the size on at which a marking has no edge any more.
 */
function shrink(under: Uint8Array, over: Uint8Array): SkinMap {
  const made: SkinMap = { under: [under], over: [over] }, EACH = 11;
  let wide = WIDE, high = HIGH, from = new Float32Array(wide * high * EACH);
  for (let i = 0; i < wide * high; i++) {
    const o = 4 * i, at = EACH * i, share = over[o + 3] / 255;
    for (let k = 0; k < 3; k++) {
      const low = from[at + k] = DARK[under[o + k]], top = from[at + 3 + k] = DARK[over[o + k]];
      from[at + 6 + k] = low + (top - low) * share;
    }
    from[at + 9] = under[o + 3]; from[at + 10] = over[o + 3];
  }
  for (let level = 1; wide > 1 || high > 1; level++) {
    const right = wide > 1 ? EACH : 0, down = high > 1 ? wide * EACH : 0, w = Math.max(1, wide >> 1), h = Math.max(1, high >> 1);
    const to = new Float32Array(w * h * EACH), low = new Uint8Array(4 * w * h), top = new Uint8Array(4 * w * h);
    // Up to half the size, the edges are still drawn from the distance to them.
    const first = level > 1 ? 6 : 0, second = level > 1 ? 6 : 3;
    for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) {
      const a = (y * (down ? 2 : 1) * wide + x * (right ? 2 : 1)) * EACH, at = (y * w + x) * EACH, o = 4 * (y * w + x);
      for (let k = 0; k < EACH; k++) to[at + k] = (from[a + k] + from[a + right + k] + from[a + down + k] + from[a + right + down + k]) / 4;
      for (let k = 0; k < 3; k++) { low[o + k] = LIGHT[Math.round(to[at + first + k] * 4095)]; top[o + k] = LIGHT[Math.round(to[at + second + k] * 4095)]; }
      low[o + 3] = Math.round(to[at + 9]); top[o + 3] = Math.round(to[at + 10]);
    }
    made.under.push(low); made.over.push(top);
    from = to; wide = w; high = h;
  }
  return made;
}

const RINGS = 400;
/** Half the width of the body in even steps from the head to the rattle. */
function halves({ half, first, last }: Measures) {
  const all = Float32Array.from({ length: RINGS + 1 }, (_, i) => half[Math.round((i / RINGS * last - first) / (last - first) * (half.length - 1))]);
  // The jaw reaches back over the neck and is wider. The neck only narrows.
  for (let i = RINGS / 10; i >= 0; i--) all[i] = Math.min(all[i], all[i + 1]);
  return all;
}
