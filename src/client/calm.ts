// SPDX-License-Identifier: MIT

// What the screen says, and when. Messages come one at a time. They wait
// while a player has to see what is in front of them.
import type { View, You } from "./api.ts";
import { clock } from "./gauge.ts";
import { within } from "./names.ts";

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

/** What somebody has to hear of who reads with their head down. The words change only when it matters, for a screen reader. */
export function warning(you: You,view: View): { kind: "snake" | "air" | "hiker"; words: string } | null {
  if (!inDanger(you,view)) return null;
  const away=(one: {x: number, z: number})=>Math.hypot(one.x-you.x,one.z-you.z), steps=(meters: number)=>meters<4 ? "right beside you" : "a few steps away";
  const nearest=<T extends {x: number, z: number}>(list: T[])=>list.sort((a,b)=>away(a)-away(b))[0];
  if (you.role==="snake") return {kind:"hiker",words:`Somebody in boots is ${steps(away(nearest(view.hikers.filter(one=>one.id!==you.id))!))}.`};
  const snake=nearest(view.snakes.filter(one=>!one.carriedBy)), gauge=you.there?.gauge;
  // The same distance as in `inDanger`.
  if (snake && away(snake)<(snake.rattled || snake.lungeIn!=null ? 12 : 8)) return {kind:"snake",words:`A rattlesnake is ${steps(away(snake))}${snake.rattled ? ", and it is talking to you" : ""}.`};
  if (!gauge) return null;
  const {air,home,to}=gauge;
  return {kind:"air",words:air<home ? "Your air does not last all the way back. Run, or breathe from whatever you pass." : `Your air lasts ${clock(10*Math.floor(air/10))}, and the way to ${to ? within(to) : "camp"} takes nearly all of it.`};
}

/** Whether the end of a story is going on before their eyes. Whoever is part of it may be far from where it began by now. One on the world overhead, which has that world's name before its own, is in the sky for everybody, and so is a sunrise. */
export const seesAnEnd=(you: You)=>Boolean((you.there ?? you.home)?.scenes.some(one=>one.ending && (one.mine || one.wide || one.id.includes("/") || near(you,40,one))));

/** Whether something goes on that this player began, or helped with, and that they should see. News of anything else can wait, but not for ever. */
export const watches=(you: You)=>Boolean((you.there ?? you.home)?.scenes.some(one=>one.mine && one.age<40));

/** Whether the sky has something to show that is over in a few seconds: on Vesper the kites fold, or the color comes back after the white. A tip must not lie over that. */
export const skyShows=({there}: You)=>{
  const since=there?.id==="vesper" ? there.dials[3] : undefined;
  return since!==undefined && ((since>-34 && since<-27) || (since>-1 && since<24));
};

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
  /** Whoever has seen it for so long has read it, in milliseconds, and it does not come back once it is cut off. */
  enough?: number;
  /** A tip lets everything else go first. */
  late?: boolean;
  /** It is about what somebody is looking at, so it goes before all others. */
  now?: boolean;
  /** It helps with what has just happened to them, so it does not wait for a quiet minute. */
  soon?: boolean;
  /** The world that it is about, if it is about one. Whoever leaves there is done with it. */
  world?: string;
  /** It is what they asked for, or it helps them there and then. Nothing else comes in danger. */
  helps?: boolean;
  /** Whether its moment has come. Until then the others go on. */
  when?(): boolean;
  /** Whether it is still true. News of an event that is over is not news. */
  still?(): boolean;
  /** Every frame, how much of its time is over, from 0 to 1. */
  go?(share: number): void;
  /** It was up for long enough to be read, or somebody said they have. */
  read?(): void;
}

/** Two that come this close together are about the same thing, in milliseconds. */
const TOGETHER=1000;
/** What was cut off after this much of its time was read, if it does not say itself what is enough. If not, it goes on from a little before, in milliseconds. */
const READ=.85, AGAIN=1500;
/** The longest that one picture may take, in milliseconds. A slow computer reads no slower than a fast one. */
const LONGEST=5000;

/** Messages that share one place on the screen, and take turns there. */
export function createTurns() {
  const waiting: Message[]=[], spent=new WeakMap<Message, number>();
  let up: Message | null=null, seen=0, last=0, danger=false, over=-Infinity;
  const end=()=>{ if (up) over=last; up?.erase(); up=null; };
  return {
    /** Since when nothing has been there, or `now` while something is. */
    free:(now: number)=>up ? now : over,
    say(message: Message) {
      // Whoever reads the next thing is done with the last one, unless they are still there after it.
      if (message.now && up?.now && seen>TOGETHER && (message.helps || !danger)) {
        spent.set(up,seen);
        waiting.unshift(message,up);
        end();
        return;
      }
      const at=message.late ? -1 : waiting.findIndex(message.now ? one=>!one.now : one=>one.late);
      waiting.splice(at<0 ? waiting.length : at,0,message);
    },
    /** Every frame. While it is `held`, only the words of a story are shown, and in `peril` only what helps. What was up comes back later. Until `quiet`, nothing new begins that could wait, and while there is a `card` only what somebody walked up to does. */
    tick(now: number,held: boolean,peril=false,quiet=-Infinity,card=false) {
      danger=peril;
      const may=(one: Message)=>(danger ? one.helps : !held || one.now) && one.when?.()!==false;
      const begins=(one: Message)=>may(one) && (!card || one.now) && (now>=quiet || one.now || one.soon || one.helps);
      seen+=Math.max(0,Math.min(LONGEST,now-last));
      last=now;
      if (up) {
        const message=up, waits=!may(message) || !message.now && waiting.some(one=>one.now && may(one));
        const untrue=!message.now && message.still?.()===false, done=seen>=(waits || untrue ? message.enough ?? message.ms*READ : message.ms);
        if (untrue || done || waits) end();
        if (done) message.read?.();
        else if (waits && !untrue) {
          const first=waiting.findIndex(one=>message.now || !one.now);
          spent.set(message,seen);
          waiting.splice(first<0 ? waiting.length : first,0,message);
        }
      }
      for (let i=0;!up && i<waiting.length;) {
        const message=waiting[i]!, untrue=message.still?.()===false;
        if (!untrue && !begins(message)) { i++; continue; }
        waiting.splice(i,1);
        if (untrue) continue;
        up=message;
        seen=Math.max(0,(spent.get(message) ?? 0)-AGAIN);
        message.draw();
      }
      up?.go?.(seen/up.ms);
    },
    /** Nobody sees any of it: it is behind a dialog, or the page was. */
    rest(now: number) { last=now; },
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
  /** How long it is worth waiting for, in milliseconds that the trail is on the screen. */
  waits: number;
  /** When it is old news, whatever has been on the screen until then. */
  until: number;
  /** It has no room on this screen just now, so nobody reads it. */
  unseen?: boolean;
  /** The world that it is about, if it is about one. */
  world?: string;
}
/** A note is about a creature that is there now. Later it would be beside another one. */
const NOTE_WAITS=8000;
/** How long the end of a great event is news, in milliseconds. After that it is dropped, or somebody would look round for it. */
const ENDS=60000;
/** What somebody has earned waits for as long as it takes. This many are more than anybody earns behind one dialog. */
const KEPT=24;

/** What goes first if there are too many: a note about a creature, then a few points, or old words. Never a find that somebody was given. */
const small=({kind}: Card)=>kind==="note" ? 2 : kind==="" || kind==="say" ? 1 : 0;

/** Cards at the side, the newest first. The same news twice is one card with a number on it. */
export function createCards(most=4,ms=4500,clock?: () => number) {
  let cards: Card[]=[], last=0, one: Card | null=null, over=-Infinity;
  const old=()=>{ cards=cards.filter(one=>one.ms>0 && one.waits>0 && (clock?.() ?? last)<one.until); };
  /** At most so many are up: what cannot wait, and then whatever came first. */
  const places=()=>[...cards.filter(atOnce),...cards.filter(one=>!atOnce(one)).reverse()].slice(0,most);
  /** What somebody has just picked up, or got away from, is there at once. */
  const atOnce=(card: Card)=>Boolean(card.find) || card.kind==="scare" || card.kind==="say";
  return {
    add(kind: string,title: string,detail: string,find?: string,world?: string) {
      const say=kind==="say", same=!say && cards.find(one=>one.kind===kind && one.title===title && one.detail===detail);
      const card=same || {kind,title,detail,find,many:0,ms,waits:kind==="note" ? NOTE_WAITS : Infinity,until:kind==="omen" ? (clock?.() ?? last)+ENDS : Infinity,world};
      // One card for each hiker, so that a talkative one never fills the screen.
      if (say) cards=cards.filter(one=>one.kind!==kind || one.title!==title);
      card.many++;
      // Long enough to read.
      card.ms=Math.max(ms,55*(title.length+detail.length));
      cards=[card,...cards.filter(one=>one!==card)];
      while (cards.length>most) {
        const least=Math.max(...cards.map(small));
        if (!least && cards.length<=KEPT) break;
        cards.splice(cards.findLastIndex(one=>small(one)===least),1);
      }
    },
    /** Nobody sees any of them. They do not grow old, but news of an event does. */
    rest(now: number) { last=now; old(); },
    /** Since when there has been no card, or `now` while there is one. It counts only for one at a time. */
    free:(now: number)=>one ? now : over,
    /** The cards to show now. While they are `held`, only what somebody says is, and with `none` not even that. The others do not grow old.
     *  With `quiet` they come one at a time, the oldest first, and nothing that could wait comes before then. */
    tick(now: number,held: boolean,none=false,quiet?: number): Card[] {
      const gone=Math.max(0,Math.min(LONGEST,now-last));
      last=now;
      if (quiet!==undefined) {
        if (one && !cards.includes(one)) one=null;
        if (!held && !none) one??=cards.findLast(card=>now>=quiet || atOnce(card)) ?? null;
        // Of what only passes by, one waits, and no queue follows somebody about.
        const passing=cards.filter(card=>card!==one && (small(card)>0 && card.kind!=="say" || card.kind==="scare"));
        cards=cards.filter(card=>!passing.includes(card) || card===passing[0]);
      } else one=null;
      const up=places(), shown=none ? [] : quiet!==undefined ? one && (!held || one.kind==="say") ? [one] : [] : held ? cards.filter(one=>one.kind==="say").slice(0,1) : cards.length>most ? cards.filter(one=>up.includes(one)) : cards;
      for (const card of cards) if (shown.includes(card) && !card.unseen) card.ms-=gone; else card.waits-=gone;
      old();
      if (one && !cards.includes(one)) { one=null; over=now; }
      return shown.filter(one=>one.ms>0);
    },
    /** They are in another world now, and what was about the last one stays there. */
    enter(world: string) { cards=cards.filter(one=>one.world===undefined || one.world===world); },
    clear() { cards=[]; },
  };
}
