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
  /** Whether it is still true. News of an event that is over is not news. */
  still?(): boolean;
  /** It was up for long enough to be read, or somebody said they have. */
  read?(): void;
}

/** Messages that share one place on the screen, and take turns there. */
export function createTurns() {
  const waiting: Message[]=[];
  let up: Message | null=null, seen=0, last=0;
  const end=()=>{ up?.erase(); up=null; };
  return {
    say(message: Message) {
      const at=message.late ? -1 : waiting.findIndex(one=>one.late);
      waiting.splice(at<0 ? waiting.length : at,0,message);
    },
    /** Every frame. While it is `held`, nothing is shown, and what was comes back later. */
    tick(now: number,held: boolean) {
      // A page that slept, or that was behind a dialog, has not been read.
      seen+=Math.max(0,Math.min(1500,now-last));
      last=now;
      if (up) {
        const message=up, over=message.still?.()===false, done=seen>=message.ms*(held ? .7 : 1);
        if (over || done || held) end();
        if (done) message.read?.();
        else if (held && !over) waiting.unshift(message);
      }
      while (!up && !held && waiting.length) {
        const message=waiting.shift()!;
        if (message.still?.()===false) continue;
        up=message;
        seen=0;
        message.draw();
      }
    },
    /** Somebody has read it. */
    next() {
      const message=up;
      end();
      message?.read?.();
    },
    clear() {
      waiting.length=0;
      end();
    },
  };
}
export type Turns = ReturnType<typeof createTurns>;

/** A card at the side: what was just gained, or said. */
export interface Card { kind: string; title: string; detail: string; find?: string; many: number; ms: number; }

/** Cards at the side, the newest first. The same news twice is one card with a number on it. */
export function createCards(most=4,ms=4500) {
  let cards: Card[]=[], last=0;
  return {
    add(kind: string,title: string,detail: string,find?: string) {
      const say=kind==="say", same=!say && cards.find(one=>one.kind===kind && one.title===title && one.detail===detail);
      const card=same || {kind,title,detail,find,many:0,ms};
      // One card for each hiker, so that a talkative one never fills the screen.
      if (say) cards=cards.filter(one=>one.kind!==kind || one.title!==title);
      card.many++;
      // Long enough to read.
      card.ms=Math.max(ms,55*(title.length+detail.length));
      cards=[card,...cards.filter(one=>one!==card)].slice(0,most);
    },
    /** The cards to show now. While they are `held`, only what somebody says is, and the others do not grow old. */
    tick(now: number,held: boolean): Card[] {
      const gone=Math.max(0,Math.min(1500,now-last));
      last=now;
      const shown=held ? cards.filter(one=>one.kind==="say").slice(0,1) : cards;
      for (const card of shown) card.ms-=gone;
      cards=cards.filter(one=>one.ms>0);
      return shown.filter(one=>one.ms>0);
    },
    clear() { cards=[]; },
  };
}
