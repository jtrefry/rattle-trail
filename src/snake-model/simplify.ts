// Copyright 2026 James Trefry
// SPDX-License-Identifier: MIT
//
// The same shape with far fewer triangles.
//
// Two corners that share an edge become one, again and again, and always where
// it changes the shape least. How much it changes is the sum of the squared
// distances to the planes of all faces that a corner stands for (Garland and
// Heckbert 1997). A corner is never moved, only left out, so whatever is known
// about each of the corners that stay (its color, its bones) is still true.

/** How much more an edge counts that has to stay where it is: the rim of a hole, or the line between two kinds of skin. */
const HOLD = 30;

/** A pile of pairs with the cheapest on top. */
class Pile {
  private cost: number[] = [];
  private pair: number[] = [];
  get size() { return this.cost.length; }
  put(cost: number, pair: number) {
    let i = this.cost.length;
    while (i > 0) {
      const up = (i - 1) >> 1;
      if (this.cost[up] <= cost) break;
      this.cost[i] = this.cost[up]; this.pair[i] = this.pair[up];
      i = up;
    }
    this.cost[i] = cost; this.pair[i] = pair;
  }
  take() {
    const top = this.pair[0], cost = this.cost.pop()!, pair = this.pair.pop()!, size = this.cost.length;
    if (!size) return top;
    let i = 0;
    for (;;) {
      let down = 2 * i + 1;
      if (down >= size) break;
      if (down + 1 < size && this.cost[down + 1] < this.cost[down]) down++;
      if (this.cost[down] >= cost) break;
      this.cost[i] = this.cost[down]; this.pair[i] = this.pair[down];
      i = down;
    }
    this.cost[i] = cost; this.pair[i] = pair;
    return top;
  }
}

/**
 * The faces that are left once there are no more than each of these `goals`,
 * the largest first. `spots` are the corners, three numbers each, and `kind`
 * says of a corner which of two kinds of skin it is on.
 */
export function simplify(spots: ArrayLike<number>, faces: ArrayLike<number>, goals: readonly number[], kind: (corner: number) => boolean = () => false): Uint32Array[] {
  // Number the corners that these faces use from 0.
  const known = new Map<number, number>(), names: number[] = [], corners = new Int32Array(faces.length);
  for (let i = 0; i < faces.length; i++) {
    let at = known.get(faces[i]);
    if (at === undefined) { at = names.length; known.set(faces[i], at); names.push(faces[i]); }
    corners[i] = at;
  }
  const many = names.length, count = faces.length / 3, P = new Float64Array(many * 3), Q = new Float64Array(many * 10);
  names.forEach((name, i) => { for (let k = 0; k < 3; k++) P[i * 3 + k] = spots[name * 3 + k]; });
  const around: number[][] = Array.from({ length: many }, () => []), gone = new Uint8Array(count), age = new Int32Array(many);
  for (let i = 0; i < corners.length; i++) around[corners[i]].push(Math.floor(i / 3));

  const side = [0, 0, 0];
  /** Twice the area of a face, and in `side` the way it looks. `from` is replaced by `to`, to try what that would do. */
  const facing = (face: number, from = -1, to = -1) => {
    const at = (k: number) => { const c = corners[face * 3 + k]; return 3 * (c === from ? to : c); }, a = at(0), b = at(1), c = at(2);
    const ux = P[b] - P[a], uy = P[b + 1] - P[a + 1], uz = P[b + 2] - P[a + 2], vx = P[c] - P[a], vy = P[c + 1] - P[a + 1], vz = P[c + 2] - P[a + 2];
    side[0] = uy * vz - uz * vy; side[1] = uz * vx - ux * vz; side[2] = ux * vy - uy * vx;
    return Math.sqrt(side[0] * side[0] + side[1] * side[1] + side[2] * side[2]);
  };
  const hold = (corner: number, x: number, y: number, z: number, d: number, weight: number) => {
    const o = corner * 10;
    Q[o] += weight * x * x; Q[o + 1] += weight * x * y; Q[o + 2] += weight * x * z; Q[o + 3] += weight * x * d;
    Q[o + 4] += weight * y * y; Q[o + 5] += weight * y * z; Q[o + 6] += weight * y * d;
    Q[o + 7] += weight * z * z; Q[o + 8] += weight * z * d; Q[o + 9] += weight * d * d;
  };
  const other = (face: number) => (kind(names[corners[face * 3]]) ? 1 : 0) + (kind(names[corners[face * 3 + 1]]) ? 1 : 0) + (kind(names[corners[face * 3 + 2]]) ? 1 : 0) > 1;
  const edges = new Map<number, number[]>();
  for (let face = 0; face < count; face++) {
    const area = facing(face);
    if (area > 0) {
      const [x, y, z] = side.map(v => v / area), a = corners[face * 3] * 3, d = -(x * P[a] + y * P[a + 1] + z * P[a + 2]);
      for (let k = 0; k < 3; k++) hold(corners[face * 3 + k], x, y, z, d, area);
    }
    for (let k = 0; k < 3; k++) {
      const a = corners[face * 3 + k], b = corners[face * 3 + (k + 1) % 3], edge = Math.min(a, b) * many + Math.max(a, b), had = edges.get(edge);
      if (had) had.push(face); else edges.set(edge, [face]);
    }
  }
  for (const [edge, [one, two]] of edges) {
    if (two !== undefined && other(one) === other(two)) continue;
    // A wall that stands on the edge keeps it in its line.
    const a = Math.floor(edge / many), b = edge % many, area = facing(one) || 1, [nx, ny, nz] = side.map(v => v / area);
    const ex = P[b * 3] - P[a * 3], ey = P[b * 3 + 1] - P[a * 3 + 1], ez = P[b * 3 + 2] - P[a * 3 + 2];
    let x = ey * nz - ez * ny, y = ez * nx - ex * nz, z = ex * ny - ey * nx;
    const long = Math.hypot(x, y, z);
    if (!long) continue;
    x /= long; y /= long; z /= long;
    const d = -(x * P[a * 3] + y * P[a * 3 + 1] + z * P[a * 3 + 2]);
    for (const corner of [a, b]) hold(corner, x, y, z, d, HOLD * long * long);
  }

  /** What it costs when `from` becomes `to`. */
  const cost = (from: number, to: number) => {
    const a = from * 10, b = to * 10, x = P[to * 3], y = P[to * 3 + 1], z = P[to * 3 + 2], q = (k: number) => Q[a + k] + Q[b + k];
    const long = (P[from * 3] - x) ** 2 + (P[from * 3 + 1] - y) ** 2 + (P[from * 3 + 2] - z) ** 2;
    // Of two that change nothing, the shorter goes first.
    return q(0) * x * x + 2 * q(1) * x * y + 2 * q(2) * x * z + 2 * q(3) * x + q(4) * y * y + 2 * q(5) * y * z + 2 * q(6) * y + q(7) * z * z + 2 * q(8) * z + q(9) + 1e-5 * long * long;
  };
  const pile = new Pile(), from: number[] = [], to: number[] = [], when: number[] = [];
  const offer = (a: number, b: number) => {
    const there = cost(a, b), back = cost(b, a), one = there <= back;
    from.push(one ? a : b); to.push(one ? b : a); when.push(age[a] + age[b]);
    pile.put(Math.min(there, back), from.length - 1);
  };
  for (const edge of edges.keys()) offer(Math.floor(edge / many), edge % many);

  // Who was met last by which question. A set for each would take longer than all the rest.
  const met = new Int32Array(many), near: number[] = [];
  let question = 0;
  /** The corners beside this one, in `near`. */
  const beside = (corner: number) => {
    near.length = 0;
    question++;
    met[corner] = question;
    for (const face of around[corner]) if (!gone[face]) for (let k = 0; k < 3; k++) {
      const other = corners[face * 3 + k];
      if (met[other] !== question) { met[other] = question; near.push(other); }
    }
    return near;
  };
  /** Whether no face turns over, and no two parts of the skin grow together. */
  const sound = (a: number, b: number) => {
    let shared = 0;
    for (const face of around[a]) {
      if (gone[face]) continue;
      if (corners[face * 3] === b || corners[face * 3 + 1] === b || corners[face * 3 + 2] === b) { shared++; continue; }
      const area = facing(face), x = side[0], y = side[1], z = side[2], next = facing(face, a, b);
      if (x * side[0] + y * side[1] + z * side[2] < .25 * area * next) return false;
    }
    beside(b);
    const first = question;
    let both = 0;
    question++;
    for (const face of around[a]) if (!gone[face]) for (let k = 0; k < 3; k++) {
      const other = corners[face * 3 + k];
      if (met[other] === first && other !== a && other !== b) { met[other] = question; both++; }
    }
    return both <= shared;
  };

  let left = count;
  const kept: Uint32Array[] = [];
  const keep = () => {
    const out = new Uint32Array(left * 3);
    let o = 0;
    for (let face = 0; face < count; face++) if (!gone[face]) for (let k = 0; k < 3; k++) out[o++] = names[corners[face * 3 + k]];
    kept.push(out);
  };
  for (const goal of goals) {
    while (left > goal && pile.size) {
      const pair = pile.take(), a = from[pair], b = to[pair];
      if (when[pair] !== age[a] + age[b] || age[a] < 0 || age[b] < 0) continue;
      if (!sound(a, b)) continue;
      for (const face of around[a]) {
        if (gone[face]) continue;
        const o = face * 3;
        if (corners[o] === b || corners[o + 1] === b || corners[o + 2] === b) { gone[face] = 1; left--; continue; }
        for (let k = 0; k < 3; k++) if (corners[o + k] === a) corners[o + k] = b;
        around[b].push(face);
      }
      for (let k = 0; k < 10; k++) Q[b * 10 + k] += Q[a * 10 + k];
      around[a] = [];
      around[b] = around[b].filter(face => !gone[face]);
      // Neither may be paired as it was before.
      age[a] = -1e9;
      age[b]++;
      for (const corner of beside(b)) offer(b, corner);
    }
    keep();
  }
  return kept;
}
