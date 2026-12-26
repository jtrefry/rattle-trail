// Copyright 2026 James Trefry
// SPDX-License-Identifier: MIT

// How a hiker feels, in words: each trouble, what would help here and now, and
// a button for each medicine that is in the pack. The body in the picture says
// the same without any. The rules are in `server/src/game/health.rt`.
import type { ToTrail, Trouble, View, You } from "./api.ts";
import { trailTime } from "./clock.ts";
import { $ } from "./dom.ts";
import { called } from "./names.ts";

interface Words {
  medicine: string;
  name: string;
  /** What to do without a medicine, and the words while that is working. */
  free: string;
  eased: string;
  own: string;
  friend(name: string): string;
  /** A small drawing, so that nobody needs the color. */
  sign: string;
}

export const TROUBLES: Record<Trouble, Words>={
  bite:{medicine:"antivenom",name:"Snakebite",free:"The kettle at camp takes one away, once a trip",eased:"The kettle is doing you good",own:"Bandage the bite",friend:name=>"Bandage "+name,sign:"M5 5c1 5 2 8 3 11 1-3 1-7 1-10M15 6c0 3 0 7 1 10 1-3 2-6 3-11"},
  burn:{medicine:"salve",name:"Burned",free:"Too bright to see well. Stay in the shade",eased:"The shade is helping",own:"Put on sun salve",friend:name=>"Put salve on "+name,sign:"M12 8a4 4 0 1 0 .1 0M12 2v3M12 19v3M2 12h3M19 12h3M5 5l2 2M17 17l2 2M19 5l-2 2M7 17l-2 2"},
  chill:{medicine:"wrap",name:"Deep chill",free:"It eats your air. Find warm ground, hot stones, or a friend",eased:"You are warming up",own:"Put on the ember wrap",friend:name=>"Wrap "+name+" up",sign:"M12 2v20M3.5 7l17 10M20.5 7l-17 10M9 4l3 3 3-3M9 20l3-3 3 3"},
  cough:{medicine:"breath",name:"Cough",free:"Snakes can hear it. Find clean air",eased:"The clean air is helping",own:"Breathe the leaves",friend:name=>"Hold the leaves for "+name,sign:"M3 9c3-3 6 2 9-1s5-1 6 1M3 15c3-3 6 2 9-1s5-1 6 1M20 4l1 1M22 11h-1M20 19l1-1"},
};
/** At home there is no camp with a kettle. There is a river, and there are cabins. */
const BITTEN_AT_HOME="Antivenom takes one away. So does a cooked trout, and so does the cup by a cabin's stove";
/** How near two hikers have to be to warm each other, in meters, and from how far one of them is told. The server has the first. */
const HUDDLE=2, SEEN=40;
const byMedicine=(id: string)=>Object.values(TROUBLES).find(one=>one.medicine===id);

type Ail=NonNullable<NonNullable<You["health"]>["ails"]>[number];
/** What ails somebody. Bites are counted, and are here like the rest until the third one ends the walk. */
export function ailsOf({health,bites}: { health?: You["health"] | null; bites?: number }): Ail[] {
  const ails=health?.ails ?? [], bitten=(bites ?? 0)>0 && bites!<3 && !ails.some(one=>one.kind==="bite");
  return bitten ? [{kind:"bite",left:1},...ails] : ails;
}

/** Whose hands are on this player now. */
const helping=(you: You,view: View)=>view.hikers.find(one=>one.id!==you.id && one.health?.care?.whom===you.id);

/** Whom each medicine in the pack could help now: the player first, and then whoever is beside them. */
export function treatments(you: You,near: View["hikers"][number] | undefined): { what: string; whom: string; words: string }[] {
  const pack=you.legend?.pack ?? [], found: ReturnType<typeof treatments>=[];
  if (you.health?.care || you.cellar) return found;
  const kinds=(one: Parameters<typeof ailsOf>[0])=>ailsOf(one).map(ail=>ail.kind).filter(kind=>pack.includes(TROUBLES[kind].medicine));
  for (const kind of kinds(you)) found.push({what:TROUBLES[kind].medicine,whom:"",words:TROUBLES[kind].own});
  if (near) for (const kind of kinds(near)) found.push({what:TROUBLES[kind].medicine,whom:near.id,words:TROUBLES[kind].friend(called(near.name))});
  return found;
}

const make=<K extends keyof HTMLElementTagNameMap>(tag: K,text="",name="")=>{ const node=document.createElement(tag); node.textContent=text; node.className=name; return node; };

function sign(shape: string) {
  const box=document.createElementNS("http://www.w3.org/2000/svg","svg"), path=document.createElementNS("http://www.w3.org/2000/svg","path");
  box.setAttribute("viewBox","0 0 24 24");
  box.setAttribute("aria-hidden","true");
  path.setAttribute("d",shape);
  box.append(path);
  return box;
}

export function setupCare(send: (message: ToTrail) => void) {
  function chips(you: You,view: View) {
    const ails=ailsOf(you), ill=ails.some(one=>one.kind==="chill");
    const away=(one: View["hikers"][number])=>Math.hypot(one.x-you.x,one.z-you.z);
    const others=you.there ? view.hikers.filter(one=>one.id!==you.id && away(one)<SEEN).sort((a,b)=>away(a)-away(b)) : [];
    /** Whoever can warm this player, or be warmed by them. */
    const mate=ill ? others[0] : others.find(one=>one.health?.ails.some(ail=>ail.kind==="chill")), close=Boolean(mate && away(mate)<=HUDDLE);
    const together=mate && (close ? "Stay this close. You warm each other" : "Stand within two meters of "+(ill ? called(mate.name,"the hiker there") : "them")+", and you warm each other");
    const cold=mate && !ill ? called(mate.name,"The hiker over there") : "";
    const helps=(kind: Trouble,eased: string | null | undefined)=>eased==="camp" ? "Camp is good for that" : kind==="chill" && together && !(eased && !close) ? together : eased ? TROUBLES[kind].eased : kind==="bite" && !you.there ? BITTEN_AT_HOME : TROUBLES[kind].free;
    const key=JSON.stringify([ails.map(one=>[one.kind,one.eased,helps(one.kind,one.eased)]),cold,close]);
    const box=$("ails");
    if (box.dataset.key!==key) {
      box.dataset.key=key;
      const rows=ails.map(({kind,eased})=>{
        const {name,sign: shape}=TROUBLES[kind], row=make("div","","ail"+(eased ? " eased" : ""));
        const words=make("span");
        words.append(make("b",name),make("em",helps(kind,eased)));
        row.append(sign(shape),words,make("i"));
        // Once somebody has had time to read what helps, only the name stays. A click brings the words back.
        const fold=()=>setTimeout(()=>row.classList.add("brief"),9000);
        let folds=fold();
        row.onclick=()=>{ clearTimeout(folds); row.classList.toggle("brief"); folds=fold(); };
        return row;
      });
      if (cold) {
        const row=make("div","",close ? "ail eased" : "ail"), words=make("span");
        words.append(make("b",cold+" is cold"),make("em",together!));
        row.append(sign(TROUBLES.chill.sign),words);
        rows.push(row);
      }
      box.replaceChildren(...rows);
    }
    // Its button says as much as its name does.
    const offered=treatments(you,undefined).map(one=>one.what);
    ails.forEach((one,i)=>box.children[i]?.classList.toggle("offered",offered.includes(TROUBLES[one.kind].medicine)));
    // How much of it is left, without saying it aloud every time.
    ails.forEach((one,i)=>(box.children[i]?.lastElementChild as HTMLElement | null)?.style.setProperty("--left",String(one.left)));
    return ails.length+(cold ? 1 : 0);
  }

  function buttons(you: You,view: View,near: View["hikers"][number] | undefined) {
    // Nothing to do for somebody who is being looked after.
    const offers=helping(you,view) ? [] : treatments(you,near), key=JSON.stringify(offers), box=$("care-acts");
    if (box.dataset.key!==key) {
      box.dataset.key=key;
      box.replaceChildren(...offers.map(({what,whom,words},i)=>{
        const button=make("button",words+" ");
        button.type="button";
        if (!i) button.append(make("kbd","G"));
        button.onclick=()=>send({type:"treat",what,whom});
        return button;
      }));
    }
    return offers.length;
  }

  /** Somebody's hands are busy, and both have to hold still. */
  function going(you: You,view: View) {
    const own=you.health?.care, helper=helping(you,view), care=own ?? helper?.health?.care, box=$("care-now");
    const now=trailTime(), on=Boolean(care && now<care.until);
    box.hidden=!on;
    if (!care || !on) { delete box.dataset.key; return false; }
    const whom=care.whom===you.id ? "" : called(view.hikers.find(one=>one.id===care.whom)?.name ?? "a friend"), key=care.since+care.what;
    if (box.dataset.key!==key) {
      box.dataset.key=key;
      const words=byMedicine(care.what), bar=make("i");
      bar.style.animationDuration=(care.until-care.since)+"ms";
      bar.style.animationDelay=(care.since-now)+"ms";
      box.replaceChildren(make("strong",helper && !own ? called(helper.name,"The hiker beside you")+" is looking after you" : whom ? words!.friend(whom) : words!.own),make("em",whom || helper ? "Hold still, both of you" : "Hold still"),bar);
    }
    return true;
  }

  return {
    /** Follow a new view. `near` is the hiker close enough to help. */
    watch(you: You,view: View,near: View["hikers"][number] | undefined) {
      const hiker=you.role==="hiker" && !you.finished;
      const some=hiker ? [chips(you,view),buttons(you,view,near),going(you,view)].some(Boolean) : false;
      $("care").hidden=!some;
    },
  };
}
