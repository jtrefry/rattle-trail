// Copyright 2026 James Trefry
// SPDX-License-Identifier: MIT
//
// The colors and markings of a snake, painted on the skin of the 3D model.
//
// Every marking is a signed distance in meters (negative inside), measured on
// the straight snake the model starts from: `s` runs from the back of the
// head to the rattle, and `u` is the angle around the body, 0 along the spine
// and pi under the belly. Every snake is measured as if it were 1.3 meters long,
// so a newborn has the same markings as the adult it becomes. The skin shader draws a clean edge where it is zero.

import * as THREE from "three";
import type { TrailAnimal, SkinnedPart } from "./animal.ts";
import type { Snake } from "./api.ts";
import { setScales } from "../snake-model/scales.ts";
import { paintEyes } from "./snake-eyes.ts";
import { FINISHES } from "./worlds/index.ts";
import { FANGS, mouthAt, TONGUE } from "../snake-model/mouth.ts";
import { APART, LEAN, ringCount, ringsOf } from "../snake-model/rattle.ts";

/** What a snake looks like. Every trait may be missing. */
export type Traits = Partial<Omit<Snake, "id">> & {
  /** How its world colors it, over its own markings. */
  finish?: string | null;
};

type Attribute = THREE.BufferAttribute;
type Roll = (k: number, use: number) => number;
type Put = (distance: number, color: THREE.Color) => void;
type Colors = ReturnType<typeof colorsOf>;

// Body, markings, and the thin edge around each marking.
export const PALETTES: Record<string, [number, number, number]> = {
  sand: [0xd9ab62, 0x7a3d1a, 0xfff0c8], rust: [0xc8481a, 0x35100a, 0xffc27a],
  olive: [0x8a9a35, 0x2a300f, 0xe6ea96], slate: [0x4f7db0, 0x141f3c, 0xcfe4fa],
  cream: [0xf0deb4, 0xb0561f, 0x5a2410], charcoal: [0x4b4d56, 0x08080b, 0xd8dce6],
  copper: [0xcf6f22, 0x4a160a, 0xffd792], moss: [0x5f9430, 0x16300f, 0xd2ee80],
  clay: [0xd0704c, 0x551512, 0xffd0ac], ash: [0xa9b0a8, 0x343a3a, 0xf6faf0],
  gold: [0xe8a81c, 0x5a2a06, 0xfff2a0], pine: [0x23704a, 0x06201a, 0xa6efbe],
  dusk: [0x7d55ae, 0x230f3c, 0xe8c6ff], bone: [0xe2d4b6, 0x5c3a2c, 0xfffaea],
  brick: [0xb02a26, 0x26080a, 0xffab90], kelp: [0x258478, 0x052828, 0xa8f0d6],
  smoke: [0x918476, 0x2a211c, 0xeaddcc], honey: [0xf0b03c, 0x96400a, 0xfff4c4],
  iron: [0x687a8c, 0x80301a, 0xe0eaf2], sage: [0x9cba80, 0x335638, 0xf2fbd4],
};
const BELLY: Record<string, number> = { cream: 0xf1dfbf, yellow: 0xeec04a, gray: 0xa4adb8, rose: 0xdf8f94 };
const IVORY = 0xf7f0e0, CLAY = 0xd97757, SKY = 0x4f9be0, OLIVE = 0x8fae3c, GOLD = 0xf0b428;
const linear = (hex: number) => new THREE.Color(hex);
const mix = (a: THREE.Color, b: THREE.Color, k: number) => a.clone().lerp(b, k);
const lightOf = ({ r, g, b }: THREE.Color) => .2126 * r + .7152 * g + .0722 * b;
const clamp = (x: number, lo: number, hi: number) => Math.min(hi, Math.max(lo, x));
const smooth = (a: number, b: number, x: number) => { const t = clamp((x - a) / (b - a), 0, 1); return t * t * (3 - 2 * t); };

/** 1 at birth, 0 when grown. */
export const youthOf = (look: Traits) => ({ newborn: 1, juvenile: .45 } as Record<string, number>)[look.stage!] || 0;

/** The colors one snake is painted with. */
export function colorsOf(look: Traits) {
  let [body, mark, edge] = (PALETTES[look.palette!] || PALETTES.sand!).map(linear) as [THREE.Color, THREE.Color, THREE.Color];
  const shift = ((Number(look.hue) || 0) - 4.5) / 4.5;
  for (const color of [body, mark, edge]) color.offsetHSL(shift * .022, 0, 0);
  body.offsetHSL(0, 0, shift * .025);
  if (look.contrast === "low") { mark = mix(mark, body, .3); edge = mix(edge, body, .6); }
  if (look.contrast === "medium") { mark = mix(mark, body, .1); edge = mix(edge, body, .25); }
  if (look.contrast === "sharp") { mark.multiplyScalar(.45); edge = mix(edge, linear(0xffffff), .35); }
  if (look.homage === "ivoryInk") [body, mark, edge] = [IVORY, 0x2f3d50, 0xaebccb].map(linear) as [THREE.Color, THREE.Color, THREE.Color];
  if (look.rare === "albino") [body, mark, edge] = [0xfff3ea, 0xf5a04a, 0xffffff].map(linear) as [THREE.Color, THREE.Color, THREE.Color];
  if (look.rare === "melanistic") [body, mark, edge] = [0x17171c, 0x020203, 0x4a4a62].map(linear) as [THREE.Color, THREE.Color, THREE.Color];
  if (look.rare === "ivoryGhost") [body, mark, edge] = [0xfbf6ea, 0xe6dac2, 0xffffff].map(linear) as [THREE.Color, THREE.Color, THREE.Color];
  // Young snakes are crisp and bright. The colors dull a little with age.
  const youth = youthOf(look);
  if (youth && look.rare !== "albino" && look.rare !== "melanistic" && look.rare !== "ivoryGhost") {
    mark = mix(mark, linear(0x000000), .35 * youth); edge = mix(edge, linear(0xffffff), .35 * youth); body.offsetHSL(0, .06 * youth, .035 * youth);
  }
  // At home in its own world it wears that over all of this, and its own colors still show.
  const finish = FINISHES[look.finish!];
  if (finish) {
    const [dark, light] = [linear(finish.dark), linear(finish.light)];
    [body, mark, edge] = [body, mark, edge].map(color => mix(color, mix(dark, light, Math.sqrt(color.r * .3 + color.g * .59 + color.b * .11)), finish.share)) as [THREE.Color, THREE.Color, THREE.Color];
  }
  let belly = linear(BELLY[look.belly!] || BELLY.cream!);
  if (look.rare === "melanistic") belly = linear(0x2a2a32);
  if (look.rare === "albino" || look.rare === "ivoryGhost") belly = mix(belly, linear(0xffffff), .7);
  return { body, mark, edge, belly, flank: mix(body, edge, .22), heart: mix(mark, body, .4),
    rattle: linear(({ goldenRattle: 0xf0980c, albino: 0xe8c898, ivoryGhost: 0xe6d2a8, melanistic: 0x4a3a2c } as Record<string, number>)[look.rare!] || (look.stage === "newborn" ? 0xc9a544 : 0xa98a5e)) };
}

/** The same number between 0 and 1 every time for a snake, place and use. */
function dice(seed: number): Roll {
  const start = (seed % 9973) * .7313;
  return (k, use) => { const x = Math.sin(k * 127.1 + use * 311.7 + start) * 43758.5453; return x - Math.floor(x); };
}

const oval = (x: number, y: number, a: number, b: number) => (Math.hypot(x / a, y / b) - 1) * Math.min(a, b);
const box = (x: number, y: number, a: number, b: number) => Math.max(Math.abs(x) - a, Math.abs(y) - b);

/** Distance to the body pattern. `v` is meters around the body from the spine. */
function patternAt(kind: string, s: number, u: number, hw: number, body: number, roll: Roll, wide: number) {
  const v = u * hw, count = ({ banded: 19, speckled: 26, hex: 22, chevron: 24, chain: 17, blotched: 20 } as Record<string, number>)[kind] || 22;
  const cell = body / count, at = s / cell, k = Math.floor(at);
  let best = 1;
  if (kind === "striped") {
    const wave = Math.sin(at * 2.1 + roll(1, 1) * 6) * .05 + Math.sin(at * 5.3 + roll(2, 1) * 6) * .03;
    const spine = Math.abs(u) - .26 * wide - wave, flank = Math.abs(Math.abs(u) - 1.12 - wave) - .17 * wide;
    return Math.min(spine, flank) * hw;
  }
  if (kind === "hex") {
    // A net of six sided scales: the marking is the net.
    const size = cell * .62, x = s / size, y = v / size;
    let near = 9, next = 9;
    for (let i = -1; i <= 1; i++) for (let j = -2; j <= 2; j++) {
      const row = Math.round(y / .866) + j, col = Math.round(x - (row & 1) * .5) + i + (row & 1) * .5;
      const far = Math.hypot(x - col - (roll(col * 2, row + 40) - .5) * .22, y - row * .866 - (roll(col * 2, row + 90) - .5) * .22);
      if (far < near) { next = near; near = far; } else if (far < next) next = far;
    }
    return ((next - near) / 2 - .12 * wide) * size;
  }
  if (kind === "speckled") {
    const step = cell * .5, col = Math.floor(s / step), row = Math.floor(v / step);
    for (let i = -1; i <= 1; i++) for (let j = -1; j <= 1; j++) {
      const c = col + i, r = row + j, size = step * (.14 + .32 * roll(c, r + 200)) * wide;
      if (roll(c, r + 300) < .2) continue;
      best = Math.min(best, Math.hypot(s - (c + .5 + (roll(c, r + 400) - .5) * .5) * step, v - (r + .5 + (roll(c, r + 500) - .5) * .5) * step) - size);
    }
    return best;
  }
  for (let i = k - 1; i <= k + 1; i++) {
    const long = cell * (.85 + .3 * roll(i, 3)) * wide, from = s - (i + .5 + (roll(i, 4) - .5) * .16) * cell, lean = (roll(i, 5) - .5) * .25 * hw;
    if (kind === "banded") {
      const ragged = Math.sin(u * 3 + roll(i, 6) * 6) * .07 * cell;
      best = Math.min(best, Math.abs(from + ragged) - long * (.27 - .05 * Math.abs(u)));
    } else if (kind === "chevron") {
      const arrow = Math.abs(from + cell * .3 - Math.abs(v - lean) * .62) - long * .17;
      best = Math.min(best, Math.max(arrow, (Math.abs(u) - 1.75) * hw));
    } else if (kind === "chain") {
      const link = Math.abs(oval(from, v - lean, long * .44, hw * .95)) - cell * .085;
      best = Math.min(best, link, box(from - cell * .5, v, cell * .16, hw * .16), oval(from - cell * .5, Math.abs(v) - hw * 1.55, cell * .17, hw * .24));
    } else if (kind === "blotched") {
      const turn = Math.atan2(v - lean, from), lobes = 1 + .16 * Math.sin(turn * 3 + roll(i, 7) * 6) + .1 * Math.sin(turn * 5 + roll(i, 8) * 6);
      best = Math.min(best, oval(from, v - lean, long * .36 * lobes, hw * (.72 + .3 * roll(i, 9)) * lobes));
      for (const side of [1, -1]) best = Math.min(best, oval(from - cell * .5, v * side - hw * (1.5 + .2 * roll(i, side + 11)), cell * (.14 + .12 * roll(i, side + 13)), hw * .27));
    } else {
      // Diamonds, tip to tip, with a spot between each pair on the flanks.
      const a = cell * .54 * (.9 + .2 * roll(i, 3)) * wide, b = hw * (.95 + .25 * roll(i, 9));
      best = Math.min(best, (Math.abs(from) / a + Math.abs(v - lean) / b - 1) * a * b / Math.hypot(a, b));
      for (const side of [1, -1]) best = Math.min(best, oval(from - cell * .5, v * side - hw * 1.6, cell * (.13 + .1 * roll(i, side + 11)), hw * .25));
    }
  }
  return best;
}

/** A star of `points` arms: `long` to the tips. */
function star(x: number, y: number, points: number, long: number, short: number) {
  const turn = Math.abs(((Math.atan2(y, x) / Math.PI * points / 2 + 50) % 1) - .5) * 2;
  return (Math.hypot(x, y) - long + (long - short) * Math.sqrt(1 - turn)) * .7;
}

/** The marks on the head. x, y and z are in head widths, heights and lengths. */
function headMarks(look: Traits, x: number, y: number, z: number, top: boolean, put: Put, colors: Colors, width: number) {
  const side = Math.abs(x), m = (d: number) => d * width;
  const edged = (d: number, color: THREE.Color) => { put(m(d) - .0026, colors.edge); put(m(d), color); };
  // The dark line every rattlesnake has behind its eye.
  const line = Math.abs(y - .7 - (z - .5) * .5) * .53 - .05, behind = Math.max(line, (z - .6) * 1.4, (.02 - z) * 1.4);
  if (side > .2 && look.headMark !== "mask") put(m(behind + .025), colors.mark);
  if (look.headMark === "mask" && side > .13) put(m(Math.max(Math.abs(y - .72 - (z - .5) * .3) * .53 - .1, (z - .93) * 1.4, (-.1 - z) * 1.4)), colors.mark);
  if (top && look.headMark === "stripe") edged(Math.max(side - .1, (z - .95) * 1.4), colors.mark);
  if (top && look.headMark === "blotch") edged(oval(x, (z - .3) * 1.4, .27, .34), colors.mark);
  if (top && look.headMark === "band") edged(Math.abs((z - .56) * 1.4) - .1, colors.mark);
  if (top) {
    const back = (z - .36) * 1.4;
    if (look.homage === "claySpark") edged(star(x, back, 8, .34, .1), linear(CLAY));
    if (look.homage === "skillStar") edged(star(x - .2, (z - .4) * 1.4, 4, .24, .06), linear(IVORY));
    if (look.rare === "crown" || look.rare === "clayCrown") {
      // A band across the back of the head, with three points towards the snout.
      const spike = .1 + .2 * (1 - Math.abs(((x / .22 + 50.5) % 1) - .5) * 2);
      edged(Math.max(side - .33, -back - .24, (back - spike) * .6), linear(look.rare === "crown" ? GOLD : CLAY));
    }
    if (look.rare === "proofSeal") {
      const from = Math.hypot(x, back);
      edged(Math.min(Math.abs(from - .25) - .05, star(x, back, 5, .16, .07)), linear(GOLD));
    }
  }
  if (look.homage === "skyPit" && side > .15) edged(Math.hypot((y - .45) * .53, (z - .775) * 1.4) - .1, linear(SKY));
}

/** The marks that sit on the neck and body, over the pattern. */
function bodyMarks(look: Traits, s: number, u: number, hw: number, body: number, roll: Roll, put: Put) {
  const v = u * hw, along = s / body, ivory = linear(IVORY), ring = (at: number, half: number) => (Math.abs(along - at) - half) * body;
  const edged = (d: number, color: THREE.Color) => { put(d - .0048, linear(0x120c0a)); put(d, color); };
  if (look.homage === "backslash") edged(Math.max(Math.abs(s - .13 * body - v * .8) * .78 - hw * .24, Math.abs(v) - hw * 1.9), ivory);
  if (look.homage === "hhhBands") for (const at of [.1, .14, .18]) edged(ring(at, .0085), ivory);
  if (look.homage === "contractPair") for (const at of [.06, .085, .86, .885]) edged(ring(at, .0062), ivory);
  if (look.homage === "proofLine") edged(Math.max(Math.abs(v) - hw * .12, (.02 - along) * body), ivory);
  if (look.homage === "openGoal" && Math.abs(u) < 2) {
    const x = s - .13 * body, gap = Math.max(Math.abs(v) - hw * .28, -x);
    edged(Math.max(Math.abs(Math.hypot(x, v) - hw * .95) - hw * .17, -gap), ivory);
  }
  if (look.homage === "x86Angle") {
    // A square cut step down each side.
    const step = body / 34, high = Math.floor(s / step) & 1 ? 1.05 : 1.5, turn = Math.abs(s / step - Math.round(s / step)) * step;
    const riser = Math.max(turn - .0022, (1.05 - Math.abs(u)) * hw, (Math.abs(u) - 1.5) * hw);
    put(Math.min(Math.abs(Math.abs(u) - high) * hw - .0022, riser), ivory);
  }
  if (look.homage === "antSpeck" || look.homage === "oliveScale") {
    const ant = look.homage === "antSpeck", step = body / 30, k = Math.floor(s / step), side = u < 0 ? 1 : 0;
    const x = s - (k + .5) * step, y = Math.abs(v) - hw * (.75 + .7 * roll(k, 60 + side));
    if (ant) { for (const at of [-1, 0, 1]) put(Math.hypot(x - at * .0052, y) - (at ? .0034 : .0024), ivory); }
    else edged(star(x, y, 2, step * .34, step * .13), linear(OLIVE));
  }
  if (look.rare === "slashMark") edged(Math.max(Math.abs(s - .2 * body - v * 1.6) * .53 - hw * .3, Math.abs(v) - hw * 1.8), linear(CLAY));
  if (look.rare === "oliveCrest") edged(Math.abs(v) - hw * (.2 + .16 * Math.abs(Math.sin(s / body * 90))), linear(OLIVE));
}

/** Paints every part of a new snake's skin, once. Each snake gets its own copy
 * of the paint, and of how its skin follows its bones. */
export function paintSnakeSkin(animal: TrailAnimal, look: Traits) {
  const parts: THREE.BufferGeometry[] = [], copies = new Map<Attribute, Attribute>();
  animal.object.traverse(child => { if ((child as THREE.Mesh).isMesh && (child as THREE.Mesh).geometry) parts.push((child as THREE.Mesh).geometry); });
  for (const geometry of parts) for (const name of ["aTint", "aPat", "aCoat", "aSurf", "iTint", "iPat", "iCoat", "iSurf",
    // These are changed at the corner of the mouth. Snakes of one shape share the originals.
    "skinIndex", "skinWeight", "iSkinIndex", "iSkinWeight"]) {
    const paint = geometry.getAttribute(name) as Attribute;
    if (!paint) continue;
    if (!copies.has(paint)) copies.set(paint, paint.clone());
    geometry.setAttribute(name, copies.get(paint)!);
  }
  const painted = new Set(), rig = animal.motion;
  for (const geometry of parts) {
    const paint = (name: string) => (geometry.getAttribute("a" + name) || geometry.getAttribute("i" + name)) as Attribute;
    const tint = paint("Tint"), pat = paint("Pat"), coat = paint("Coat"), surf = paint("Surf");
    if (!tint || !pat || !coat || painted.has(tint)) continue;
    painted.add(tint);
    const pos = (geometry.getAttribute("iPos") || geometry.getAttribute("position")) as Attribute;
    const nrm = (geometry.getAttribute("iNrm") || geometry.getAttribute("normal")) as Attribute;
    paintPart({ tint, pat, coat, surf, pos, nrm, bone: (geometry.getAttribute("skinIndex") || geometry.getAttribute("iSkinIndex")) as Attribute,
      weight: (geometry.getAttribute("skinWeight") || geometry.getAttribute("iSkinWeight")) as Attribute }, look, rig, animal.render.skeleton.bones.indexOf(rig.bJaw));
  }
  setRows(animal, look);
  paintEyes(animal, look);
  FINISHES[look.finish!]?.dress?.(animal);
}

/** Lays the rows of scales along this snake's own width. */
function setRows(animal: TrailAnimal, look: Traits) {
  let skin!: SkinnedPart;
  animal.object.traverse(child => { if ((child as SkinnedPart).isMesh && child.name === "base") skin = child as SkinnedPart; });
  const pos = skin.geometry.getAttribute("position"), tint = skin.geometry.getAttribute("aTint"), rig = animal.motion;
  const neck = rig.v0b.z, long = rig.noseB.z - neck, first = -long, half = new Float32Array(321), floor = new Float32Array(321).fill(Infinity), roof = new Float32Array(321);
  let end = Infinity;
  for (let i = 0; i < pos.count; i++) if (tint.getW(i) === 6) end = Math.min(end, pos.getZ(i));
  const last = neck - end, slot = (z: number) => Math.round((neck - z - first) / (last - first) * 320);
  for (let i = 0; i < pos.count; i++) if (tint.getW(i) === 6) {
    const at = slot(pos.getZ(i)), y = pos.getY(i);
    half[at] = Math.max(half[at], Math.abs(pos.getX(i))); floor[at] = Math.min(floor[at], y); roof[at] = Math.max(roof[at], y);
  }
  // Even out the steps, so the rows run smoothly.
  for (let i = 1; i < 321; i++) if (!half[i]) half[i] = half[i - 1];
  for (let turn = 0; turn < 4; turn++) for (let i = 1; i < 320; i++) half[i] = (half[i - 1] + 2 * half[i] + half[i + 1]) / 4;
  // The rows turn around a line low in the body. The tail stands taller than it
  // is wide, so there the line runs up to its middle.
  const middle = half.map(wide => .64 * wide);
  for (let i = 1; i < 321; i++) {
    if (roof[i] <= 0) { roof[i] = roof[i - 1]; floor[i] = floor[i - 1]; }
    const share = smooth(.86, .96, (first + i / 320 * (last - first)) / last);
    if (share > 0) middle[i] = middle[i] + ((floor[i] + roof[i]) / 2 - middle[i]) * share;
  }
  for (let turn = 0; turn < 4; turn++) for (let i = 1; i < 320; i++) middle[i] = (middle[i - 1] + 2 * middle[i] + middle[i + 1]) / 4;
  // The rattle is the horn behind the body. The fangs are horn too.
  let near = -Infinity, far = Infinity, low = Infinity, high = -Infinity;
  for (let i = 0; i < pos.count; i++) if (Math.round(tint.getW(i)) === 5 && neck - pos.getZ(i) > last / 2) {
    near = Math.max(near, pos.getZ(i)); far = Math.min(far, pos.getZ(i)); low = Math.min(low, pos.getY(i)); high = Math.max(high, pos.getY(i));
  }
  const { sizes, starts } = ringsOf(ringCount(look)), unit = (near - far) / starts.at(-1)!;
  setScales(skin.material, { light: lightOf(colorsOf(look).flank), fangs: [Math.max(0, FANGS.indexOf(look.fangs!)), rig.fangBaseB.z], neck, long, half, line: middle, first, last, rattle: { sizes, starts, near, unit, middle: (low + high) / 2,
    apart: look.rare === "splitRattle" ? [APART, LEAN] : [0, 0], gold: look.rare === "goldenRattle" } });
}

/** The attributes of one part of the skin. */
interface Skin {
  tint: Attribute;
  pat: Attribute;
  coat: Attribute;
  surf: Attribute;
  pos: Attribute;
  nrm: Attribute;
  bone: Attribute;
  weight: Attribute;
}

const RINGS = 400;
function paintPart({ tint, pat, coat, surf, pos, nrm, bone, weight }: Skin, look: Traits, rig: TrailAnimal["motion"], jawBone: number) {
  const youth = youthOf(look), colors = colorsOf(look), roll = dice(Math.max(1, Number(look.markSeed) || 1));
  const neck = rig.v0b.z;
  let end = Infinity;
  for (let i = 0; i < pos.count; i++) if (tint.getW(i) === 6) end = Math.min(end, pos.getZ(i));
  const real = neck - end, body = 1.3, grow = body / real, tail = body * .925;
  const long = (rig.noseB.z - neck) * grow, high = rig.noseB.y / .56 * grow, wide = high * 1.9;
  // Half the width of the body along its length: its middle is .64 of that high.
  const half = new Float32Array(RINGS + 1);
  for (let i = 0; i < pos.count; i++) {
    if (tint.getW(i) !== 6 || pos.getZ(i) > neck) continue;
    const at = Math.round((neck - pos.getZ(i)) / real * RINGS);
    half[at] = Math.max(half[at], Math.abs(pos.getX(i)) * grow);
  }
  for (let i = 1; i <= RINGS; i++) if (!half[i]) half[i] = half[i - 1];
  // The jaw reaches back over the neck and is wider. The neck only narrows.
  for (let i = RINGS / 10; i >= 0; i--) half[i] = Math.min(half[i], half[i + 1]);
  const spread = ({ low: .92, medium: 1, high: 1.06, sharp: 1.1 } as Record<string, number>)[look.contrast!] || 1;
  let distance!: number, paintColor!: THREE.Color, heart!: boolean;
  const put: Put = (d, color) => { if (d < .0014) { distance = d; paintColor = color; heart = false; } };

  for (let i = 0; i < tint.count; i++) {
    const material = Math.round(tint.getW(i)), x = pos.getX(i) * grow, y = pos.getY(i) * grow, s = (neck - pos.getZ(i)) * grow;
    if (material === 5 && s > body * .5) {
      tint.setXYZ(i, colors.rattle.r, colors.rattle.g, colors.rattle.b);
    }
    if (material === 4) {
      // The tongue: dark red in the mouth, black at the tips.
      const c = mix(linear(0x5a1210), linear(0x0d0709), smooth(.3, .66, -s / long));
      tint.setXYZ(i, c.r, c.g, c.b); surf.setX(i, .35);
    }
    if (material !== 6 && material !== 3) continue;
    tint.setW(i, 6);
    if (material === 3) surf.setXYZW(i, .3, .0016, 0, -.5);
    // How far inside the mouth this is, for the shader. Everywhere else it is skin.
    const below = bone.getX(i) === jawBone, mouth = s > .06 * long && !below ? -1
      : mouthAt(x / long, y / long, -s / long, nrm.getY(i) * (below ? 1 : -1), nrm.getZ(i), x * nrm.getX(i) < 0, youth, below);
    const hw = Math.max(.001, half[clamp(Math.round(s / body * RINGS), 0, RINGS)]);
    const u = Math.atan2(x, y - .64 * hw), jaw = bone.getX(i) === jawBone;
    const onHead = s < 0 || jaw, under = nrm.getY(i) < -.75 && y < .12 * hw;
    distance = 1; paintColor = colors.mark; heart = true;
    let base = mix(colors.body, colors.flank, smooth(.9, 2.1, Math.abs(u)));
    if (onHead) {
      const down = y / high, lip = smooth(.42, .28, down);
      base = mix(colors.body, colors.belly, jaw ? .9 : lip * .8);
      if (!jaw) headMarks(look, x / wide, down, -s / long, nrm.getY(i) > .5, put, colors, wide);
    } else {
      const belly = (under ? 1 : smooth(2.14, 2.42, Math.abs(u))) * smooth(tail, tail - .02, s);
      if (s < tail) distance = patternAt(look.pattern || "diamond", s, u, hw, body, roll, spread);
      else if (look.tailBand && look.tailBand !== "none") {
        base = colors.edge;
        const at = (s - tail) / (body - tail), rings = look.tailBand === "double" ? [.28, .72] : [.5];
        distance = Math.min(...rings.map(ring => (Math.abs(at - ring) - (rings.length > 1 ? .13 : .24)) * (body - tail)));
      }
      // The pattern starts behind the head and stops at the belly.
      // The tail's bands go all the way around.
      distance = Math.max(distance, .012 * body - s, s < tail ? (Math.abs(u) - (look.pattern === "banded" ? 2.4 : 2.15)) * hw : -1);
      base = mix(base, colors.edge, smooth(.0052, .0022, distance) * .9);
      base = mix(base, colors.belly, belly);
      // The last scales darken towards the rattle.
      base = mix(base, colors.rattle.clone().multiplyScalar(.16), smooth(.984, .999, s / body) * .85);
      if (belly < .5) bodyMarks(look, s, u, hw, body, roll, put);
    }
    if (onHead) {
      // Dark in the heat pit and the nostril.
      const hole = (h: number, l: number, r: number) => Math.hypot(y / long - h, -s / long - l) - r;
      const deep = Math.min(hole(.172, .775, .024), hole(.232, .9, .017));
      if (Math.abs(x) / long > .1 && deep < .006) { base = mix(linear(0x0c0809), base, smooth(-.006, .006, deep)); if (deep < 0) distance = 1; }
    }
    const inside = heart && !onHead ? mix(paintColor, colors.heart, smooth(-.004, -.012, distance)) : paintColor;
    tint.setXYZ(i, base.r, base.g, base.b);
    pat.setXYZW(i, inside.r, inside.g, inside.b, -mouth);
    // Small rough scales on the head, growing to body size along the neck.
    const rough = 1 - smooth(-.02 * body, .05 * body, s);
    if (under) surf.setZ(i, .75);
    surf.setW(i, jaw ? -2 : 0);
    if (!under && rough > 0) {
      const size = (.0011 + .0008 * smooth(.9, .3, -s / long)) / grow * (1.3 / 1.2);
      surf.setXYZ(i, surf.getX(i) * (1 - .45 * rough), surf.getY(i) + (size - surf.getY(i)) * rough, .75);
    }
    // The second channel holds the model's own face marks. These replace them.
    coat.setXY(i, distance / grow, 1);
  }
  if (weight) softCorner({ pos, bone, weight }, neck, long / grow, jawBone);
  tint.needsUpdate = pat.needsUpdate = coat.needsUpdate = surf.needsUpdate = true;
}

/** Ties the skin at the corner of the mouth to both jaws, so it stretches
 * between them when the mouth opens. */
function softCorner({ pos, bone, weight }: Pick<Skin, "pos" | "bone" | "weight">, neck: number, long: number, jawBone: number) {
  let headBone = -1;
  for (let i = 0; i < pos.count && headBone < 0; i++) if ((pos.getZ(i) - neck) / long > .8 && bone.getX(i) !== jawBone) headBone = bone.getX(i);
  for (let i = 0; i < pos.count; i++) {
    const along = (pos.getZ(i) - neck) / long, y = pos.getY(i) / long, below = bone.getX(i) === jawBone;
    if (along > .4 || along < -.3) continue;
    const share = .5 * smooth(.38, .04, along) * (below ? 1 : smooth(-.28, -.02, along) * smooth(.21, .10, y));
    if (share < .004) continue;
    let slot = 0;
    for (let k = 1; k < 4; k++) if (!slot && (!weight.getComponent(i, k) || bone.getComponent(i, k) === (below ? headBone : jawBone))) slot = k;
    if (!slot) continue;
    for (let k = 0; k < 4; k++) if (k !== slot) weight.setComponent(i, k, weight.getComponent(i, k) * (1 - share));
    weight.setComponent(i, slot, share);
    bone.setComponent(i, slot, below ? headBone : jawBone);
  }
  bone.needsUpdate = weight.needsUpdate = true;
}

/** Rests the tongue low in its sheath. As it slides out it rises, to pass
 * between the lips, and it dips only from there on. */
export function raiseTongue(animal: TrailAnimal) {
  const rig = animal.motion, high = rig.noseB.y / .56, long = rig.noseB.z - rig.v0b.z;
  rig.cfg.tongue.length = .74;
  // The part of the tongue that is between the lips once it is out.
  rig.tongueBaseB.z = rig.v0b.z + .97 * long - rig.cfg.tongue.length * rig.headLen;
  const root = rig.tongueForkB.y, rest = TONGUE.high * long - root, out = .15 * high;
  const { bindTongue, bindTip } = rig, solve = rig.solveTongue;
  rig.solveTongue = function (...now) {
    solve.apply(this, now);
    const lift = rest + (out - rest) * smooth(0, .10 * long, this.tongue.extD), raise = new THREE.Matrix4().makeTranslation(0, lift, 0);
    this.bindTongue = raise.clone().multiply(bindTongue);
    this.bindTip = raise.multiply(bindTip);
    this.tongueBaseB.y = this.tongueForkB.y = root + lift;
  };
}
