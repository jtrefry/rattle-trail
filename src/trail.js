// Copyright 2026 James Trefry
// SPDX-License-Identifier: MIT

import { equip, cellarAction } from "./pack.js";
import { staff, forkTarget, releaseStaff, updateStaff, sweep, sweepTargets, notePursuit, crossRefuge } from "./staff.js";
import { chronicle, fieldwork, individual, individualBoard, recordFor } from "./reputation.js";
import { Swaps } from "./swaps.js";
import { Activity, bank, boards, boosted, progress } from "./standings.js";
import { takeCover, exitPassage, crawlInside, emerge } from "./passages.js";
import { takeBite, footing, staggerStep } from "./balance.js";
import { checkPan, Fishery, publicLine, nearFishing } from "./fishing.js";
import { stride, staminaView } from "./stride.js";
import { readSnakeBalance, mintOwner } from "./base.js";
import { apiFetch, apiReady } from "./api.js";
import { publishNewborn } from "./arweave.js";
import { CABINS, PORCH_EDGE, blocked, protectedHiker, cabinZone, MIN_X, MAX_X, STARTS, isFinish, onTrail, inRiver as inRiverWater, inWater, nearClimb, resolveMove, waterMode } from "./layout.js";
import { MINES, MINE_HITS, VEINS, entranceAt, mineAt, nearExit, veinAt } from "./mines.js";
import { mineDrill, Wildlife } from "./wildlife.js";
import { practiceSites, followToPorch, rideLine, encounterStep, trackerStep, trainingHiker } from "./practice.js";
import { safeNest, draw, placeSnake, hintFor, pressure, clearPath, wander, evidence, scent, discoveryRange, claimRange, canBond, bondTime } from "./tracking.js";
import { AMETHYST, GUIDE, needsStone } from "./field-guide.js";
import { localSnake, defaultLook, lookKey, publicLook, normalizeLook } from "./look.js";

// Beside the east-bank fallen log, clear of the bank and the trail.
const LIZARD_SITE = { x:48, z:38 };
const SIGHT = 14;
const CAVE_SIGHT = 6;
const AMETHYST_BONUS = 8;
const NEST_RADIUS = 8;
const NEST_MARGIN = 1.5;

function hearsDistant(player) {
  return player.role==="hiker" && !player.finished &&
    (player.collected.has(AMETHYST) || player.guide.clues.includes(AMETHYST));
}
const IDLE_MS = 60_000;
// Unclaimed snakes waiting on the live trail. Births pause above this.
const MAX_NEWBORNS = 40;
// A pass can mint until its expiry. Allow the chain this long to show it.
const MINT_GRACE_MS = 60_000;
const MINT_CHECK_MS = 10_000;
const STRIKE_RANGE = 2.2;
const MISS_COOLDOWN_MS = 10_000;
const CAVES = [
  { x: 14, z: 28 },
  { x: 48, z: 8 },
  { x: 70, z: 54 },
];

const RIVER_ROCKS = [
  { x: 40, z: 18 },
  { x: 40, z: 40 },
  { x: 40, z: 62 },
];
const RIVER_LOGS = [
  { x: 38, z: 28 },
  { x: 42, z: 51 },
];
const BIRTH_PLACES = [
  { id: "shelf-1", x: 22, z: 48 },
  { id: "stump-1", x: 12, z: 18 },
  { id: "burrow-1", x: 33, z: 64 },
  { id: "shelf-2", x: 57, z: 12 },
];
// Only used to recover the lineage of legacy saved specimens.
const LEGACY_NESTS = [
  {x:-78,z:36,id:"gem-5"}, {x:33,z:64,id:"gem-6"}, {x:-22,z:18,id:"gem-4"},
  {x:113,z:49,id:"gem-1"}, {x:97,z:17,id:"gem-2"}, {x:148,z:63,id:"gem-3"},
];
const STUMPS = [
  { x: 11, z: 11 },
  { x: 15, z: 22 },
  { x: 21, z: 37 },
  { x: 53, z: 24 },
  { x: 58, z: 48 },
];
const LOGS = [
  { x: 22, z: 24 },
  { x: 48, z: 36 },
  { x: 30, z: 66 },
  { x: 12, z: 14 },
  { x: 17, z: 33 },
];

export class Trail {
  constructor(ctx, env) {
    this.ctx = ctx;
    this.env = env;
    this.players = new Map();
    this.fishery=new Fishery();
    this.wild=new Wildlife();
    this.activity=new Activity();
    this.swaps=new Swaps();
    this.offers=new Map();
    this.newborns = [];
    this.pending = [];
    this.gems = [];
    this.food = [];
    this.nextSpawnAt = 0;
    this.claimed = 0;
    this.loaded = false;
    this.reveals = [];
    this.reservations = [];
    this.unsentScores = [];
    this.claiming = new Set();
  }

  get practice() {
    return this.env.RATTLE_ENV === "local" && this.env.TRAIL_FAST === "1" && !apiReady(this.env);
  }

  async fetch(request) {
    if (request.headers.get("Upgrade") !== "websocket") {
      const url = new URL(request.url);
      if (url.pathname === "/spawn-proofs") {
        const world = this.loaded ? this.worldRecord() : await this.ctx.storage.get("world");
        return Response.json({
          commitments:(world?.newborns || []).flatMap(s=>s.proof ? [s.proof.commitment] : []),
          reveals:world?.reveals || [],
        },{headers:{"Cache-Control":"no-store"}});
      }
      if (request.method==="POST" && url.pathname==="/reserve") {
        const wallet = cleanWallet(request.headers.get("X-Trail-Wallet"));
        const {kind,id} = await request.json();
        const expiry = await this.reserve(wallet,kind,id);
        return Response.json({expiry},{status:expiry ? 200 : 403});
      }
      if (this.practice && request.method==="POST" && url.pathname==="/practice-swap") {
        const key=cleanWallet(request.headers.get("X-Trail-Wallet")).toLowerCase();
        if (!key) return new Response(null,{status:401});
        const data=await request.json().catch(()=>null);
        if (!data || typeof data.action!=="string") return new Response(null,{status:400});
        const result=await this.swaps.act(this,key,data);
        return Response.json(result,{status:result.error ? 409 : 200});
      }
      if (this.practice && url.pathname === "/practice-snakes") {
        const wallet = cleanWallet(request.headers.get("X-Trail-Wallet"));
        if (!wallet) return new Response(null, { status:401 });
        const collection = await this.practiceSnakes(wallet);
        const clues = await this.ctx.storage.get("clues:"+wallet.toLowerCase()) || [];
        await this.ensureWorld();
        const key=wallet.toLowerCase();
        const now=Date.now();
        for (const [k,v] of this.offers) if (v.until<now) this.offers.delete(k);
        const offer=this.activity.offer(now);
        const help=this.activity.search(now,offer);
        if (request.headers.get("X-Role-Offer")==="yes") this.offers.set(key,{...offer,help,until:now+90000});
        const journal=await this.ctx.storage.transaction(async txn=>
          progress(txn,key,await txn.get("total:"+key) || 0,this.newborns));
        const rankings=boards(await this.ctx.storage.get("rankings") || {},this.players.values(),key);
        const found=await fieldwork(this.ctx.storage,key,collection);
        rankings.individual=await individualBoard(this.ctx.storage,collection);
        const records=await Promise.all(collection.map(s=>recordFor(this.ctx.storage,s)));
        return Response.json({collection,found,records,clues,offer,help,journal,rankings});
      }
      if (this.practice && url.pathname === "/practice-look") {
        const wallet = cleanWallet(request.headers.get("X-Trail-Wallet")).toLowerCase();
        if (!wallet) return Response.json({ error: "Sign in first." }, { status: 401 });
        if (request.method === "GET") return Response.json(await this.loadLook(wallet));
        if (request.method !== "PUT") return new Response(null, { status: 405 });
        const look = normalizeLook(await request.json());
        await this.ctx.storage.put("look:" + wallet, look);
        return Response.json(look);
      }
      if (request.method === "POST" && url.pathname === "/look") {
        return this.applyLook(request);
      }
      return new Response("expected websocket", { status: 426 });
    }
    const pair = new WebSocketPair();
    this.ctx.acceptWebSocket(pair[1]);
    pair[1].serializeAttachment({ wallet: request.headers.get("X-Trail-Wallet") || "" });
    await this.ensureWorld();
    return new Response(null, { status: 101, webSocket: pair[0] });
  }

  async webSocketMessage(ws, message) {
    const player = this.playerFor(ws);
    let data;
    try {
      data = JSON.parse(typeof message === "string" ? message : new TextDecoder().decode(message));
    } catch {
      return;
    }
    if (!data || typeof data!=="object") return;
    if (data.type === "join" && !player) {
      await this.join(ws, data);
      return;
    }
    if (!player) return;
    player.seenAt = Date.now();
    if (data.type === "claim" && !this.practice) {
      // The mint is already paid for, so nothing in the run can refuse it.
      await this.claim(player, data);
      this.broadcast();
      return;
    }
    this.advanceFishing(player.seenAt);
    if (player.carriedBy) {
      updateStaff(this,player.carriedBy,player.seenAt,["jumpBite","strike"].includes(data.type));
      this.sendView(player);
      return;
    }
    if (player.carry) updateStaff(this,player,player.seenAt);
    if (data.type === "heartbeat") {
      if (this.practice && player.bond && this.eligible(player,"snake",player.bond.id)) {
        await this.claim(player,{kind:"snake",id:player.bond.id});
        this.broadcast();
        return;
      }
      this.sendView(player);
      return;
    }
    exitPassage(player,player.seenAt);
    if (player.finished || player.passage || player.seenAt<player.stunUntil) return;
    if (player.seenAt<player.uncoilUntil && data.type!=="move") return;
    if (player.seenAt<player.kit?.busy && data.type!=="move") return;
    if (player.carry && !["move","staff"].includes(data.type)) return;
    if (player.cellar || data.type==="descend" || data.type==="ascend") {
      cellarAction(player,data,player.seenAt);
      this.broadcast();
      return;
    }
    if (data.type==="equip") equip(player,data.item,player.seenAt);
    if (data.type==="staff") staff(this,player,player.seenAt);
    if (data.type==="sweep") sweep(this,player,player.seenAt);
    if (player.hollow && !["cover","move","jumpBite","strike","rattle","trainer"].includes(data.type)) return;
    if (data.type==="kin") await this.callKin(player);
    if (data.type==="bond") this.startBond(player,data.id,player.seenAt);
    if (player.bond && ["cancelBond","coil","strike","jumpBite","hunt","cover","fish","hide"].includes(data.type))
      player.bond=null;
    if (data.type==="cover") takeCover(player,player.seenAt);
    if (player.drill && ["claim","finish","mine"].includes(data.type)) return;
    if (this.practice && player.role==="snake" && data.type==="trainer") {
      this.fishery.release(player.trainer);
      player.trainer=trainingHiker(player,data.mode,data.pace,Date.now(),data.yaw);
      player.cooldownUntil=0;
      this.startEncounterClock();
    }
    if (data.type==="fish") this.fishery.act(player,data,Date.now());
    if ((player.latched || player.line) && !["move","fish","trainer"].includes(data.type)) return;
    if (data.type === "move") {
      this.move(player, data);
      if (player.carry) updateStaff(this,player,player.seenAt);
      if (player.atFinish) await this.finish(player);
      else if (player.role === "hiker") await this.checkAmbush(player);
    }
    if (data.type === "crouch") this.crouch(player);
    if (data.type === "jump") this.jump(player);
    if (data.type === "climb") this.climb(player);
    if (data.type === "rattle") this.rattle(player);
    if (data.type === "hide") this.hide(player);
    if (data.type === "strike" || data.type === "jumpBite") this.jumpBite(player, data);
    if (data.type === "coil") this.coil(player);
    if (data.type === "hunt") this.hunt(player);
    if (data.type === "pick") this.pick(player);
    if (data.type === "shaft") this.useShaft(player);
    if (data.type === "torch" && player.torch) player.lit = !player.lit;
    if (data.type === "mine") this.mine(player);
    if (data.type === "claim") await this.claim(player, data);
    if (data.type === "finish") await this.finish(player);
    if (player.banking) await player.banking;
    this.broadcast();
  }

  async webSocketClose(ws) {
    this.drop(ws);
    this.broadcast();
  }

  async alarm() {
    // Alarms can wake a fresh object before the first WebSocket reconnects.
    if (!this.loaded) await this.ensureWorld();
    this.expireIdle();
    this.wild.balance([...this.players.values()],Date.now());
    this.driftSnakes();
    this.wanderUnclaimed();
    this.autoRattle();
    this.respawnFood();
    this.sampleSnakes();
    if (this.practice) this.populateNests();
    else {
      await this.settleMints();
      await this.resendScores();
      await this.publishPending();
      await this.maybeSpawn();
    }
    this.broadcast();
    await this.ctx.storage.setAlarm(Date.now() + 5000);
    await this.saveWorld();
  }

  async ensureWorld() {
    if (this.loading) return this.loading;
    if (this.loaded) return;
    this.loading=this.loadWorld();
    try { await this.loading; } finally { this.loading=null; }
  }

  async loadWorld() {
    const saved = await this.ctx.storage.get("world");
    if (saved) {
      this.newborns = saved.newborns || [];
      this.pending = saved.pending || [];
      this.gems = saved.gems || [];
      this.claimedGems = saved.claimedGems || [];
      // Older worlds placed huntable prey in the river. Keep the prey
      // ID and any existing hunt progress when moving it ashore.
      this.food = (saved.food || []).map(item =>
        item.kind === "lizard" && inWater(item.x,item.z) ? { ...item, ...LIZARD_SITE } : item);
      this.nextSpawnAt = saved.nextSpawnAt || 0;
      this.claimed = saved.claimed || 0;
      this.reveals = saved.reveals || [];
      this.reservations = saved.reservations || [];
      this.unsentScores = saved.unsentScores || [];
      this.practiceSeeded = saved.practiceSeeded;
      // Retain the two original practice nests across upgrades.
      if (this.practice && this.practiceSeeded === true) {
        this.practiceSeeded = 0;
        for (const snake of this.newborns) {
          const nest = LEGACY_NESTS.find(site=>site.x===snake.homeX);
          if (nest) snake.traits.lineage = nest.id;
        }
      }
    }
    if (this.food.length === 0) this.food = freshFood();
    this.claimedGems ||= [];
    this.gems = VEINS.filter(v => !this.claimedGems.includes(v.id)).map(v => {
      const saved = this.gems.find(item => item.id === v.id);
      return { ...v, found: !this.practice && Boolean(saved?.found) };
    });
    if (!this.nextSpawnAt) {
      this.nextSpawnAt = Date.now() + this.spawnWaitMs();
    }
    if (!this.practice) await this.syncNewborns();
    const all = [...this.newborns,...this.pending];
    for (const snake of all) {
      if (!snake.proof || !safeNest(snake.homeX,snake.homeZ) || !safeNest(snake.x,snake.z)) {
        if (snake.proof) this.reveals=[snake.proof,...this.reveals].slice(0,64);
        placeSnake(snake,all);
      }
    }
    if (this.practice) this.populateNests();
    await this.ctx.storage.setAlarm(Date.now() + 5000);
    await this.saveWorld();
    this.loaded=true;
  }

  // The API's list decides which snakes are unclaimed. Keep where each known
  // snake is on the trail, and keep the whole trail when the API is offline.
  async syncNewborns() {
    const listed = await this.apiGet("/newborns");
    if (!Array.isArray(listed?.newborns)) return;
    const known = new Map([...this.newborns, ...this.pending].map(snake => [snake.id, snake]));
    this.newborns = [];
    this.pending = [];
    for (const record of listed.newborns.slice(0, MAX_NEWBORNS)) {
      const id = String(record.id);
      const snake = Object.assign(known.get(id) || { id }, { bornAt: record.bornAt * 1000, traits: record });
      (record.metadataId ? this.newborns : this.pending).push(snake);
    }
  }

  worldRecord() {
    return {
      newborns: this.newborns,
      pending: this.pending,
      gems: this.gems,
      claimedGems: this.claimedGems,
      food: this.food,
      nextSpawnAt: this.nextSpawnAt,
      claimed: this.claimed,
      reveals: this.reveals,
      reservations: this.reservations,
      unsentScores: this.unsentScores,
      practiceSeeded: this.practiceSeeded,
    };
  }

  async saveWorld() {
    await this.ctx.storage.put("world",this.worldRecord());
  }

  async join(ws, data) {
    const attached = ws.deserializeAttachment() || {};
    const wallet = cleanWallet(attached.wallet);
    if (!wallet) {
      this.send(ws, { type: "error", message: "Sign in with a Base wallet to enter the trail." });
      return;
    }
    const name = cleanName(data.name);
    const role = data.role === "snake" ? "snake" : "hiker";
    const revision=this.swaps.revision;
    const collection = this.practice ? await this.practiceSnakes(wallet) : [];
    let snake = role!=="snake" ? null : this.practice
      ? collection.find(item => item.id === data.snakeId)
      : await this.ownedSnake(wallet);
    if (role==="snake" && !this.practice && !snake && (await readSnakeBalance(this.env, wallet)) > 0) {
      snake = { id: "owned", stage: "adult" };
    }
    if (role === "snake") {
      if (this.practice && !snake && data.snakeId && data.snakeId!=="local") {
        this.send(ws,{type:"error",message:"That snake changed hands. Refresh your collection."});
        return;
      }
      // A loaner belongs only to this run. It never enters storage or the market.
      if (!snake) snake=localSnake();
    }
    const quote=this.offers.get(wallet.toLowerCase());
    const now=Date.now();
    const terms=quote?.until>now ? quote : this.activity.offer(now);
    const bonus=terms[role];
    const help=(terms.help || this.activity.search(now,terms))[role];
    this.offers.delete(wallet.toLowerCase());
    const trainingMine=this.practice && role==="hiker" && [4,5].includes(data.start) && MINES[data.start-4];
    const cabinDrill=this.practice && role==="hiker" && data.start===6;
    const cabin=CABINS[1];
    const drill=this.practice && role==="hiker" && (data.start===3 || Boolean(trainingMine) || cabinDrill);
    if (role==="snake" && snake.stage==="newborn" && !safeNest(snake.birth?.x,snake.birth?.z)) {
      // Keep ownership and historical birth data intact. Persist only the
      // replacement nest so a reconnect cannot reroll an old unsafe site.
      const key="nest:"+snake.id;
      const relocated=await this.ctx.storage.get(key);
      if (relocated && safeNest(relocated.x,relocated.z)) snake.birth=relocated;
      else {
        const {x,z}=placeSnake({id:snake.id,traits:snake},this.newborns);
        snake.birth={x,z};
        await this.ctx.storage.put(key,snake.birth);
      }
    }
    const start = role === "snake"
      ? (snake && snake.stage === "newborn" ? (snake.birth || BIRTH_PLACES[0]) : { x: this.practice ? 28.4 : 32.4, z: 40 })
      : trainingMine ? trainingMine.cells.find(c=>c.j===-1)
      : cabinDrill ? {x:cabin.x,z:cabin.z+15}
      : drill ? {x:24.7,z:40} : this.startPoint(data.start);
    const player = {
      ws,
      id: crypto.randomUUID(),
      name,
      role,
      wallet,
      snake,
      drill,
      cabinDrill,
      spawnUntil:role==="hiker" && !cabinDrill ? now+8000 : 0,
      help:drill ? 0 : help,
      bonus:this.practice && !drill ? bonus : 0,
      kit:role==="hiker" ? {hand:trainingMine ? "pick" : "staff",cuts:0,tools:false,flax:false,rod:false,busy:0,fedUntil:0} : null,
      x: start.x,
      z: start.z,
      bites: cabinDrill ? 1 : 0,
      score: 0,
      total: await this.ctx.storage.get("total:" + wallet.toLowerCase()) || 0,
      biteCredits:this.practice && role==="snake" ? (await this.ctx.storage.get("kin:"+wallet.toLowerCase()) || 0) : undefined,
      collected: new Set(),
      discovered:new Set(),
      guide: {
        owned:this.practice ? await fieldwork(this.ctx.storage,wallet.toLowerCase(),collection) : [],
        earned:this.practice ? await this.ctx.storage.get("earned:"+wallet.toLowerCase()) || [] : [],
        clues:await this.ctx.storage.get("clues:"+wallet.toLowerCase()) || [],
      },
      strikes: new Map(),
      torch: Boolean(trainingMine),
      lit: Boolean(trainingMine),
      hidden: role === "snake",
      cooldownUntil: 0,
      stumbleUntil: 0,
      stance: role === "snake" ? "coil" : "stand",
      facingX: role==="snake" ? 1 : 0,
      facingZ: role==="snake" ? 0 : 1,
      jumpUntil: 0,
      climbUntil: 0,
      water: waterMode(start.x, start.z),
      look: role === "hiker" ? await this.loadLook(wallet) : null,
      nextRattleAt: Date.now() + rattleWaitMs(),
      movedAt:now,
      seenAt: Date.now(),
      pick: Boolean(trainingMine),

      miningUntil: 0,
      eatenAt: 0,
      finished: false,
      found: new Set(),
      trainingSites: cabinDrill ? [{id:"porch-chase",x:cabin.x,z:cabin.z+19,
        pursues:true,reach:7,warning:500,porch:cabin}] : trainingMine ? mineDrill(trainingMine) : null,
      encounters: drill ? new Map() : this.wild.actors,
      distantCalls: new Map(),
      snakeMs: 0,
      hikeMs: 0,
      lastSampleAt: Date.now(),
    };
    if (this.practice && role==="snake" && individual(snake)) {
      player.life=await recordFor(this.ctx.storage,snake);
      if (this.swaps.unavailable(snake.id,revision) ||
          [...this.players.values()].some(p=>p.role==="snake" && p.snake?.id===snake.id)) {
        this.send(ws,{type:"error",message:"This snake is on the trail or changing hands. Refresh and try again."});
        return;
      }
    }
    this.keepLookDistinct(player);
    this.players.set(ws, player);
    if (!drill && !this.wild.sites.length) this.wild.balance([...this.players.values()],now);
    if (this.practice && role==="snake") {
      player.trainer=trainingHiker(player,"search",2.8,Date.now());
      this.startEncounterClock();
    }
    this.send(ws, { type: "welcome", id: player.id, sight: SIGHT, cabinDrill });
    this.sendView(player);
  }

  startPoint(index) {
    const gate=STARTS[Number(index)] || STARTS[0];
    // Rotate through clear positions in the protected apron of the chosen trail.
    this.recentStarts ??= new Map();
    const recent=this.recentStarts.get(gate) || [];
    const sites=[];
    for (let i=0;i<35;i++) {
      const x=gate.x-3+i%7, z=gate.z-2+Math.floor(i/7);
      if (blocked(x,z,"hiker")) continue;
      const occupied=[...this.players.values()].some(p=>!p.finished && near(p,x,z,1.1));
      sites.push({x,z,i,rank:(occupied ? 2 : 0)+Number(recent.includes(i))});
    }
    const rank=Math.min(...sites.map(s=>s.rank));
    const pool=sites.filter(s=>s.rank===rank);
    const chosen=pool[draw(pool.length)];
    this.recentStarts.set(gate,[...recent.slice(-9),chosen.i]);
    return chosen;
  }

  move(player, data, now = Date.now()) {
    if (now < (player.stumbleUntil || 0) || (player.role==="snake" && now<player.jumpUntil)) return;
    if (player.passage) return;
    if (player.hollow) {
      if (Number.isFinite(data.x)) crawlInside(player,data.x-player.x,now);
      return;
    }
    const mine = mineAt(player.x);
    const x = mine ? Number(data.x) : clamp(Number(data.x), MIN_X + 1, MAX_X - 1);
    const z = mine ? Number(data.z) : clamp(Number(data.z), 1, 79);
    if (!Number.isFinite(x) || !Number.isFinite(z) || (mine && mineAt(x) !== mine)) return;
    const dx = x - player.x;
    const dz = z - player.z;
    const dist = Math.hypot(dx, dz);
    if (player.line?.reel || player.latched || now<player.kit?.busy) return;
    if (player.bond && dist>.001) player.bond=null;
    if (player.line && dist>.001) this.fishery.release(player);
    player.activeX ??= player.x;
    player.activeZ ??= player.z;
    const indoors=cabinZone(player);
    const previousWater=player.water;
    const oldX=player.x, oldZ=player.z;
    let max;
    const hiker = player.role === "hiker";
    const sprint = hiker && data.sprint === true && player.stance === "stand"
      && !player.water && !inWater(x,z) && now >= player.miningUntil && now >= player.climbUntil;
    const step = hiker && stride(player.stride,now,sprint,player.kit?.fedUntil>now);
    if (step) max = walkLimit(player,x,z)*step.scale;
    if (!hiker) {
      if (dist<.001) return;
      if (player.stance==="coil") this.uncoil(player,now);
      if (now<player.uncoilUntil) return;
      if (data.sprint===true && !(now<player.recoverUntil)) {
        player.boostUntil=now+3000;
        player.recoverUntil=now+11000;
      }
      // Bound speed even when a client asks for a distant waypoint in water.
      const water=player.water || inWater(x,z);
      const speed=now<player.boostUntil ? 7.6 : now<player.recoverUntil ? (water ? 1.6 : 2.55) : 3.5;
      const size=player.snake?.stage==="newborn" ? .55 : player.snake?.stage==="juvenile" ? .8 : 1;
      max=speed*.12*(water && !(now<player.recoverUntil) ? 1 : size);
      const elapsed=now-(player.lastCrawl ?? now-120);
      max*=Math.min(1.5,Math.max(0,elapsed/120));
      player.lastCrawl=now;
    }
    let nextX = x;
    let nextZ = z;
    if (dist > max) {
      nextX = player.x + (dx / dist) * max;
      nextZ = player.z + (dz / dist) * max;
    }
    const balance=hiker && dist>0 && footing(player,now,draw);
    if (balance) {
      const offset=staggerStep(nextX-player.x,nextZ-player.z,balance);
      nextX=player.x+offset.dx;
      nextZ=player.z+offset.dz;
      if (!mine) {
        nextX=clamp(nextX,MIN_X+1,MAX_X-1);
        nextZ=clamp(nextZ,1,79);
      }
    }
    const destination=nestStep(player,nextX,nextZ);
    const next = resolveMove(player.x, player.z, destination.x, destination.z, player.role, {
      jump: Date.now() < (player.jumpUntil || 0),
      climb: Date.now() < (player.climbUntil || 0),
    });
    if (step) {
      const moved = Math.hypot(next.x-player.x,next.z-player.z) > .0001;
      player.stride = moved ? step : stride(player.stride,now,false);
    }
    // Collision sliding can take a different path from the requested step.
    if (nestDistance(player,next.x,next.z)<=NEST_RADIUS) {
      player.x = next.x;
      player.z = next.z;
    }
    if (dist>.001 && Math.hypot(player.x-player.activeX,player.z-player.activeZ)>=.75) {
      player.firstActiveAt ??= now;
      player.activeAt=now;
      this.activity.record(player,now);
      player.activeX=player.x;
      player.activeZ=player.z;
    }
    const travel=Math.hypot(player.x-oldX,player.z-oldZ);
    if (travel > .001) {
      player.movedAt=now;
      player.facingX = (player.x-oldX)/travel;
      player.facingZ = (player.z-oldZ)/travel;
      const from={x:oldX,z:oldZ};
      if(hiker) crossRefuge(player,from,now);
      else for(const p of this.players.values()) if(!p.cabinDrill) notePursuit(p,player,from,now);
    }
    player.water = player.role === "hiker" ? waterMode(player.x, player.z) : inWater(player.x, player.z) ? "swim" : null;
    if (hiker && indoors && !cabinZone(player)) player.safeUntil=now+3500;
    checkPan(player,now);
    if (hiker && (player.water || previousWater) && Math.hypot(player.x-oldX,player.z-oldZ)>.01 &&
        (!previousWater || now>=(player.nextSplash || 0))) {
      this.fishery.noise(player,now);
      player.nextSplash=now+460;
    }
    if (player.role === "snake") {
      if (player.trainer && !player.water) {
        const last=player.trainer.track;
        if (!last || Math.hypot(last.x-player.x,last.z-player.z)>1.8) {
          player.trainer.track={x:player.x,z:player.z,until:now+9000};
        }
      }
      player.hidden = false;
      player.stance = "crawl";
    }
    this.checkFinish(player);
  }

  scoreSnake(p,target,assist=false) {
    const points=target ? (assist ? 25 : 50) : 10;
    const key=p.wallet.toLowerCase();
    const victim=target?.wallet?.toLowerCase();
    if (target && (!victim || key===victim || target.drill)) return;
    const now=Date.now();
    const value=boosted(points,p.bonus);
    // The limit belongs to a wallet pair, so reopening the socket doesn't
    // turn repeated bites into more progress. Prey has a separate cap.
    const saved=this.ctx.storage.transaction(async txn=>{
      const id="encounters:"+key;
      const history=await txn.get(id) || {};
      for (const [k,event] of Object.entries(history)) if (event.until<=now) delete history[k];
      if (target) {
        if (assist) {
          if (history[victim]?.run!==target.id || history[victim].paid) return;
          history[victim].paid=true;
        } else {
          if (history[victim]) return;
          history[victim]={run:target.id,until:now+600000};
        }
      } else {
        history.prey ||= {until:now+600000,count:0};
        if (++history.prey.count>3) return;
      }
      await txn.put(id,history);
      const life=await chronicle(txn,p.snake,target ? (assist ? "stops" : "bites") : "hunts",now);
      let biteCredits;
      if (this.practice && target && !assist) {
        biteCredits=Math.min(3,1+(await txn.get("kin:"+key) || 0));
        await txn.put("kin:"+key,biteCredits);
      }
      return {life,biteCredits,journal:this.practice && await bank(txn,p,value,this.newborns)};
    }).then(async result=>{
      if (!result) return;
      const {life,journal}=result;
      if (result.biteCredits!=null) this.syncKin(key,result.biteCredits);
      p.life=life;
      p.score+=value;
      if (journal) {
        p.total=journal.total;
        p.journal=journal;
        if (p.guide) p.guide.earned=journal.leads;
      } else await this.bankLive(p,value);
      if (!assist) {
        p.activeAt=now;
        this.activity.record(p,now);
      }
    });
    p.banking=saved;
    this.ctx.waitUntil?.(saved);
    if (target && !assist) {
      target.biters ||= new Map();
      // Switching animals later must not move the stop to a different snake.
      if (!target.biters.has(key)) target.biters.set(key,p);
    }
  }

  biteHiker(hiker,now,pause) {
    releaseStaff(hiker,now);
    this.fishery.release(hiker);
    this.fishery.noise(hiker,now,true);
    takeBite(hiker,now,pause,draw);
  }

  advanceFishing(now) {
    for (const p of this.fishery.lines) {
      if (p.ws && p.line) rideLine(p,this.fishery,now,this.snakeSites(p));
    }
    this.fishery.advance(now,(snake,target,at)=>{
      if (snake.finished || target.finished || protectedHiker(target,at) || target.bites>=3 || !clearPath(snake,target)
          || !near(snake,target.x,target.z,strikeRange(snake))) return;
      snake.jumpUntil=at+850;
      snake.cooldownUntil=at+1000;
      this.biteHiker(target,at,target.ws ? 1500 : 900);
      if (target.ws) {
        if (snake.ws) this.scoreSnake(snake,target);
        if (target.bites>=3) this.failRun(target,Boolean(snake.ws));
        else this.sendView(target);
      }
      if (!snake.ws) return;
      this.send(snake.ws,{type:"strike",outcome:"bite",bites:target.bites});
      this.sendView(snake);
    });
  }

  startEncounterClock() {
    // Wake only for an active ambush or training session. Tests supply time.
    if (this.clock || !this.ctx.acceptWebSocket) return;
    this.clock=setInterval(()=>{
      const updates=new Set();
      for (const player of this.players.values()) {
        if (player.finished) continue;
        if (player.trainer) {
          const h=player.trainer,now=Date.now();
          if (h.mode==="fish" && !h.line && h.bites<3 && now>=h.castAt && !(now<h.stumbleUntil)) {
            this.fishery.cast(h,{x:38.4,z:h.z},now);
            h.castAt=now+9800;
          }
          trackerStep(h,player,now);
        } else if (player.cabinDrill && cabinZone(player)) {
          const guard=player.encounters.get("porch-chase");
          if (!guard || guard.heldAt || guard.flungAt || (guard.z<=guard.porch.z+PORCH_EDGE+.05 && Date.now()-guard.movedAt>1400)) continue;
          followToPorch(player,Date.now());
        } else if (player.role==="hiker" && !protectedHiker(player,Date.now()) &&
            [...player.encounters.values()].some(a=>a.targetId===player.id && !a.hiding &&
              !a.carriedBy && !a.latched && !a.jumpUntil && (a.pursues || mineAt(a.x) || near(player,a.x,a.z,1.16)))) {
          this.checkAmbush(player);
          if (!player.drill) for (const other of this.players.values()) {
            if (!other.finished && !other.drill && near(other,player.x,player.z,SIGHT+10)) updates.add(other);
          }
        } else continue;
        updates.add(player);
      }
      for (const p of updates) this.sendView(p);
      if (!updates.size) {
        clearInterval(this.clock);
        this.clock=null;
      }
    },100);
  }

  snakeSites(player) {
    return player.trainingSites || (player.drill ? practiceSites : this.wild.sites);
  }

  async checkAmbush(player,now=Date.now()) {
    if (player.finished || protectedHiker(player,now)) return;
    for (const spot of this.snakeSites(player)) {
      const a=player.encounters.get(spot.id);
      if (a && (a.carriedBy || a.latched || a.angler || a.jumpUntil || now<a.stunUntil)) continue;
      if (a && !a.hiding && a.targetId!==player.id) {
        // Never advance the same chase once for every nearby hiker.
        const target=[...this.players.values()].find(p=>p.id===a.targetId);
        if (target && !target.finished && !protectedHiker(target,now) && near(target,a.x,a.z,10)) continue;
        Object.assign(a,{targetId:null,aim:null,hidden:true,hiding:true});
      }
      // A single early call per ambush. Hearing it does not start the chase.
      if (hearsDistant(player) && !player.encounters.has(spot.id) && !near(player,spot.x,spot.z,6)) {
        if (!player.distantCalls.has(spot.id)) player.distantCalls.set(spot.id,rattleReach()+AMETHYST_BONUS);
        const reach=player.distantCalls.get(spot.id);
        if (reach && near(player,spot.x,spot.z,reach)) {
          player.distantCalls.set(spot.id,0);
          this.send(player.ws,{type:"warning",distant:true});
        }
      }
      const from=a && {x:a.x,z:a.z};
      const hit=encounterStep(player,spot,now,actor=>{
        this.warn(player,actor);
        if (!player.drill) for (const other of this.players.values()) {
          if (other!==player && !other.drill && !other.finished && near(other,actor.x,actor.z,6)) this.warn(other,actor);
        }
        this.startEncounterClock();
      });
      if (a && (from.x!==a.x || from.z!==a.z)) {
        a.movedAt=now;
        if (a.targetId===player.id && !a.returning) notePursuit(player,a,from,now);
      }
      if (!hit) continue;
      this.biteHiker(player,now,1500);
      if (player.bites>=3) return this.failRun(player,false);
    }
  }

  warn(listener,snake) {
    const angle=Math.atan2(snake.z-listener.z,snake.x-listener.x);
    const sector=listener===snake ? null : (Math.round(angle*2/Math.PI+(draw(41)-20)/100)+4)%4;
    this.send(listener.ws,{type:"warning",sector});
  }

  crouch(player) {
    if (player.role !== "hiker") return;
    player.stance = player.stance === "crouch" ? "stand" : "crouch";
  }

  jump(player) {
    if (player.role !== "hiker") return;
    if (player.water === "swim") return;
    if (Date.now() < (player.jumpUntil || 0)) return;
    player.stance = "stand";
    player.jumpUntil = Date.now() + 700;
  }

  climb(player) {
    if (player.role !== "hiker") return;
    if (!nearClimb(player.x, player.z)) return;
    player.stance = "stand";
    player.climbUntil = Date.now() + 1400;
  }

  rattle(player) {
    const now=Date.now();
    if (player.role!=="snake" || player.rattledAt>now-2500) return;
    player.rattledAt=now;
    player.nextRattleAt=now+rattleWaitMs();
    // Sample once per call, never per heartbeat. No repeatable distance probe.
    const reach=rattleReach();
    for (const listener of this.players.values()) {
      if (listener.finished) continue;
      const audible=Math.min(reach,this.sightFor(listener));
      if (near(listener,player.x,player.z,audible)) {
        this.warn(listener,player);
        if (listener===player && player.trainer && near(player,player.trainer.x,player.trainer.z,reach)) {
          const h=player.trainer;
          const angle=Math.atan2(player.z-h.z,player.x-h.x);
          const bearing=Math.round(angle*2/Math.PI)*Math.PI/2;
          h.clue={x:h.x+Math.cos(bearing)*4,z:h.z+Math.sin(bearing)*4,until:now+5500};
        }
      } else if (hearsDistant(listener) && near(listener,player.x,player.z,audible+AMETHYST_BONUS)) {
        // Never put an ID, distance or bearing on the extended channel.
        this.send(listener.ws,{type:"warning",distant:true});
      }
    }
  }

  hide(player) {
    if (player.role !== "snake") return;
    if (!inCover(player.x, player.z)) return;
    player.hidden = true;
    player.stance = "coil";
  }

  uncoil(player,now) {
    player.stance="crawl";
    player.hidden=false;
    player.uncoilUntil=now+360;
    player.lastCrawl=player.uncoilUntil-120;
  }

  coil(player) {
    const now=Date.now();
    if (player.role !== "snake" || now<player.uncoilUntil || now<player.jumpUntil) return;
    if (player.stance==="coil") this.uncoil(player,now);
    else player.stance="coil";
  }

  jumpBite(player, data) {
    if (player.role !== "snake") return;
    if (Date.now() < player.cooldownUntil) return;
    if (Date.now() < (player.jumpUntil || 0)) return;
    if (Date.now()<player.uncoilUntil) return;
    const coiled=player.stance==="coil" && !player.hollow;
    const hollow=player.hollow;
    let dx = Number(data.dx);
    let dz = Number(data.dz);
    if (!Number.isFinite(dx) || !Number.isFinite(dz) || Math.hypot(dx, dz) < 0.001) {
      dx = player.facingX || 0;
      dz = player.facingZ ?? 1;
    }
    const dist = Math.hypot(dx, dz) || 1;
    if (player.hollow) {
      const side=Math.sign(player.x-player.hollow.x);
      if (Math.abs(player.x-player.hollow.x)<.85 || side*dx/dist<.35 || !emerge(player,side)) return;
    }
    dx /= dist;
    dz /= dist;
    // A free camera must never turn a retreat into a backward strike.
    const fx=hollow ? Math.sign(player.x-hollow.x) : player.facingX;
    const fz=hollow ? 0 : player.facingZ;
    const range = strikeRange(player);
    // The diamondback rig extends its own neck. Moving the body to the
    // endpoint as well would double the reach and reset its spine.
    const withinStrike = target=>{
      if (target.cabinDrill || target.finished || target.bites>=3 || protectedHiker(target,Date.now())) return false;
      const x=target.x-player.x, z=target.z-player.z, distance=Math.hypot(x,z);
      return distance<=range && (coiled || x*fx+z*fz>=distance*.5*Math.hypot(fx,fz))
        && clearPath(player,target);
    };
    const face = target=>{
      const x=target.x-player.x,z=target.z-player.z,d=Math.hypot(x,z);
      if (d>.001) Object.assign(player,{facingX:x/d,facingZ:z/d});
    };
    player.hidden=false;
    player.stance="crawl";
    player.jumpUntil=Date.now()+850;
    const target=this.nearestHiker(player,range,withinStrike);
    if (this.practice && player.trainer && withinStrike(player.trainer) &&
        (player.trainer.mode==="hold" || !target || Math.hypot(player.trainer.x-player.x,player.trainer.z-player.z)<=Math.hypot(target.x-player.x,target.z-player.z))) {
      face(player.trainer);
      this.biteHiker(player.trainer,Date.now(),900);
      player.trainer.fleeUntil=Date.now()+3200;
      player.cooldownUntil=Date.now()+1000;
      this.send(player.ws,{type:"strike",outcome:"bite",bites:player.trainer.bites});
      return;
    }
    if (target) {
      face(target);
      this.biteHiker(target,Date.now(),1500);
      this.scoreSnake(player,target);
      this.send(player.ws,{type:"strike",outcome:"bite",bites:target.bites});
      if (target.bites >= 3) this.failRun(target);
      return;
    }
    const prey = this.food.find(item=>near(player,item.x,item.z,range) && (item.x-player.x)*dx+(item.z-player.z)*dz>=0 && clearPath(player,item));
    if (prey) {
      face(prey);
      this.food = this.food.filter((item) => item.id !== prey.id);
      this.foodGoneAt = Date.now();
      this.scoreSnake(player,null);
      player.eatenAt = Date.now();
      this.send(player.ws,{type:"strike",outcome:"prey"});
      this.saveWorld();
      return;
    }
    player.cooldownUntil = Date.now() + MISS_COOLDOWN_MS;
    this.send(player.ws,{type:"strike",outcome:"miss",seconds:MISS_COOLDOWN_MS/1000});
  }

  hunt(player) {
    if (player.role !== "snake" || Date.now()<player.cooldownUntil || Date.now()<player.jumpUntil || Date.now()<player.uncoilUntil) return;
    const prey = this.food.find((item) => near(player, item.x, item.z, strikeRange(player)));
    if (!prey) {
      player.cooldownUntil = Date.now() + MISS_COOLDOWN_MS;
      this.send(player.ws,{type:"strike",outcome:"miss",seconds:MISS_COOLDOWN_MS/1000});
      return;
    }
    this.jumpBite(player, { dx: prey.x - player.x, dz: prey.z - player.z });
  }

  pick(player) {
    if (player.role !== "hiker" || !entranceAt(player.x,player.z)) return;
    player.kit.hand="pick";
    player.pick = player.torch = player.lit = true;
  }

  useShaft(player) {
    const mine = mineAt(player.x);
    const entrance = entranceAt(player.x,player.z);
    if (mine && nearExit(mine,player.x,player.z)) {
      player.x = mine.x;
      player.z = mine.z + 3.5;
      player.stowed=player.pick;
      if (player.kit?.hand==="pick") player.kit.hand="staff";
      player.lit=player.torch=player.pick=false;
      player.miningUntil=0;
    } else if (entrance) {
      player.x = entrance.exit.x;
      player.z = entrance.exit.z;
      if (player.stowed) {
        player.lit=player.torch=player.pick=true;
        player.kit.hand="pick";
      }
    } else return;
    if (player.role==="hiker") player.safeUntil=Date.now()+3500;
    player.water = null;
  }

  mine(player) {
    if (player.role !== "hiker" || !player.pick || Date.now() < player.miningUntil) return;
    const vein = veinAt(player.x,player.z);
    if (!vein || player.collected.has(vein.id) || !needsStone(player.guide,vein.id)) return;
    const gem = this.gems.find(item => item.id === vein.id);
    const hits = player.strikes.get(vein.id) || 0;
    if (!gem || hits >= MINE_HITS) return;
    player.kit.hand="pick";
    player.miningUntil = Date.now() + 1400;
    player.strikes.set(vein.id,hits+1);
    if (hits+1 === MINE_HITS && !this.practice) {
      gem.found = true;
      this.saveWorld();
    }
  }

  startBond(p,id,now) {
    const target=this.newborns.find(s=>s.id===id);
    if (!target || p.bond || !canBond(p,target,now)) return;
    p.stance="coil";
    p.hidden=false;
    p.bond={id,ready:now+bondTime(p)};
  }

  checkBond(p,now) {
    if (!p.bond) return;
    const s=this.newborns.find(item=>item.id===p.bond.id);
    if (!s || p.stance!=="coil" || !canBond(p,s,now)) {
      p.bond=null;
      this.send(p.ws,{type:"notice",message:s ? "Bond broken · Move closer and coil again" : "Another player claimed this snake"});
    }
  }

  eligible(player,kind,id) {
    if (!player || player.drill || player.finished || player.bites>=3) return false;
    if (player.role==="snake") {
      const now=Date.now();
      this.checkBond(player,now);
      return kind==="snake" && Boolean(player.bond && player.bond.id===id && now>=player.bond.ready);
    }
    if (player.role!=="hiker") return false;
    if (kind==="gem") return veinAt(player.x,player.z)?.id===id && player.strikes.get(id)>=MINE_HITS &&
      this.gems.some(g=>g.id===id) && !player.collected.has(id);
    return kind==="snake" && player.discovered.has(id) && this.newborns.some(s=>s.id===id &&
      near(player,s.x,s.z,claimRange(player)) && clearPath(player,s));
  }

  async reserve(wallet,kind,id) {
    const now=Date.now();
    if (!wallet || this.practice || typeof id!=="string") return null;
    const owner=wallet.toLowerCase();
    // An expired pass may still have been paid. Ask the chain before
    // offering the same find, or another one, to anybody.
    for (const r of this.reservations.filter(r=>r.expiry*1000<=now &&
        ((r.kind===kind && r.id===id) || r.owner===owner))) await this.settleMint(r);
    if (![...this.players.values()].some(p=>p.wallet.toLowerCase()===owner &&
        p.seenAt>now-IDLE_MS && this.eligible(p,kind,id))) return null;
    const existing=this.reservations.find(r=>r.kind===kind && r.id===id);
    if (existing) return existing.owner===owner && existing.expiry>now/1000+1 ? existing.expiry : null;
    if (this.reservations.some(r=>r.owner===owner)) return null;
    const expiry=Math.floor(now/1000)+120;
    this.reservations.push({owner,kind,id,expiry});
    await this.saveWorld();
    return expiry;
  }

  retire(snake) {
    this.newborns=this.newborns.filter(item=>item!==snake);
    this.reveals=[snake.proof,...this.reveals].slice(0,64);
    this.claimed++;
  }

  async claim(player,data) {
    if (this.practice) return this.finalizeClaim(player,data);
    const owner=player.wallet.toLowerCase();
    const reservation=this.reservations.find(r=>r.owner===owner && r.kind===data.kind && r.id===data.id);
    if (reservation) await this.settleMint(reservation,data.tx);
  }

  // Record a paid mint from the chain alone. The player may have been bitten,
  // finished, or disconnected since paying, and the alarm retries until the
  // chain and the API have both answered.
  async settleMint(r,tx) {
    const key=r.kind+":"+r.id;
    if (this.claiming.has(key)) return;
    this.claiming.add(key);
    try {
      if (/^0x[0-9a-f]{64}$/i.test(tx || "")) r.tx=tx;
      const holder=await mintOwner(this.env,r.kind,r.id);
      if (holder===null) return;
      if (!holder) {
        if (Date.now()>r.expiry*1000+MINT_GRACE_MS) this.reservations=this.reservations.filter(other=>other!==r);
        return;
      }
      const record=r.kind==="gem"
        ? await this.apiPost("/gem-claims",{gemId:r.id,wallet:holder,mintTx:r.tx || ""})
        : await this.apiPost("/claims",{newbornId:r.id,wallet:holder,mintTx:r.tx || ""});
      if (!record) return;
      this.reservations=this.reservations.filter(other=>other!==r);
      await this.awardMint(r);
      await this.saveWorld();
    } finally {
      this.claiming.delete(key);
    }
  }

  async settleMints(now=Date.now()) {
    for (const r of [...this.reservations]) {
      if (now<(r.checkAt || 0)) continue;
      r.checkAt=now+MINT_CHECK_MS;
      await this.settleMint(r);
    }
  }

  async awardMint(r) {
    const player=[...this.players.values()].find(p=>p.wallet.toLowerCase()===r.owner);
    if (r.kind==="gem") {
      this.gems=this.gems.filter(gem=>gem.id!==r.id);
      this.claimedGems.push(r.id);
      player?.collected.add(r.id);
    } else {
      const newborn=this.newborns.find(snake=>snake.id===r.id);
      if (newborn) this.retire(newborn);
      if (player) {
        player.bond=null;
        player.claimedId=r.id;
        this.activity.encounter(player,r.id,Date.now(),true);
      }
    }
    // A hiker banks points at the gate, so a finished run gains none.
    if (!player || player.finished) return;
    const points=r.kind==="gem" ? 50 : 250;
    player.score+=points;
    if (player.role==="snake") await this.bankLive(player,points);
  }

  // Snakes have no gate to cross. Their points are saved as they are earned.
  async bankLive(player,points) {
    const key="total:"+player.wallet.toLowerCase();
    player.total=await this.ctx.storage.transaction(async txn=>{
      const total=(await txn.get(key) || 0)+points;
      await txn.put(key,total);
      return total;
    });
    player.scoreSaved=await this.postScore({id:crypto.randomUUID(),role:"snake",wallet:player.wallet,points});
  }

  // The API counts each score id once, so a score can be sent again safely.
  async postScore(score) {
    if (await this.apiPost("/scores",score)) return true;
    this.unsentScores=[...this.unsentScores,score].slice(-200);
    await this.saveWorld();
    return false;
  }

  async resendScores() {
    while (this.unsentScores.length) {
      const [score]=this.unsentScores;
      const sent=await this.apiPost("/scores",score);
      this.unsentScores=this.unsentScores.filter(other=>other!==score);
      if (sent) continue;
      // Try the next one first next time, so a refused score blocks nothing.
      this.unsentScores.push(score);
      return;
    }
  }

  syncKin(owner,count) {
    for (const s of this.players.values()) {
      if (s.role==="snake" && s.wallet.toLowerCase()===owner) s.biteCredits=count;
    }
  }

  async callKin(p) {
    if (!this.practice || p.role!=="snake" || p.latched || p.carriedBy || p.finished) return;
    const owner=p.wallet.toLowerCase(), key="kin:"+owner;
    if (this.claiming.has(key)) return;
    this.claiming.add(key);
    try {
      if ((await this.ctx.storage.get(key) || 0)<3) return;
      const found=await this.ctx.storage.get("fieldwork:"+owner) || p.guide.owned;
      const choices=this.newborns.filter(s=>!found.includes(s.traits.lineage));
      if (!choices.length) {
        this.send(p.ws,{type:"notice",message:"No new patterns yet · Your three bites are saved"});
        return;
      }
      // Only this server path can substitute credited encounters for proximity.
      await this.finalizeClaim(p,{kind:"snake",id:choices[draw(choices.length)].id},true);
    } finally {
      this.claiming.delete(key);
    }
  }

  async finalizeClaim(player, data, kin=false) {
    const id=data.id ?? (data.kind==="gem" ? veinAt(player.x,player.z)?.id : null);
    if (player.finished || player.drill || (player.role!=="hiker" && data.kind!=="snake")) return;
    if (!kin && !this.eligible(player,data.kind,id)) return;
    if (data.kind === "gem") {
      if (!needsStone(player.guide,id)) return;
      player.collected.add(id);
      return;
    }
    const newborn = this.newborns.find(item=>item.id===id);
    if (!newborn) return;
    // Both roles race for this same animal. A coil never reserves it.
    // Remove before yielding, then commit supply, ownership and points together.
    player.bond=null;
    this.retire(newborn);
    this.nextSpawnAt = Date.now()+this.spawnWaitMs();
    const key = "snakes:" + player.wallet.toLowerCase();
    const snake = { ...newborn.traits, id:newborn.id, bornAt:newborn.bornAt,
      birth:{x:newborn.homeX,z:newborn.homeZ} };
    const result = await this.ctx.storage.transaction(async txn => {
      const saved = await txn.get(key) || [];
      const owner=player.wallet.toLowerCase();
      if (kin) await txn.put("kin:"+owner,0);
      const found=await fieldwork(txn,owner,saved);
      const firstForm=!found.includes(snake.lineage);
      if (firstForm) await txn.put("fieldwork:"+owner,[...found,snake.lineage]);
      await txn.put(key,[...saved,snake]);
      await txn.put("world",this.worldRecord());
      const bonded=player.role==="snake";
      await chronicle(txn,snake,bonded ? "bonded" : "claimed");
      const life=bonded ? await chronicle(txn,player.snake,"bonds") : null;
      const points=firstForm ? boosted(250,player.role==="snake" ? player.bonus : 0) : 0;
      const journal=points && player.role==="snake" ? await bank(txn,player,points,this.newborns) : null;
      return {firstForm,points,journal,life};
    });
    if (kin) this.syncKin(player.wallet.toLowerCase(),0);
    const {firstForm,points,journal}=result;
    if (result.life) player.life=result.life;
    if (journal) {
      player.journal=journal;
      player.total=journal.total;
      player.guide.earned=journal.leads;
    }
    this.activity.encounter(player,id,Date.now(),true);
    if (!player.guide.owned.includes(snake.lineage)) player.guide.owned.push(snake.lineage);
    player.claimedId = snake.id;
    player.claimedForm = snake.lineage;
    player.score+=points;
    player.claimPoints=points;
    player.firstForm = firstForm;
  }

  async finish(player) {
    if (player.role !== "hiker" || player.finished || player.bites >= 3) return;
    if (!isFinish(player.x, player.z) || player.drill) return;
    releaseStaff(player,Date.now());
    this.sampleSnakes(player);
    // Treatment restores survival capacity, never a flawless crossing.
    const hits=player.bites+(player.healed || 0);
    const clean = hits === 0 ? 1000 : hits === 1 ? 400 : 150;
    const avg = player.hikeMs > 0 ? player.snakeMs / player.hikeMs : this.liveSnakeCount(player);
    const multiplier = 0.1 + 0.9 * Math.min(1, avg / 10);
    player.score = boosted(player.score+Math.round(clean*multiplier),player.bonus);
    player.finished = true;
    const key = "total:" + player.wallet.toLowerCase();
    // Close the run before awaiting storage, since another move can already be queued.
    const record = await this.ctx.storage.transaction(async txn => {
      // Only a successful crossing keeps new search areas for the next hike.
      if (player.guide && player.collected.size) {
        const clues = "clues:"+player.wallet.toLowerCase();
        const previous = await txn.get(clues) || [];
        await txn.put(clues,[...new Set([...previous,...player.collected])]);
      }
      if (this.practice) return bank(txn,player,player.score,this.newborns);
      const total=(await txn.get(key) || 0)+player.score;
      await txn.put(key,total);
      return {total};
    });
    player.total=record.total;
    if (this.practice) player.journal=record;
    player.scoreSaved = this.practice || await this.postScore({
      id: player.id,
      role: "hiker",
      wallet: player.wallet,
      points: player.score,
    });
  }

  async failRun(player,playerStrike=true) {
    player.finished = true;
    player.score = 0;
    if (playerStrike && player.biters) {
      for (const biter of player.biters.values()) this.scoreSnake(biter,player,true);
      await Promise.all([...player.biters.values()].map(biter=>biter.banking));
    }
    player.scoreSaved = this.practice || await this.postScore({
      id: player.id,
      role: "hiker",
      wallet: player.wallet,
      points: 0,
    });
    this.sendView(player);
  }

  checkFinish(player) {
    if (player.role === "hiker" && isFinish(player.x, player.z) && !player.finished) {
      player.atFinish = true;
    }
  }

  noteFinds(player) {
    const visible=[];
    if (player.finished || player.drill || player.hollow || player.passage || player.latched) return visible;
    for (const newborn of this.newborns) {
      if (!near(player,newborn.x,newborn.z,discoveryRange(player)) || !clearPath(player,newborn)) continue;
      visible.push(newborn);
      if (!player.discovered.has(newborn.id)) this.activity.encounter(player,newborn.id,Date.now());
      player.discovered.add(newborn.id);
      // Hikers risk their find points until the gate. Snakes bank only
      // on a completed first bond so cycling in and out cannot farm finds.
      if (player.role==="snake") continue;
      const find = this.practice ? newborn.traits.lineage : newborn.id;
      if (player.found.has(find) || player.guide?.owned.includes(find)) continue;

      player.found.add(find);
      player.score += 100;
    }
    return visible;
  }

  nearestHiker(snake, range, withinStrike) {
    let best = null;
    let bestDist = range;
    for (const player of this.players.values()) {
      if (player.role !== "hiker" || player.finished) continue;
      const dist = Math.hypot(player.x - snake.x, player.z - snake.z);
      if (dist <= bestDist && withinStrike(player)) {
        best = player;
        bestDist = dist;
      }
    }
    return best;
  }

  playerFor(ws) {
    return this.players.get(ws);
  }

  drop(ws) {
    const player=this.players.get(ws);
    if (player) {
      releaseStaff(player.carriedBy || player,Date.now());
      this.fishery.leave(player);
    }
    this.players.delete(ws);
  }

  expireIdle() {
    const now = Date.now();
    for (const [ws, player] of this.players) {
      if (now - player.seenAt > IDLE_MS) {
        this.drop(ws);
        try {
          ws.close(4000, "idle");
        } catch {
          // The socket may already be closed.
        }
      }
    }
  }

  driftSnakes() {
    for (const player of this.players.values()) {
      if (player.role !== "snake") continue;
      if (player.carriedBy || player.latched || player.hollow || !inRiverWater(player.x, player.z)) continue;
      if (RIVER_ROCKS.some((rock) => near(player, rock.x, rock.z, 2.2))) continue;
      if (RIVER_LOGS.some((log) => near(player, log.x, log.z, 2.2))) continue;
      player.z = nestStep(player,player.x,clamp(player.z+0.8,1,79)).z;
    }
  }

  sampleSnakes(only) {
    const now = Date.now();
    const hikers = only ? [only] : [...this.players.values()].filter((player) => player.role === "hiker");
    for (const player of hikers) {
      const elapsed = Math.max(0, now - (player.lastSampleAt || now));
      player.snakeMs += this.liveSnakeCount(player,now) * elapsed;
      player.hikeMs += elapsed;
      player.lastSampleAt = now;
    }
  }

  liveSnakeCount(hiker,now=Date.now()) {
    // A local player can open several tabs, including one on each side.
    // Only recently active opponents add difficulty to a crossing.
    const opponents=new Set();
    let count=0;
    for (const player of this.players.values()) {
      if (player.role!=="snake") continue;
      if (!this.practice) count++;
      else if (now-player.activeAt<IDLE_MS) opponents.add(player.wallet.toLowerCase());
    }
    if (hiker) opponents.delete(hiker.wallet.toLowerCase());
    return this.practice ? opponents.size : count;
  }

  async practiceSnakes(wallet) {
    const owned = await this.ctx.storage.get("snakes:"+wallet.toLowerCase()) || [];
    return owned.map(snake => ({
      ...snake,stage:stageFor(snake.bornAt),
      lineage:snake.lineage || LEGACY_NESTS.find(site=>site.x===snake.birth?.x)?.id,
    }));
  }

  populateNests() {
    if (this.practiceSeeded && Date.now()<this.nextSpawnAt) return;
    this.practiceSeeded = GUIDE.length;
    for (const [index,lead] of GUIDE.entries()) {
      if (this.newborns.some(s=>s.traits.lineage===lead.id)) continue;
      this.newborns.push(placeSnake({
        id:crypto.randomUUID(),bornAt:Date.now(),
        traits:{...localSnake(),stage:"newborn",hue:index ? 6 : 24,
          palette:lead.palette,pattern:lead.pattern,lineage:lead.id,
          markSeed:draw(10000)+1,rattleCount:1},
      },this.newborns));
    }
    this.nextSpawnAt = Date.now()+this.spawnWaitMs();
  }

  async maybeSpawn() {
    if (this.pending.length > 0 || this.newborns.length >= MAX_NEWBORNS || Date.now() < this.nextSpawnAt) return;
    const count = Math.min(10000-this.claimed-this.newborns.length,draw(100)<45 ? 2 : 1);
    if (count<=0) return;
    const places = pickBirthPlaces(count);
    const created = await this.apiPost("/newborns", {
      count,
      places: places.map((place) => place.id),
    });
    const batch = created && created.newborns ? created.newborns : [];
    if (batch.length === 0) return;
    for (const item of batch.slice(0,count)) {
      this.pending.push(placeSnake({
        id:String(item.id),bornAt:Number(item.bornAt) ? Number(item.bornAt)*1000 : Date.now(),
        traits:item,
      },[...this.newborns,...this.pending]));
    }
    this.nextSpawnAt = Date.now() + this.spawnWaitMs();
    await this.publishPending();
    await this.saveWorld();
  }

  async publishPending() {
    if (this.pending.length === 0) return;
    const ready = [];
    for (const snake of this.pending) {
      try {
        const published = await publishNewborn(this.env,{id:snake.id,traits:snake.traits,bornAt:snake.bornAt});
        const stored = await this.apiPost("/newborns/metadata", {
          newbornId: snake.id,
          imageId: published.imageId,
          metadataId: published.metadataId,
        });
        if (!stored) continue;
        snake.traits = { ...(snake.traits || {}), ...stored };
        ready.push(snake);
      } catch {
        // Keep the snake hidden until Arweave confirms the files.
      }
    }
    if (ready.length === 0) return;
    const readyIds = new Set(ready.map((snake) => snake.id));
    this.pending = this.pending.filter((snake) => !readyIds.has(snake.id));
    this.newborns = this.newborns.concat(ready);
  }

  wanderUnclaimed(now=Date.now()) {
    for (const snake of this.newborns) {
      snake.stage=stageFor(snake.bornAt);
      if (this.reservations.some(r=>r.kind==="snake" && r.id===snake.id && r.expiry*1000>=now)) continue;
      wander(snake,now,pressure(this.claimed));
    }
  }

  spawnWaitMs() {
    if (this.practice) return 90000+draw(60001);
    return 3600000+draw(23*3600000+1);
  }

  broadcast() {
    for (const player of this.players.values()) {
      this.sendView(player);
    }
  }

  sightFor(player) {
    if (CAVES.some((cave) => near(player, cave.x, cave.z, 4))) return CAVE_SIGHT;
    if (mineAt(player.x)) return player.lit ? 13 : CAVE_SIGHT;
    return SIGHT;
  }

  autoRattle() {
    const now = Date.now();
    for (const player of this.players.values()) {
      if (player.role !== "snake") continue;
      if (player.carriedBy || player.latched || player.passage || now < (player.nextRattleAt || 0)) continue;
      this.rattle(player);
    }
  }

  respawnFood() {
    if (this.food.length >= 3) return;
    if (!this.foodGoneAt) this.foodGoneAt = Date.now();
    if (Date.now() - this.foodGoneAt < 20_000) return;
    this.food = freshFood();
    this.foodGoneAt = 0;
  }

  sendView(player) {
    const now=Date.now();
    if (player.carry) updateStaff(this,player,now);
    this.advanceFishing(now);
    checkPan(player,now);
    const dust=[];
    const sight = this.sightFor(player);
    const hikers = [];
    const snakes = [];
    for (const other of this.players.values()) {
      if (other.passage) {
        for (const slit of [other.passage.slit,other.passage.slit.to]) {
          if (near(player,slit.x,slit.z,sight)) dust.push(slit.id);
        }
        exitPassage(other,now);
      }
      if (other.cellar || other.cabinDrill || player.cabinDrill || other.hollow || other.passage) continue;
      // Keep the fall visible to witnesses without making the hiker a target.
      const down=other.bites>=3 && Date.now()-other.stagger?.at<8000;
      if (other.spawnUntil>now || other.id === player.id || (other.finished && !down)) continue;
      if (!near(player, other.x, other.z, sight)) continue;
      if (other.role === "hiker") {
        hikers.push(publicHiker(other));
      } else if (!other.hidden || (!other.latched && near(player, other.x, other.z, 3))) {
        snakes.push(publicSnake(other));
      }
    }
    if (player.role === "snake") snakes.push(publicSnake(player));
    if (player.trainer && near(player,player.trainer.x,player.trainer.z,sight)) {
      hikers.push(publicHiker(player.trainer));
    }
    for (const spot of this.snakeSites(player)) {
      const actor=player.encounters.get(spot.id) || spot;
      if (!near(player,actor.x,actor.z,sight)) continue;
      const underground=mineAt(actor.x);
      if (underground && (!clearPath(player,actor) || actor.latched)) continue;
      if (actor.hidden && (!underground || !near(player,actor.x,actor.z,player.lit ? 11 : 5))) continue;
      snakes.push(publicSnake({stance:"coil",...actor,snake:localSnake(),hidden:false}));
    }
    this.checkBond(player,now);
    const newborns=player.cellar || player.carriedBy || player.finished || player.drill ? [] : this.noteFinds(player).map(s=>publicUnclaimed(s,player));
    const gems=this.gems.filter(item=>!player.collected.has(item.id) && player.strikes.get(item.id)>=MINE_HITS
      && near(player,item.x,item.z,sight)).map(item=>({...item,found:true}));
    const level=pressure(this.claimed);
    const searching=!player.cellar && !player.carriedBy && !player.finished && !player.drill && !player.hollow && !player.passage && !player.latched;
    const tracks=searching ? evidence(player,this.newborns,level,now) : [];
    const signal=searching && player.role==="snake" ? scent(player,this.newborns,level,now) : undefined;
    if (player.guide) {
      player.guide.hints={};
      for (const id of [...player.guide.clues,...player.guide.earned,...player.collected]) {
        const target=this.newborns.find(s=>s.clue===id);
        if (target && !player.guide.owned.includes(id)) player.guide.hints[id]=hintFor(target);
      }
      player.guide.pressure=level;
    }
    const food = this.food.filter((item) => near(player, item.x, item.z, sight));
    this.send(player.ws, {
      type: "view",
      you: publicYou(player), dust,
      canFork:Boolean(forkTarget(this,player,now)),
      canFling:sweepTargets(this,player,now).length>0,
      fish:nearFishing(player) ? this.fishery.visible(player,now) : [],
      canLatch:player.role==="snake" && !player.latched && player.snake?.stage!=="newborn" && Boolean(this.fishery.hookFor(player,now)),
      tracks,signal,
      trainer:player.trainer ? {mode:player.trainer.mode,bites:player.trainer.bites} : null,
      hikers,
      snakes,
      newborns,
      gems,
      food,
    });
  }

  send(ws, payload) {
    try {
      ws.send(JSON.stringify(payload));
    } catch {
      this.drop(ws);
    }
  }

  async ownedSnake(wallet) {
    const snake = await this.apiGet(`/owners/${wallet.toLowerCase()}/snake`);
    if (snake && String(snake.owner || "").toLowerCase() === wallet.toLowerCase()) return snake;
    return null;
  }

  async loadLook(wallet) {
    if (this.practice) return await this.ctx.storage.get("look:" + wallet.toLowerCase()) || defaultLook(wallet);
    const record = await this.apiGet(`/hikers/${wallet.toLowerCase()}`);
    return publicLook(record) || defaultLook(wallet);
  }

  async applyLook(request) {
    const wallet = String(request.headers.get("X-Trail-Wallet") || "").toLowerCase();
    let look;
    try {
      look = publicLook(await request.json());
    } catch {
      return new Response("bad look", { status: 400 });
    }
    if (!wallet || !look) return new Response("bad look", { status: 400 });
    for (const player of this.players.values()) {
      if (player.role === "hiker" && String(player.wallet || "").toLowerCase() === wallet) {
        player.look = look;
        this.keepLookDistinct(player);
        this.sendView(player);
      }
    }
    return new Response("ok");
  }

  keepLookDistinct(player) {
    if (player.role !== "hiker" || !player.look) return;
    const taken = new Set();
    for (const other of this.players.values()) {
      if (other.id !== player.id && other.role === "hiker") taken.add(lookKey(other.look));
    }
    if (!taken.has(lookKey(player.look))) return;
    const cloth = ["pine", "slate", "clay", "moss", "rust", "sand", "navy", "wine"];
    for (const shirt of cloth) {
      const next = { ...player.look, shirt };
      if (!taken.has(lookKey(next))) {
        player.look = next;
        return;
      }
    }
  }

  async apiGet(path) {
    if (!apiReady(this.env)) return null;
    try {
      const response = await apiFetch(this.env, path, { method: "GET" });
      if (!response || !response.ok) return null;
      return await response.json();
    } catch {
      return null;
    }
  }

  async apiPost(path, body) {
    if (!apiReady(this.env)) return null;
    try {
      const response = await apiFetch(this.env, path, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(body),
      });
      if (!response || !response.ok) return null;
      return await response.json();
    } catch {
      return null;
    }
  }
}

function publicYou(player) {
  return {
    cellar:player.cellar, stowed:player.stowed,
    cabinDrill:player.cabinDrill, carrying:player.carry?.id, sweepUntil:player.sweepUntil, staffUntil:player.staffUntil,
    carriedBy:player.carriedBy?.id, stunUntil:player.stunUntil,
    flashAt:player.carriedBy ? player.flashAt : undefined, attempted:player.attempted,
    biteCredits:player.biteCredits, boostUntil:player.boostUntil, recoverUntil:player.recoverUntil, uncoilUntil:player.uncoilUntil,
    spawnUntil:player.spawnUntil, healed:player.healed,
    bonus:player.bonus, journal:player.journal, help:player.help,
    bond:player.bond && {id:player.bond.id,ms:Math.max(0,player.bond.ready-Date.now()),duration:bondTime(player)},
    claimPoints:player.claimPoints,
    honors:player.life?.marks,
    safeUntil:player.safeUntil, kit:player.kit, drill:player.drill, line:publicLine(player,Date.now()),
    latched:Boolean(player.latched), hollow:player.hollow, passageUntil:player.passage?.until, nextPassage:player.nextPassage,
    id: player.id,
    name: player.name,
    role: player.role,
    x: player.x,
    z: player.z,
    bites: player.bites,
    stagger: player.stagger,
    score: player.score,
    pick: player.pick,
    total: player.total,
    torch: player.torch,
    lit: player.lit,
    collected: [...player.collected],
    nestEdge: nestDistance(player,player.x,player.z)>=NEST_RADIUS-NEST_MARGIN,
    claimedId: player.claimedId,
    claimedForm: player.claimedForm,
    firstForm: player.firstForm,
    guide: player.guide,
    strikes: Object.fromEntries(player.strikes),
    scoreSaved: player.scoreSaved,
    stamina: player.role === "hiker" ? staminaView(player.stride, Date.now()) : null,

    miningUntil: player.miningUntil || 0,
    stance: player.stance || "stand",
    jumping: Date.now() < (player.jumpUntil || 0),
    climbing: Date.now() < (player.climbUntil || 0),
    jumpUntil: player.jumpUntil || 0,
    facingX: player.facingX || 0,
    facingZ: player.facingZ ?? 1,
    water: player.water || null,
    look: publicLook(player.look),
    cooldownMs: Math.max(0, player.cooldownUntil - Date.now()),
    atFinish: Boolean(player.atFinish),
    finished: Boolean(player.finished),
    clean: Boolean(player.finished && !player.healed && player.bites === 0),
    snake: player.snake || null,
  };
}

function publicHiker(player) {
  return {
    carrying:player.carry?.id,sweepUntil:player.sweepUntil,
    line:publicLine(player,Date.now()),
    kit:player.kit,
    fallAge: player.bites>=3 && player.stagger ? Date.now()-player.stagger.at : undefined,
    sprinting: staminaView(player.stride, Date.now()).running,
    id: player.id,
    name: player.name,
    x: player.x,
    z: player.z,
    bites: player.bites,
    stagger: player.stagger,
    stance: player.stance || "stand",
    jumping: Date.now() < (player.jumpUntil || 0),
    jumpUntil: player.jumpUntil || 0,
    water: player.water || null,
    pick: Boolean(player.pick),
    miningUntil: player.miningUntil || 0,
    look: publicLook(player.look),
  };
}

function publicUnclaimed(snake, player) {
  const stage = snake.stage || stageFor(snake.bornAt || Date.now());
  const range = stage === "newborn" ? 1.2 : stage === "juvenile" ? 1.7 : STRIKE_RANGE;
  return {
    id: snake.id,
    x: snake.x,
    z: snake.z,
    traits: Object.fromEntries(["palette","pattern","markSeed","rare","contrast","belly","eye",
      "tailBand","rattleCount","build","hue","headMark","homage","temperament","lineage"]
      .map(key=>[key,snake.traits[key]])),
    stage,
    bornAt: snake.bornAt,
    unclaimed: true,
    inReach:player.role==="snake" ? canBond(player,snake,Date.now()) : near(player,snake.x,snake.z,claimRange(player)),
    glow:near(player, snake.x, snake.z, range),
  };
}

function stageFor(bornAt) {
  const ageDays = Math.max(0, Date.now() - Number(bornAt || Date.now())) / 86_400_000;
  if (ageDays < 1) return "newborn";
  if (ageDays < 8) return "juvenile";
  return "adult";
}

function publicSnake(player) {
  const traits = player.snake || {};
  return {
    id: player.id,
    name: player.name,
    x: player.x,
    z: player.z,
    carriedBy:player.carriedBy?.id, flungAt:player.flungAt,
    flingFrom:Date.now()-player.flungAt<650 ? player.flingFrom : undefined,
    hidden: player.hidden,
    stance: player.stance || "coil",
    jumping: Date.now() < (player.jumpUntil || 0),
    jumpUntil: player.jumpUntil || 0,
    facingX: player.facingX || 0,
    facingZ: player.facingZ ?? 1,
    rattled: player.rattledAt > Date.now() - 2000,
    eating: player.eatenAt > Date.now() - 1200,
    hue: traits.hue,
    contrast: traits.contrast,
    build: traits.build,
    headMark: traits.headMark,
    homage: traits.homage,
    palette: traits.palette,
    pattern: traits.pattern,
    rare: traits.rare,
    belly: traits.belly,
    eye: traits.eye,
    tailBand: traits.tailBand,
    markSeed: traits.markSeed,
    rattleCount: traits.rattleCount,
    temperament: traits.temperament,
    distinction:player.life?.marks.at(-1),
    stage: traits.stage,
    ageDays: traits.ageDays,
  };
}

function inRiver(x, z) {
  return x > 34 && x < 46;
}

function near(player, x, z, range) {
  return Math.hypot(player.x - x, player.z - z) <= range;
}

function clamp(value, min, max) {
  if (!Number.isFinite(value)) return min;
  return Math.min(max, Math.max(min, value));
}

function cleanName(name) {
  const text = String(name || "hiker").slice(0, 24);
  return text.replace(/[^A-Za-z0-9 _-]/g, "") || "hiker";
}

function cleanWallet(wallet) {
  const text = String(wallet || "").trim().toLowerCase();
  return /^0x[0-9a-f]{40}$/.test(text) ? text : "";
}

function inMine(x, z) {
  return Math.abs(x - MINE.x) < 1.2 && z > MINE.z - 2.4 && z < MINE.z + 1.4;
}

function atMineshaft(x, z) {
  if (inMine(x, z)) return true;
  return Math.abs(x - MINE.x) < 1.2 && z > MINE.z + 0.4 && z < MINE.z + 3.6;
}

function inCover(x, z) {
  if (CAVES.some((cave) => Math.hypot(x - cave.x, z - cave.z) < 3.2)) return true;
  if (mineAt(x)) return true;
  if (CABINS.some((cabin) => Math.hypot(x - cabin.x, z - cabin.z) < 3.4)) return true;
  if (STUMPS.some((stump) => Math.hypot(x - stump.x, z - stump.z) < 1.6)) return true;
  if (LOGS.some((log) => Math.hypot(x - log.x, z - log.z) < 1.8)) return true;
  if (RIVER_ROCKS.some((rock) => Math.hypot(x - rock.x, z - rock.z) < 2.2)) return true;
  if (inRiver(x, z) && (x < 36.2 || x > 43.8)) return true;
  if (!onTrail(x, z) && !inWater(x, z)) return true;
  return false;
}

function walkLimit(player, x, z) {
  if (mineAt(player.x)) return player.stance === "crouch" ? 0.32 : 0.65;
  const water = inWater(x, z) || inWater(player.x, player.z);
  const swimming = waterMode(x,z)==="swim" || waterMode(player.x,player.z)==="swim";
  let max=swimming ? .27 : water ? .35 : onTrail(x,z) || onTrail(player.x,player.z) ? .71 : .44;
  if (player.stance==="crouch") max*=.55;
  return max;
}

function strikeRange(player) {
  const stage = player.snake && player.snake.stage;
  let range = stage === "newborn" ? 1.2 : stage === "juvenile" ? 1.7 : STRIKE_RANGE;
  return range;
}

function nestDistance(player,x,z) {
  if (player.role!=="snake" || player.snake?.stage!=="newborn") return 0;
  const birth=player.snake.birth || BIRTH_PLACES[0];
  return Math.hypot(x-birth.x,z-birth.z);
}

function nestStep(player,x,z) {
  const distance=nestDistance(player,x,z);
  if (distance<=NEST_RADIUS-NEST_MARGIN) return {x,z};
  const current=nestDistance(player,player.x,player.z);
  if (distance<=current) return {x,z};
  // Ease only outward motion. Turning along the edge and returning home
  // should stay responsive, even on a fast step in the river.
  const birth=player.snake.birth || BIRTH_PLACES[0];
  const speed=Math.min(1,Math.max(.12,(NEST_RADIUS-current)/NEST_MARGIN));
  const radius=Math.min(NEST_RADIUS-1e-8,current+(distance-current)*speed);
  return {x:birth.x+(x-birth.x)*radius/distance,z:birth.z+(z-birth.z)*radius/distance};
}

function pickBirthPlaces(count) {
  const pool = BIRTH_PLACES.slice();
  const picked = [];
  while (picked.length < count && pool.length) {
    const index = draw(pool.length);
    picked.push(pool.splice(index, 1)[0]);
  }
  return picked;
}

function rattleReach() {
  return 9+draw(501)/100;
}

function rattleWaitMs() {
  return 60_000 + draw(120001);
}

function freshFood() {
  const spots = [
    { x: 18, z: 22, kind: "mouse" },
    { ...LIZARD_SITE, kind: "lizard" },
    { x: 58, z: 20, kind: "mouse" },
    { x: 27, z: 55, kind: "lizard" },
    { x: 50, z: 50, kind: "mouse" },
  ];
  return spots.slice(0, 3).map((spot, index) => ({ id: `food-${Date.now()}-${index}`, ...spot }));
}
