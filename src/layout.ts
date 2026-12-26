// Copyright 2026 James Trefry
// SPDX-License-Identifier: MIT

import { MINES, mineAt, mineBlocked } from "./mines.ts";

/** A place on the trail, in meters: `x` grows to the east, `z` to the south. */
export interface Point {
  x: number;
  z: number;
}

export type Role = "hiker" | "snake";

/** A line from one point to another: `x1, z1, x2, z2`. */
type Segment = [number, number, number, number];

/** A tree, rock, or plant. `kind` is between 0 and 1. */
export interface Spot extends Point {
  kind: number;
  scale: number;
}

export interface Forest {
  pines: Spot[];
  oaks: Spot[];
  rocks: Spot[];
  brush: Spot[];
  grass: Spot[];
}

/** Of the pines, whichever has a `kind` below this is a spruce. Of the brush, whatever is below the other is a fern. */
export const SPRUCE=.38, FERN=.6;

/** What the mover is doing that gets it past some things. */
export interface Moves {
  climb?: boolean;
  jump?: boolean;
}

export const MIN_X = -120;
export const MAX_X = 200;
export const STARTS = [
  { name: "Pine Ridge", x: -114, z: 10 },
  { name: "Cedar Run", x: -114, z: 40 },
  { name: "Miner’s Bend", x: -114, z: 70 },
];
export const FINISHES = [10, 40, 70].map(z => ({ x: 194, z }));


export const SIGNS: [number, number, string][] =  [[-76,37.6,"East"],[-16,38,"River"],[29,38,"East"],[53,42,"Mine →"],[57,64,"Old mine"],[95,39,"East"],[167,38,"Finish"]];

function path(...points: [number, number][]): Segment[] {
  return points.slice(1).map((point, i): Segment => [...points[i], ...point]);
}

export const TRAILS: Segment[] = [
  [-56,68,-50,65], [-50,65,-50,62],
  ...path([-114,10], [-98,10], [-77,22], [-59,13], [-39,9], [-15,17], [6,6]),
  ...path([-114,40], [-96,40], [-77,34], [-53,42], [-32,36], [-14,40], [6,40]),
  ...path([-114,70], [-98,70], [-79,57], [-56,68], [-35,63], [-18,68], [10,72]),
  ...path([-77,22], [-77,34], [-79,57]),
  ...path([-15,17], [-14,40], [-18,68]),
  ...path([52,20], [56,8]), [14,62,14,70], [56,62,56,74],
  ...path([74,8], [95,19], [118,11], [136,16], [161,8], [180,10], [194,10]),
  ...path([74,41], [94,37], [115,46], [138,33], [166,40], [194,40]),
  ...path([74,74], [98,62], [122,70], [142,60], [164,72], [181,70], [194,70]),
  ...path([95,19], [94,37], [98,62]),
  ...path([161,8], [166,40], [164,72]),
  [52,40,56,62], [64,66,56,74],
  [8, 4, 16, 18],
  [16, 18, 18, 40],
  [18, 40, 14, 70],
  [52, 6, 54, 30],
  [54, 30, 50, 55],
  [50, 55, 56, 74],
  [16, 18, 52, 20],
  [18, 40, 52, 40],
  [14, 62, 56, 62],
  [56, 62, 64, 66],
  [64, 66, 64, 64.3],
  [6, 6, 16, 18],
  [6, 40, 18, 40],
  [10, 72, 14, 70],
  [56, 8, 74, 8],
  [56, 74, 74, 74],
  [52, 40, 74, 41],
];

export const CABINS = [
  { x: 19, z: 16.5 },
  { x: 51, z: 52.5 },
];

export const CAVES = [
  { x: 14, z: 28 },
  { x: 48, z: 8 },
  { x: 70, z: 54 },
];

export const MINE = MINES[0];

export const RIVER_ROCKS = [
  { x: 40, z: 18 },
  { x: 40, z: 40 },
  { x: 40, z: 62 },
];

export const RIVER_LOGS = [
  { x: 38, z: 28 },
  { x: 42, z: 51 },
];

export const STUMPS = [
  { x: 11, z: 11 },
  { x: 15, z: 22 },
  { x: 21, z: 37 },
  { x: 53, z: 24 },
  { x: 58, z: 48 },
];

export const LOGS = [
  { x: 22, z: 24 },
  { x: 48, z: 36 },
  { x: 30, z: 66 },
  { x: 12, z: 14 },
  { x: 17, z: 33 },
  { x: 29.3, z: 42.27 },
];

export const HOLLOW_LOGS=[...LOGS.slice(1),...RIVER_LOGS];
export function logMouth(p: Point) {
  return HOLLOW_LOGS.find(log=>Math.abs(Math.abs(p.x-log.x)-1.92)<.76 && Math.abs(p.z-log.z)<.6);
}

export const PORCH_EDGE=3;
// The brass strip at the outer edge of the deck is the safe line.
export function cabinZone(p: Point) {
  return CABINS.find(c=>Math.abs(p.x-c.x)<2.55 && p.z>c.z-2.15 && p.z<c.z+PORCH_EDGE);
}

export function refuge(p: Point) {
  return CABINS.find(c=>Math.abs(p.x-c.x)<2.1 && p.z>c.z-1.7 && p.z<c.z+1.75);
}

/** The ring of flat stones by the Cedar Run trailhead. `worlds/valley.rt` has the same. */
export const RING: Point = { x: -114, z: 47 };
/** Where somebody wakes who ran out of air on another world. */
export const WAKES: Point = { x: -113.4, z: 53.2 };
/** The glade round the ring. Whoever set up the stones felled what stood here. */
export const inGlade = (x: number, z: number) => Math.hypot((x + 112.5) / 9, (z - 49) / 9.5) < 1;

/** The Outfitter's stall beside it, which looks at the ring. `ahead` is the way it looks. */
export const STALL = { x: -117.91, z: 45.95, turn: 1.309, ahead: [.966, .259] as const };
function inStall(x: number, z: number, radius: number) {
  const dx = x - STALL.x, dz = z - STALL.z, [east, south] = STALL.ahead;
  const front = dx * east + dz * south, side = dx * south - dz * east;
  return Math.abs(side) < 1.2 + radius && front < .26 + radius && front > -1.45 - radius;
}

export function atRange(p: Point) {
  const c=refuge(p);
  return c && Math.hypot(p.x-c.x-1.35,p.z-c.z+.55)<1.55;
}

export function gateRefuge(x: number,z: number) {
  return !mineAt(x) && (x < MIN_X+14 || FINISHES.some(g=>x>=g.x-7 && Math.abs(z-g.z)<=5));
}

// Exit immunity and spawn protection are timers, not physical refuges.
export function sweepZone(p: Point) {
  return Boolean(cabinZone(p)) || gateRefuge(p.x,p.z);
}

const HIKER_RADIUS = 0.38;
const SNAKE_RADIUS = 0.22;
const CAVE_WALLS = [
  [-1.8, -0.2, 1.8],
  [1.8, -0.1, 1.9],
  [0.1, -1.6, 1.7],
];

/** A gap this wide lets a hiker through with room to spare. */
const GAP = 1.1;
/** The longest wall that trees and rocks may make together, corner to corner. */
const CLUMP = 5;

/** How far a trunk or a boulder reaches from its center. */
function stoutness({ kind, scale }: Spot) {
  return kind > 0.9 ? 0.7 * (0.7 + kind) : (kind > 0.72 ? 0.32 : 0.28) * scale;
}

/**
 * Trees and rocks too close to walk between, together. A new one that would
 * make a clump too long is not planted, so off the trail there is always a way
 * around. The server plants the same forest.
 */
class Clumps {
  private spots: { x: number; z: number; size: number; clump: number }[] = [];
  private boxes: [number, number, number, number][] = [];

  plant(x: number, z: number, size: number) {
    const box: [number, number, number, number] = [x - size, z - size, x + size, z + size];
    const joined = new Set<number>();
    for (const spot of this.spots) {
      if (Math.hypot(x - spot.x, z - spot.z) - size - spot.size < GAP) joined.add(spot.clump);
    }
    for (const clump of joined) {
      const [left, near, right, far] = this.boxes[clump]!;
      box[0] = Math.min(box[0], left);
      box[1] = Math.min(box[1], near);
      box[2] = Math.max(box[2], right);
      box[3] = Math.max(box[3], far);
    }
    if (joined.size && Math.hypot(box[2] - box[0], box[3] - box[1]) > CLUMP) return false;
    const clump = this.boxes.push(box) - 1;
    for (const spot of this.spots) if (joined.has(spot.clump)) spot.clump = clump;
    this.spots.push({ x, z, size, clump });
    return true;
  }
}

let forestCache: Forest | null = null;

/** Nothing grows in a cave. */
export const inCave = (x: number, z: number) => CAVES.some((cave) => Math.hypot(x - cave.x, z - cave.z) < 2);

export function forestLayout(): Forest {
  if (forestCache) return forestCache;
  const rand = mulberry32(2026);
  const pines: Spot[] = [];
  const oaks: Spot[] = [];
  const rocks: Spot[] = [];
  const brush: Spot[] = [];
  const grass: Spot[] = [];
  const clumps = new Clumps();
  for (let n = 0; n < 2900; n += 1) {
    const x = MIN_X + 1.5 + rand() * (MAX_X - MIN_X - 3);
    const z = 1.5 + rand() * 77;
    if (inForestRiver(x, z) || MINES.some(m => Math.hypot(x-m.x,z-m.z) < 6.5)) continue;
    if (Math.hypot(x - 20, z - 58) < 7 || Math.hypot(x - 50, z - 18) < 5 || Math.hypot(x - 28, z - 30) < 4.2) continue;
    if (nearTrail(x, z, 2.35)) continue;
    if ([...STARTS, ...FINISHES].some(gate => Math.hypot(x - gate.x, z - gate.z) < 8)) continue;
    if (Math.hypot(x - 6, z - 6) < 7 || Math.hypot(x - 6, z - 40) < 7 || Math.hypot(x - 10, z - 72) < 7) continue;
    if (Math.hypot(x - 19, z - 16.5) < 5.2 || Math.hypot(x - 51, z - 52.5) < 5.2) continue;
    if (Math.hypot(x - MINE.x, z - MINE.z) < 6.2) continue;
    if (Math.abs(x - MINE.x) < 4.2 && z > MINE.z && z < MINE.z + 8) continue;
    const spot = { x, z, kind: rand(), scale: 0.85 + rand() * 0.7 };
    // Nothing grows in a cave. The rest of the forest grows as if nobody had felled anything.
    if (!clumps.plant(x, z, stoutness(spot)) || inGlade(x, z) || inCave(x, z)) continue;
    if (spot.kind > 0.9) rocks.push(spot);
    else if (spot.kind > 0.72) oaks.push(spot);
    else pines.push(spot);
  }
  for (let n = 0; n < 1300; n += 1) {
    const x = MIN_X + 2 + rand() * (MAX_X - MIN_X - 4);
    const z = 2 + rand() * 76;
    if (inForestRiver(x, z) || onTrail(x, z) || MINES.some(m => Math.hypot(x-m.x,z-m.z)<5)) continue;
    if (Math.hypot(x - MINE.x, z - MINE.z) < 5.4) continue;
    if (Math.abs(x - MINE.x) < 3.6 && z > MINE.z && z < MINE.z + 7.2) continue;
    const plant = { x, z, kind: rand(), scale: 0.7 + rand() * 0.8 };
    if (!inGlade(x, z) || Math.hypot(x - RING.x, z - RING.z) > 9.5) brush.push(plant);
  }
  for (let n = 0; n < 5300; n += 1) {
    const x = MIN_X + 1 + rand() * (MAX_X - MIN_X - 2);
    const z = 1 + rand() * 78;
    if (inForestRiver(x, z) || onTrail(x, z) || MINES.some(m => Math.hypot(x-m.x,z-m.z)<5)) continue;
    grass.push({ x, z, kind: rand(), scale: 0.55 + rand() * 0.7 });
  }
  forestCache = { pines, oaks, rocks, brush, grass };
  return forestCache;
}

export function resolveMove(fromX: number, fromZ: number, toX: number, toZ: number, role: Role, opts: Moves = {}): Point {
  const dx = toX - fromX;
  const dz = toZ - fromZ;
  const dist = Math.hypot(dx, dz);
  const steps = Math.max(1, Math.ceil(dist / 0.18));
  let x = fromX;
  let z = fromZ;
  let escaping = blocked(fromX, fromZ, role, opts);
  for (let i = 1; i <= steps; i += 1) {
    const nx = fromX + (dx * i) / steps;
    const nz = fromZ + (dz * i) / steps;
    if (!blocked(nx, nz, role, opts)) {
      x = nx;
      z = nz;
      escaping = false;
      continue;
    }
    if (escaping) {
      x = nx;
      z = nz;
      continue;
    }
    if (nx !== x && !blocked(nx, z, role, opts)) {
      x = nx;
      continue;
    }
    if (nz !== z && !blocked(x, nz, role, opts)) {
      z = nz;
      continue;
    }
    break;
  }
  return { x, z };
}

export function blocked(x: number, z: number, role: Role, opts: Moves = {}): boolean {
  const radius = role === "snake" ? SNAKE_RADIUS : HIKER_RADIUS;
  const mine = mineAt(x);
  if (mine) return mineBlocked(mine,x,z,radius);
  if (role==="snake" && (gateRefuge(x,z) || cabinZone({x,z}))) return true;
  // Keep the porch and the approach clear even when a snake is hidden.
  for (const c of CABINS) {
    if (Math.abs(x-c.x-1.35)<.53+radius && Math.abs(z-c.z+.55)<.34+radius) return true;
  }
  if (CABINS.some((cabin) => inCabinWall(x, z, cabin, radius))) return true;
  if (CAVES.some((cave) => inCaveWall(x, z, cave, radius))) return true;
  if (inMineWall(x, z, radius) || inStall(x, z, radius)) return true;
  if (SIGNS.some(([px,pz]) => nearCircle(x,z,px,pz,radius+0.13))) return true;
  for (const gate of [...STARTS,...FINISHES]) {
    const px = gate.x + ((STARTS as Point[]).includes(gate) ? 6 : 0);
    if (Math.hypot(x-px,Math.abs(z-gate.z)-2.35) < radius+0.13) return true;
  }
  if (!opts.climb && !(opts.jump && role === "snake") && inCliffFace(x, z)) return true;
  const forest = forestLayout();
  for (const tree of forest.pines) {
    if (nearCircle(x, z, tree.x, tree.z, 0.28 * tree.scale + radius)) return true;
  }
  for (const tree of forest.oaks) {
    if (nearCircle(x, z, tree.x, tree.z, 0.32 * tree.scale + radius)) return true;
  }
  if (role === "snake") return false;
  if (opts.jump) return false;
  if (inRiverBank(x, z, radius)) return true;
  for (const rock of forest.rocks) {
    if (nearCircle(x, z, rock.x, rock.z, 0.7 * (0.7 + rock.kind) + radius)) return true;
  }
  for (const rock of RIVER_ROCKS) {
    if (nearCircle(x, z, rock.x, rock.z, 0.72 + radius)) return true;
  }
  for (const stump of STUMPS) {
    if (nearCircle(x, z, stump.x, stump.z, 0.4 + radius)) return true;
  }
  for (const log of LOGS) {
    if (nearLog(x, z, log.x, log.z, radius)) return true;
  }
  for (const log of RIVER_LOGS) {
    if (nearLog(x, z, log.x, log.z, radius)) return true;
  }
  return false;
}

export function clearPath(a: Point,b: Point) {
  const steps = Math.ceil(Math.hypot(a.x-b.x,a.z-b.z)/.4);
  for (let i=1;i<steps;i++) {
    if (blocked(a.x+(b.x-a.x)*i/steps,a.z+(b.z-a.z)*i/steps,"snake")) return false;
  }
  return true;
}

export function nearClimb(x: number, z: number) {
  if (x > 66.4 && x < 70.2) return true;
  return CABINS.some((cabin) => Math.abs(x - cabin.x) < 2.3 && z > cabin.z + 1.4 && z < cabin.z + 3.1);
}

export function inRiver(x: number, z: number) {
  return x > 35 && x < 45;
}

export function inPond(x: number, z: number) {
  return Math.hypot(x - 20, z - 58) < 5.6
    || Math.hypot(x - 50, z - 18) < 3.7
    || Math.hypot(x - 28, z - 30) < 3.2;
}

export function inWater(x: number, z: number) {
  return inRiver(x, z) || inPond(x, z);
}

export function waterMode(x: number, z: number): "swim" | "wade" | null {
  if (inRiver(x, z) && x > 37.2 && x < 42.8) return "swim";
  if (inWater(x, z)) return "wade";
  return null;
}

export function waterSurface(x: number, z: number) {
  if (inRiver(x, z)) return -0.18;
  if (inPond(x, z)) return -0.08;
  return null;
}

export function onTrail(x: number, z: number) {
  for (const [x1, z1, x2, z2] of TRAILS) {
    if (segmentDistance(x, z, x1, z1, x2, z2) < 1.2) return true;
  }
  return false;
}

export function nearTrail(x: number, z: number, width: number) {
  for (const [x1, z1, x2, z2] of TRAILS) {
    if (segmentDistance(x, z, x1, z1, x2, z2) < width) return true;
  }
  return false;
}

function inForestRiver(x: number, z: number) {
  return inRiver(x, z);
}

function inRiverBank(x: number, z: number, radius: number) {
  if (onTrail(x, z) || nearTrail(x, z, 1.5)) return false;
  return Math.abs(x - 34.6) < 0.35 + radius || Math.abs(x - 45.4) < 0.35 + radius;
}

function inCabinWall(x: number, z: number, cabin: Point, radius: number) {
  const lx = x - cabin.x;
  const lz = z - cabin.z;
  const halfX = 2.1;
  const halfZ = 1.7;
  const thick = 0.2;
  if (Math.abs(lx) >= halfX + radius || Math.abs(lz) >= halfZ + radius) return false;
  const inDoor = Math.abs(lx) < 0.42 && lz > halfZ - thick - radius && lz < halfZ + 1.5;
  if (inDoor) return false;
  const inside = Math.abs(lx) < halfX - thick - radius && Math.abs(lz) < halfZ - thick - radius;
  return !inside;
}

function inCaveWall(x: number, z: number, cave: Point, radius: number) {
  const lx = x - cave.x;
  const lz = z - cave.z;
  const mouth = Math.abs(lx) < 0.7 && lz > 0.2 && lz < 2.4;
  const chamber = Math.abs(lx) < 1.25 && lz > -1.55 && lz < 1.15;
  if (mouth || chamber) return false;
  return CAVE_WALLS.some(([dx, dz, size]) => nearCircle(x, z, cave.x + dx, cave.z + dz, size * 0.82 + radius));
}

function inMineWall(x: number,z: number,radius: number) {
  return MINES.some(mine => {
    const dx = Math.abs(x-mine.x);
    const dz = z-mine.z;
    if (dx < 1.2 && dz >= 0.7) return false;
    return dx < 3.2+radius && dz >= -3.6-radius && dz < 2.2+radius;
  });
}

function inCliffFace(x: number, z: number) {
  if (x <= 68.35 || x >= 77) return false;
  if (onTrail(x, z) || nearTrail(x, z, 2.1)) return false;
  if (Math.hypot(x - 70, z - 54) < 3.4) return false;
  if (x > 60 && x < 68 && z > 58 && z < 66) return false;
  return true;
}

function nearCircle(x: number, z: number, cx: number, cz: number, reach: number) {
  return Math.hypot(x - cx, z - cz) < reach;
}

function nearLog(x: number, z: number, cx: number, cz: number, radius: number) {
  const nearestX = Math.max(cx - 1.3, Math.min(cx + 1.3, x));
  return Math.hypot(x - nearestX, z - cz) < 0.28 + radius;
}

function segmentDistance(x: number, z: number, x1: number, z1: number, x2: number, z2: number) {
  const dx = x2 - x1;
  const dz = z2 - z1;
  const len = dx * dx + dz * dz || 1;
  const t = Math.max(0, Math.min(1, ((x - x1) * dx + (z - z1) * dz) / len));
  return Math.hypot(x - (x1 + dx * t), z - (z1 + dz * t));
}

function mulberry32(seed: number) {
  let state = seed;
  return () => {
    state |= 0;
    state = (state + 0x6d2b79f5) | 0;
    let next = Math.imul(state ^ (state >>> 15), 1 | state);
    next = (next + Math.imul(next ^ (next >>> 7), 61 | next)) ^ next;
    return ((next ^ (next >>> 14)) >>> 0) / 4294967296;
  };
}
