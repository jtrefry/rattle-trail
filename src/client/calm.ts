// Copyright 2026 James Trefry
// SPDX-License-Identifier: MIT

// What the screen says, and when. Messages come one at a time. They wait
// while a player has to see what is in front of them.
import type { View, You } from "./api.ts";

const near=(you: You,meters: number,one: {x: number, z: number})=>Math.hypot(one.x-you.x,one.z-you.z)<meters;

/** Whether a player has to see what is in front of them now. */
export function inDanger(you: You,view: View): boolean {
  if (you.finished || you.cellar || you.there?.haven) return false;
  if (you.role==="snake") return view.hikers.some(one=>one.id!==you.id && near(you,8,one));
  const gauge=you.there?.gauge;
  if (gauge && gauge.home && gauge.air<gauge.home+20) return true;
  // A snake that rattles has seen them first.
  return view.snakes.some(one=>!one.carriedBy && near(you,one.rattled || one.lungeIn!=null ? 12 : 8,one));
}

/** Whether the end of a story is going on before their eyes. Whoever is part of it may be far from where it began by now. One on the world overhead, which has that world's name before its own, is in the sky for everybody. */
export const seesAnEnd=(you: You)=>Boolean((you.there ?? you.home)?.scenes.some(one=>one.ending && (one.mine || one.id.includes("/") || near(you,40,one))));

/** Whether something goes on that this player began, or helped with, and that they should see. News of anything else can wait, but not for ever. */
export const watches=(you: You)=>Boolean((you.there ?? you.home)?.scenes.some(one=>one.mine && one.age<40));

/** Danger, and the moment after it: a snake that steps back is still a snake. */
export function createCalm(after=1500) {
  let until=0;
  return (now: number,danger: boolean)=>{
    if (danger) until=now+after;
    return now<until;
  };
}

export interface Message {
  draw(): void;
  erase(): void;
  /** How long it takes to read, in milliseconds. */
  ms: number;
  /** A tip lets everything else go first. */
  late?: boolean;
  /** It is about what somebody is looking at, so it does not wait for anything. */
  now?: boolean;
  /** It helps with what has just happened to them, so it does not wait for a quiet minute. */
  soon?: boolean;
  /** The world that it is about, if it is about one. Whoever leaves there is done with it. */
  world?: string;
  /** Whether it is still true. News of an event that is over is not news. */
  still?(): boolean;
  /** Every frame, how much of its time is over, from 0 to 1. */
  go?(share: number): void;
  /** It was up for long enough to be read, or somebody said they have. */
  read?(): void;
}

/** Two that come this close together are about the same thing, in milliseconds. */
const TOGETHER=1000;

/** Messages that share one place on the screen, and take turns there. */
export function createTurns() {
  const waiting: Message[]=[];
  let up: Message | null=null, seen=0, last=0, over=-Infinity;
  const end=()=>{ if (up) over=last; up?.erase(); up=null; };
  return {
    /** Since when nothing has been there, or `now` while something is. */
    free:(now: number)=>up ? now : over,
    say(message: Message) {
      // Whoever reads the next thing is done with the last one, unless they are still there after it.
      if (message.now && up?.now && seen>TOGETHER) {
        waiting.unshift(message,up);
        end();
        return;
      }
      const at=message.late ? -1 : waiting.findIndex(message.now ? one=>!one.now : one=>one.late);
      waiting.splice(at<0 ? waiting.length : at,0,message);
    },
    /** Every frame. While it is `held`, only what cannot wait is shown, and what was up comes back later. Until `quiet`, nothing new begins that could wait. */
    tick(now: number,held: boolean,quiet=-Infinity) {
      // A page that slept, or that was behind a dialog, has not been read.
      seen+=Math.max(0,Math.min(1500,now-last));
      last=now;
      if (up) {
        const message=up, first=waiting.findIndex(one=>!one.now), waits=!message.now && (held || Boolean(waiting[0]?.now));
        const untrue=!message.now && message.still?.()===false, done=seen>=message.ms*(waits ? .7 : 1);
        if (untrue || done || waits) end();
        if (done) message.read?.();
        else if (waits && !untrue) waiting.splice(first<0 ? waiting.length : first,0,message);
      }
      while (!up && waiting.length && (!held || waiting[0]!.now)) {
        const at=now<quiet ? waiting.findIndex(one=>one.now || one.soon) : 0;
        if (at<0) break;
        const message=waiting.splice(at,1)[0]!;
        if (message.still?.()===false) continue;
        up=message;
        seen=0;
        message.draw();
      }
      up?.go?.(seen/up.ms);
    },
    /** Somebody has read it. */
    next() {
      const message=up;
      end();
      message?.read?.();
    },
    /** They are in another world now, and what was about the last one stays there. */
    enter(world: string) {
      const left=(one: Message)=>one.world!==undefined && one.world!==world;
      for (let i=waiting.length;i-->0;) if (left(waiting[i]!)) waiting.splice(i,1);
      if (up && left(up)) end();
    },
    clear() {
      waiting.length=0;
      end();
    },
  };
}
export type Turns = ReturnType<typeof createTurns>;

/** A card at the side: what was just gained, or said. */
export interface Card {
  kind: string; title: string; detail: string; find?: string; many: number; ms: number;
  /** How long it is worth waiting for, in milliseconds. */
  waits: number;
  /** The world that it is about, if it is about one. */
  world?: string;
}
/** A note is about a creature that is there now. Later it would be beside another one. */
const NOTE_WAITS=8000;

/** What goes first if there are too many: a note about a creature, then a few points, or old words. Never a find that somebody was given. */
const small=({kind}: Card)=>kind==="note" ? 2 : kind==="" || kind==="say" ? 1 : 0;

/** Cards at the side, the newest first. The same news twice is one card with a number on it. */
export function createCards(most=4,ms=4500) {
  let cards: Card[]=[], last=0, one: Card | null=null, over=-Infinity;
  /** What somebody has just picked up, or got away from, is there at once. */
  const atOnce=(card: Card)=>Boolean(card.find) || card.kind==="scare" || card.kind==="say";
  return {
    add(kind: string,title: string,detail: string,find?: string,world?: string) {
      const say=kind==="say", same=!say && cards.find(one=>one.kind===kind && one.title===title && one.detail===detail);
      const card=same || {kind,title,detail,find,many:0,ms,waits:kind==="note" ? NOTE_WAITS : Infinity,world};
      // One card for each hiker, so that a talkative one never fills the screen.
      if (say) cards=cards.filter(one=>one.kind!==kind || one.title!==title);
      card.many++;
      // Long enough to read.
      card.ms=Math.max(ms,55*(title.length+detail.length));
      cards=[card,...cards.filter(one=>one!==card)];
      while (cards.length>most) {
        const least=Math.max(...cards.map(small));
        cards.splice(cards.findLastIndex(one=>small(one)===least),1);
      }
    },
    /** Since when there has been no card, or `now` while there is one. It counts only for one at a time. */
    free:(now: number)=>one ? now : over,
    /** The cards to show now. While they are `held`, only what somebody says is, and with `none` not even that. The others do not grow old.
     *  With `quiet` they come one at a time, the oldest first, and nothing that could wait comes before then. */
    tick(now: number,held: boolean,none=false,quiet?: number): Card[] {
      const gone=Math.max(0,Math.min(1500,now-last));
      last=now;
      if (quiet!==undefined) {
        if (one && !cards.includes(one)) one=null;
        if (!held && !none) one??=cards.findLast(card=>now>=quiet || atOnce(card)) ?? null;
      } else one=null;
      const shown=none ? [] : quiet!==undefined ? one && (!held || one.kind==="say") ? [one] : [] : held ? cards.filter(one=>one.kind==="say").slice(0,1) : cards;
      for (const card of cards) if (shown.includes(card)) card.ms-=gone; else card.waits-=gone;
      cards=cards.filter(one=>one.ms>0 && one.waits>0);
      if (one && !cards.includes(one)) { one=null; over=now; }
      return shown.filter(one=>one.ms>0);
    },
    /** They are in another world now, and what was about the last one stays there. */
    enter(world: string) { cards=cards.filter(one=>one.world===undefined || one.world===world); },
    clear() { cards=[]; },
  };
}
