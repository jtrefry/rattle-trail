// Copyright 2026 James Trefry
// SPDX-License-Identifier: MIT
//
// The inside of a rattlesnake's mouth, after photographs: a hollow roof and
// floor behind the lips, and two long curved fangs in fleshy sheaths.
// Sizes are parts of the head's length, as in head.js.

const mix = (rows, at) => {
  let i = 0;
  while (i < rows.length - 2 && at > rows[i + 1][0]) i++;
  const [a, b] = [rows[i], rows[i + 1]], t = Math.min(1, Math.max(0, (at - a[0]) / (b[0] - a[0])));
  return a[1] + (b[1] - a[1]) * t;
};
// Half the width between the lips, from the corner of the mouth to the front.
const ABOVE = [[0, .20], [.14, .285], [.30, .300], [.46, .276], [.60, .246], [.72, .219], [.84, .190], [.94, .150], [1.02, .100]];
const BELOW = [[0, .15], [.20, .258], [.45, .246], [.70, .192], [.86, .152], [1.00, .084]];
const LIP = .030;

/** How narrow a young head is there, next to an adult's: the jaw muscles are
 * still small, and the snout grows square with age. */
export const slim = (along, youth) => {
  const ease = (a, b) => { const t = Math.min(1, Math.max(0, (along - a) / (b - a))); return t * t * (3 - 2 * t); };
  return 1 - youth * (.13 * (1 - ease(.25, .60)) + .17 * ease(.66, 1));
};
/** Half the width of the hollow inside the lips. */
export const hollow = (along, youth, jaw) => mix(jaw ? BELOW : ABOVE, along) * slim(along, youth) - LIP;

const both = (a, b, k) => { const h = Math.max(k - Math.abs(a - b), 0) / k; return Math.max(a, b) + h * h * k * .25; };
const open = (x, along, wide) => both(Math.abs(x) - wide, Math.max(.02 - along, along - .955 + .9 * x * x), .05);

/** Distance to the space above the floor of the mouth: a bowl, with the
 * tongue's sheath along its middle. */
export const floorOf = youth => (x, y, along) => {
  const wide = Math.max(.02, hollow(along, youth, true)), at = Math.min(1.2, Math.abs(x) / wide);
  const sheath = .008 * Math.exp(-((x / .030) ** 2)) * Math.min(1, Math.max(0, (.62 - along) / .12));
  return both(open(x, along, wide), .054 + .045 * at ** 3 + sheath - y, .03) * .8;
};
/** Distance to the space under the roof of the mouth. */
export const roofOf = youth => (x, y, along) => {
  const wide = Math.max(.02, hollow(along, youth, false)), at = Math.min(1.2, Math.abs(x) / wide);
  return both(open(x, along, wide), y - .172 + .066 * at ** 2 + .008 * Math.exp(-((x / .018) ** 2)), .03) * .8;
};

/** How surely a point of the head's skin is inside the mouth: above 0 it is.
 * `turn` is how far it faces the other jaw, `back` how far it faces the front. */
export function mouthAt(x, y, along, turn, back, inward, youth, jaw) {
  const wide = Math.max(.02, hollow(along, youth, jaw)), at = Math.min(1.2, Math.abs(x) / wide);
  const facing = Math.max((turn - .2) / .4, inward ? (turn + .4) / .4 : -1, along < .3 ? (back - .2) / .4 : -1);
  const high = jaw ? y - .035 : .172 - .066 * at ** 2 + .016 - y;
  return Math.max(-1, Math.min(1, facing, (wide + .008 - Math.abs(x)) / .016, high / .012, (.97 - along) / .02, (along + .06) / .02));
}

export const FANG = { long: .285, apart: .128, sheath: .085 };

/** Adds the fangs, folded back along the roof as they are in a closed mouth. */
export function sculptFangs(model, base, long, youth) {
  const wide = FANG.apart * slim(.72, youth), part = { bone: "fang", group: "fang", part: "fang" };
  for (const side of [1, -1]) {
    // Curved, so the tips point back at the throat once they swing out.
    const at = t => [base[0] + side * wide * long, base[1] + long * (.075 * t ** 2 - .012 * Math.sin(Math.PI * t)), base[2] - long * FANG.long * t];
    const thick = t => long * (.0205 * (1 - t) ** .75 + .0012);
    for (let i = 0; i < 12; i++) model.cone({ ...part, tag: "fang", a: at(i / 12), b: at((i + 1) / 12), ra: thick(i / 12), rb: thick((i + 1) / 12), k: .002 * long });
    model.ell({ ...part, tag: "sheath", c: at(.09), r: [.034 * long, .040 * long, .066 * long], axis: [0, .05, -1], k: .012 * long });
  }
}

/** The space the fangs take up. */
export function fangBox(base, long) {
  return { bmin: [-.2 * long, base[1] - .09 * long, base[2] - (FANG.long + .03) * long], bmax: [.2 * long, base[1] + .12 * long, base[2] + .09 * long] };
}
