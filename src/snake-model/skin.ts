// Copyright 2026 James Trefry
// SPDX-License-Identifier: MIT
//
// What the corners of a new snake have to know: which kind of skin each one is
// on, whether it is inside the mouth, and which bones move it. The colors of
// the skin are not here. They are on the map that `map.ts` draws.

import { colorsOf, lightOf, linear, mix, smooth, youthOf } from "./paint.ts";
import type { Wash } from "./paint.ts";
import { FANGS, mouthAt } from "./mouth.ts";
import { APART, LEAN, ringCount, ringsOf } from "./rattle.ts";
import type { Measures } from "./scales.ts";
import type { Traits } from "../client/snake-skin.ts";

/** Where an eye sits, and the way it looks. */
export interface EyeSeat { bone?: string; c: number[]; x: number[]; y: number[]; z: number[]; scale: number; spec: { r: number } }

/** A built snake, as Procedural Animals hands it over: lists with a few numbers for each corner. */
export interface Shape {
  nV: number;
  pos: Float32Array;
  nrm: Float32Array;
  comb: Float32Array;
  tint: Float32Array;
  coat: Float32Array;
  pat: Float32Array;
  surf: Float32Array;
  skinIndex: Uint16Array;
  skinWeight: Float32Array;
  index: Uint32Array;
  joints: Record<string, Vec>;
  bones: { name: string }[];
  eyes: EyeSeat[];
  params: { size?: number; light?: boolean; rattleAt?: { near: number; middle: number; unit: number } } & Record<string, unknown>;
  stats: Record<string, unknown>;
}

/** The materials that the skin shader knows, by the number in the tint. */
export const MAT = { mouth: 3, tongue: 4, horn: 5, skin: 6 } as const;
/** What the second number of the coat says: colored by itself, colored by the map, or a painted eye. */
export const LOOK = { plain: 1, map: 2, eye: 3 } as const;

/** Where a snake's parts are, in its own meters. */
export function places({ joints, bones, pos, tint, nV }: Shape) {
  const neck = joints.v0[2], nose = joints.nose, bone = (name: string) => bones.findIndex(one => one.name === name);
  let end = Infinity;
  for (let i = 0; i < nV; i++) if (Math.round(tint[i * 4 + 3]) === MAT.skin) end = Math.min(end, pos[i * 3 + 2]);
  return { neck, long: nose[2] - neck, nose: nose[1], end, real: neck - end, head: bone("head"), jaw: bone("jaw"), first: bone("spine0"),
    last: bones.findLastIndex(one => /^spine\d+$/.test(one.name)) };
}
export type Places = ReturnType<typeof places>;

/** Tells every corner what it is. */
export function sort(shape: Shape, at: Places, look: Traits, finish?: Wash) {
  const { pos, nrm, tint, coat, pat, surf, skinIndex, nV } = shape, { neck, long, jaw, real } = at;
  const youth = youthOf(look), colors = colorsOf(look, finish), chin = mix(colors.body, colors.belly, .9);
  for (let i = 0; i < nV; i++) {
    const kind = Math.round(tint[i * 4 + 3]), x = pos[i * 3], y = pos[i * 3 + 1], s = neck - pos[i * 3 + 2], up = nrm[i * 3 + 1];
    const paint = ({ r, g, b }: { r: number; g: number; b: number }) => { tint[i * 4] = r; tint[i * 4 + 1] = g; tint[i * 4 + 2] = b; };
    coat[i * 4] = 1; coat[i * 4 + 1] = LOOK.plain; coat[i * 4 + 2] = 0;
    if (kind === MAT.horn && s > real * .5) paint(colors.rattle);
    if (kind === MAT.tongue) {
      // Dark red in the mouth, black at the tips.
      paint(mix(linear(0x5a1210), linear(0x0d0709), smooth(.3, .66, -s / long)));
      surf[i * 4] = .35;
    }
    if (kind !== MAT.skin && kind !== MAT.mouth) continue;
    const below = skinIndex[i * 4] === jaw, gloss = kind === MAT.mouth ? .3 : surf[i * 4];
    // How far inside the mouth this is, for the shader. Everywhere else it is skin.
    const mouth = s > .06 * long && !below ? -1
      : mouthAt(x / long, y / long, -s / long, up * (below ? 1 : -1), nrm[i * 3 + 2], x * nrm[i * 3] < 0, youth, below);
    tint[i * 4 + 3] = MAT.skin;
    paint(chin);
    pat[i * 4 + 3] = -mouth;
    surf[i * 4 + 3] = below ? -2 : 0;
    // Small rough scales on the head shine less than those of the body.
    surf[i * 4] = gloss * (1 - .45 * (up < -.75 ? 0 : 1 - smooth(-.02 * real, .05 * real, s)));
    if (below) continue;
    coat[i * 4 + 1] = LOOK.map;
    // The map goes around the snake as it was built, also when its ribs spread later.
    coat[i * 4 + 2] = x;
  }
  hang(shape, at);
  softCorner(shape, at);
}

/** Lets the back of the lower jaw follow the neck as much as the skin beside it does. Without this
 * a raised head, which looks ahead from a neck that stands upright, would have a hole behind its jaw. */
function hang({ pos, tint, skinIndex, skinWeight, nV }: Shape, { neck, long, jaw, head, first }: Places) {
  const PLACES = 12, REACH = .4, follow = new Float64Array(PLACES + 1), all = new Float64Array(PLACES + 1);
  const at = (i: number) => (pos[i * 3 + 2] - neck) / long / REACH * PLACES;
  for (let i = 0; i < nV; i++) {
    const place = Math.round(at(i));
    if (place < 0 || place > PLACES || pos[i * 3 + 1] > .21 * long || Math.round(tint[i * 4 + 3]) !== MAT.skin) continue;
    for (let k = 0; k < 4; k++) {
      const bone = skinIndex[i * 4 + k], weight = skinWeight[i * 4 + k];
      if (bone === first) follow[place] += weight;
      if (bone === first || bone === head) all[place] += weight;
    }
  }
  // Where no skin is, it is as it was a little farther back. Behind the head is only neck.
  let last = 1;
  const share = follow.map((sum, k) => last = all[k] ? sum / all[k] : last);
  for (let i = 0; i < nV; i++) {
    if (skinIndex[i * 4] !== jaw || at(i) >= PLACES) continue;
    const from = Math.max(0, at(i)), place = Math.floor(from);
    skinWeight[i * 4 + 1] = share[place] + (share[place + 1] - share[place]) * (from - place);
    skinWeight[i * 4] = 1 - skinWeight[i * 4 + 1];
    skinIndex[i * 4 + 1] = first;
  }
}

/** Ties the skin at the corner of the mouth to both jaws, so it stretches
 * between them when the mouth opens. */
function softCorner({ pos, skinIndex, skinWeight, nV }: Shape, { neck, long, jaw, head }: Places) {
  for (let i = 0; i < nV; i++) {
    const along = (pos[i * 3 + 2] - neck) / long, y = pos[i * 3 + 1] / long, below = skinIndex[i * 4] === jaw;
    if (along > .4 || along < -.3) continue;
    const share = .5 * smooth(.38, .04, along) * (below ? 1 : smooth(-.28, -.02, along) * smooth(.21, .10, y));
    if (share < .004) continue;
    let slot = 0;
    for (let k = 1; k < 4; k++) if (!slot && (!skinWeight[i * 4 + k] || skinIndex[i * 4 + k] === (below ? head : jaw))) slot = k;
    if (!slot) continue;
    for (let k = 0; k < 4; k++) if (k !== slot) skinWeight[i * 4 + k] *= 1 - share;
    skinWeight[i * 4 + slot] = share;
    skinIndex[i * 4 + slot] = below ? head : jaw;
  }
}

const STEPS = 320;
/** Measures a snake for its rows of scales, which follow its own width, and for its rattle. */
export function measure({ pos, tint, nV, joints, params }: Shape, { neck, long, real }: Places, look: Traits, finish?: Wash): Measures {
  const first = -long, last = real, half = new Float32Array(STEPS + 1), floor = new Float32Array(STEPS + 1).fill(Infinity), roof = new Float32Array(STEPS + 1);
  let near = -Infinity, far = Infinity, low = Infinity, high = -Infinity;
  for (let i = 0; i < nV; i++) {
    const kind = Math.round(tint[i * 4 + 3]), y = pos[i * 3 + 1], z = pos[i * 3 + 2];
    if (kind === MAT.skin) {
      const at = Math.round((neck - z - first) / (last - first) * STEPS);
      half[at] = Math.max(half[at], Math.abs(pos[i * 3])); floor[at] = Math.min(floor[at], y); roof[at] = Math.max(roof[at], y);
    } else if (kind === MAT.horn && neck - z > last / 2) {
      // The rattle is the horn behind the body. The fangs are horn too.
      near = Math.max(near, z); far = Math.min(far, z); low = Math.min(low, y); high = Math.max(high, y);
    }
  }
  // A light body has too few corners for one on each side at every step.
  const reach = params.light ? 3 : 1, widest = half.map((_, i) => Math.max(...half.subarray(Math.max(0, i - reach), i + reach + 1)));
  half.set(widest);
  // Even out the steps, so the rows run smoothly.
  for (let i = 1; i <= STEPS; i++) if (!half[i]) half[i] = half[i - 1];
  for (let turn = 0; turn < 4; turn++) for (let i = 1; i < STEPS; i++) half[i] = (half[i - 1] + 2 * half[i] + half[i + 1]) / 4;
  // The rows turn around a line low in the body. The tail stands taller than it
  // is wide, so there the line runs up to its middle.
  const line = half.map(wide => .64 * wide);
  for (let i = 1; i <= STEPS; i++) {
    if (roof[i] <= 0) { roof[i] = roof[i - 1]; floor[i] = floor[i - 1]; }
    const share = smooth(.86, .96, (first + i / STEPS * (last - first)) / last);
    if (share > 0) line[i] += ((floor[i] + roof[i]) / 2 - line[i]) * share;
  }
  for (let turn = 0; turn < 4; turn++) for (let i = 1; i < STEPS; i++) line[i] = (line[i - 1] + 2 * line[i] + line[i + 1]) / 4;
  const { sizes, starts } = ringsOf(ringCount(look)), grown = params.size || 1, told = params.rattleAt;
  // Our own model says where its rattle is. A light snake has no horn there to measure.
  const horn = told ? { near: told.near * grown, middle: told.middle * grown, unit: told.unit * grown } : { near, middle: (low + high) / 2, unit: (near - far) / starts[starts.length - 1] };
  return { light: lightOf(colorsOf(look, finish).flank), fangs: [Math.max(0, FANGS.indexOf(look.fangs!)), joints.fangBase[2]], neck, long, half, line, first, last,
    rattle: { sizes, starts, ...horn, apart: look.rare === "splitRattle" ? [APART, LEAN] : [0, 0], gold: look.rare === "goldenRattle" } };
}
