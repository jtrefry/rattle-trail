// SPDX-License-Identifier: MIT

// The air a hiker has left. The mark on the bar is what the way home takes, or
// to a ring with full tanks if one is nearer, and it never promises too much. The same news is in words, and in how the
// hiker breathes, so nobody has to see the colors.
import type { Gauge } from "./api.ts";
import { $ } from "./dom.ts";

/** Of the troubles, only a chill eats air. The others have words of their own, in `care.ts`. */
const AILS: Record<string, string>={chill:"Deep chill · Air runs faster"};
/** What keeps it from being worse. */
const RELIEF: Record<string, string>={own:"Shade of your own",friend:"In a friend's shade",stands:"In the shade",lamp:"Cold ground · The lamp takes the edge off"};
const HARSH: Record<string, string>={hot:"Hot ground · Air runs twice as fast",cold:"Cold ground · Air runs twice as fast",foul:"Bad air · Yours runs twice as fast"};

/** Seconds before it is too late to set out over the ice: this few are worth a word. */
const HURRY=45;

/** How close it is, from 0 with air to spare to 1 with none. */
export const worry=({air,home}: Gauge)=>home ? Math.max(0,Math.min(1,1-(air-home)/90)) : 0;

/** What to do, in words. They change only when it matters, for a screen reader. */
export function advice({air,home,to,clear,ice}: Gauge): string {
  const spare=air-home;
  if (clear) return "Good air · Mask off";
  if (!home) return "Free air";
  if (spare<0) return "Too far · Run, or find air";
  // The mark counts on ice that will not be there for long.
  if (ice!=null && ice<HURRY) return "The ice is going · Cross it now";
  if (spare<20) return to ? "Go there now" : "Turn back now";
  if (spare<60) return to ? "Think about air" : "Think about home";
  return "Air to spare";
}

export const clock=(seconds: number)=>Math.floor(seconds/60)+":"+String(Math.floor(seconds%60)).padStart(2,"0");

/** The server says how much air there is every five seconds to somebody who stands still. */
const UNHEARD=6;
/** The gauge so many seconds after the server said it. It never takes off more than the server will. */
export function runOn(gauge: Gauge,seconds: number): Gauge {
  if (gauge.clear || gauge.waits==="clear" || !gauge.home) return gauge;
  const rate=gauge.harsh && !gauge.relief ? 2 : 1;
  return {...gauge,air:Math.max(0,gauge.air-rate*Math.min(UNHEARD,seconds))};
}

const WAITS: Record<string, string>={clear:" · Waits in clear air",still:" · Waits until you get somewhere, and your air does not",helped:" · Not for the board, on more than two tanks"};
/** The watch for the longest time out. In the panel it is there only while it goes on, and in the journal it says `why` it does not. Nothing at home. */
export const sayOut=({out,waits}: Gauge,why=false)=>out==null || (!why && (waits==="clear" || waits==="still")) ? "" : clock(out)+(why && waits ? WAITS[waits] ?? "" : "");

/** `beyond` is what comes after the end of the map, for whoever is close to where they could walk on. */
export function drawGauge(gauge: Gauge | null | undefined,beyond?: { open: boolean; home: number }) {
  $("gauge").hidden=!gauge;
  if (!gauge) return;
  const {air,most,home}=gauge, words=beyond ? "Straight on: "+clock(beyond.home)+(beyond.open ? " to full tanks" : ", too far") : advice(gauge);
  $("gauge-air").style.width=100*air/most+"%";
  $("gauge-home").style.left=Math.min(100,100*home/most)+"%";
  $("gauge-home").hidden=!home;
  $("gauge").className=gauge.clear ? "clear" : home && air<home ? "short" : home && air-home<20 ? "near" : "";
  if ($("gauge-words").textContent!==words) $("gauge-words").textContent=words;
  const over=gauge.over ? "Bad air · Good air "+Math.max(1,Math.ceil(gauge.over))+" m up" : null;
  const relief=RELIEF[gauge.relief ?? ""], trouble=[...gauge.ails.map(ail=>AILS[ail]),over,gauge.harsh && (relief ?? HARSH[gauge.harsh])].find(Boolean);
  // Air that runs faster is the best reason of all to see how much there is, so the reason has a line of its own.
  const why=trouble || relief, numbers="Air "+clock(air)+" · "+(gauge.to?.replace(/^The /,"") ?? "Home")+" "+clock(home)+(gauge.ice==null ? "" : gauge.ice<600 ? " over ice, for "+clock(gauge.ice) : " over ice")+(why ? "\n"+why : "");
  if ($("gauge-numbers").textContent!==numbers) $("gauge-numbers").textContent=numbers;
  const bar=$("gauge-bar");
  bar.setAttribute("aria-valuemax",String(Math.round(most)));
  bar.setAttribute("aria-valuenow",String(Math.round(air)));
  bar.setAttribute("aria-valuetext",Math.round(air)+" seconds of air. "+Math.round(home)+" seconds to walk "+(gauge.to ? "to more, at "+gauge.to+"." : "home")+(gauge.ice==null ? "." : ", over ice. You can count on it for "+Math.round(gauge.ice)+" seconds more."));
}
