// Copyright 2026 James Trefry
// SPDX-License-Identifier: MIT

// What a player builds up, as the page shows it: the trail's own readouts,
// news of finds and ranks, and the camp journal. The server decides all of it.
import { directionArrow } from "./navigation.ts";
import type { createAudio } from "./audio.ts";
import type { CampAct, Contract, Found, Legend, Omen, Renowned, ToPlayer, View, You } from "./api.ts";
import type { Ids } from "./page.ts";

type Audio = ReturnType<typeof createAudio>;

/** What a run has brought so far. */
interface Earned {
  xp: number;
  amber: number;
  finds: number;
  best: Found | null;
  ranks: number;
}

const $=<K extends keyof Ids>(id: K)=>document.getElementById(id) as Ids[K];
export const RARITY=["Common","Uncommon","Rare","Epic","Legendary"];

/** An element with a class, text, and children. */
function make<T extends keyof HTMLElementTagNameMap>(tag: T,name="",text="",...children: Node[]): HTMLElementTagNameMap[T] {
  const node=document.createElement(tag);
  if (name) node.className=name;
  if (text!=="") node.textContent=text;
  node.append(...children);
  return node;
}
const count=(value: number)=>Math.floor(value).toLocaleString("en-US");
const setText=(node: HTMLElement,text: string)=>{ if (node.textContent!==text) node.textContent=text; };

// One small drawing for each kind of collection.
const DRAWINGS: Record<string, string>={
  feathers:"M6 27C8 12 17 5 27 4c0 11-7 19-19 20M6 27 20 12M11 21h7m-3-5h7",
  blooms:"M16 16m-3 0a3 3 0 1 0 6 0 3 3 0 1 0-6 0M16 13c-5-9 5-9 0 0m3 3c9-5 9 5 0 0m-3 3c5 9-5 9 0 0m-3-3c-9 5-9-5 0 0",
  fungi:"M4 16C5 6 27 6 28 16ZM12 16c1 5 0 8-1 11h10c-1-3-2-6-1-11M11 11h2m6-1h2",
  stones:"M4 20c0-7 7-12 14-11s11 6 10 11-7 7-13 7S4 25 4 20ZM8 18c6-4 13-3 18 0M9 23c5-2 11-2 15 0",
  fossils:"M17 17c-2-3 3-5 4-1s-5 7-9 4-3-11 3-13 13 2 13 9-5 12-12 12S5 24 5 18",
  miners:"M16 4 27 12 23 27H9L5 12ZM5 12h22M16 4l-5 8 5 15 5-15Z",
  sheds:"M5 25c6 3 8-3 5-7s2-9 7-6 1 9 6 9 6-8 3-13M5 25l-2-2m23-15 3-2",
  lost:"M16 17m-9 0a9 9 0 1 0 18 0 9 9 0 1 0-18 0M13 5h6M16 5v3M16 17l4-5M16 17v5",
  night:"M21 5A12 12 0 1 0 28 20 10 10 0 0 1 21 5ZM9 8l1 3 3 1-3 1-1 3-1-3-3-1 3-1Z",
  sky:"M20 4l2.5 6.5L29 13l-6.5 2.5L20 22l-2.5-6.5L11 13l6.5-2.5ZM13 18 4 27m12-5-6 7",
};
function drawing(set: string) {
  const ns="http://www.w3.org/2000/svg";
  const svg=document.createElementNS(ns,"svg"), path=document.createElementNS(ns,"path");
  svg.setAttribute("viewBox","0 0 32 32");
  svg.setAttribute("aria-hidden","true");
  path.setAttribute("d",DRAWINGS[set] || DRAWINGS.stones!);
  svg.append(path);
  return svg;
}

/** The set a find belongs to, by the find's id. */
const homes=new Map<string, string>();

export function setupLegend({audio,playing}: {audio: Audio, playing: () => boolean}) {
  // Nothing here is drawn before the first answer.
  let data: Legend=null!, tab: keyof typeof pages="finds", busy=false, tasks: Contract[]=[];
  let earned: Earned={xp:0,amber:0,finds:0,best:null,ranks:0};
  let lastTell=0;

  async function ask(body?: CampAct) {
    const response=await fetch("/legend",body && {method:"POST",headers:{"Content-Type":"application/json"},body:JSON.stringify(body)});
    const answer=await response.json().catch(()=>({}));
    if (!response.ok) throw Error(answer.error || "The camp journal is not available. Try again.");
    data=answer;
    tasks=data.contracts;
    for (const set of data.goods.sets) for (const find of set.finds) homes.set(find.id,set.id);
    drawCamp();
    drawTasks();
    return data;
  }

  // ---- News ----

  function toast(kind: string,title: string,detail: string,set?: string) {
    const card=make("div","toast "+kind);
    if (set) card.append(drawing(set));
    card.append(make("div","","",make("strong","",title),make("span","",detail)));
    $("toasts").prepend(card);
    while ($("toasts").children.length>5) $("toasts").lastChild!.remove();
    setTimeout(()=>card.classList.add("gone"),4200);
    setTimeout(()=>card.remove(),4700);
  }

  // Big moments take turns, so that none covers another.
  const moments: [kind: string, small: string, title: string, detail: string][]=[];
  let showing=false;
  function moment(kind: string,small: string,title: string,detail: string) {
    moments.push([kind,small,title,detail]);
    if (!showing) nextMoment();
  }
  function nextMoment() {
    const next=moments.shift();
    showing=Boolean(next);
    $("moment").hidden=!next;
    if (!next) return;
    const [kind,small,title,detail]=next;
    $("moment").className=kind;
    $("moment").replaceChildren(make("small","",small),make("strong","",title),make("span","",detail));
    setTimeout(nextMoment,3600);
  }

  const worth=({xp,amber}: {xp: number, amber: number})=>[xp && "+"+count(xp)+" XP",amber && "+"+count(amber)+" amber"].filter(Boolean).join(" · ");

  /** A message from the trail. Returns whether it was one of these. */
  function hear(message: ToPlayer) {
    switch (message.type) {
    case "tasks":
      tasks=message.tasks;
      drawTasks();
      return true;
    case "gift":
      toast("amber","Welcome back · Day "+message.days,"The camp saved you "+message.amber+" amber");
      return true;
    case "gain":
      if (message.why==="Close call!") audio.closeCall();
      earned.xp+=message.xp; earned.amber+=message.amber;
      toast(message.why==="Close call!" ? "scare" : "",message.why,worth(message) || "Nerve up");
      return true;
    case "find":
      earned.finds++;
      if (!earned.best || message.rarity>earned.best.rarity) earned.best=message;
      audio.found(message.rarity);
      toast("rarity-"+message.rarity,message.name,(message.new ? "New · " : "")+RARITY[message.rarity]+(message.full ? " · Satchel full" : ""),homes.get(message.id));
      if (message.rarity>=3) moment("rarity-"+message.rarity,RARITY[message.rarity]+" find",message.name,"Get it to a cabin or a gate");
      return true;
    case "bank": {
      earned.xp+=message.xp; earned.amber+=message.amber;
      const fresh=message.finds.filter(find=>find.new).length;
      if (message.lost) audio.lost(); else audio.banked(message.finds.length);
      moment(message.lost ? "lost" : "banked",message.why,
        message.lost ? message.lost+(message.lost===1 ? " find lost" : " finds lost") : message.finds.length+(message.finds.length===1 ? " find banked" : " finds banked"),
        (message.nerve>1 ? "Nerve ×"+message.nerve.toFixed(2)+" · " : "")+worth(message)+(fresh ? " · "+fresh+" new" : ""));
      return true;
    }
    case "contract":
      earned.xp+=message.xp; earned.amber+=message.amber;
      audio.banked(6);
      moment("contract","Contract complete",message.text,worth(message));
      return true;
    case "feat":
      earned.xp+=message.xp; earned.amber+=message.amber;
      moment("feat","Feat · "+message.grade,message.name,message.text[0]!.toUpperCase()+message.text.slice(1)+": "+count(message.count)+" · "+worth(message));
      return true;
    case "mastery":
      moment("feat","Snake mastery","Level "+message.level,"This snake knows you better");
      return true;
    case "rank":
      earned.ranks++;
      audio.fanfare();
      moment("rank",message.newTitle ? "New title" : "Rank up",message.newTitle ? message.title : "Rank "+message.rank,
        "Rank "+message.rank+" · +"+message.amber+" amber · A craft point to spend at camp");
      return true;
    case "set":
      audio.fanfare();
      moment("rarity-4","Collection complete · "+message.name,message.petName,"A new companion walks with you");
      return true;
    case "omen":
      audio.omen();
      moment("omen","Great event",message.name,message.text);
      return true;
    case "omenOver":
      toast("omen",message.name,message.text);
      return true;
    }
    return false;
  }

  // ---- On the trail ----

  function drawTasks() {
    const rows=tasks.map(task=>{
      const row=make("li",task.count>=task.need ? "done" : "","",
        make("span","",task.text),make("b","",count(task.count)+"/"+task.need));
      row.style.setProperty("--done",Math.min(1,task.count/task.need) as unknown as string);
      return row;
    });
    $("tasks").replaceChildren(...rows);
  }

  function hud(you: You,view: View,yaw: number) {
    const mine=you.legend;
    $("legend").hidden=!mine;
    $("tasks").hidden=!mine || !tasks.length;
    if (!mine) { $("omen").hidden=true; return; }
    setText($("legend-rank"),"Rank "+mine.rank+" · "+mine.title);
    setText($("legend-amber"),count(mine.amber)+" amber");
    $("legend-xp").style.width=100*mine.into/mine.cost+"%";
    setText($("nerve-value"),"Nerve ×"+mine.nerve.toFixed(2));
    $("nerve-bar").style.width=Math.min(100,100*(mine.nerve-1)/2)+"%";
    $("nerve").classList.toggle("hot",mine.nerve>=2);
    const held=mine.satchel.join("");
    if ($("satchel").dataset.held!==held) {
      $("satchel").dataset.held=held;
      $("satchel").replaceChildren(...mine.satchel.map(rarity=>make("i","rarity-"+rarity)));
      $("satchel").setAttribute("aria-label",mine.satchel.length+" finds carried");
    }
    setText($("satchel-note"),!mine.satchel.length ? "Satchel empty · Look for glints" :
      mine.satchel.length>=mine.room ? "Satchel full · Bank it" :
      you.role==="hiker" ? "Bank at a cabin or gate" : "Hide or slip into a log to bank");
    const omen=view.omen;
    $("omen").hidden=!omen;
    if (omen) {
      const dx=omen.x-you.x, dz=omen.z-you.z, away=Math.hypot(dx,dz);
      const seconds=Math.ceil(omen.left/1000);
      setText($("omen-name"),omen.name+" · "+Math.floor(seconds/60)+":"+String(seconds%60).padStart(2,"0"));
      const where=omen.kind==="starfall" ? nearest(omen.motes,you,yaw) :
        away>9 ? directionArrow(Math.atan2(-dx,-dz)-yaw)+" "+Math.round(away)+" m" : "You are here";
      const done=omen.kind==="stag" ? "Beside it "+omen.got+"/"+omen.need+" s" : omen.kind==="thunder" ? "Scales "+omen.got+"/"+omen.need :
        omen.got ? "Gathered "+omen.got : "Gather all you can";
      setText($("omen-note"),where+" · "+done);
      const near=omen.tells.some(([x,z])=>Math.hypot(x-you.x,z-you.z)<1.7);
      $("omen").classList.toggle("danger",near);
      if (near && performance.now()-lastTell>900) { lastTell=performance.now(); audio.danger(); }
    }
  }
  function nearest(motes: Omen["motes"],you: You,yaw: number) {
    let best=null, least=Infinity;
    for (const [,x,z] of motes) {
      const away=Math.hypot(x-you.x,z-you.z);
      if (away<least) { least=away; best=[x,z]; }
    }
    if (!best) return "Watch the sky";
    return directionArrow(Math.atan2(you.x-best[0],you.z-best[1])-yaw)+" "+Math.round(least)+" m to a star";
  }

  // ---- Camp ----

  /** The nearest thing worth going back out for. */
  function nextGoal() {
    const goals: [near: number, text: string][]=[];
    const {finds,pets}=data.profile;
    for (const set of data.goods.sets) {
      if (pets.includes(set.pet)) continue;
      const missing=set.finds.filter(find=>!finds[find.id]);
      if (missing.length && missing.length<=2)
        goals.push([1-missing.length/6,set.petName+" joins you after "+(missing.length===1 ? "one more find: "+missing[0].name : "two more finds")+". "+missing[0].hint+"."]);
    }
    for (const task of data.contracts) if (task.count<task.need)
      goals.push([.3+.6*task.count/task.need,task.text+" ("+count(task.count)+"/"+task.need+") for "+worth(task)+"."]);
    goals.push([data.into/data.cost,count(data.cost-data.into)+" XP to rank "+(data.rank+1)+"."]);
    return goals.sort((a,b)=>b[0]-a[0])[0]![1];
  }

  function drawCamp() {
    $("camp").hidden=false;
    setText($("camp-rank"),String(data.rank));
    setText($("camp-title"),data.title);
    setText($("camp-amber"),count(data.profile.amber)+" amber · "+Object.keys(data.profile.finds).length+"/60 finds");
    $("camp-xp").style.width=100*data.into/data.cost+"%";
    setText($("camp-goal"),"Next: "+nextGoal());
    setText($("camp-omen"),data.omen.now ? "Happening now: "+data.omen.now : "");
    $("camp-omen").hidden=!data.omen.now;
    $("open-journal").textContent=data.points>0 ? "Camp journal · "+data.points+" craft "+(data.points===1 ? "point" : "points") : "Camp journal";
    if ($("journal-book").open) drawJournal();
  }

  async function act(what: string,id: string) {
    if (busy) return;
    busy=true;
    setText($("journal-message"),"");
    try {
      await ask({act:what,id});
      if (what==="buy") audio.banked(5);
      if (what==="learn") audio.found(2);
    } catch (error) {
      setText($("journal-message"),(error as Error).message);
    } finally { busy=false; }
  }
  function button(label: string,action: () => unknown,disabled=false,pressed?: boolean) {
    const node=make("button","",label);
    node.type="button";
    node.disabled=disabled;
    if (pressed!=null) node.setAttribute("aria-pressed",String(pressed));
    node.onclick=action;
    return node;
  }

  const pages={
    finds() {
      const {finds,pets,pet}=data.profile;
      return data.goods.sets.map(set=>{
        const have=set.finds.filter(find=>finds[find.id]).length, owned=pets.includes(set.pet);
        const head=make("header","","",make("h3","",set.name),make("span","",have+"/6"));
        const cells=set.finds.map(find=>{
          const seen=finds[find.id];
          const cell=make("div","find rarity-"+find.rarity+(seen ? "" : " unknown"),"",drawing(set.id),
            make("strong","",seen ? find.name : "???"),make("span","",seen ? RARITY[find.rarity]+" · ×"+count(seen) : find.hint));
          return cell;
        });
        const foot=make("footer","","",make("span","",(owned ? "" : "Finish the set: ")+set.petName));
        if (owned) foot.append(button(pet===set.pet ? "Walking with you" : "Call",()=>act("pet",pet===set.pet ? "" : set.pet),false,pet===set.pet));
        return make("section","set"+(owned ? " complete" : ""),"",head,make("div","finds","",...cells),foot);
      });
    },
    contracts() {
      const hours=Math.max(1,Math.ceil(data.dayEnds/3600000));
      return [make("p","","New daily contracts in "+hours+(hours===1 ? " hour" : " hours")+". Rewards arrive on their own."),
        ...data.contracts.map(task=>{
          const done=task.count>=task.need;
          const bar=make("div","track","",make("div"));
          (bar.firstChild as HTMLElement).style.width=100*task.count/task.need+"%";
          return make("section","row"+(done ? " complete" : ""),"",
            make("div","","",make("strong","",task.text),make("span","",done ? "Complete" : count(task.count)+" of "+task.need+" · "+worth(task)),bar));
        })];
    },
    craft() {
      const {perks}=data.profile;
      return [make("p","",data.points>0 ? data.points+" craft "+(data.points===1 ? "point" : "points")+" to spend." : "Each rank teaches one craft point."),
        ...data.goods.perks.map(perk=>{
          const level=perks[perk.id] || 0;
          return make("section","row","",make("div","","",make("strong","",perk.name+" "+"●".repeat(level)+"○".repeat(3-level)),make("span","",perk.text+(level<3 ? "" : " Mastered."))),
            button("Learn",()=>act("learn",perk.id),level>=3 || data.points<1));
        }),
        button("Forget all crafts and choose again",()=>act("unlearn",""),!Object.keys(perks).length)];
    },
    trader() {
      const {wares,trail,charm,amber}=data.profile;
      return [make("p","","You carry "+count(amber)+" amber. Amber is only ever earned on the trail."),
        ...data.goods.wares.map(ware=>{
          const owned=wares.includes(ware.id), packed=charm===ware.id;
          const label=packed ? "Packed for your next run" : owned ? (trail===ware.id ? "Wearing" : "Wear") : data.rank<ware.rank ? "Rank "+ware.rank : count(ware.price)+" amber";
          return make("section","row","",make("div","","",make("strong","",ware.name),make("span","",ware.text+(ware.kind==="charm" ? " One run." : ""))),
            button(label,()=>owned ? act("trail",trail===ware.id ? "" : ware.id) : act("buy",ware.id),
              packed || !owned && (data.rank<ware.rank || amber<ware.price || ware.kind==="charm" && Boolean(charm)),owned ? trail===ware.id : undefined));
        })];
    },
    feats() {
      const {tally,places}=data.profile;
      return [make("p","",places.length+" of "+data.goods.landmarks.length+" landmarks discovered. Look for question marks on the trail map."),
        ...data.goods.feats.map(feat=>{
          const total=tally[feat.deed] || 0, level=feat.steps.filter(step=>total>=step).length, next=feat.steps[level];
          return make("section","row feat-"+level,"",make("div","","",make("strong","",feat.name+(level ? " · "+["Bronze","Silver","Gold","Amber","Legend"][level-1] : "")),
            make("span","",count(total)+" "+feat.text+(next ? " · Next at "+count(next) : ""))));
        })];
    },
    legends() {
      const list=(title: string,rows: Renowned[])=>make("section","board","",make("h3","",title),
        rows.length ? make("ol","","",...rows.map(row=>make("li",row.self ? "self" : "","",make("span","",row.name+(row.self ? " (you)" : "")),make("span","",row.title+" · "+row.rank),make("b","",count(row.xp)+" XP")))) : make("p","","Nobody yet. The first name here could be yours."));
      return [list("This week",data.week),list("All time",data.legends)];
    },
  };
  function drawJournal() {
    for (const node of $("journal-tabs").children as HTMLCollectionOf<HTMLElement>) node.setAttribute("aria-pressed",String(node.dataset.tab===tab));
    $("journal-page").className=tab;
    const top=$("journal-page").scrollTop;
    $("journal-page").replaceChildren(...pages[tab]());
    $("journal-page").scrollTop=top;
  }
  for (const node of $("journal-tabs").children as HTMLCollectionOf<HTMLElement>) node.onclick=()=>{
    tab=node.dataset.tab as keyof typeof pages;
    setText($("journal-message"),"");
    drawJournal();
    $("journal-page").scrollTop=0;
  };
  async function open() {
    if (!$("journal-book").open) $("journal-book").showModal();
    setText($("journal-message"),"");
    if (data) drawJournal();
    try { await ask(); } catch (error) { setText($("journal-message"),(error as Error).message); }
  }
  $("open-journal").onclick=$("journal-btn").onclick=open;

  return {
    hear, hud, open,
    refresh:()=>ask().catch(()=>{}),
    begin() {
      earned={xp:0,amber:0,finds:0,best:null,ranks:0};
      moments.length=0;
      $("toasts").replaceChildren();
    },
    landmarks:()=>(data?.goods.landmarks || []).map(mark=>({...mark,known:data.profile.places.includes(mark.id)})),
    /** Fill the end of a run: what it brought, and what is next. */
    async result() {
      $("spoils").hidden=true;
      try { await ask(); } catch { return; }
      if (!playing()) return;
      const cells=[[count(earned.xp),"XP"],[count(earned.amber),"amber"],[count(earned.finds),"finds"]];
      if (earned.ranks) cells.push(["+"+earned.ranks,earned.ranks===1 ? "rank" : "ranks"]);
      $("spoils-list").replaceChildren(...cells.map(([value,name])=>make("div","","",make("strong","",value),make("span","",name))));
      setText($("spoils-best"),earned.best ? "Best find · "+earned.best.name+" ("+RARITY[earned.best.rarity].toLowerCase()+")" : "");
      setText($("spoils-goal"),"Next: "+nextGoal());
      $("spoils").hidden=false;
    },
  };
}
