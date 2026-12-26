// Copyright 2026 James Trefry
// SPDX-License-Identifier: MIT

// The name of somebody farther off, over their head: of whoever needs help,
// and what is wrong; of whoever you travel with; and of whoever you look at.
// Nobody else has one, because most of a trail is there to be looked at.
import type { View, You } from "./api.ts";
import { ailsOf } from "./care.ts";
import { trailTime } from "./clock.ts";
import { $ } from "./dom.ts";
import { called } from "./names.ts";

type Hiker=View["hikers"][number];
/** No more names than this at once, and none nearer than this, in meters, where the body itself says it all. */
const MOST=4, NEAR=4;
/** How far from the middle of the picture, in points of the page, still counts as looking at somebody. */
const FACING=70;
/** How long words are over somebody's head, where their name would be. */
const SPEAKS=5000;

interface Stage {
  above(id: string): { x: number; y: number } | null;
  /** Whether nothing solid is in front of them. */
  clear(id: string,you: You): boolean;
}

/** What is wrong with somebody, in a few words, or nothing. */
export function plight(one: Pick<Hiker, "bites" | "health">): string {
  if (one.bites>=3) return "down";
  const words=one.bites ? ["bitten"+(one.bites>1 ? " twice" : "")] : [];
  for (const {kind} of ailsOf(one)) if (kind!=="bite") words.push({burn:"burned",chill:"cold",cough:"coughing"}[kind]);
  return words.join(" and ");
}

/** Whether these two are on one trip, on one rope, or on one hose. */
const together=(you: You,one: Hiker)=>you.company?.id===one.id || one.tied===you.id || you.hose?.to===one.id || one.hose?.to===you.id;

export interface Tag { id: string; words: string; ill: boolean }
/** Who has a name now, the most important first. `middle` is the middle of the page. A tree hides a stranger, and nobody who needs help. */
export function chosen(you: You,hikers: readonly Hiker[],now: number,{above,clear}: Stage,middle: { x: number; y: number }): Tag[] {
  if (you.role!=="hiker" || you.cellar) return [];
  const all: (Tag & { rank: number; far: number })[]=[];
  for (const one of hikers) {
    const far=Math.hypot(one.x-you.x,one.z-you.z), at=far<NEAR || (one.says && now-one.says.at<SPEAKS) ? null : above(one.id);
    if (!at) continue;
    const wrong=plight(one), faced=Math.hypot(at.x-middle.x,at.y-middle.y)<FACING, rank=wrong ? 0 : together(you,one) ? 1 : faced && clear(one.id,you) ? 2 : 3;
    if (rank<3) all.push({id:one.id,words:called(one.name,"A hiker")+(wrong ? " · "+wrong : "")+" · "+Math.round(far)+" m",ill:Boolean(wrong),rank,far});
  }
  return all.sort((a,b)=>a.rank-b.rank || a.far-b.far).slice(0,MOST).map(({id,words,ill})=>({id,words,ill}));
}

export function setupTags() {
  const tags=Array.from({length:MOST},()=>{ const tag=document.createElement("span"); tag.className="tag"; tag.hidden=true; $("speech").append(tag); return tag; });
  /** Who was out in the open a moment ago. To find out takes a little time, so it is not done for each picture. */
  const open=new Map<string, { clear: boolean; until: number }>();
  const clearly=(stage: Stage)=>(id: string,you: You)=>{
    let known=open.get(id);
    if (!known || performance.now()>known.until) open.set(id,known={clear:stage.clear(id,you),until:performance.now()+300});
    return known.clear;
  };
  return {
    /** Keep each name over its hiker. */
    draw(stage: Stage,you: You,view: View) {
      const {clientWidth,clientHeight}=$("speech"), now=chosen(you,view.hikers,trailTime(),{above:stage.above,clear:clearly(stage)},{x:clientWidth/2,y:clientHeight/2});
      tags.forEach((tag,i)=>{
        const one=now[i], at=one && stage.above(one.id);
        tag.hidden=!at;
        if (!one || !at) return;
        if (tag.textContent!==one.words) tag.textContent=one.words;
        tag.classList.toggle("ill",one.ill);
        tag.style.transform=`translate(${at.x.toFixed(1)}px,${at.y.toFixed(1)}px) translate(-50%,-100%)`;
      });
    },
    clear() { open.clear(); for (const tag of tags) tag.hidden=true; },
  };
}
