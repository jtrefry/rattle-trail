// Copyright 2026 James Trefry
// SPDX-License-Identifier: MIT
//
// One snake in several versions, from every scale to a few hundred triangles.
//
// All versions are in one list of corners and one list of faces, one after the
// other, and move with the same bones. So nothing about how a snake moves has
// to know which of them is drawn. The body and the rattle of a light version
// are made of rings, which lie where a snake bends. The head keeps the corners
// of the whole one that matter most (`simplify.ts`). The colors come from the
// map (`map.ts`), so every version has the same markings.

import { colorsOf, irisesOf, linear, smooth } from "./paint.ts";
import type { Wash } from "./paint.ts";
import { paintMap, unroll } from "./map.ts";
import type { SkinMap } from "./map.ts";
import { reachOf } from "./rattle.ts";
import { lineOf } from "./scales.ts";
import type { Measures } from "./scales.ts";
import { simplify } from "./simplify.ts";
import { LOOK, MAT, measure, places, sort } from "./skin.ts";
import type { EyeSeat, Shape } from "./skin.ts";
import type { Traits } from "../client/snake-skin.ts";

/**
 * How many triangles each version has for each part. `shade` is what throws
 * the shadow, and `wisp` does that from far away. `rows` are the places on
 * each ring of the rattle that count, where 0 is its rim towards the tail.
 */
const PLANS = {
  near: { rings: 116, sides: 13, head: 920, jaw: 380, tongue: 36, fork: 34, fangs: 130, rows: [.03, .36, .9], around: 10, eye: 0 },
  usual: { rings: 40, sides: 7, head: 168, jaw: 56, tongue: 10, fork: 8, fangs: 20, rows: [.36, .97], around: 5, eye: 6 },
  far: { rings: 19, sides: 5, head: 48, jaw: 18, tongue: 6, fork: 0, fangs: 8, rows: [.4], around: 4, eye: 4 },
  shade: { rings: 24, sides: 5, head: 40, jaw: 14, tongue: 0, fork: 0, fangs: 0, rows: [.4], around: 4, eye: 0 },
  wisp: { rings: 14, sides: 4, head: 20, jaw: 10, tongue: 0, fork: 0, fangs: 0, rows: [.4], around: 3, eye: 0 },
} as const;
type Plan = typeof PLANS[keyof typeof PLANS];
/** A shadow is thrown from just under the skin, or it would fall on the skin itself. */
const UNDER = .93;
/** Around the body from the spine to where the flat belly begins. */
const FLAT = 2.265;

/** Every version, and the whole snake as it was built, which a phone never has. */
export type Version = keyof typeof PLANS | "whole";
/** Where a version is in the list of faces: from which number, and how many. */
export type Versions = Partial<Record<Version, [from: number, many: number]>>;

/** A snake that is ready to be drawn. */
export type Drawable = Shape & { versions: Versions; map: SkinMap; measures: Measures };

/** A list of corners that grows. */
function corners() {
  const lists = { pos: [] as number[], nrm: [] as number[], comb: [] as number[], tint: [] as number[], coat: [] as number[], pat: [] as number[], surf: [] as number[], skinIndex: [] as number[], skinWeight: [] as number[] };
  return { lists, get many() { return lists.pos.length / 3; }, add(at: { pos: number[]; nrm: number[]; tint: number[]; coat: number[]; pat?: number[]; gloss: number; bones: number[]; weights: number[] }) {
    const [x, y, z] = at.nrm, long = Math.hypot(x * z, y * z, 1 - z * z) || 1;
    lists.pos.push(...at.pos); lists.nrm.push(...at.nrm);
    // Scales lie towards the tail.
    lists.comb.push(x * z / long, y * z / long, (z * z - 1) / long);
    lists.tint.push(...at.tint); lists.coat.push(...at.coat); lists.pat.push(...(at.pat ?? [0, 0, 0, 1])); lists.surf.push(at.gloss, .003, .75, 0);
    lists.skinIndex.push(...at.bones); lists.skinWeight.push(...at.weights);
    return lists.pos.length / 3 - 1;
  } };
}

/** Which faces belong to which part. The parts of a body lie one inside another, but none is joined to the next. */
function partsOf({ index, tint, pos, skinIndex, nV }: Shape, jaw: number, neck: number, real: number) {
  const up = Int32Array.from({ length: nV }, (_, i) => i), lowest = new Float32Array(nV).fill(Infinity);
  const root = (i: number) => { while (up[i] !== i) i = up[i] = up[up[i]]; return i; };
  for (let i = 0; i < index.length; i += 3) for (let k = 1; k < 3; k++) up[root(index[i + k])] = root(index[i]);
  for (let i = 0; i < nV; i++) { const one = root(i); lowest[one] = Math.min(lowest[one], pos[i * 3 + 2]); }
  const parts = { body: [] as number[], head: [] as number[], jaw: [] as number[], tongue: [] as number[], fork: [] as number[], fangs: [] as number[], rattle: [] as number[] };
  // The tongue is a ribbon with a fork before it. The ribbon is what begins furthest back.
  let ribbon = -1;
  for (let i = 0; i < nV; i++) { const one = root(i); if (Math.round(tint[i * 4 + 3]) === MAT.tongue && (ribbon < 0 || lowest[one] < lowest[ribbon])) ribbon = one; }
  for (let i = 0; i < index.length; i += 3) {
    const c = index[i], kind = Math.round(tint[c * 4 + 3]), behind = (neck - lowest[root(c)]) / real;
    const part = kind === MAT.tongue ? root(c) === ribbon ? parts.tongue : parts.fork : kind === MAT.horn ? behind > .5 ? parts.rattle : parts.fangs : skinIndex[c * 4] === jaw ? parts.jaw : behind > .5 ? parts.body : parts.head;
    part.push(c, index[i + 1], index[i + 2]);
  }
  return parts;
}

/** Turn a snake that was just built into one that can be drawn from near and from far. `whole` keeps every triangle of it as well. */
export function lighten(shape: Shape, look: Traits, finish: Wash | undefined, whole: boolean): Drawable {
  const at = places(shape), { neck, real, jaw, last } = at;
  sort(shape, at, look, finish);
  const measures = measure(shape, at, look, finish), line = lineOf(measures), parts = partsOf(shape, jaw, neck, real), { pos, nrm, coat, pat, surf } = shape;
  // Only the outside of the head is on the map.
  const outside: number[] = [];
  const inside = (c: number) => pat[c * 4 + 3] < 0;
  for (let i = 0; i < parts.head.length; i += 3) { const [a, b, c] = [parts.head[i], parts.head[i + 1], parts.head[i + 2]]; if (!inside(a) && !inside(b) && !inside(c)) outside.push(a, b, c); }
  const map = paintMap(shape, at, outside, measures, look, finish);

  // ---- The body: how far its skin is from its middle, all the way round and all along it
  const begins = parts.body.reduce((least, c) => Math.min(least, neck - pos[c * 3 + 2]), Infinity), body = unroll(shape, parts.body, neck, line, { from: begins, to: real, wide: 400, high: 64 }, [
    c => Math.hypot(pos[c * 3], pos[c * 3 + 1] - line(neck - pos[c * 3 + 2])), c => nrm[c * 3], c => nrm[c * 3 + 1], c => nrm[c * 3 + 2], c => surf[c * 4], c => coat[c * 4 + 3]]);
  const bones = bonesAlong(shape, parts.body, neck, begins, real);
  const made = corners(), faces: Record<Exclude<Version, "whole">, number[]> = { near: [], usual: [], far: [], shade: [], wisp: [] };
  /** Join two rings of `sides` corners, of which the second begins at `next`. */
  const join = (list: number[], ring: number, next: number, sides: number) => { for (let k = 0; k < sides; k++) { const a = ring + k, b = ring + (k + 1) % sides, c = next + k, d = next + (k + 1) % sides; list.push(a, c, b, b, c, d); } };
  const close = (list: number[], ring: number, sides: number) => { for (let k = 1; k < sides - 1; k++) list.push(ring, ring + k + 1, ring + k); };

  const horn = colorsOf(look, finish).rattle, irises = irisesOf(look).map(linear);
  /** Half a ball for an eye. The colors of its marking say which way each corner looks, for the shader to paint an iris and a pupil. */
  const dome = (list: number[], { c, x, y, z, scale, spec }: EyeSeat, iris: { r: number; g: number; b: number }, sides: number, head: number) => {
    const corner = (lean: number, turn: number) => {
      const way = [Math.sin(lean) * Math.cos(turn), Math.sin(lean) * Math.sin(turn), Math.cos(lean)], out = [0, 1, 2].map(k => x[k] * way[0] + y[k] * way[1] + z[k] * way[2]);
      return made.add({ pos: out.map((v, k) => c[k] + v * spec.r * scale), nrm: out, tint: [iris.r, iris.g, iris.b, MAT.skin], coat: [1, LOOK.eye, 0, 1], pat: [...way, 1], gloss: 1, bones: [head, 0, 0, 0], weights: [1, 0, 0, 0] });
    };
    const top = corner(0, 0), ring = [.95, 1.75].map(lean => Array.from({ length: sides }, (_, k) => corner(lean, 2 * Math.PI * k / sides)));
    for (let k = 0; k < sides; k++) { const n = (k + 1) % sides, [near, far] = ring; list.push(top, near[k], near[n], near[k], far[k], near[n], near[n], far[k], far[n]); }
  };

  // The body closes inside the rattle. As far as one sees it, it stays open and straight.
  const open = (neck - measures.rattle.near - .15 * measures.rattle.unit - begins) / (real - begins);
  for (const [name, plan] of Object.entries(PLANS) as [keyof typeof PLANS, Plan][]) {
    const list = faces[name], shadow = name === "shade" || name === "wisp";
    let before = -1;
    for (let i = 0; i < plan.rings; i++) {
      const share = i / (plan.rings - 1), s = begins + (real - begins) * (share * .998 + .001), x = share * .998 + .001, { ids, weights } = bones(x), first = made.many;
      // Flat below as far as the belly is, and round where the tail stands up.
      const wide = FLAT + (Math.PI * (plan.sides - 1) / plan.sides - FLAT) * smooth(.86, .96, s / real), gap = 2 * wide / (plan.sides - 1);
      for (let k = 0; k < plan.sides; k++) {
        const turn = wide - gap * k, [out, nx, ny, nz, gloss, fade] = body.numbers.map(numbers => read(numbers, body.wide, body.high, Math.min(x, open), turn));
        // The straight sides between the corners lie inside of the round skin, so the corners go out by half of that.
        // The last ring slips under the first one of the rattle.
        const far = out * (shadow ? UNDER : 1 + gap * gap / 24) * (i === plan.rings - 1 ? .92 : 1), long = Math.hypot(nx, ny, nz) || 1, px = Math.sin(turn) * far;
        made.add({ pos: [px, Math.max(line(s) + Math.cos(turn) * far, shadow ? .004 : 0), neck - s], nrm: [nx / long, ny / long, nz / long], tint: [0, 0, 0, MAT.skin], coat: [1, LOOK.map, px, fade], gloss, bones: ids, weights });
      }
      if (before >= 0) join(list, before, first, plan.sides);
      before = first;
    }
    close(list, before, plan.sides);
    // ---- The rattle
    const { sizes, starts, near, middle, unit, apart } = measures.rattle, two = apart[0] > 0, around = two ? Math.max(3, Math.round(plan.around * .65)) : plan.around, tip = starts[sizes.length] - .02;
    for (const side of two ? [1, -1] : [0]) {
      const reach = reachOf(sizes.length, side), rows = [...sizes.flatMap((_, i) => plan.rows.map(row => starts[i] + (starts[i + 1] - starts[i]) * row)), tip];
      const spot = (along: number, turn: number) => {
        const out = reach(along, turn) * (shadow ? UNDER : 1);
        return [(Math.sin(turn) * out + side * (apart[0] + apart[1] * along)) * unit, middle + Math.cos(turn) * out * unit, near - along * unit];
      };
      before = -1;
      for (const s of rows) {
        const first = made.many;
        for (let k = 0; k < around; k++) {
          const turn = Math.PI - 2 * Math.PI * k / around;
          const across = less(spot(s, turn + .12), spot(s, turn - .12)), on = less(spot(Math.min(tip, s + .1), turn), spot(Math.max(.02, s - .1), turn));
          made.add({ pos: spot(s, turn), nrm: upright(across, on, turn), tint: [horn.r, horn.g, horn.b, MAT.horn], coat: [1, LOOK.plain, 0, 1], gloss: .55, bones: [last, 0, 0, 0], weights: [1, 0, 0, 0] });
        }
        if (before >= 0) join(list, before, first, around);
        before = first;
      }
      close(list, before, around);
    }
    // ---- The eyes, where they are too small for a shape and a shine of their own
    if (plan.eye) shape.eyes.forEach((eye, i) => dome(list, eye, irises[i % 2], plan.eye, at.head));
  }

  // ---- The head and all that is in it
  for (const part of ["head", "jaw", "tongue", "fork", "fangs"] as const) {
    const names = (Object.keys(PLANS) as (keyof typeof PLANS)[]).filter(name => PLANS[name][part] > 0), goals = names.map(name => PLANS[name][part]);
    simplify(pos, parts[part], goals, inside).forEach((left, i) => { for (const c of left) faces[names[i]].push(-1 - c); });
  }
  return { ...pack(shape, made.lists, faces, whole), map, measures };
}

const less = (a: number[], b: number[]) => a.map((v, k) => v - b[k]);
/** The way that a skin faces whose surface goes `a` and `b`, outward from the rattle's middle. */
function upright(a: number[], b: number[], turn: number) {
  const way = [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]], long = Math.hypot(...way) || 1;
  return way.map(v => (way[0] * Math.sin(turn) + way[1] * Math.cos(turn) < 0 ? -v : v) / long);
}

/** What is written at a share of the way along and at an angle around, between four points of a list. */
function read(numbers: Float32Array, wide: number, high: number, along: number, turn: number) {
  const x = Math.min(wide - 1, Math.max(0, along * wide - .5)), y = ((turn / (2 * Math.PI) + .5) * high - .5 + high) % high;
  const i = Math.min(wide - 2, Math.floor(x)), j = Math.floor(y), next = (j + 1) % high, f = x - i, g = y - j;
  return (numbers[j * wide + i] * (1 - f) + numbers[j * wide + i + 1] * f) * (1 - g) + (numbers[next * wide + i] * (1 - f) + numbers[next * wide + i + 1] * f) * g;
}

const STEPS = 240;
/** Which bones move each place along the body. All around it they are the same, so a ring stays a ring. */
function bonesAlong({ pos, skinIndex, skinWeight, bones }: Shape, faces: number[], neck: number, from: number, to: number) {
  const many = bones.length, all = new Float64Array((STEPS + 1) * many), seen = new Set(faces);
  for (const c of seen) {
    const at = Math.min(STEPS, Math.max(0, Math.round((neck - pos[c * 3 + 2] - from) / (to - from) * STEPS)));
    for (let k = 0; k < 4; k++) all[at * many + skinIndex[c * 4 + k]] += skinWeight[c * 4 + k];
  }
  const sum = (at: number) => { let total = 0; for (let b = 0; b < many; b++) total += all[at * many + b]; return total; };
  const row = new Float64Array(many);
  return (share: number) => {
    const at = share * STEPS;
    row.fill(0);
    // The two nearest places that have corners.
    let low = Math.floor(at), high = Math.ceil(at);
    while (low > 0 && !sum(low)) low--;
    while (high < STEPS && !sum(high)) high++;
    const under = sum(low), over = sum(high), f = high > low ? (at - low) / (high - low) : 0;
    for (let b = 0; b < many; b++) row[b] = (under ? all[low * many + b] / under * (over ? 1 - f : 1) : 0) + (over ? all[high * many + b] / over * (under ? f : 1) : 0);
    const best = [...row.keys()].sort((a, b) => row[b] - row[a]).slice(0, 4), total = best.reduce((so, b) => so + row[b], 0);
    return { ids: best, weights: best.map(b => row[b] / total) };
  };
}

/** Put the corners and faces of all versions into one shape. A face counts the new corners from 0 up, and those of the built snake from -1 down. */
function pack(shape: Shape, made: ReturnType<typeof corners>["lists"], faces: Record<string, number[]>, whole: boolean): Shape & { versions: Versions } {
  // Without the whole snake, only the corners that some version still uses are kept.
  const used = whole ? Array.from({ length: shape.nV }, (_, i) => i) : [...new Set(Object.values(faces).flatMap(list => list.filter(c => c < 0).map(c => -1 - c)))];
  const place = new Int32Array(shape.nV);
  used.forEach((c, i) => { place[c] = i; });
  const nV = used.length + made.pos.length / 3, versions: Versions = {}, index: number[] = [];
  const all = <T extends Float32Array | Uint16Array>(old: T, more: number[], size: number, into: T): T => {
    if (whole) into.set(old); else used.forEach((c, i) => { for (let k = 0; k < size; k++) into[i * size + k] = old[c * size + k]; });
    into.set(more, used.length * size);
    return into;
  };
  if (whole) { versions.whole = [0, shape.index.length]; for (const c of shape.index) index.push(c); }
  for (const [name, list] of Object.entries(faces)) {
    versions[name as Version] = [index.length, list.length];
    for (const c of list) index.push(c < 0 ? place[-1 - c] : used.length + c);
  }
  const numbers = (size: number) => new Float32Array(nV * size);
  return { ...shape, nV, versions, index: Uint32Array.from(index), pos: all(shape.pos, made.pos, 3, numbers(3)), nrm: all(shape.nrm, made.nrm, 3, numbers(3)), comb: all(shape.comb, made.comb, 3, numbers(3)),
    tint: all(shape.tint, made.tint, 4, numbers(4)), coat: all(shape.coat, made.coat, 4, numbers(4)), pat: all(shape.pat, made.pat, 4, numbers(4)), surf: all(shape.surf, made.surf, 4, numbers(4)),
    skinIndex: all(shape.skinIndex, made.skinIndex, 4, new Uint16Array(nV * 4)), skinWeight: all(shape.skinWeight, made.skinWeight, 4, numbers(4)) };
}

/** The lists of a snake that a worker can give away without copying them. */
export const lists = (one: Drawable) => [one.pos, one.nrm, one.comb, one.tint, one.coat, one.pat, one.surf, one.skinIndex, one.skinWeight, one.index, ...one.map.under, ...one.map.over].map(list => list.buffer as ArrayBuffer);
