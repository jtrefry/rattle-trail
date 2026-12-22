// Copyright 2026 James Trefry
// SPDX-License-Identifier: MIT
import { knownForms, leadFor } from "./field-guide.js";

// Keep a player's own fieldwork independent of inventory. Before local
// swaps existed, every owned pattern had to be found by that player.
export async function fieldwork(txn,key,collection) {
  return await txn.get("fieldwork:"+key) ?? knownForms(collection);
}

export function individual(snake) {
  return Boolean(snake?.id && snake.id!=="local" && snake.id!=="owned");
}

export function nameOf(snake) {
  return (leadFor(snake.lineage)?.name || "Diamondback")+" #"+snake.markSeed;
}

export function firstRecord(snake) {
  return {id:snake.id,name:nameOf(snake),bornAt:snake.bornAt,
    bites:0,stops:0,hunts:0,bonds:0,trades:0,best:null,marks:[],history:[]};
}

export async function recordFor(txn,snake) {
  return await txn.get("life:"+snake.id) || firstRecord(snake);
}

const honors=[
  ["bites",1,"First strike"],["bites",10,"Ten strikes"],
  ["stops",1,"Trail keeper"],["stops",10,"Gatekeeper"],
  ["hunts",1,"First hunt"],["hunts",25,"Brush hunter"],
  ["bonds",1,"First bond"],["bonds",6,"Kin finder"],
];

// Purely descriptive. No rank, title or counter is read by movement,
// targeting, rewards, role balancing, discovery or the claim checks.
export function distinction(record) {
  const weights=[["Ambusher",record.bites+record.stops],["Hunter",record.hunts],["Tracker",record.bonds]];
  const [style,count]=weights.sort((a,b)=>b[1]-a[1])[0];
  return count ? style : "Unproven";
}

export async function chronicle(txn,snake,event,at=Date.now()) {
  if (!individual(snake)) return;
  const life=await recordFor(txn,snake);
  const note=label=>life.history.push({at,label});
  if (event==="claimed" || event==="bonded") {
    note(event==="claimed" ? "Claimed by a hiker" : "Joined through a bond");
  } else if (event==="trades") {
    life.trades++;
    note("Changed hands");
  } else {
    life[event]++;
    for (const [key,threshold,label] of honors) {
      if (event===key && life[key]===threshold) {
        life.marks.push(label);
        note(label);
      }
    }
    // One entry per snake across all owners. Transfers and the population
    // bonus have zero weight. Equal records share the same place.
    const points=life.bites+life.stops+life.hunts+life.bonds;
    const board=(await txn.get("individuals") || []).filter(row=>row.id!==life.id);
    board.push({id:life.id,name:life.name,points});
    board.sort((a,b)=>b.points-a.points || a.id.localeCompare(b.id));
    const place=board.findIndex(row=>row.points===points)+1;
    if (place<=20 && (!life.best || place<life.best)) {
      life.best=place;
      note("Reached #"+place+" on the trail");
    }
    await txn.put("individuals",board.slice(0,20));
  }
  await txn.put("life:"+snake.id,life);
  return life;
}

export async function individualBoard(txn,collection) {
  const rows=await txn.get("individuals") || [];
  return Promise.all(rows.map(async row=>({
    ...row,place:rows.findIndex(r=>r.points===row.points)+1,
    self:collection.some(s=>s.id===row.id),life:await txn.get("life:"+row.id),
  })));
}
