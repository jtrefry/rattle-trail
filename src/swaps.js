// Copyright 2026 James Trefry
// SPDX-License-Identifier: MIT
import { chronicle, fieldwork, individual, recordFor } from "./reputation.js";

// Local-only, one-for-one exchanges. No payment, mint, or live asset calls.
// An invitation is not authority to move an animal. Each participant must
// approve the exact pair from their own session before the atomic swap.
const lifetime=10*60*1000;
const error=message=>({error:message});

async function participant(txn,wallet,id) {
  const collection=await txn.get("snakes:"+wallet) || [];
  const snake=collection.find(item=>item.id===id);
  if (individual(snake)) return {wallet,collection,snake};
}

export class Swaps {
  constructor() {
    this.offers=new Map();
    this.revision=0;
  }
  current(wallet,now=Date.now()) {
    for (const [code,offer] of this.offers) {
      if (offer.expires<=now) this.offers.delete(code);
    }
    return [...this.offers.values()].find(o=>o.from===wallet || o.to===wallet);
  }
  async preview(storage,o,wallet) {
    if (!o) return null;
    const mine=o.from===wallet;
    const incoming=mine ? o.right : o.left;
    const theirs=mine ? o.to : o.from;
    const other=incoming && await participant(storage,theirs,incoming);
    if (incoming && !other) return error("The selected snake is no longer available.");
    return {code:o.code,expires:o.expires,mine,outgoing:mine ? o.left : o.right,
      incoming:other ? await recordFor(storage,other.snake) : null};
  }
  async act(trail,wallet,data,now=Date.now()) {
    const storage=trail.ctx.storage;
    const own=this.current(wallet,now);
    const {action,id,code}=data;
    if (action==="status") return {offer:await this.preview(storage,own,wallet)};
    if (action==="cancel" && own && own.code===code && !own.busy) {
      this.offers.delete(code);
      return {offer:null};
    }
    const offer=this.offers.get(code);
    if (action==="inspect" && offer && !own && !offer.to) {
      return {offer:await this.preview(storage,offer,wallet)};
    }
    if (action==="create" || action==="reply") {
      if (own) return error("Finish or cancel your current swap first.");
      const side=await participant(storage,wallet,id);
      if (!side) return error("Choose a snake from your collection.");
      if (this.current(wallet,now)) return error("A swap is already open.");
      if (action==="create") {
        const code=crypto.randomUUID().replaceAll("-","").slice(0,16);
        const invite={code,from:wallet,left:id,expires:now+lifetime};
        this.offers.set(code,invite);
        return {offer:await this.preview(storage,invite,wallet)};
      }
      if (offer && this.offers.get(code)===offer && !offer.to && offer.from!==wallet && data.want===offer.left) {
        offer.to=wallet;
        offer.right=id;
        return {offer:await this.preview(storage,offer,wallet)};
      }
    }
    if (action!=="confirm" || !offer || offer.busy || offer.from!==wallet || !offer.to ||
        id!==offer.left || data.want!==offer.right) return error("This swap is unavailable. Refresh the offer.");
    if ([...trail.players.values()].some(p=>p.role==="snake" && [offer.left,offer.right].includes(p.snake?.id)))
      return error("Return both snakes to camp before confirming.");
    offer.busy=true;
    this.revision++;
    try {
      const result=await storage.transaction(async txn=>{
        const a=await participant(txn,offer.from,offer.left);
        const b=await participant(txn,offer.to,offer.right);
        if (!a || !b || a.snake.id===b.snake.id) return error("Ownership changed. Start a new swap.");
        for (const [owner,other] of [[a,b],[b,a]]) {
          const {wallet,collection,snake}=owner;
          await txn.put("fieldwork:"+wallet,await fieldwork(txn,wallet,collection));
          await txn.put("snakes:"+wallet,collection.map(s=>s.id===snake.id ? other.snake : s));
          await chronicle(txn,snake,"trades",now);
        }
        return {complete:true,received:b.snake.id};
      });
      this.offers.delete(code);
      return result;
    } finally {
      this.revision++;
      offer.busy=false;
    }
  }
  unavailable(id,revision) {
    return revision!==this.revision || [...this.offers.values()].some(o=>o.busy && (o.left===id || o.right===id));
  }
}
