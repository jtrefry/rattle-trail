// Copyright 2026 James Trefry
// SPDX-License-Identifier: MIT

// The first hour of somebody new, over as many trips as they like. The trail
// fills the screen, and each line and button comes when it first means
// something to them: one at a time, with a pause after each, on every screen.
// The server remembers what they have met, and says who is new: see
// `newcomer.rt`.
import { CABINS } from "../layout.ts";
import type { ToPlayer, ToTrail, View, You } from "./api.ts";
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
  /** Something about a craft point waits to be told. */
  craft: boolean;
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
/** So many seconds after they first brought something home. */
const after=(seconds: number)=>({home}: Walk)=>home!==null && home>seconds;

/** Every part of the screen that waits, in the order in which they come if more than one is due. The names are in `newcomer.rt` too. */
const PARTS: Part[]=[
  {id:"bites",shows:["stats-row"],now:true,due:({you})=>you.bites>0 || you.role==="snake"},
  {id:"pack",shows:["legend","satchel","satchel-note"],now:true,due:carries},
  {id:"snakes",shows:["protection"],now:true,due:walk=>walk.snakes},
  {id:"legs",shows:["moves"],due:walk=>walk.walked>14},
  // Somebody to talk to.
  {id:"say",key:"v",shows:["talk-toggle"],due:({you,view})=>view.hikers.some(one=>one.id!==you.id)},
  // Where to take a first find.
  {id:"map",key:"m",shows:["map-btn"],due:walk=>carries(walk) || walk.walked>150},
  {id:"journal",key:"j",shows:["journal-btn"],due:walk=>walk.home!==null || walk.walked>400},
  {id:"nerve",shows:["legend","nerve"],due:walk=>carries(walk) && walk.you.legend!.nerve>=1.25},
  {id:"bag",key:"i",shows:["bag-btn"],due:({you})=>Boolean(you.pick || you.torch || you.kit?.tools || you.kit?.rod || you.kit?.meal) || CABINS.some(({x,z})=>Math.hypot(you.x-x,you.z-z)<4)},
  // What it was all for, once something is safe.
  {id:"rank",shows:["legend","legend-line","legend-track"],due:after(40)},
  {id:"request",shows:["tasks"],due:after(80)},
  {id:"craft",shows:[],due:walk=>after(120)(walk) && walk.craft},
  {id:"players",shows:["players-btn"],due:walk=>after(160)(walk) && walk.view.playing.hikers+walk.view.playing.snakes>1},
  {id:"points",shows:["stats-row"],due:walk=>after(200)(walk) && walk.you.total>0},
  {id:"views",shows:["views"],due:after(300)},
  {id:"progress",shows:["progress-track"],due:after(400)},
  {id:"requests",shows:["tasks"],due:after(480)},
  {id:"snake",key:"x",shows:["morph-btn"],due:after(600)},
  {id:"clue",shows:["banked"],due:walk=>after(720)(walk) && walk.you.total>0},
  // The menu has this too.
  {id:"leave",shows:["leave"],due:after(900)},
];

/** Time to look at one new thing before the next, in milliseconds: while they have nothing safe yet, and later, when more waits. */
const APART=9000, LATER=50_000;
/** A new part does not come right after words, nor words right after a new part. */
const BREATH=12_000;
/** What they do is told together, and no more often than this. */
const TOLD=150_000;
/** Whoever walks this long without bringing anything home is told what they have done all the same, in seconds. */
const LONG=420;
/** How long the screen stays quiet between two messages, and between two cards. */
const REST=9000, REST_LATER=18_000;
/** Whoever has been home in another walk is this far on, in seconds. */
const BEEN_HOME=60;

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

const ALL="all";

interface Tools {
  /** Say it in the middle of the screen. */
  tell(title: string,detail: string): void;
  /** Something about the hint line has changed. */
  hint(): void;
  send(message: ToTrail): void;
}

export function createFirstWalk({tell,hint,send}: Tools) {
  const waiting: News[]=[], glowing=new Map<string, number>();
  let shown=new Set<string>(), known=false, fresh=false, early=false, begun=0, homeAt: number | null=null, snakes=false, walked=0, last: {x: number; z: number} | null=null;
  /** When the next part may come, when the last one came, when something was last said, and when the news was. */
  let next=0, broughtAt=-Infinity, spokenAt=-Infinity, toldAt=-Infinity;
  /** Tips that explain what is still waiting. */
  let tips: Tip[]=[], hear: (tip: Tip) => void=()=>{};
  const out=(id: string)=>!fresh || shown.has(id);

  /** Only what is out has a place on the screen. A key works before its button is there. */
  function place() {
    const open=new Set(PARTS.filter(part=>shown.has(part.id)).flatMap(part=>part.shows));
    // Until the first view says who has come, nothing is there that might go away again.
    for (const id of new Set(PARTS.flatMap(part=>part.shows))) document.getElementById(id)?.toggleAttribute("data-later",(fresh || !known) && !open.has(id));
    // One request first, and then a second.
    $("tasks").dataset.most=!fresh ? "all" : shown.has("requests") ? "2" : "1";
    $("menu-all").hidden=!fresh;
  }
  function keep(...ids: string[]) {
    for (const id of ids) shown.add(id);
    // Whoever has met every part has no more use for a list.
    if (ids.includes(ALL) || PARTS.every(part=>shown.has(part.id))) { fresh=early=false; ids.push(ALL); }
    send({type:"met",parts:ids});
  }
  function bring(part: Part,now: number) {
    const before=new Set(PARTS.filter(one=>shown.has(one.id)).flatMap(one=>one.shows));
    keep(part.id);
    broughtAt=now;
    // What is new in it. On a phone it is in a panel that may be folded.
    const node=document.getElementById(part.shows.findLast(id=>!before.has(id)) ?? part.shows.at(-1) ?? ""), folded=node?.closest(".folded"), where=folded ? folded.id+"-toggle" : node?.id;
    if (where) {
      document.getElementById(where)?.classList.add("new-here");
      glowing.set(where,now+4500);
    }
    place();
    hint();
  }
  /** Tell in one message what they have done meanwhile. */
  function release(now: number) {
    if (!waiting.length) return;
    toldAt=now;
    const {title,detail}=soFar(waiting.splice(0));
    tell(title,detail);
  }
  $("menu-all").onclick=()=>{
    keep(ALL);
    place();
    hint();
    release(performance.now());
    tips.splice(0).forEach(hear);
    $("menu").close();
  };

  return {
    /** A run begins. What waited to be told in the last one is in the journal. */
    begin(say: (tip: Tip) => void) {
      hear=say;
      waiting.length=tips.length=0;
      known=fresh=early=snakes=false;
      shown=new Set();
      begun=walked=0;
      next=broughtAt=spokenAt=toldAt=-Infinity;
      homeAt=null;
      last=null;
      place();
    },
    /** Whether the screen of a newcomer has this part yet. Everybody else has them all. */
    has:out,
    /** Nothing has been brought home yet, so numbers mean nothing. */
    early:()=>fresh && early && homeAt===null,
    /** How long nothing new is said after something was, in milliseconds. */
    rest:()=>!fresh ? 0 : homeAt===null ? REST : REST_LATER,
    /** Something is being said, so nothing else comes now. */
    spoke(now: number) { spokenAt=now; },
    /** Since when nothing new has come. */
    quiet:()=>broughtAt,
    /** What a hiker may be told of their legs: only how to walk, then what else is quick to learn, then everything. */
    legs:()=>out("views") ? 2 : shown.has("legs") ? 1 : 0,
    /** Somebody pressed a key, perhaps before its button was there. */
    knows(key: string) {
      const part=PARTS.find(part=>part.key===key);
      if (fresh && part && !shown.has(part.id)) bring(part,performance.now());
    },
    /** A tip has come up, and what it speaks of has to be there. */
    explains(id: string) {
      const part=PARTS.find(part=>part.id===(id==="find-hiker" ? "map" : id==="bank" ? "journal" : ""));
      if (fresh && part && !shown.has(part.id)) bring(part,performance.now());
    },
    /** What tells how far they are. */
    saw(message: ToPlayer) {
      if (message.type==="warning") snakes=true;
      if (message.type==="bank" && !message.lost && homeAt===null) homeAt=performance.now();
      if (message.type!=="met") return;
      // This comes before the first view, and again after a broken connection.
      known=fresh=true;
      early=message.early;
      for (const id of message.parts) shown.add(id);
      if (!early) homeAt??=performance.now()-BEEN_HOME*1000;
      place();
      hint();
    },
    /** Whether this waits. What they do now and then is told together, and nothing of it before they have brought something home. */
    keeps(message: ToPlayer): boolean {
      if (!fresh) return false;
      switch (message.type) {
        case "rank": if (shown.has("rank")) return false; break;
        case "contract": if (shown.has("request")) return false; break;
        case "feat": case "mastery": break;
        case "tip":
          if (message.id!=="rank" || shown.has("craft")) return false;
          tips.push(message);
          return true;
        default: return false;
      }
      waiting.push(message);
      return true;
    },
    /** Every view: what has become due. */
    watch(you: You,view: View) {
      const now=performance.now();
      if (!known) {
        known=true;
        place();
        hint();
      }
      for (const [id,until] of glowing) if (now>until) { document.getElementById(id)?.classList.remove("new-here"); glowing.delete(id); }
      if (!fresh) return;
      begun||=now;
      if (last) walked+=Math.min(3,Math.hypot(you.x-last.x,you.z-last.z));
      last={x:you.x,z:you.z};
      const seconds=(now-begun)/1000;
      // Nobody comes to a far world without knowing the way home, and there they need these from the start.
      if (homeAt===null && (you.there || seconds>LONG)) homeAt=now;
      const packed=you.there ? ["legs","map","journal","bag","views"].filter(id=>!shown.has(id)) : [];
      if (packed.length) { keep(...packed); place(); hint(); }
      const walk={you,view,walked,seconds,home:homeAt===null ? null : (now-homeAt)/1000,snakes:snakes || you.bites>0,craft:tips.length>0};
      // Nobody meets anything behind an open journal, or beside a snake.
      const free=now>=next && now-spokenAt>BREATH && !document.querySelector("dialog[open]") && !$("play").classList.contains("careful");
      for (const part of PARTS) {
        if (shown.has(part.id) || !part.due(walk) || !part.now && !free) continue;
        bring(part,now);
        if (part.id==="rank") release(now);
        if (part.id==="craft") tips.splice(0).forEach(hear);
        if (part.now) continue;
        next=now+(homeAt===null ? APART : LATER);
        return;
      }
      if (free && waiting.length && shown.has("rank") && now-toldAt>TOLD) {
        release(now);
        next=now+LATER;
      }
    },
  };
}
export type FirstWalk=ReturnType<typeof createFirstWalk>;
