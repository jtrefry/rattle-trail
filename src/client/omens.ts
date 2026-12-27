// SPDX-License-Identifier: MIT

// What the line at the top of the screen says while a great event is on:
// which way, what to do now, and how much of it is done. Everything that can
// be seen or heard of an event is said here too.
import type { Omen, You } from "./api.ts";
import { directionArrow } from "./navigation.ts";
import { nearest as copy } from "./events/stage.ts";
import { SIGNS } from "./events/lamps.ts";

/** The stag stops and looks back at whoever is farther behind than this, in meters: `KEEPS_UP` in `omens.rt`. */
const KEEPS_UP=6;
/** From here on it is a way to go: `BESIDE` there. */
const BESIDE=9;
/** Whoever is beside it steps back and forth. The words only change once they are so much farther away, in meters. */
const SLACK=.8;
/** How the words of the stag last called the way to it: 0 beside it, 1 a little behind, 2 a way to go. */
let behind=2;

export interface OmenLine {
  title: string;
  /** Which way, and how far: this stays, whatever else is on the screen. */
  way: string;
  /** What else there is to know. */
  note: string;
  /** Something is about to land here. */
  alarm: boolean;
}

export function omenLine(omen: Omen,you: You,yaw: number): OmenLine {
  const seconds=Math.ceil(omen.left/1000);
  const [way,...note]=(omen.kind==="rush" && omen.need && omen.got>=omen.need ? "You have all "+omen.need+" pieces · There is no more to find here" : omen.need && omen.got>=omen.need && omen.kind!=="stag" && omen.kind!=="thunder" ? "You did it · Stay and watch, if you like" : words(omen,you,yaw)).split(" · ");
  return {
    title:omen.name+" · "+Math.floor(seconds/60)+":"+String(seconds%60).padStart(2,"0"),
    way:way!,
    note:note.map(part=>" · "+part).join(""),
    alarm:omen.kind==="thunder" && omen.tells.some(([x,z])=>Math.hypot(x-you.x,z-you.z)<1.7),
  };
}

function words(omen: Omen,you: You,yaw: number): string {
  const {kind,got,need,held,motes,tells}=omen;
  /** Which way to a place, and how far. */
  const to=(x: number,z: number)=>{ const dx=copy(x,you.x)-you.x, dz=z-you.z; return directionArrow(Math.atan2(-dx,-dz)-yaw)+" "+Math.round(Math.hypot(dx,dz))+" m"; };
  const away=(x: number,z: number)=>Math.hypot(copy(x,you.x)-you.x,z-you.z);
  const closest=()=>motes.reduce<Omen["motes"][number] | null>((best,mote)=>!best || away(mote[1],mote[2])<away(best[1],best[2]) ? mote : best,null);
  const place=()=>away(omen.x,omen.z)>9 ? to(omen.x,omen.z) : "You are here";
  const next=closest();
  switch (kind) {
    case "starfall": return (next ? to(next[1],next[2])+" to a star" : "Watch the sky")+" · "+(got ? "Gathered "+got : "Gather all you can");
    case "stag": {
      if (got>=need) return "It gave you a gift. Walk on with it, if you like";
      const far=away(omen.x,omen.z), within=(meters: number,step: number)=>far<=meters+(behind<=step ? SLACK : 0);
      behind=within(KEEPS_UP,0) ? 0 : within(BESIDE,1) ? 1 : 2;
      const so=got ? " · "+got+"/"+need+" s" : "";
      return to(omen.x,omen.z)+(held ? " · It took fright. Go slowly, and it waits" : behind===2 ? " · Go up to it slowly, and it waits" : behind===1 ? " · It waits. Come, walk with it" : got ? " · Walk with it" : " · Walk with it. It likes company")+so;
    }
    case "thunder": return place()+" · Scales "+got+"/"+need;
    case "rush": return (next ? to(next[1],next[2]) : place())+" · "+(got ? "Gathered "+got : "Gather all you can");
    case "sails": return (next ? to(next[1],next[2])+(you.along ? " · Get down first, and in front of it" : " · Get in front of it") : "More are coming")+" · Caught "+got+"/"+need;
    case "seeds": return (next ? to(next[1],next[2])+" · Jump for it" : "Wait for one to let go")+" · Caught "+got+"/"+need;
    case "spring": return (away(omen.x,omen.z)>6 ? to(omen.x,omen.z)+" · Catch up with it" : "Keep up with it")+" · Picked "+got+"/"+need;
    case "hum": {
      // No arrow: a ring says where, and this only says whether it is worth it.
      const far=next ? away(next[1],next[2]) : 99;
      return (far>16 ? "Faint" : far>9 ? "Nearer" : far>4 ? "Close" : "Very close")+" · Follow the rings back · Found "+got+"/"+need;
    }
    case "letters": {
      const carried=held ? "Carrying "+held+" · " : "";
      if (held && (held>=3 || got+held>=need || !next)) return to(omen.x,omen.z)+" to the box · "+carried+"Posted "+got+"/"+need;
      return (next ? to(next[1],next[2])+" to a letter" : "Look up")+" · "+carried+"Posted "+got+"/"+need;
    }
    case "lamps": {
      if (away(omen.x,omen.z)>9) return to(omen.x,omen.z)+" to the four stones · Talks "+got+"/"+need;
      const lit=tells.find(([,,wait])=>wait<=0 && wait>-720), which=lit ? motes.findIndex(([,x,z])=>Math.hypot(x-lit[0],z-lit[1])<.5) : -1;
      return (lit ? "Watch: "+(SIGNS[which] ?? "") : tells.length ? "Watch" : "Your turn: "+held+" of "+(3+got))+" · Talks "+got+"/"+need;
    }
    case "restart": {
      const left=next ? Math.ceil(next[3]/1000) : 3;
      if (next && next[3]<3000) return "Hold still: "+left+" · Restarted "+got+"/"+need;
      // How far it is all the way round would tell that there is a way round.
      if (next && away(next[1],next[2])>150) return "Somewhere along the hall · Restarted "+got+"/"+need;
      return (next ? to(next[1],next[2])+" to a dark one" : "All of them are blinking")+" · Restarted "+got+"/"+need;
    }
  }
}
