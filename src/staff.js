// Copyright 2026 James Trefry
// SPDX-License-Identifier: MIT
import { blocked, cabinZone, PORCH_EDGE, sweepZone, atRange, protectedHiker, resolveMove, inWater, MIN_X, MAX_X } from "./layout.js";
import { clearPath, draw } from "./tracking.js";
import { mineAt } from "./mines.js";
import { practiceActor } from "./practice.js";
import { recoverBite } from "./fishing.js";

const distance=(a,b)=>Math.hypot(a.x-b.x,a.z-b.z);
// A snake cannot walk into a refuge. Test the fork's path against
// physical walls rather than treating that invisible boundary as a wall.
function edgeGuard(p,s,now) {
  if (now-(s.movedAt ?? s.rattledAt ?? 0)<1000 || sweepZone(s)) return false;
  const cabin=cabinZone(p);
  if (cabin) {
    const dx=Math.max(0,Math.abs(s.x-cabin.x)-2.55);
    const dz=Math.max(0,cabin.z-2.15-s.z,s.z-cabin.z-PORCH_EDGE);
    if (Math.hypot(dx,dz)>.6) return false;
  }
  for(let i=1;i<=12;i++) {
    if(blocked(p.x+(s.x-p.x)*i/12,p.z+(s.z-p.z)*i/12,"hiker")) return false;
  }
  return true;
}

export function forkTarget(game,p,now) {
  if (p.kit?.hand!=="staff" || p.cellar || p.role!=="hiker" || p.finished || p.line || p.carry || now<p.spawnUntil ||
      now<p.staffUntil || now<p.stumbleUntil || now<p.kit?.busy || now<p.miningUntil) return;
  const safe=sweepZone(p);
  if (!safe && protectedHiker(p,now)) return;
  let nearest,range=2;
  function consider(s) {
    const gap=distance(p,s);
    if (gap>range || (s.hidden && safe) || s.snake?.stage==="newborn" || s.finished || s.passage || s.hollow ||
        s.latched || s.carriedBy || now<s.jumpUntil || now<s.stunUntil) return;
    if (safe ? !edgeGuard(p,s,now) : s.stance!=="coil" || !clearPath(p,s)) return;
    nearest=s;
    range=gap;
  }
  if (!p.cabinDrill) for(const s of game.players.values()) if(s.role==="snake") consider(s);
  for(const spot of game.snakeSites(p)) {
    const s=p.encounters.get(spot.id) || spot;
    if ((s.hidden && !mineAt(s.x)) || (!s.role && spot.porch)) continue;
    consider(s.role ? s : {...spot,stance:"coil"});
  }
  return nearest;
}

function tell(game,p,message) {
  if (p.ws) game.send(p.ws,{type:"notice",message});
}

export function releaseStaff(p,now) {
  const s=p?.carry;
  if (!s) return;
  // Carrying is the only way inside a protected cabin. Never strand the
  // snake in a wall, behind a gate or in somebody else's safe area.
  const pos=blocked(p.x,p.z,"snake") ? s.lastClear : p;
  Object.assign(s,{x:pos.x,z:pos.z,movedAt:now,carriedBy:null,hidden:false,stance:"crawl",
    stunUntil:now+1300,cooldownUntil:Math.max(s.cooldownUntil || 0,now+1300),water:inWater(pos.x,pos.z) ? "swim" : null});
  p.carry=null;
  p.staffUntil=now+2500;
}

export function staff(game,p,now) {
  if (p.cellar || p.role!=="hiker" || p.finished || p.line || now<p.staffUntil || now<p.stumbleUntil ||
      now<p.kit.busy || now<p.miningUntil) return;
  if (p.carry) {
    const s=p.carry;
    const cup=atRange(p) && !p.kit.doseUsed && !p.kit.doseReady;
    if (cup) {
      p.kit.doseUsed=recoverBite(p);
      p.kit.doseReady=!p.kit.doseUsed;
    }
    releaseStaff(p,now);
    tell(game,p,cup ? (p.kit.doseReady ? "Cabin dose prepared · Return if bitten" : "Cabin dose used · One bite healed") : "Snake released");
    tell(game,s,"Released · Return to cover");
    return;
  }
  if (atRange(p) && p.kit.doseReady && recoverBite(p)) {
    p.kit.doseReady=false;
    p.kit.doseUsed=true;
    return tell(game,p,"Cabin dose used · One bite healed");
  }
  const target=forkTarget(game,p,now);
  if (!target) return tell(game,p,sweepZone(p) ? "Wait for a guard at the edge" : "Move within 2 m of a coiled snake");
  const s=target.role ? target : practiceActor(p,target,now);
  p.sweepChase=null;
  p.carry=s;
  Object.assign(s,{carriedBy:p,hidden:false,hiding:false,bond:null,stance:"crawl",lastClear:{x:s.x,z:s.z},
    heldAt:now,flashAt:now+10000,attempted:false,boostUntil:0});
  tell(game,p,"Snake lifted · Q to release or visit the cabin cup");
  tell(game,s,"Watch the fangs · Strike when they flash");
}

// A single timed snap per ten-second cycle. Pressing early spends it.
// Neither side can extend captivity by idling or spamming inputs.
export function updateStaff(game,p,now,attempt=false) {
  const s=p?.carry;
  if (!s) return;
  s.x=p.x;
  s.z=p.z;
  if (!blocked(p.x,p.z,"snake")) s.lastClear={x:p.x,z:p.z};
  if (p.finished || now-s.heldAt>=34000) return releaseStaff(p,now);
  if (now>=s.flashAt+850) {
    s.flashAt+=10000*Math.ceil((now-s.flashAt-849)/10000);
    s.attempted=false;
  }
  if (s.attempted || (!attempt && (s.ws || now<s.flashAt))) return;
  s.attempted=true;
  if (now<s.flashAt || protectedHiker(p,now) || (!s.ws && draw(2))) {
    tell(game,s,"Missed · Wait for the next flash");
    return;
  }
  releaseStaff(p,now);
  game.biteHiker(p,now,1500);
  if (s.ws) {
    game.scoreSnake(s,p);
    game.send(s.ws,{type:"strike",outcome:"bite",bites:p.bites});
  }
  if (p.bites>=3) {
    const failed=game.failRun(p,Boolean(s.ws));
    game.ctx.waitUntil?.(failed);
  }
}

// Track actual closing movement outside the refuge. A parked snake, a
// passerby and a snake already backing away are not pursuing this hiker.
export function notePursuit(p,s,from,now) {
  if (p.role!=="hiker" || p.finished || s.snake?.stage==="newborn" || mineAt(p.x) ||
      protectedHiker(p,now) || distance(p,s)>11) return;
  const step=distance(from,s);
  if (step<.001) return;
  const dot=(p.x-from.x)*p.facingX+(p.z-from.z)*p.facingZ;
  if (distance(p,from)-distance(p,s)<step*.55 || dot<=0 || !(now-p.movedAt<750)) {
    p.pursuers?.delete(s.id);
    return;
  }
  p.pursuers ||= new Map();
  for (const [id,track] of p.pursuers) if(now-track.at>2200) p.pursuers.delete(id);
  const prev=p.pursuers.get(s.id);
  const progress=prev && now-prev.at<500 ? prev.progress : 0;
  p.pursuers.set(s.id,{at:now,progress:progress+step});
}

export function crossRefuge(p,from,now) {
  if (sweepZone(from)===sweepZone(p)) return;
  p.sweepChase=null;
  if(sweepZone(p) && p.pursuers?.size) {
    const ids=new Set();
    for (const [id,t] of p.pursuers) if(now-t.at<=2200 && t.progress>=.35) ids.add(id);
    if(ids.size) p.sweepChase={ids,until:now+3500};
  }
  p.pursuers?.clear();
}

export function sweepTargets(game,p,now) {
  if (!sweepZone(p) || p.role!=="hiker" || p.kit?.hand!=="staff" || p.cellar || p.finished ||
      p.line || p.carry || now<p.sweepUntil || now<p.stumbleUntil || now<p.kit.busy) return [];
  const targets=[];
  const chase=now<p.sweepChase?.until && p.sweepChase.ids;
  const actors=p.cabinDrill ? [] : [...game.players.values()];
  for(const s of [...actors,...p.encounters.values()]) {
    if (s.role!=="snake" || s.snake?.stage==="newborn" || s.finished || s.passage || s.hollow ||
        s.latched || s.carriedBy || now<s.stunUntil || distance(p,s)>8) continue;
    // A guard can wait out a chase timer. Only a visible snake right
    // outside the porch, reachable without crossing walls, qualifies.
    if (!(chase && chase.has(s.id)) && !(cabinZone(p) && !s.hidden && edgeGuard(p,s,now))) continue;
    targets.push(s);
  }
  return targets;
}

export function sweep(game,p,now) {
  let count=0;
  for (const s of sweepTargets(game,p,now)) {
    const d=distance(s,p) || 1;
    const dx=(s.x-p.x)/d,dz=(s.z-p.z)/d;
    const x=s.x,z=s.z;
    const end=resolveMove(x,z,Math.max(MIN_X+1,Math.min(MAX_X-1,x+dx*9)),Math.max(1,Math.min(79,z+dz*9)),"snake");
    Object.assign(s,end,{movedAt:now,stance:"crawl",hidden:false,hiding:false,bond:null,aim:null,stunUntil:now+2200,
      cooldownUntil:Math.max(s.cooldownUntil || 0,now+2200),flungAt:now,flingFrom:{x,z},
      water:inWater(end.x,end.z) ? "swim" : null});
    count++;
  }
  if (!count) return;
  p.sweepChase=null;
  p.sweepUntil=now+12000;
  tell(game,p,"Path cleared · "+count+" pushed away");
}
