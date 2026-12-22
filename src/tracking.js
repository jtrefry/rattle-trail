// Copyright 2026 James Trefry
// SPDX-License-Identifier: MIT

import { sha256 } from "@noble/hashes/sha256";
import { bytesToHex, hexToBytes } from "@noble/hashes/utils";
import { blocked, inWater, onTrail, nearTrail, MIN_X, FINISHES, CABINS, CAVES } from "./layout.js";
import { MINES } from "./mines.js";
import { GUIDE } from "./field-guide.js";

// Only the selected habitat description is sent to a player with a matching clue.
const habitats = [
  [-102,-60,5,25,"Pine Ridge","Follow the northern path west of the first fork."],
  [-99,-57,28,51,"Cedar Run","Search the side trails around the first cedar junction."],
  [-98,-61,53,75,"Miner’s Bend","Check both sides of the southern bend west of Juniper."],
  [-48,5,5,28,"Upper switchback","Search the northern switchback east of Juniper."],
  [-47,3,30,53,"Cedar hollow","Follow the middle path toward the western cabin."],
  [-46,10,54,75,"Juniper flats","Look along the south trail east of Juniper mine."],
  [6,33,6,36,"Cabin pond","Check dry ground between the western cabin and the river."],
  [5,33,44,75,"South pond","Search the brush around the pond west of the lower crossing."],
  [48,83,5,32,"East bank","Check the trails east of the northern river crossing."],
  [76,123,6,27,"North fork","Search where the northern trail splits east of the river."],
  [77,124,30,53,"Gravel fork","Follow the central trail east from the river to its bend."],
  [76,121,54,75,"Old mine flats","Look along the southern path east of the Old mine."],
  [129,181,5,28,"High ridge","Search the last northern switchbacks before the gates."],
  [130,181,29,51,"Last junction","Search both sides of the last central junction."],
  [128,181,52,75,"South scree","Follow the last southern bend before the gates."],
];

export function draw(limit) {
  if (!Number.isSafeInteger(limit) || limit<1 || limit>2**32) throw new RangeError("Invalid draw");
  const n = new Uint32Array(1);
  do crypto.getRandomValues(n); while (n[0] >= 2**32 - 2**32 % limit);
  return n[0] % limit;
}

const exclusions = [...CABINS,...CAVES,...MINES];
// Keep the entire eight-meter nest beyond the edges of each sanctuary,
// including cabin porches, mine exits and the river practice landing.
export function nestClear(x,z) {
  return Number.isFinite(x) && Number.isFinite(z) && x>MIN_X+24 &&
    FINISHES.every(g=>Math.hypot(Math.max(0,g.x-7-x),Math.max(0,Math.abs(z-g.z)-5))>10) &&
    CABINS.every(c=>Math.hypot(x-c.x,z-c.z-2)>16 && Math.hypot(x-c.x,z-c.z)>15) &&
    MINES.every(m=>Math.hypot(x-m.x,z-m.z-3.5)>13) && Math.hypot(x-24.7,z-40)>10;
}

export function safeNest(x,z) {
  return nestClear(x,z) && safe(x,z);
}

function safe(x,z) {
  return !inWater(x,z) && !exclusions.some(p=>Math.hypot(x-p.x,z-p.z)<5)
    && !blocked(x,z,"hiker") && !blocked(x,z,"snake");
}

function site(seed,version) {
  const bytes = hexToBytes(seed);
  if (bytes[0] >= 256 - 256 % habitats.length) return null;
  const zone = bytes[0] % habitats.length;
  const [west,east,north,south] = habitats[zone];
  const x = west + (east-west)*(bytes[1]*256+bytes[2])/65536;
  const z = north + (south-north)*(bytes[3]*256+bytes[4])/65536;
  if (onTrail(x,z) || !nearTrail(x,z,11)) return null;
  // Existing proofs commit to the original coordinates, even where a
  // subsequent rule change requires a new nest.
  if (!safe(x,z) || (version===2 && !nestClear(x,z))) return null;
  return {x,z,zone};
}

const commit = (id,seed,version)=>bytesToHex(sha256(JSON.stringify(["trail-v"+version,id,seed])));

export function verifySpawn(proof,previousCommitment) {
  if (!proof || !/^[0-9a-f]{64}$/.test(proof.seed) || proof.commitment!==previousCommitment ||
      ![1,2].includes(proof.version ?? 1) || commit(proof.id,proof.seed,proof.version ?? 1)!==previousCommitment) return false;
  const point = site(proof.seed,proof.version ?? 1);
  return Boolean(point && point.x===proof.x && point.z===proof.z);
}

export function placeSnake(snake,others,now=Date.now()) {
  for (let i=0;i<512;i++) {
    const seed = bytesToHex(crypto.getRandomValues(new Uint8Array(32)));
    const point = site(seed,2);
    if (!point || others.some(s=>s!==snake && s.proof && Math.hypot(point.x-s.x,point.z-s.z)<4)) continue;
    const {x,z,zone} = point;
    const proof = {version:2,id:snake.id,seed,x,z,commitment:commit(snake.id,seed,2)};
    const lead = GUIDE.find(entry=>entry.id===snake.traits.lineage) ||
      GUIDE.find(entry=>entry.pattern===snake.traits.pattern);
    Object.assign(snake,{x,z,homeX:x,homeZ:z,zone,proof,tracks:[],nextMove:now+5000,
      clue:lead?.id || GUIDE[draw(GUIDE.length)].id});
    return snake;
  }
  throw new Error("No free birth cover");
}

export function hintFor(snake) {
  const [,,,,habitat,hint] = habitats[snake.zone];
  return {habitat,hint,pattern:snake.traits.pattern};
}

// Difficulty is shared, so opening a new wallet cannot reset it.
export function pressure(claimed) {
  return Math.min(3,Math.floor(Math.log2(1+claimed/3)));
}

export function clearPath(a,b) {
  const steps = Math.ceil(Math.hypot(a.x-b.x,a.z-b.z)/.4);
  for (let i=1;i<steps;i++) {
    if (blocked(a.x+(b.x-a.x)*i/steps,a.z+(b.z-a.z)*i/steps,"snake")) return false;
  }
  return true;
}

export function wander(snake,now,level) {
  snake.tracks = snake.tracks.filter(t=>t.until>now);
  if (now<snake.nextMove) return;
  snake.nextMove = now+12000+draw(10001);
  const [west,east,north,south] = habitats[snake.zone];
  for (let i=0;i<10;i++) {
    const angle = draw(360)*Math.PI/180;
    const step = 1.6+draw(210)/100;
    const x = snake.x+step*Math.cos(angle), z = snake.z+step*Math.sin(angle);
    if (x<west || x>east || z<north || z>south || !safeNest(x,z)) continue;
    if (now-snake.bornAt<86400000 && Math.hypot(x-snake.homeX,z-snake.homeZ)>6) continue;
    if (!clearPath(snake,{x,z}) || [1,2,3].some(i=>!nestClear(snake.x+(x-snake.x)*i/4,snake.z+(z-snake.z)*i/4))) continue;
    const kind = draw(9)===0 ? "Shed skin" : onTrail(snake.x,snake.z) ? "Slither marks" : "Disturbed leaves";
    const direction = ["east","south","west","north"][(Math.round(angle*2/Math.PI))%4];
    snake.tracks.push({id:crypto.randomUUID(),x:snake.x,z:snake.z,kind,direction,
      at:now,until:now+90000-level*15000});
    snake.x=x;
    snake.z=z;
    break;
  }
}

export function evidence(player,snakes,level,now) {
  const nearby=[];
  for (const snake of snakes) {
    for (const mark of snake.tracks) {
      if (mark.until<=now || Math.hypot(player.x-mark.x,player.z-mark.z)>9-level+(player.help || 0)*.8 || !clearPath(player,mark)) continue;
      const {id,kind,x,z,direction}=mark;
      const fresh=now-mark.at<30000-level*4000;
      nearby.push({id,kind,x,z,fresh,direction:fresh ? direction : null,at:mark.at});
    }
  }
  return nearby.sort((a,b)=>b.at-a.at).slice(0,8).map(({at,...mark})=>mark);
}

// A snake senses the general direction of nearby movement. Keep identities
// and coordinates private until the player actually reaches the animal.
export function scent(player,snakes,level,now) {
  let closest=11-level+(player.help || 0)*.8;
  let signal;
  for (const s of snakes) {
    const x=s.x-player.x,z=s.z-player.z;
    const distance=Math.hypot(x,z);
    if (distance>closest || !clearPath(player,s)) continue;
    closest=distance;
    const fresh=s.tracks?.some(t=>now-t.at<8000 && t.until>now);
    signal={sector:Math.round(Math.atan2(-x,-z)*4/Math.PI),fresh:Boolean(fresh)};
  }
  return signal;
}

export const discoveryRange=p=>(p.role==="snake" ? 5 : 4)+(p.help || 0)*.4;
export const claimRange=p=>(p.role==="snake" ? 3.25 : 3)+(p.help || 0)*.1;
export const bondTime=p=>2400-(p.help || 0)*200;

export function canBond(p,s,now) {
  return p.role==="snake" && !p.finished && !p.hollow && !p.passage && !p.latched &&
    !(now<p.jumpUntil) && p.discovered.has(s.id) &&
    Math.hypot(p.x-s.x,p.z-s.z)<=claimRange(p) && clearPath(p,s);
}
