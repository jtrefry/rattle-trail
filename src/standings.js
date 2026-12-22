// Copyright 2026 James Trefry
// SPDX-License-Identifier: MIT
import { fieldwork } from "./reputation.js";
import { GUIDE } from "./field-guide.js";

export const LEAD_COST=300;
const SLOT=5000;
const WINDOW=30*60*1000/SLOT;

// Each wallet contributes at most one active role per five seconds,
// regardless of open tabs or message frequency. Heartbeats never count.
export class Activity {
  constructor() {
    this.slots=new Map();
    this.encounters=new Map();
  }
  record(p,now) {
    if (p.drill || !p.wallet || p.finished) return;
    const slot=Math.floor(now/SLOT);
    if (!this.slots.has(slot)) {
      this.prune(slot);
      this.slots.set(slot,new Map());
    }
    this.slots.get(slot).set(p.wallet.toLowerCase(),p.role);
  }
  // Repeated views of the same animal, including across reconnects, count
  // as a single opportunity. Only a committed claim counts as a win.
  encounter(p,id,now,won=false) {
    if (p.drill || !p.wallet || p.finished) return;
    const wallet=p.wallet.toLowerCase();
    const key=wallet+":"+p.role+":"+id;
    if (this.encounters.has(key) && !won) return;
    this.record(p,now);
    this.encounters.set(key,{wallet,role:p.role,slot:Math.floor(now/SLOT),won});
  }
  prune(slot) {
    for (const t of this.slots.keys()) if (t<=slot-WINDOW) this.slots.delete(t);
    for (const [key,event] of this.encounters) if (event.slot<=slot-WINDOW) this.encounters.delete(key);
  }
  // Compare banked animals per active hour, active time spent on completed
  // searches, and the share of sightings converted into claims. Unfinished
  // searches already affect the hourly rate. Give fresh sightings time to finish.
  search(now,offer=this.offer(now)) {
    const slot=Math.floor(now/SLOT);
    this.prune(slot);
    const stats=()=>({slots:0,wins:0,attempts:0,completed:0});
    const roles={hiker:stats(),snake:stats()};
    const effort=new Map();
    const wins=new Map();
    for (const event of this.encounters.values()) {
      if (event.won || event.slot<=slot-18) roles[event.role].attempts++;
      if (!event.won) continue;
      if (!wins.has(event.slot)) wins.set(event.slot,[]);
      wins.get(event.slot).push(event);
    }
    for (const [at,active] of [...this.slots].sort(([a],[b])=>a-b)) {
      for (const [wallet,role] of active) {
        roles[role].slots++;
        const key=wallet+role;
        effort.set(key,(effort.get(key) || 0)+1);
      }
      for (const {wallet,role} of wins.get(at) || []) {
        roles[role].completed+=effort.get(wallet+role) || 1;
        roles[role].wins++;
        effort.delete(wallet+role);
      }
    }
    return searchHelp(roles,offer);
  }
  offer(now) {
    this.prune(Math.floor(now/SLOT));
    let hikers=0,total=0;
    for (const roles of this.slots.values()) for (const role of roles.values()) {
      if (role==="hiker") hikers++;
      total++;
    }
    const share=total>=12 ? hikers/total : .5;
    const boost=ratio=>Math.min(25,Math.max(0,Math.ceil((.45-ratio)*20-1e-8)*5));
    return {hiker:boost(share),snake:boost(1-share)};
  }
}

// Positive values favor hikers. Wait for evidence on both sides, keep a
// dead band for noise, then change reach in small steps on the next join.
export function searchHelp({hiker:h,snake:s},offer) {
  let gap=(offer.hiker-offer.snake)/10;
  const relative=(a,b)=>Math.abs(a-b)<=.1*(a+b) ? 0 : (a-b)/(a+b);
  if (Math.min(h.slots,s.slots)>=12 && h.wins+s.wins>=4) {
    gap+=4*relative(s.wins/s.slots,h.wins/h.slots);
    if (Math.min(h.wins,s.wins)>=2)
      gap+=2*relative(h.completed/h.wins,s.completed/s.wins);
    if (Math.min(h.attempts,s.attempts)>=4)
      gap+=2*relative(s.wins/s.attempts,h.wins/h.attempts);
  }
  const steps=Math.sign(gap)*Math.min(5,Math.round(Math.abs(gap)));
  return {hiker:Math.max(0,steps),snake:Math.max(0,-steps)};
}

export const boosted=(points,bonus=0)=>Math.round(points*(100+bonus)/100);

// Clues describe an uncollected pattern on the shared trail. They confer
// no reservation, mint right, gem ability, or ownership of the animal.
export function walletProgress(total,earned,owned,clues,newborns) {
  const leads=[...earned];
  const candidates=newborns.map(s=>s.clue).filter(id=>GUIDE.some(g=>g.id===id));
  for (const id of candidates) {
    if (total<(leads.length+1)*LEAD_COST) break;
    if (!owned.includes(id) && !clues.includes(id) && !leads.includes(id)) leads.push(id);
  }
  return {total,leads,next:(leads.length+1)*LEAD_COST};
}

export async function progress(txn,key,total,newborns) {
  const owned=await fieldwork(txn,key,await txn.get("snakes:"+key) || []);
  const clues=await txn.get("clues:"+key) || [];
  const earned=await txn.get("earned:"+key) || [];
  const next=walletProgress(total,earned,owned,clues,newborns);
  if (next.leads.length!==earned.length) await txn.put("earned:"+key,next.leads);
  return next;
}

export async function bank(txn,p,points,newborns) {
  const key=p.wallet.toLowerCase();
  const total=(await txn.get("total:"+key) || 0)+points;
  const ranks=await txn.get("rankings") || {};
  // Before snake banking, the only saved totals came from crossings.
  const row=ranks[key] ||= {hiker:total-points,snake:0};
  row.name=p.name;
  row[p.role]+=points;
  row.total=total;
  await txn.put("rankings",ranks);
  await txn.put("total:"+key,total);
  return progress(txn,key,total,newborns);
}

export function boards(ranks,players,wallet) {
  const ranked=(rows,field)=>rows.filter(r=>r[field]>0).sort((a,b)=>b[field]-a[field])
    .slice(0,20).map(r=>({name:r.name,points:r[field],self:r.wallet===wallet}));
  const rows=Object.entries(ranks).map(([wallet,row])=>({...row,wallet}));
  const active=[...players].filter(p=>!p.drill && !p.finished).map(p=>({
    wallet:p.wallet.toLowerCase(),name:p.name,score:p.score,
  }));
  return {run:ranked(active,"score"),hiker:ranked(rows,"hiker"),snake:ranked(rows,"snake"),total:ranked(rows,"total")};
}
