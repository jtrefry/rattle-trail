// Copyright 2026 James Trefry
// SPDX-License-Identifier: MIT
import { blocked, inWater } from "./layout.js";
import { CELL, MINES, mineAt, cavePoint } from "./mines.js";
import { practiceSites } from "./practice.js";
import { draw } from "./tracking.js";

const distance=(a,b)=>Math.hypot(a.x-b.x,a.z-b.z);
const TARGET=12;
const FLOOR=4;

export function wildCount(players,now) {
  // A new socket or a parked loaner must not immediately clear the route.
  const active=new Set();
  const hikers=new Set(players.filter(p=>p.role==="hiker" && !p.finished && !p.drill && p.wallet).map(p=>p.wallet.toLowerCase()));
  for (const p of players) {
    if (p.role!=="snake" || p.finished || !p.wallet || p.drill || p.snake?.stage==="newborn" ||
        !(now-p.firstActiveAt>=20000 && p.activeAt-p.firstActiveAt>=15000 && now-p.activeAt<60000)) continue;
    if (!hikers.has(p.wallet.toLowerCase())) active.add(p.wallet.toLowerCase());
  }
  return active.size>=TARGET ? 0 : Math.max(FLOOR,TARGET-active.size);
}

// These are cover candidates. Only selected sites are occupied. Use different
// parts of the trail before doubling up in one place.
function region(p) {
  const mine=mineAt(p.x);
  if (mine) return mine.name;
  if (p.cover==="river") return "river";
  if (p.cover==="pine") return "woods";
  return (p.x<25 ? "west" : "east")+Math.round((p.z-10)/30);
}

// The first junction is beyond the protected landing. Pick a side of the
// track, then a second lookout deeper in the mine. These are alternatives,
// not simultaneous spawns in the practice drill.
const lookouts=MINES.flatMap(m=>[-1,1].flatMap(side=>[
  {x:m.exit.x+side*1.63,z:99.8,cover:"gallery"},
  {...cavePoint(m,m.exit.x+side*1.58,56),cover:"cavern"},
  {x:m.exit.x+side*3*CELL,z:-6*CELL+1.55,cover:"ledge"},
].map(s=>({...s,id:m.name+s.cover+side}))));
const cover=[...lookouts,...practiceSites].filter(s=>!blocked(s.x,s.z,"snake"));
export function mineDrill(mine) {
  return ["gallery","cavern","ledge"].map((kind,i)=>{
    const picks=cover.filter(s=>mineAt(s.x)===mine && s.cover===kind);
    return {...picks[draw(picks.length)],pursues:i!==1,reach:5,hidden:true,warning:680};
  });
}

const watched=(point,players)=>players.some(p=>!p.finished && !p.drill && distance(p,point)<16);

export class Wildlife {
  constructor(random=draw) {
    this.random=random;
    this.sites=[];
    this.actors=new Map();
  }

  pick(players,now,previous) {
    const used=new Map();
    for (const s of this.sites) used.set(s.region,(used.get(s.region) || 0)+1);
    const choices=cover.filter(s=>!watched(s,players) && s.id!==previous &&
      this.sites.every(other=>distance(s,other)>7 && distance(s,this.actors.get(other.id) || other)>7));
    if (!choices.length) return;
    const gallery=choices.filter(s=>s.cover==="gallery" &&
      !this.sites.some(o=>o.cover==="gallery" && o.region===region(s)));
    const deep=choices.filter(s=>mineAt(s.x) && s.cover!=="gallery" &&
      !this.sites.some(o=>o.cover!=="gallery" && o.region===region(s)));
    // Keep surface cover even when active human snakes reduce the budget.
    const surface=choices.filter(s=>!mineAt(s.x));
    const below=this.sites.filter(s=>mineAt(s.x)).length;
    const candidates=gallery.length ? gallery : deep.length && below<Math.floor(wildCount(players,now)/2)
      ? deep : surface.length ? surface : choices;
    const min=Math.min(...candidates.map(s=>used.get(region(s)) || 0));
    const pool=candidates.filter(s=>(used.get(region(s)) || 0)===min);
    const base=pool[this.random(pool.length)];
    const r=this.random;
    // Shift along open trail margins and banks. Stay tight to a tree or
    // fissure, and never move a water ambush onto the bank.
    const radius=base.cover==="river" ? 1.1 : base.cover ? .4 : 3;
    let x=base.x,z=base.z;
    for (let i=0;i<8;i++) {
      const angle=r(360)*Math.PI/180,step=radius*r(101)/100;
      const point={x:base.x+step*Math.cos(angle),z:base.z+step*Math.sin(angle)};
      if (blocked(point.x,point.z,"snake") || watched(point,players) ||
          inWater(point.x,point.z)!==inWater(base.x,base.z) ||
          this.sites.some(s=>distance(s,point)<6)) continue;
      ({x,z}=point);
      break;
    }
    const hunters=this.sites.filter(s=>s.pursues).length;
    const pursues=hunters*2===this.sites.length ? Boolean(r(2)) : hunters*2<this.sites.length;
    this.sites.push({...base,x,z,id:crypto.randomUUID(),source:base.id,region:region(base),
      hidden:true,pursues,reach:(mineAt(x) ? 4.6 : base.cover ? 3 : 4.8)+r(16)/10,
      warning:550+r(351),patience:4800+r(3901),windup:380+r(241),
      rotateAt:now+65000+r(56001)});
  }

  balance(players,now) {
    const desired=wildCount(players,now);
    const rank=s=>s.cover==="gallery" ? 2 : mineAt(s.x) ? 0 : 1;
    const order=[...this.sites].sort((a,b)=>rank(a)-rank(b));
    for (const spot of order) {
      const a=this.actors.get(spot.id);
      if (a && (a.carriedBy || a.latched || a.angler?.line?.rider===a || now<a.stunUntil || now<a.jumpUntil)) continue;
      if (a?.jumpUntil && now>=a.jumpUntil) {
        a.restUntil ||= a.jumpUntil+8500+this.random(5001);
        if (now<a.restUntil) continue;
        // A spectator cannot keep a spent ambush permanently harmless.
        Object.assign(a,{jumpUntil:0,restUntil:0,targetId:null,hiding:true,hidden:true,aim:null,rattledAt:now});
        spot.rotateAt=now;
      }
      if (this.sites.length<=desired && now<spot.rotateAt) continue;
      if (this.sites.length>desired && rank(spot)===0 &&
          this.sites.filter(s=>mineAt(s.x)).length<=Math.floor(desired/2)) continue;
      if (watched(a || spot,players) || watched(spot,players)) continue;
      this.sites.splice(this.sites.indexOf(spot),1);
      this.actors.delete(spot.id);
      for (const p of players) p.distantCalls?.delete(spot.id);
      if (this.sites.length<desired) this.pick(players,now,spot.source);
    }
    // If all free cover is in sight, defer the refill to the next alarm.
    while (this.sites.length<desired) {
      const before=this.sites.length;
      this.pick(players,now);
      if (this.sites.length===before) break;
    }
  }
}
