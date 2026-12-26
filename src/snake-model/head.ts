// Copyright 2026 James Trefry
// SPDX-License-Identifier: MIT
//
// The head of a western diamondback rattlesnake, shaped after photographs.
//
// The upper head and the lower jaw are each a row of cross sections from the
// neck to the snout. All sizes are parts of the head's length: 0 is the back
// of the skull, 1 the tip of the snout, and heights start at the belly.

import { SDFModel, polySD } from "animal:core/sdf/sdf.js";
import type { Part } from "animal:core/sdf/sdf.js";
import { floorOf, roofOf, slim } from "./mouth.ts";

type Measure = (x: number, y: number, z: number) => number;

interface Sections {
  from: number;
  to: number;
  table: Float64Array;
}

// Each row: how far along, then half widths and heights of four edges, from
// the middle of the crown down to the lip, and how round the edges are.
//            along  crown  brow edge     cheek         lip           round
const UPPER = [
  [-.24, .270,  .085, .240,  .125, .165,  .085, .060,  .060],
  [-.10, .318,  .135, .268,  .212, .172,  .150, .028,  .100],
  [ .02, .372,  .200, .300,  .320, .182,  .240, .030,  .120],
  [ .14, .402,  .238, .322,  .360, .185,  .292, .050,  .118],
  [ .30, .408,  .228, .344,  .344, .186,  .292, .070,  .100],
  [ .46, .398,  .204, .362,  .298, .186,  .268, .078,  .076],
  [ .60, .378,  .196, .364,  .254, .188,  .240, .085,  .048],
  [ .72, .350,  .180, .340,  .225, .184,  .214, .094,  .040],
  [ .84, .314,  .150, .308,  .194, .180,  .182, .106,  .036],
  [ .94, .284,  .112, .278,  .152, .180,  .138, .120,  .034],
  [1.02, .258,  .070, .250,  .094, .180,  .082, .132,  .034],
];
const LOWER = [
  // It begins inside the neck. If it only met the neck, a slit would open wherever the neck bends.
  [-.12, .150,  .110, .134,  .150, .080,  .130, .004,  .040],
  [ .02, .150,  .176, .134,  .200, .088,  .160, .008,  .046],
  [ .20, .132,  .254, .116,  .276, .074,  .190, .012,  .044],
  [ .45, .114,  .236, .102,  .254, .064,  .164, .002,  .040],
  [ .70, .116,  .178, .106,  .194, .066,  .112, .004,  .038],
  [ .86, .128,  .126, .118,  .142, .076,  .076, .014,  .036],
  [1.00, .142,  .052, .132,  .064, .098,  .030, .046,  .034],
];
const STEPS = 200;

/** The sections, evened out: STEPS + 1 rows of eight numbers. */
function sections(rows: number[][]): Sections {
  const from = rows[0][0], to = rows.at(-1)![0], table = new Float64Array((STEPS + 1) * 8);
  const slope = (i: number, c: number) => {
    const a = rows[Math.max(0, i - 1)], b = rows[Math.min(rows.length - 1, i + 1)];
    return (b[c] - a[c]) / (b[0] - a[0]);
  };
  for (let s = 0, i = 0; s <= STEPS; s++) {
    const at = from + (to - from) * s / STEPS;
    while (i < rows.length - 2 && at > rows[i + 1][0]) i++;
    const a = rows[i], b = rows[i + 1], long = b[0] - a[0], t = (at - a[0]) / long;
    for (let c = 1; c <= 8; c++) {
      table[s * 8 + c - 1] = (2 * t ** 3 - 3 * t * t + 1) * a[c] + (t ** 3 - 2 * t * t + t) * long * slope(i, c)
        + (3 * t * t - 2 * t ** 3) * b[c] + (t ** 3 - t * t) * long * slope(i + 1, c);
    }
  }
  return { from, to, table };
}

const smoothMax = (a: number, b: number, k: number) => { const h = Math.max(k - Math.abs(a - b), 0) / k; return Math.max(a, b) + h * h * k * .25; };

/** Distance to the solid through the sections, in head lengths. */
function through({ from, to, table }: Sections, blunt: number): Measure {
  // polySD reads the number of corners at 14, and the corners from 15.
  const P = new Float64Array(15 + 16);
  P[14] = 8;
  const corner = (i: number, x: number, y: number) => { P[15 + i * 2] = x; P[16 + i * 2] = y; P[15 + (7 - i) * 2] = -x; P[16 + (7 - i) * 2] = y; };
  const row = new Float64Array(8);
  return (x, y, z) => {
    const at = Math.min(STEPS - 1e-6, Math.max(0, (z - from) / (to - from) * STEPS)), i = Math.floor(at), t = at - i;
    for (let c = 0; c < 8; c++) row[c] = table[i * 8 + c] * (1 - t) + table[i * 8 + 8 + c] * t;
    const [crown, browX, browY, cheekX, cheekY, lipX, lipY, round] = row, low = lipY + round, high = (v: number) => Math.max(low, v - round);
    corner(0, Math.max(.004, browX * .35), high(crown));
    corner(1, Math.max(.006, browX - round * .8), high(browY));
    corner(2, Math.max(.008, cheekX - round), Math.max(low, cheekY));
    corner(3, Math.max(.006, lipX - round), low);
    const side = polySD(P, x, y) - round;
    return smoothMax(smoothMax(side, z - to, blunt), from - z, .02) * .85;
  };
}

const shaped = (rows: number[][], youth: number) => rows.map(([along, ...row]) => {
  const k = slim(along, youth), round = 1 + .35 * youth * Math.max(0, along - .6) / .4;
  // Widths are at 1, 3 and 5. The crown is a little more domed.
  return [along, ...row.map((v, i) => i === 1 || i === 3 || i === 5 ? v * k : i === 7 ? v * round : i === 0 && row[0] > .2 ? v * (1 + .04 * youth) : v)];
});

// The builder measures every shape through this one function.
const known = SDFModel.dist;
SDFModel.dist = (shape, x, y, z) => shape.measure ? shape.measure(x, y, z) : known(shape, x, y, z);

/** Where the eyes sit, for a head 52 mm long: the builder's own unit. */
export const EYE = { r: .0029, at: [.0098, .0096, .0333] as Vec, yaw: 1.12, pitch: .06 };

/** Adds the upper head and its features. `base` is the back of the skull at belly height. */
export function sculptHead(model: SDFModel, base: Vec, long: number, neck: number, youth = 0) {
  const upper = through(sections(shaped(UPPER, youth)), .07), lower = through(sections(shaped(LOWER, youth)), .09), tip = slim(.9, youth), pit = slim(.775, youth);
  const at = (x: number, y: number, z: number): Vec => [base[0] + x * long, base[1] + y * long, base[2] + z * long], both = (add: (side: number) => void) => { add(1); add(-1); };
  const loft = (measure: Measure, o: Part) => {
    const shape = model.ell({ c: at(0, .2, .5), r: [long, long, long], ...o });
    shape.measure = (x, y, z) => measure((x - base[0]) / long, (y - base[1]) / long, (z - base[2]) / long) * long;
  };
  const head = { bone: "head" }, jaw = { bone: "jaw", group: "jaw", part: "jaw" };
  model.cone({ ...head, tag: "nape", a: at(0, .165, .1), b: [0, neck * .64, base[2] - .3 * long], ra: .15 * long, rb: neck * 1.02, k: .05 * long });
  loft(upper, { ...head, tag: "cranium", k: .1 * long });
  // The brow: a hard plate that juts out over the eye.
  both(s => model.ell({ ...head, tag: "brow", c: at(.166 * s, .357, .650), r: [.072 * long, .019 * long, .128 * long],
    axis: [-.20 * s, -.17, 1], up: [-.20 * s, 1, .17], k: .012 * long }));
  // The swelling around the nostril.
  both(s => model.ell({ ...head, tag: "nasal", c: at(.140 * s * tip, .225, .895), r: [.040 * long, .055 * long, .060 * long], k: .03 * long }));
  return {
    /** The openings, cut after the eye sockets. */
    cut() {
      both(s => model.ell({ ...head, tag: "nostril", c: at(.190 * s * tip, .232, .900), r: [.045 * long, .030 * long, .021 * long], axis: [0, .35, 1], k: .008 * long, carve: true }));
      both(s => model.ell({ ...head, tag: "pit", c: at(.215 * s * pit, .172, .775), r: [.062 * long, .029 * long, .034 * long], k: .01 * long, carve: true }));
      model.ell({ ...head, tag: "notch", c: at(0, .130, 1.02), r: [.026 * long, .024 * long, .06 * long], k: .008 * long, carve: true });
      loft(roofOf(youth), { ...head, tag: "roof", k: .008 * long, carve: true });
    },
    jaw() {
      loft(lower, { ...jaw, tag: "mandible", k: 0 });
      loft(floorOf(youth), { ...jaw, tag: "floor", k: .008 * long, carve: true });
    },
  };
}

/** Adds the tongue: a thin flat ribbon, rounded on top, that splits into two fine tips, which
 * curl up and away from each other. */
export function sculptTongue(model: SDFModel, root: Vec, fork: Vec, tip: Vec, long: number) {
  // One even ribbon, not a chain of parts.
  const ribbon = model.ell({ bone: "tongue", group: "tongue", part: "tongue", tag: "tongue", c: [0, root[1], (root[2] + fork[2]) / 2], r: [long, long, long], k: 0 });
  ribbon.measure = (x, y, z) => {
    const across = Math.max(Math.abs(x) - .010 * long, 0), up = y - root[1] + .10 * across, end = Math.max(root[2] - z, z - fork[2] - .012 * long, 0);
    return Math.hypot(across, up, end) - .0092 * long;
  };
  const tine = (s: number, t: number): Vec => [s * long * (.009 + .012 * t + .062 * t ** 2.4), fork[1] + long * .030 * t ** 2.6, fork[2] - .03 * long + (tip[2] + .03 * long - fork[2]) * t];
  for (const s of [1, -1]) for (let i = 0; i < 9; i++) {
    const t = i / 9, size = 1 - .72 * t;
    model.cone({ bone: "tongueTip", group: "tongue", part: "fork", tag: "fork", a: tine(s, t), b: tine(s, t + 1 / 9), ra: .0100 * long * size, rb: .0100 * long * (size - .08), k: .002 * long });
  }
}
