// Copyright 2026 James Trefry
// SPDX-License-Identifier: MIT
//
// The inside of a rattlesnake's mouth, after photographs: a hollow roof and
// floor behind the lips, and two long curved fangs in fleshy sheaths.
// Sizes are parts of the head's length, as in head.ts.

import type { SDFModel } from "animal:core/sdf/sdf.js";

const mix = (rows: number[][], at: number) => {
  let i = 0;
  while (i < rows.length - 2 && at > rows[i + 1][0]) i++;
  const [a, b] = [rows[i], rows[i + 1]], t = Math.min(1, Math.max(0, (at - a[0]) / (b[0] - a[0])));
  return a[1] + (b[1] - a[1]) * t;
};
// Half the width between the lips, from the corner of the mouth to the front.
const ABOVE = [[0, .13], [.07, .20], [.14, .252], [.30, .290], [.46, .270], [.60, .242], [.72, .214], [.84, .180], [.94, .134], [1.02, .08]];
const BELOW = [[0, .11], [.08, .19], [.20, .250], [.45, .238], [.70, .180], [.86, .128], [.95, .082], [1.00, .05]];
const LIP = .022;

/** How narrow a young head is there, next to an adult's: the jaw muscles are
 * still small, and the snout grows square with age. */
export const slim = (along: number, youth: number) => {
  const ease = (a: number, b: number) => { const t = Math.min(1, Math.max(0, (along - a) / (b - a))); return t * t * (3 - 2 * t); };
  return 1 - youth * (.13 * (1 - ease(.25, .60)) + .17 * ease(.66, 1));
};
/** Half the width of the hollow inside the lips. */
export const hollow = (along: number, youth: number, jaw: boolean) => mix(jaw ? BELOW : ABOVE, along) * slim(along, youth) - LIP;

const both = (a: number, b: number, k: number) => { const h = Math.max(k - Math.abs(a - b), 0) / k; return Math.max(a, b) + h * h * k * .25; };
const open = (x: number, along: number, wide: number) => both(Math.abs(x) - wide, Math.max(.02 - along, along - .945 + 2.2 * x * x), .09);

/** How high the tongue rests, and where it comes out of its sheath. */
export const TONGUE = { high: .063, out: .47 };
// The sheath: a fleshy tube along the floor, round at the front.
const sheath = (x: number, y: number, along: number) => {
  const front = Math.max(0, along - (TONGUE.out - .10)) / .10, back = Math.max(0, .16 - along) / .16;
  const k = Math.hypot(x / .044, (y - .050) / .038, front, back);
  return (k - 1) * .038;
};
/** Distance to the space above the floor of the mouth: a bowl, with the
 * tongue's sheath along its middle. */
export const floorOf = (youth: number) => (x: number, y: number, along: number) => {
  const wide = Math.max(.02, hollow(along, youth, true)), at = Math.min(1.2, Math.abs(x) / wide);
  return both(both(open(x, along, wide), .040 + .055 * at ** 3 - y, .03), -sheath(x, y, along), .024) * .8;
};
/** Distance to the space under the roof of the mouth. */
export const roofOf = (youth: number) => (x: number, y: number, along: number) => {
  const wide = Math.max(.02, hollow(along, youth, false)), at = Math.min(1.2, Math.abs(x) / wide);
  return both(open(x, along, wide), y - .172 + .066 * at ** 2 + .008 * Math.exp(-((x / .018) ** 2)), .03) * .8;
};

/** How surely a point of the head's skin is inside the mouth: above 0 it is.
 * `turn` is how far it faces the other jaw, `back` how far it faces the front. */
export function mouthAt(x: number, y: number, along: number, turn: number, back: number, inward: boolean, youth: number, jaw: boolean) {
  const wide = Math.max(.02, hollow(along, youth, jaw)), at = Math.min(1.2, Math.abs(x) / wide);
  const facing = Math.max((turn - .2) / .4, inward ? (turn + .4) / .4 : -1, along < .3 ? (back - .2) / .4 : -1);
  if (jaw && y > .040 && sheath(x, y, along) < .012) return 1;
  const high = jaw ? y - .035 : .172 - .066 * at ** 2 + .016 - y;
  return Math.max(-1, Math.min(1, facing, (wide + .008 - Math.abs(x)) / .016, high / .012, (.97 - along) / .02, (along + .06) / .02));
}

const FANG = { long: .285, apart: .128 };
/** The kinds of fang, in the order the skin shader numbers them. */
export const FANGS = ["ivory", "long", "chipped", "double", "venom", "obsidian", "golden", "crystal"];

/** Adds the fangs, folded back along the roof as they are in a closed mouth. */
export function sculptFangs(model: SDFModel, base: Vec, long: number, youth: number, kind: string | undefined) {
  const wide = FANG.apart * slim(.72, youth), part = { bone: "fang", group: "fang", part: "fang" };
  const reach = kind === "long" ? 1.38 : 1, stout = kind === "crystal" ? 1.25 : kind === "long" ? 1.12 : 1;
  const fang = (across: number, size: number, end: number) => {
    // Curved, so the tips point back at the throat once they swing out.
    const at = (t: number): Vec => [base[0] + across * long, base[1] + long * size * (.075 * t ** 2 - .012 * Math.sin(Math.PI * t)), base[2] - long * FANG.long * size * t];
    const thick = (t: number) => long * stout * (.0205 * (1 - t) ** .75 + .0012);
    for (let i = 0; i < 12 * end; i++) model.cone({ ...part, tag: "fang", a: at(i / 12), b: at((i + 1) / 12), ra: thick(i / 12), rb: thick((i + 1) / 12), k: .002 * long });
    return at;
  };
  for (const side of [1, -1]) {
    // One broke off short. It will grow back in a real snake, but not in this one.
    const at = fang(side * wide, reach, kind === "chipped" && side === 1 ? .58 : 1);
    // A new fang often grows in next to the old one.
    if (kind === "double") fang(side * (wide - .052), .84, 1);
    if (kind === "venom") {
      const tip = at(1);
      model.ell({ ...part, tag: "drop", c: [tip[0], tip[1], tip[2] - .012 * long], r: [.0145 * long, .0145 * long, .021 * long], k: .006 * long });
    }
    model.ell({ ...part, tag: "sheath", c: [base[0] + side * (wide - (kind === "double" ? .022 : 0)) * long, base[1], base[2] - .026 * long], r: [(kind === "double" ? .058 : .034) * long, .040 * long, .066 * long], axis: [0, .05, -1], k: .012 * long });
  }
}

/** The space the fangs take up. */
export function fangBox(base: Vec, long: number) {
  return { bmin: [-.2 * long, base[1] - .09 * long, base[2] - (FANG.long * 1.4 + .04) * long], bmax: [.2 * long, base[1] + .16 * long, base[2] + .09 * long] };
}
