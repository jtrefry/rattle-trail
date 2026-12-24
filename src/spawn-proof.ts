// Copyright 2026 James Trefry
// SPDX-License-Identifier: MIT
// Lets a player check a birth draw at home. It follows the same steps as
// server/src/game/tracking.rt.
import { createHash } from "node:crypto";
import { blocked, inWater, onTrail, nearTrail, MIN_X, FINISHES, CABINS, CAVES } from "./layout.ts";
import type { Proof } from "./client/api.ts";
import { MINES, mineAt } from "./mines.ts";


// The habitats' edges: west, east, north, south.
const habitats=[
  [-102,-60,5,25],
  [-99,-57,28,51],
  [-98,-61,53,75],
  [-48,5,5,28],
  [-47,3,30,53],
  [-46,10,54,75],
  [6,33,6,36],
  [5,33,44,75],
  [48,83,5,32],
  [76,123,6,27],
  [77,124,30,53],
  [76,121,54,75],
  [129,181,5,28],
  [130,181,29,51],
  [128,181,52,75],
  // The mines, since version 3.
  [-493,-367,62,104],
  [-493,-367,10,54],
  [-743,-631,62,100],
  [-743,-631,10,54],
];
const OUTDOORS=15;

const exclusions = [...CABINS,...CAVES,...MINES];
// Keep the entire eight-meter nest beyond the edges of each sanctuary,
// including cabin porches, mine exits and the river practice landing.
function nestClear(x: number,z: number) {
  const mine=mineAt(x);
  if (mine) return Number.isFinite(z) && Math.hypot(x-mine.exit.x,z-mine.exit.z)>10;
  return Number.isFinite(x) && Number.isFinite(z) && x>MIN_X+24 &&
    FINISHES.every(g=>Math.hypot(Math.max(0,g.x-7-x),Math.max(0,Math.abs(z-g.z)-5))>10) &&
    CABINS.every(c=>Math.hypot(x-c.x,z-c.z-2)>16 && Math.hypot(x-c.x,z-c.z)>15) &&
    MINES.every(m=>Math.hypot(x-m.x,z-m.z-3.5)>13) && Math.hypot(x-24.7,z-40)>10;
}

function safe(x: number,z: number) {
  return !inWater(x,z) && !exclusions.some(p=>Math.hypot(x-p.x,z-p.z)<5)
    && !blocked(x,z,"hiker") && !blocked(x,z,"snake");
}

function site(seed: string,version: number) {
  const bytes = Buffer.from(seed,"hex");
  const count = version<3 ? OUTDOORS : habitats.length;
  if (bytes[0] >= 256 - 256 % count) return null;
  const zone = bytes[0] % count;
  const [west,east,north,south] = habitats[zone];
  const x = west + (east-west)*(bytes[1]*256+bytes[2])/65536;
  const z = north + (south-north)*(bytes[3]*256+bytes[4])/65536;
  if (!mineAt(x) && (onTrail(x,z) || !nearTrail(x,z,11))) return null;
  // Existing proofs commit to the original coordinates, even where a
  // subsequent rule change requires a new nest.
  if (!safe(x,z) || (version>=2 && !nestClear(x,z))) return null;
  return {x,z,zone};
}

const commit = (id: string,seed: string,version: number)=>createHash("sha256").update(JSON.stringify(["trail-v"+version,id,seed])).digest("hex");

export function verifySpawn(proof: Omit<Proof,"version"> & {version?: number},previousCommitment: string | undefined) {
  if (!proof || !/^[0-9a-f]{64}$/.test(proof.seed) || proof.commitment!==previousCommitment ||
      ![1,2,3].includes(proof.version ?? 1) || commit(proof.id,proof.seed,proof.version ?? 1)!==previousCommitment) return false;
  const point = site(proof.seed,proof.version ?? 1);
  return Boolean(point && point.x===proof.x && point.z===proof.z);
}
