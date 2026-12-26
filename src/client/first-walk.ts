// Copyright 2026 James Trefry
// SPDX-License-Identifier: MIT

// The first walk of somebody new. The trail fills the screen, and each line
// and button comes when it first means something to them, one at a time. What
// they have done is told once they have brought something home, and in one
// message. The server says who is new: see `newcomer.rt`.
import { CABINS } from "../layout.ts";
import type { ToPlayer, View, You } from "./api.ts";
import { $ } from "./dom.ts";

/** What this walk has been so far. */
interface Walk {
  you: You;
  view: View;
  /** Meters on foot, and seconds since the first step. */
  walked: number;
  seconds: number;
  /** Seconds since something was safe at home, or nothing before that. */
  home: number | null;
  /** They have heard a rattle, or felt what comes after it. */
  snakes: boolean;
}
interface Part {
  id: string;
  /** Whoever uses this key knows of it already. */
  key?: string;
  shows: string[];
  due(walk: Walk): boolean;
  /** It is about what has just happened, so it does not wait for its turn. */
  now?: boolean;
}

const carries=({you}: Walk)=>Boolean(you.legend?.satchel.length);

/** Every part of the screen that waits, in the order in which they come if more than one is due. */
const PARTS: Part[]=[
  {id:"bites",shows:["stats-row"],now:true,due:({you})=>you.bites>0 || you.role==="snake"},
  {id:"pack",shows:["legend","satchel","satchel-note"],now:true,due:carries},
  {id:"snakes",shows:["protection"],now:true,due:walk=>walk.snakes},
  {id:"legs",shows:["moves"],due:walk=>walk.walked>14},
  // Somebody to talk to.
  {id:"say",key:"v",shows:["talk-toggle"],due:({you,view})=>view.hikers.some(one=>one.id!==you.id)},
  // Where to take a first find.
  {id:"map",key:"m",shows:["map-btn"],due:walk=>carries(walk) || walk.walked>150},
  {id:"journal",key:"j",shows:["journal-btn"],due:walk=>carries(walk) || walk.walked>90},
  {id:"nerve",shows:["legend","nerve"],due:walk=>carries(walk) && walk.you.legend!.nerve>=1.25},
  {id:"players",shows:["players-btn"],due:({view})=>view.playing.hikers+view.playing.snakes>1},
  {id:"bag",key:"i",shows:["bag-btn"],due:({you})=>Boolean(you.pick || you.torch || you.kit?.tools || you.kit?.rod || you.kit?.meal) || CABINS.some(({x,z})=>Math.hypot(you.x-x,you.z-z)<4)},
  // What it was all for, once something is safe.
  {id:"rank",shows:["legend","legend-line","legend-track"],due:walk=>walk.home!==null && walk.home>12},
  {id:"points",shows:["stats-row","banked"],due:walk=>walk.home!==null && walk.home>30},
  {id:"tasks",shows:["tasks"],due:walk=>walk.home!==null && walk.home>45},
  {id:"views",shows:["views"],due:walk=>walk.home!==null && walk.home>60},
  {id:"snake",key:"x",shows:["morph-btn"],due:walk=>walk.home!==null && walk.home>75},
  {id:"rest",shows:["leave","progress-track"],due:walk=>walk.home!==null && walk.home>90},
];

/** Time to look at one new thing before the next, in milliseconds. */
const APART=9000;
/** Whoever walks this long without bringing anything home is told what they have done all the same, in seconds. */
const LONG=420;
/** How long the screen stays quiet between two messages, and between two cards. */
const REST=9000;

type News=Extract<ToPlayer, {type: "rank" | "contract" | "feat" | "mastery"}>;
type Tip=Extract<ToPlayer, {type: "tip"}>;

/** What somebody did before they had heard of ranks and requests, in one line. */
export function soFar(news: News[]): {title: string; detail: string} {
  const many=(type: News["type"])=>news.filter(one=>one.type===type).length, ranks=news.filter(one=>one.type==="rank");
  const count=(n: number,one: string,more: string)=>n ? [n===1 ? one : n+" "+more] : [];
  const did=[...count(many("contract"),"one request answered","requests answered"),...count(many("feat"),"one feat","feats"),...count(many("mastery"),"a snake that knows you","snakes that know you")];
  const line=did.join(" and ");
  return {title:ranks.length ? "Rank "+ranks.at(-1)!.rank : "Well walked",detail:(line ? line[0]!.toUpperCase()+line.slice(1)+". " : "")+"Your journal has all of it."};
}

/** What is on the screen stays there when the page is opened again, for as long as its tab is. */
const STORE="trail-first-walk", ALL="all";
function kept(): Set<string> {
  try {
    const ids: unknown=JSON.parse(sessionStorage.getItem(STORE) ?? "[]");
    return new Set(Array.isArray(ids) ? ids.filter(id=>typeof id==="string") : []);
  } catch { return new Set(); }
}

interface Tools {
  /** Say it in the middle of the screen. */
  tell(title: string,detail: string): void;
  /** Something about the hint line has changed. */
  hint(): void;
}

export function createFirstWalk({tell,hint}: Tools) {
  const shown=kept(), waiting: News[]=[], glowing=new Map<string, number>();
  let known=false, fresh=false, all=shown.has(ALL), begun=0, homeAt: number | null=null, snakes=false, walked=0, last: {x: number; z: number} | null=null, next=0;
  /** Tips that explain what is still waiting. */
  let tips: Tip[]=[], hear: (tip: Tip) => void=()=>{};

  /** Only what is out has a place on the screen. A key works before its button is there. */
  function place() {
    const out=new Set(PARTS.filter(part=>all || shown.has(part.id)).flatMap(part=>part.shows));
    // Until the first view says who has come, nothing is there that might go away again.
    for (const id of new Set(PARTS.flatMap(part=>part.shows))) document.getElementById(id)?.toggleAttribute("data-later",(fresh || !known) && !out.has(id));
    $("menu-all").hidden=!fresh || all;
  }
  function keep(id: string) {
    shown.add(id);
    if (id===ALL) all=true;
    try { sessionStorage.setItem(STORE,JSON.stringify([...shown])); } catch { /* Then it comes one by one again. */ }
  }
  function bring(part: Part,now: number) {
    keep(part.id);
    // On a phone it is in a panel that may be folded.
    const node=document.getElementById(part.shows.at(-1)!), folded=node?.closest(".folded"), where=folded ? folded.id+"-toggle" : node?.id;
    if (where) {
      document.getElementById(where)?.classList.add("new-here");
      glowing.set(where,now+4500);
    }
    place();
    hint();
  }
  function release() {
    if (!waiting.length) return tips.splice(0).forEach(hear);
    const {title,detail}=soFar(waiting.splice(0));
    tell(title,detail);
    tips.splice(0).forEach(hear);
  }
  $("menu-all").onclick=()=>{
    keep(ALL);
    place();
    hint();
    release();
    $("menu").close();
  };

  return {
    /** A run begins. What was on the screen in the last one still is, and what waited to be told is in the journal. */
    begin(say: (tip: Tip) => void) {
      hear=say;
      waiting.length=tips.length=0;
      known=fresh=snakes=false;
      begun=walked=next=0;
      homeAt=null;
      last=null;
      place();
    },
    /** Whether the screen is still that of a newcomer. */
    on:()=>fresh && !all && PARTS.some(part=>!shown.has(part.id)),
    /** Nothing has been brought home yet, so numbers mean nothing. */
    early:()=>fresh && !all && homeAt===null,
    /** How long nothing new is said after something was, in milliseconds. */
    rest:()=>fresh && !all ? REST : 0,
    /** What a hiker may be told of their legs: only how to walk, then what else is quick to learn, then everything. */
    legs:()=>!fresh || all || shown.has("rest") ? 2 : shown.has("legs") ? 1 : 0,
    /** Somebody pressed a key, perhaps before its button was there. */
    knows(key: string) {
      const part=PARTS.find(part=>part.key===key);
      if (fresh && part && !shown.has(part.id)) bring(part,performance.now());
    },
    /** What tells how far they are. */
    saw(message: ToPlayer) {
      if (message.type==="warning") snakes=true;
      if (message.type==="bank" && !message.lost && homeAt===null) homeAt=performance.now();
    },
    /** Whether this waits until they have brought something home. */
    keeps(message: ToPlayer): boolean {
      if (!fresh || all || (homeAt!==null && !waiting.length && shown.has("rank"))) return false;
      switch (message.type) {
        case "rank": case "contract": case "feat": case "mastery": waiting.push(message); return true;
        case "tip":
          if (message.id!=="rank") return false;
          tips.push(message);
          return true;
        default: return false;
      }
    },
    /** Every view: what has become due. */
    watch(you: You,view: View) {
      const now=performance.now();
      if (!known) {
        known=true;
        fresh=Boolean(you.legend?.fresh);
        place();
        hint();
      }
      if (!fresh) return;
      begun||=now;
      if (last) walked+=Math.min(3,Math.hypot(you.x-last.x,you.z-last.z));
      last={x:you.x,z:you.z};
      for (const [id,until] of glowing) if (now>until) { document.getElementById(id)?.classList.remove("new-here"); glowing.delete(id); }
      if (all) return;
      // Nobody comes to a far world without knowing all this.
      if (you.there) { keep(ALL); place(); hint(); return release(); }
      const walk={you,view,walked,seconds:(now-begun)/1000,home:homeAt===null ? null : (now-homeAt)/1000,snakes:snakes || you.bites>0};
      if (walk.seconds>LONG && homeAt===null) homeAt=now;
      for (const part of PARTS) {
        if (shown.has(part.id) || !part.due(walk)) continue;
        if (!part.now && now<next) continue;
        bring(part,now);
        if (part.id==="rank") release();
        if (!part.now) next=now+APART;
      }
    },
  };
}
export type FirstWalk=ReturnType<typeof createFirstWalk>;
