// Copyright 2026 James Trefry
// SPDX-License-Identifier: MIT

// What a player builds up, as the page shows it: the trail's own readouts,
// news of finds and ranks, and its pages in the journal. The server decides all of it.
import { findPicture } from "./finds.ts";
import { wobbly } from "./handwriting.ts";
import { omenLine } from "./omens.ts";
import { longestBoards } from "./longest.ts";
import { versions } from "./gear/shelf.ts";
import type { createAudio } from "./audio.ts";
import { api } from "./api.ts";
import type { CampAct, Contract, Entry, EntryKind, Found, Legend, Packable, Renowned, ToPlayer, View, You } from "./api.ts";
import { $, button, make, setText } from "./dom.ts";
import type { Book, Leaf, SectionId } from "./book/leaf.ts";
import { firstToFind, question } from "./book/firsts.ts";
import { SECTIONS } from "./book/leaf.ts";
import { unknown } from "./book/marks.ts";

type Audio = ReturnType<typeof createAudio>;

/** What a run has brought so far. */
interface Earned {
  xp: number;
  amber: number;
  finds: number;
  best: Found | null;
  ranks: number;
}

export const RARITY=["Common","Uncommon","Rare","Epic","Legendary"];

const count=(value: number)=>Math.floor(value).toLocaleString("en-US");

export function setupLegend({audio,book,playing}: {audio: Audio, book: Book, playing: () => boolean}) {
  // Nothing here is drawn before the first answer.
  let data: Legend=null!, busy=false, tasks: Contract[]=[], here="valley";
  let earned: Earned={xp:0,amber:0,finds:0,best:null,ranks:0};
  let lastTell=0, lastFull=-Infinity;

  /** Notes in the margins, by the page they are on. Nobody ever sees one arrive: new ones wait until the book is opened again. */
  let margins: Legend["margins"]=[], opening=false;
  const notes=(page: string)=>new Map(margins.filter(note=>note.page===page).map(({id,text})=>[id,text]));

  async function ask(body?: CampAct) {
    data=body ? await api("POST /legend",body) : await api("GET /legend");
    if (opening || !book.isOpen) margins=data.margins;
    opening=false;
    tasks=data.contracts.filter(task=>task.world===here);
    drawCamp();
    drawTasks();
    return data;
  }

  // ---- News ----

  function toast(kind: string,title: string,detail: string,find?: string) {
    const card=make("div","toast "+kind);
    if (find) card.append(findPicture(find));
    card.append(make("div","","",make("strong","",title),make("span","",detail)));
    $("toasts").prepend(card);
    while ($("toasts").children.length>5) $("toasts").lastChild!.remove();
    setTimeout(()=>card.classList.add("gone"),4200);
    setTimeout(()=>card.remove(),4700);
    return card;
  }

  // Big moments take turns, so that none covers another.
  const moments: [kind: string, small: string, title: string, detail: string, wobble: string][]=[];
  let showing=false;
  function moment(kind: string,small: string,title: string,detail: string,wobble="") {
    moments.push([kind,small,title,detail,wobble]);
    if (!showing) nextMoment();
  }
  function nextMoment() {
    const next=moments.shift();
    showing=Boolean(next);
    $("moment").hidden=!next;
    if (!next) return;
    const [kind,small,title,detail,wobble]=next;
    $("moment").className=kind;
    $("moment").replaceChildren(make("small","",small),...(title ? [make("strong","",title)] : []),make("span","",detail),...(wobble ? [wobbly(wobble)] : []));
    // Long enough to read.
    setTimeout(nextMoment,Math.max(3600,1600+55*(detail.length+wobble.length)));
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
      toast("rarity-"+message.rarity,message.name,(message.new ? "New · " : "")+RARITY[message.rarity]+(message.full ? " · Pack full" : ""),message.id);
      if (message.rarity>=3) moment("rarity-"+message.rarity,RARITY[message.rarity]+" find",message.name,"Get it somewhere safe");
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
      moment("contract","Request answered",message.text,worth(message));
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
    case "tale": {
      // Meeting somebody is a small thing, and happens often. Whatever else is told is longer than a toast, and waits its turn.
      if (message.quiet) toast("say",message.title,message.text);
      else {
        audio.found(1);
        moment("tale",message.title,"",message.text,message.wobble ?? "");
      }
      ask().catch(()=>{});
      return true;
    }
    case "vial":
      audio.fanfare();
      moment("rarity-4","It is ready",message.name,"Take it to a ring of stones");
      ask().catch(()=>{});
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

  /** Out on a far world, only what is asked there. At home, everything. */
  const asking=()=>data.contracts.filter(task=>here==="valley" || task.world===here);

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
    here=you.there?.id ?? "valley";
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
    const full=mine.satchel.length>=mine.room;
    setText($("satchel-note"),!mine.satchel.length ? "No finds yet · Look for glints" :
      full ? "Pack full · Bank it" :
      you.there ? "Carry it home through the ring" :
      you.role==="hiker" ? "Bank at a cabin or gate" : "Hide or slip into a log to bank");
    $("satchel-note").classList.toggle("full",full);
    // Say why a find stays on the ground, which otherwise looks like a fault.
    if (full && performance.now()-lastFull>8000 && mine.glints.some(([,x,z])=>Math.hypot(x-you.x,z-you.z)<1.7)) {
      lastFull=performance.now();
      toast("lost","Your pack is full",you.role==="hiker" ? "Bank at a cabin or an east gate to make room" : "Hide in cover or slip into a log to make room");
    }
    const omen=view.omen && omenLine(view.omen,you,yaw);
    $("omen").hidden=!omen;
    if (omen) {
      setText($("omen-name"),omen.title);
      setText($("omen-note"),omen.note);
      $("omen").classList.toggle("danger",omen.alarm);
      if (omen.alarm && performance.now()-lastTell>900) { lastTell=performance.now(); audio.danger(); }
    }
  }

  // ---- Camp ----

  function drawCamp() {
    $("camp").hidden=false;
    setText($("camp-rank"),String(data.rank));
    setText($("camp-title"),data.title);
    setText($("camp-amber"),count(data.profile.amber)+" amber · "+Object.keys(data.profile.finds).length+"/"+data.goods.sets.reduce((sum,set)=>sum+set.finds.length,0)+" finds");
    $("camp-xp").style.width=100*data.into/data.cost+"%";
    setText($("camp-goal"),"Next: "+data.next);
    setText($("camp-omen"),data.omen.now ? "Happening now: "+data.omen.now : "");
    $("camp-omen").hidden=!data.omen.now;
    $("open-journal").textContent=data.points>0 ? "Journal · "+data.points+" craft "+(data.points===1 ? "point" : "points") : "Journal";
    book.refresh();
  }

  async function act(what: string,id: string) {
    if (busy) return;
    busy=true;
    book.say("");
    try {
      await ask({act:what,id});
      if (what==="buy") audio.banked(5);
      if (what==="learn") audio.found(2);
    } catch (error) {
      book.say((error as Error).message);
    } finally { busy=false; }
  }

  const KINDS: [EntryKind, string][]=[["story","The story"],["life","Life here"],["growing","What grows here"],["trace","Somebody was here"],["secret","Secrets"]];
  function entry(one: Entry) {
    const text=one.known ? one.text ?? "" : one.text ? one.text : one.kind==="life" ? "Not met yet." : "Something is missing here.";
    const row=make("li",one.known ? "" : "missing",(one.name ? one.name+(one.step ? " "+"●".repeat(one.step)+"○".repeat(3-one.step) : "")+" · " : "")+text);
    if (one.wobble) row.append(wobbly(one.wobble));
    return row;
  }

  /** What a world's page says of some kinds of things. */
  const kinds=(page: Legend["journal"][number],...shown: EntryKind[])=>KINDS.filter(([kind])=>shown.includes(kind)).flatMap(([kind,title])=>{
    const list=page.entries.filter(one=>one.kind===kind);
    return list.length ? [make("h4","",title),make("ul","","",...list.map(entry))] : [];
  });
  /** Who was the first to understand each creature of a world. */
  const firsts=(world: string)=>data.firsts.filter(first=>first.world===world).map(first=>
    make("div","","",make("h4","",first.creature),firstToFind(first,act)));

  const pages={
    today() {
      const ends=SECTIONS.slice(1).map(({id,name,line})=>{
        const row=make("button","","",make("span","","",make("strong","",name),make("span","",line)));
        row.type="button";
        row.onclick=()=>book.open(id);
        return make("li","","",row);
      });
      return [...data.firsts.filter(first=>first.mine && first.answer==="asked").map(first=>question(first,act)),make("ol","contents","",...ends)];
    },
    vials() {
      return [make("ul","vials","",...data.vials!.map(vial=>{
        const got=vial.needs.filter(one=>one.have).length;
        const item=make("li",vial.have ? "have" : "","",make("h4","",vial.name+(vial.have ? "" : " · "+got+" of "+vial.needs.length)));
        if (vial.have) item.append(make("p","","It opens a ring."));
        else item.append(...vial.needs.map(one=>make("p",one.have ? "done" : "",(one.have ? "✓ " : "")+one.name+(one.have ? "" : ": "+one.hint))));
        return item;
      }))];
    },
    finds() {
      const {finds,pets,pet}=data.profile;
      return data.goods.sets.map(set=>{
        const have=set.finds.filter(find=>find.id).length, owned=pets.includes(set.pet);
        const head=make("header","","",make("h4","",set.name),make("span","",have+"/6"));
        const cells=set.finds.map(find=>{
          const seen=find.id ? finds[find.id] ?? 0 : 0;
          const cell=make("div","find rarity-"+find.rarity+(seen ? "" : " unknown"),"",find.id ? findPicture(find.id) : unknown(),
            make("strong","",find.name ?? "Not found yet"),make("span","",seen ? RARITY[find.rarity]+" · ×"+count(seen) : find.hint));
          return cell;
        });
        const foot=make("footer","","",make("span","",(owned ? "" : "Finish the set: ")+set.petName));
        if (owned) foot.append(button(pet===set.pet ? "Walking with you" : "Call",()=>act("pet",pet===set.pet ? "" : set.pet),false,pet===set.pet));
        return make("section","set"+(owned ? " complete" : ""),"",head,make("div","finds","",...cells),foot);
      });
    },
    contracts() {
      const hours=Math.max(1,Math.ceil(data.dayEnds/3600000)), asked=asking();
      const row=(task: Contract)=>{
        const done=task.count>=task.need;
        const bar=make("div","track","",make("div"));
        (bar.firstChild as HTMLElement).style.width=100*task.count/task.need+"%";
        return make("section","row"+(done ? " complete" : ""),"",
          make("div","","",make("strong","",task.text),make("span","",(done ? "Complete" : count(task.count)+" of "+task.need+" · "+worth(task))+(task.weekly ? " · This week" : "")),bar));
      };
      const places=[...new Set(asked.map(task=>task.place))];
      return [make("p","","New requests in "+hours+(hours===1 ? " hour" : " hours")+". They pay on their own"+(places.length>1 ? ", and count in the world that asked." : ".")),
        ...places.flatMap(place=>[...(places.length>1 ? [make("h4","",place)] : []),...asked.filter(task=>task.place===place).map(row)])];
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
    pack() {
      const {wares,trail,amber}=data.profile, {slots,used,items}=data.pack;
      const row=(name: string,text: string,...buttons: Node[])=>make("section","row","",make("div","","",make("strong","",name),make("span","",text)),...buttons);
      const packable=(one: Packable)=>{
        const ware=data.goods.wares.find(ware=>ware.id===one.id), buttons: Node[]=[];
        // The mask is always on, and gear is free: there is nothing to count.
        if (one.kind==="worn") return row(one.name,one.text);
        const free=one.kind==="gear";
        if (one.packed) buttons.push(button("Take out",()=>act("unpack",one.id)));
        if (one.have>one.packed) buttons.push(button("Pack",()=>act("pack",one.id)));
        else if (ware && !one.have) buttons.push(button(data.rank<ware.rank ? "Rank "+ware.rank : count(ware.price)+" amber",()=>act("buy",ware.id),data.rank<ware.rank || amber<ware.price));
        const kept=(one.packed ? "Packed"+(one.packed>1 ? " ×"+one.packed : "")+". " : "")+(one.have>one.packed && !free ? "At camp: "+(one.have-one.packed)+". " : "");
        return row(one.name,kept+one.text+(one.have ? "" : one.kind==="medicine" ? " Brewed at a cabin stove." : ""),...buttons);
      };
      const spare=data.goods.sets.flatMap(set=>set.finds).find(({id,rarity})=>id && rarity<=1 && (data.profile.finds[id] ?? 0)>=4);
      const trails=data.goods.wares.filter(ware=>ware.kind!=="charm");
      return [make("p","",used+" of "+slots+" slots packed. What is left holds what you find: three finds to a slot."),
        ...items.map(packable),
        row("Antivenom from the Outfitter",spare ? "Three spares of one common find: "+spare.name!.toLowerCase()+". You keep the best one." : "Bring three spares of one common find. You always keep the best one.",
          button("Trade",()=>act("trade",spare?.id ?? ""),!spare)),
        make("h4","","Trails of light"),
        make("p","","You have "+count(amber)+" amber. Amber is only ever earned on the trail."),
        ...trails.map(ware=>{
          const owned=wares.includes(ware.id);
          return row(ware.name,ware.text,button(owned ? (trail===ware.id ? "Wearing" : "Wear") : data.rank<ware.rank ? "Rank "+ware.rank : count(ware.price)+" amber",
            ()=>owned ? act("trail",trail===ware.id ? "" : ware.id) : act("buy",ware.id),!owned && (data.rank<ware.rank || amber<ware.price),owned ? trail===ware.id : undefined));
        }),
        make("p","","\u201cHave a nice session,\u201d says the Outfitter. Then: \u201cSeason. Have a nice season.\u201d")];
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
      const list=(title: string,rows: Renowned[])=>make("section","board","",make("h4","",title),
        rows.length ? make("ol","","",...rows.map(row=>make("li",row.self ? "self" : "","",make("span","",row.name+(row.self ? " (you)" : "")),make("span","",row.title+" · "+row.rank),make("b","",count(row.xp)+" XP")))) : make("p","","Nobody yet. The first name here could be yours."));
      return [list("This week",data.week),list("All time",data.legends)];
    },
  };
  // ---- In the journal ----

  /** Nothing is written before the first answer. */
  const once=(leaves: () => Leaf[])=>()=>data ? leaves() : [];
  book.add("today",once(()=>[{id:"next",title:"Next",plate:()=>[make("div","next","",make("p","",data.next))],words:pages.today}]));
  book.add("worlds",once(()=>data.journal.map(page=>({id:page.id,title:page.name,note:[...notes(page.id).values()],words:()=>kinds(page,"growing","trace","secret")}))));
  book.add("life",once(()=>data.journal.map(page=>({id:page.id,title:page.name,words:()=>[...kinds(page,"life"),...firsts(page.id)]}))));
  book.add("stories",once(()=>data.journal.map(page=>({id:page.id,title:page.name,words:()=>kinds(page,"story")}))));
  book.add("vials",once(()=>data.vials?.length ? [{id:"tonics",title:"The tonic box",note:[...notes("vials").values()],words:pages.vials}] : []));
  book.add("finds",once(()=>[{id:"collections",title:"Collections",note:[...notes("treasures").values()],words:pages.finds}]));
  book.add("camp",once(()=>[
    {id:"pack",title:"Pack",about:data.pack.used+" of "+data.pack.slots+" slots",note:[...notes("pack").values()],words:pages.pack},
    {id:"versions",title:"Nicer versions",about:"Of everything you carry",words:()=>versions(data,act)},
    {id:"requests",title:"Requests",about:asking().filter(task=>task.count<task.need).length+" to answer",words:pages.contracts},
    {id:"crafts",title:"Crafts",about:data.points>0 ? data.points+" to spend" : "One for each rank",words:pages.craft},
    {id:"feats",title:"Feats",about:"What you do again and again",words:pages.feats},
    {id:"ranks",title:"Ranks",about:data.title+", rank "+data.rank,words:pages.legends},
    ...(data.longest?.length ? [{id:"longest",title:"Longest time out",about:"On two tanks, and home again",words:()=>longestBoards(data.longest!)}] : []),
  ]));
  async function open(section?: SectionId,leaf?: string) {
    opening=true;
    book.open(section,leaf);
    try { await ask(); } catch (error) { book.say((error as Error).message); }
  }
  $("open-journal").onclick=$("journal-btn").onclick=()=>open();

  return {
    hear, hud, open, toast, notes,
    /** What the server last said, once it has. */
    data:()=>data as Legend | null,
    refresh:()=>ask().catch(()=>{}),
    begin() {
      earned={xp:0,amber:0,finds:0,best:null,ranks:0};
      moments.length=0;
      $("toasts").replaceChildren();
    },
    /** Something to pack, by its id. */
    item:(id: string)=>data?.pack.items.find(one=>one.id===id),
    /** The ids of every place this player has discovered. */
    places:()=>data?.profile.places ?? [],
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
      setText($("spoils-goal"),"Next: "+data.next);
      $("spoils").hidden=false;
    },
  };
}
