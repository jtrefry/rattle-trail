// Copyright 2026 James Trefry
// SPDX-License-Identifier: MIT
import { mineAt } from "./mines.js";
import { fissures } from "./passages.js";
import { PORCH_EDGE, forestLayout, blocked, resolveMove, inWater, waterMode, MIN_X, MAX_X } from "./layout.js";
import { footing } from "./balance.js";
import { defaultLook } from "./look.js";
import { clearPath, draw } from "./tracking.js";

export const ambushes = [
  [-87,17], [-97,40.85], [-96,68], [-39,9], [-27,36], [-37,63],
  [13,39.3], [28,19], [27,63], [54,31], [61,65.6], [87,38],
  [118,12], [144,60], [167,40.9], [172,12],
].map(([x,z],i)=>({x,z,id:"practice-"+i,pursues:i%2===1}));

const distance = (a,b)=>Math.hypot(a.x-b.x,a.z-b.z);
// Choose clear pockets next to real trunks, banks and cracks. A hiker
// sees the motion of a flushing snake only after crossing its sight line.
const pockets=[
  ...fissures.map(({x,z,dx,dz})=>({x:x-dx*.6,z:z-dz*.6,cover:"rock"})),
  ...[19,40,62].flatMap(z=>[{x:37.8,z:z+1.8,cover:"river"},{x:43,z:z-2,cover:"river"}]),
];
for (const [x,z] of [[-72,23],[-45,53],[-8,17],[16,61],[74,15],[117,55],[151,25]]) {
  const tree=forestLayout().pines.filter(t=>distance(t,{x,z})<10)
    .sort((a,b)=>distance(a,{x,z})-distance(b,{x,z}))
    .find(t=>!blocked(t.x+.28*t.scale+.38,t.z,"snake"));
  if (tree) pockets.push({x:tree.x+.28*tree.scale+.38,z:tree.z,cover:"pine"});
}
export const practiceSites=[...ambushes,...pockets.filter(s=>!blocked(s.x,s.z,"snake"))
  .map((s,i)=>({...s,id:"hide-"+i,pursues:i%2===0,hidden:true}))];

export function practiceActor(p,spot,now) {
  let actor=p.encounters.get(spot.id);
  if (!actor) {
    actor={...spot,role:"snake",hidden:false,rattledAt:now,jumpUntil:0,at:now,stance:"coil"};
    p.encounters.set(spot.id,actor);
  }
  return actor;
}

// Every other cast in range of a river hide draws a real, interruptible
// approach. Use the same hook, release window and reel as human players.
export function rideLine(p,fishery,now,sites=practiceSites) {
  const line=p.line;
  if (!line?.landed || line.until || now<p.spawnUntil) return;
  if (line.rider===undefined) {
    p.casts=(p.casts || 0)+1;
    // Only the isolated drill promises a rider on alternate casts.
    const investigate=p.drill ? p.casts%2 : draw(100)<45;
    const spot=investigate && sites.find(s=>{
      const a=p.encounters.get(s.id);
      return s.cover==="river" && !a?.jumpUntil && !a?.carriedBy && !a?.latched &&
        !a?.targetId && !a?.angler?.line && !(now<a?.stunUntil) &&
        distance(a || s,line)<4.6 && clearPath(a || s,line);
    });
    line.rider=spot ? practiceActor(p,spot,now) : null;
  }
  const a=line.rider;
  if (!a || a.carriedBy || a.jumpUntil || now<a.stunUntil || a.latched) return;
  a.angler=p;
  a.hiding=false;
  a.hidden=false;
  a.stance="crawl";
  steer(a,line,2.9,Math.max(0,Math.min(.2,(now-a.at)/1000)),"snake");
  a.at=now;
  fishery.act(a,{job:"latch"},now);
}

function steer(actor,target,speed,dt,role,balance) {
  const angle=Math.atan2(target.z-actor.z,target.x-actor.x)+(balance?.angle ?? 0);
  const stride=Math.min(distance(actor,target),speed*dt)*(balance?.pace ?? 1);
  for (const offset of [0,.65,-.65,1.25,-1.25]) {
    const dx=Math.cos(angle+offset),dz=Math.sin(angle+offset);
    const x=actor.x+dx*stride,z=actor.z+dz*stride;
    if (!mineAt(actor.x) && (x<MIN_X+1 || x>MAX_X-1 || z<1 || z>79)) continue;
    const next=resolveMove(actor.x,actor.z,x,z,role);
    if (distance(next,actor)<stride*.45) continue;
    Object.assign(actor,next,{facingX:dx,facingZ:dz});
    return true;
  }
  return false;
}

// The cabin drill follows the hiker to the edge without striking. Once
// stopped there, the trainee can choose a sweep or wait to use the fork.
export function followToPorch(p,now) {
  const a=p.encounters.get("porch-chase");
  if (!a || a.flungAt || a.carriedBy || a.heldAt || now-a.rattledAt<500) return;
  const goal={x:a.porch.x,z:p.z<a.porch.z+PORCH_EDGE ? a.porch.z+PORCH_EDGE+.04 : p.z+1.55};
  const dt=Math.max(0,Math.min(.2,(now-a.at)/1000));
  a.at=now;
  a.stance="crawl";
  if (a.z<=goal.z+.001) return;
  if(steer(a,goal,7.8,dt,"snake")) a.movedAt=now;
}

// Regular hikers share this map of actors. A practice drill has its own.
export function encounterStep(player,spot,now,warn) {
  let actor=player.encounters.get(spot.id);
  if (!actor) {
    if (distance(spot,player)>(spot.reach ?? (spot.cover ? 3.6 : 6)) || !clearPath(spot,player)) return false;
    actor=practiceActor(player,spot,now);
    actor.targetId=player.id;
    actor.facingX=player.x-actor.x;
    actor.facingZ=player.z-actor.z;
    warn(actor);
  }
  if (spot.porch) {
    followToPorch(player,now);
    return false;
  }
  const dt=Math.max(0,Math.min(.2,(now-actor.at)/1000));
  actor.at=now;
  if (actor.jumpUntil || actor.latched || actor.carriedBy || now<actor.stunUntil || player.line?.rider===actor) return false;
  if (!actor.hiding && (spot.cover || spot.warning) && now-actor.rattledAt<(spot.warning ?? 500)) return false;
  const gap=distance(actor,player);
  // When a chase breaks off beside cover, settle there for a second
  // approach. A rattle exposes the hiding place before a fresh lunge.
  if (actor.hiding) {
    if (gap>(spot.reach ?? 3.5) || !clearPath(actor,player)) return false;
    Object.assign(actor,{hiding:false,hidden:false,aim:null,rattledAt:now,targetId:player.id});
    warn(actor);
    return false;
  }
  const underground=mineAt(actor.x);
  // A sentry holds the flank while the hiker is moving away. Wait for
  // a clear intercept instead of chasing around a blind corner.
  const approaching=(actor.x-player.x)*player.facingX+(actor.z-player.z)*player.facingZ;
  if(underground && !actor.returning && !actor.aim && gap>2.1) {
    if(!clearPath(actor,player)) actor.returning=true;
    else if(!spot.pursues && now-player.movedAt<260 && approaching<0 && gap<5.9 &&
        now-actor.rattledAt<(spot.patience ?? 8500)) {
      actor.stance="coil";
      return false;
    }
  }
  // A cave sentry can spring across its corridor but gives up much
  // sooner than a hunter. Sidestepping after the coil still beats the bite.
  if (!spot.pursues && (!underground || gap<=1.16)) {
    if (gap>Math.max(5,spot.reach || 0)+1) player.encounters.delete(spot.id);
    if (gap>1.16 || !clearPath(actor,player)) return false;
    actor.jumpUntil=now+500;
    return true;
  }
  const limit=underground ? (spot.pursues ? 8 : 5.9) : 4.5;
  if ((spot.cover && gap>limit) || gap>10 || distance(spot,actor)>16 || now-actor.rattledAt>(spot.patience ?? 8500)) actor.returning=true;
  if (actor.returning) {
    actor.stance="crawl";
    if (gap>5 && !actor.refuge) {
      actor.refuge=practiceSites.filter(s=>s.cover && distance(s,actor)<4.5 && clearPath(actor,s))
        .sort((a,b)=>distance(a,actor)-distance(b,actor))[0] || spot;
    }
    const target=actor.refuge || spot;
    steer(actor,target,3.5,dt,"snake");
    if (target.cover && distance(target,actor)<.4 && gap>4) {
      Object.assign(actor,{hiding:true,hidden:true,targetId:null,returning:false,stance:"coil",refuge:null});
      return false;
    }
    if (distance(actor,spot)<.3 || now-actor.rattledAt>17000) player.encounters.delete(spot.id);
    return false;
  }
  if (now-actor.rattledAt<500) return false;
  if (gap>2.1 && !actor.aim) {
    actor.stance="crawl";
    const ahead={x:player.x+(player.facingX || 0)*.75,z:player.z+(player.facingZ || 0)*.75};
    const intercept=underground && now-player.movedAt<260 && clearPath(actor,ahead);
    steer(actor,intercept ? ahead : player,inWater(actor.x,actor.z)?5.2:4.1,dt,"snake");
    return false;
  }
  // Commit to a point before lunging so a quick sidestep works.
  actor.stance="coil";
  actor.aim ||= {x:player.x,z:player.z,at:now};
  if (now-actor.aim.at<(spot.windup ?? 390)) return false;
  steer(actor,actor.aim,2.2,1,"snake");
  actor.jumpUntil=now+500;
  return distance(actor,player)<=1.15 && clearPath(actor,player);
}

export function trainingHiker(snake,mode,pace,now,yaw=-Math.PI/2) {
  if (mode==="fish") {
    const h=trainingHiker(snake,"hold",pace,now,yaw);
    if (!h) return null;
    const z=[19,40,62].sort((a,b)=>Math.abs(a-snake.z)-Math.abs(b-snake.z))[0];
    return {...h,x:34,z,mode,castAt:now+800};
  }
  if (!["search","flee","patrol","hold"].includes(mode)) return null;
  const ranges=mode==="hold" ? [snake.snake?.stage==="newborn" ? 1.1 : 1.6,1,.8] : [5,4,3,2];
  const facing=Number.isFinite(yaw) ? -yaw-Math.PI/2 : 0;
  for (let k=0;k<16;k++) for (const r of ranges) {
    const angle=facing+(k%2 ? 1 : -1)*Math.ceil(k/2)*Math.PI/8;
    const x=snake.x+r*Math.cos(angle),z=snake.z+r*Math.sin(angle);
    if (x<MIN_X+1 || x>MAX_X-1 || z<1 || z>79 || (inWater(x,z) && !inWater(snake.x,snake.z)) || blocked(x,z,"hiker") ||
        !clearPath(snake,{x,z})) continue;
    return {x,z,home:{x,z},id:"practice-tracker",name:"Rowan",mode,
      pace:[1.5,2.8,4.5].includes(pace) ? pace : 2.8,at:now,bites:0,
      look:{...defaultLook("Rowan"),shirt:"rust",pack:"sand"},cycle:0};
  }
  return null;
}

export function trackerStep(hiker,snake,now) {
  const dt=Math.max(0,Math.min(.2,(now-hiker.at)/1000));
  hiker.at=now;
  if (hiker.mode==="hold" || hiker.mode==="fish" || hiker.stumbleUntil>now || hiker.bites>=3) return;
  const gap=distance(hiker,snake);
  const sees=gap<10 && (!snake.hidden || gap<3) && clearPath(hiker,snake);
  if (sees) hiker.memory={x:snake.x,z:snake.z,until:now+4800};
  const heard=hiker.clue?.until>now;
  const signs=hiker.track?.until>now && distance(hiker,hiker.track)<5 && clearPath(hiker,hiker.track);
  let pace=hiker.pace;
  if (hiker.mode==="flee" || (hiker.mode==="search" && ((sees && gap<2.25) || hiker.fleeUntil>now))) {
    if (sees && gap<2.25) hiker.fleeUntil=now+1500;
    const danger=hiker.mode==="flee" ? snake : hiker.memory || hiker.home;
    const a=Math.atan2(hiker.z-danger.z,hiker.x-danger.x);
    hiker.target={x:hiker.x+5*Math.cos(a),z:hiker.z+5*Math.sin(a)};
    hiker.until=now+100;
    if (gap>11 && hiker.mode==="flee") return;
    pace*=1.22;
  } else if (hiker.mode==="search" && sees) {
    hiker.target=hiker.memory;
    hiker.until=now+100;
  } else if (!hiker.target || distance(hiker,hiker.target)<.4 || now>hiker.until ||
             (heard && hiker.lastSound!==hiker.clue)) {
    const patrol=hiker.mode==="patrol";
    const cue=heard ? hiker.clue : signs ? hiker.track : hiker.memory?.until>now ? hiker.memory : null;
    const origin=patrol || !cue ? hiker.home : cue;
    const a=patrol ? Math.PI/2+(hiker.cycle++%2)*Math.PI : draw(360)*Math.PI/180;
    const radius=cue && !patrol ? 1 : 4;
    hiker.target={x:origin.x+radius*Math.cos(a),z:origin.z+radius*Math.sin(a)};
    if (heard) hiker.lastSound=hiker.clue;
    hiker.until=now+4000;
  }
  if (!steer(hiker,hiker.target,pace,dt,"hiker",footing(hiker,now,draw))) hiker.target=null;
  hiker.water=waterMode(hiker.x,hiker.z);
  hiker.stride={at:now,running:pace>3.5};
}
