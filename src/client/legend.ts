// SPDX-License-Identifier: MIT

// What a player builds up, as the page shows it: the trail's own readouts,
// news of finds and ranks, and its pages in the journal. The server decides all of it.
import { drawing } from "./book/drawings.ts";
import { createCards, warning } from "./calm.ts";
import type { Card, Turns } from "./calm.ts";
import type { FirstWalk } from "./first-walk.ts";
import { sayOut } from "./gauge.ts";
import { omenLine } from "./omens.ts";
import { story } from "./told.ts";
import { longestBoards, longestRules } from "./longest.ts";
import { versions } from "./gear/shelf.ts";
import type { createAudio } from "./audio.ts";
import { ApiError, api } from "./api.ts";
import { soon } from "./patience.ts";
import type { CampAct, Contract, Found, Legend, Packable, Renowned, Standing, ToPlayer, View, You } from "./api.ts";
import { $, button, make, setText } from "./dom.ts";
import type { Book, Leaf, SectionId } from "./book/leaf.ts";
import { curtainLeaves } from "./book/curtain.ts";
import { firstToFind, question } from "./book/firsts.ts";
import { sections } from "./book/leaf.ts";
import type { setupAtlas } from "./book/atlas.ts";
import { setupTreasures } from "./book/treasures.ts";
import { createRefused, RARITY } from "./found.ts";
import { plural, share, single } from "./book/words.ts";

type Audio = ReturnType<typeof createAudio>;

/** What a run has brought so far. */
interface Earned {
  xp: number;
  amber: number;
  finds: number;
  best: Found | null;
  ranks: number;
}

/** News of a rank, and of those before it that nobody has been told of. */
interface Risen { rank: number; title: string | undefined; amber: number; points: number; told: boolean }

const count=(value: number)=>Math.floor(value).toLocaleString("en-US");

interface Tools { audio: Audio; book: Book; atlas: ReturnType<typeof setupAtlas>; turns: Turns; first: Pick<FirstWalk, "keeps" | "early" | "has">; playing: () => boolean; waits(runs: Legend["waits"]): void; /** They have packed something, or taken it out. */ packed(): void }

export function setupLegend({audio,book,atlas,turns,first,playing,waits,packed}: Tools) {
  // Nothing here is drawn before the first answer.
  let data: Legend=null!, busy=false, tasks: Contract[]=[], here="valley";
  let earned: Earned={xp:0,amber:0,finds:0,best:null,ranks:0};
  let lastTell=0, event=0, told=0;
  /** The last rank that was reached, and all that came with it since one was told. */
  let risen: Risen | null=null;
  const refused=createRefused();
  /** The run as it was last seen, for the journal. */
  let run: You | null=null;

  /** Notes in the margins, by the page they are on. Nobody ever sees one arrive: new ones wait until the book is opened again. */
  let margins: Legend["margins"]=[], opening=false;
  const notes=(page: string)=>new Map(margins.filter(note=>note.page===page).map(({id,text})=>[id,text]));

  /** Where somebody stood when the server was last asked, and when it last answered. The next step is only true there. */
  let asked="", answered="", alarmed="";
  const stands=()=>playing() ? here : "camp";

  async function ask(body?: CampAct) {
    const from=asked=stands(), answer=body ? await api("POST /legend",body,soon()) : await api("GET /legend",undefined,soon());
    data=answer;
    answered=from;
    if (opening || !book.isOpen) margins=data.margins;
    opening=false;
    waits(data.waits);
    tasks=data.contracts.filter(task=>task.world===here);
    drawCamp();
    drawTasks();
    return data;
  }

  /** Something new is in the journal. */
  function learn() {
    // The server can be out of hearing for a while, and the last view is newer than its last answer.
    const last=run?.legend;
    if (data && last) {
      Object.assign(data,{rank:last.rank,title:last.title,into:last.into,cost:last.cost});
      data.profile.amber=last.amber;
      drawCamp();
    }
    if (!playing()) run=null;
    void again(++asks);
    atlas.ask();
  }
  let asks=0;
  /** What is on the page is old until the server answers, and it can be away for a while. An answer that is a no stays one. */
  async function again(mine: number) {
    for (let wait=1500;mine===asks;wait=Math.min(wait*1.4,30000)) {
      if (await ask().then(()=>true,error=>error instanceof ApiError && error.status>=400 && error.status<500)) return;
      await new Promise(done=>setTimeout(done,wait));
    }
  }

  // ---- News ----

  const cards=createCards(4,4500,()=>performance.now()), drawn=new Map<Card, HTMLElement>();
  const toast=cards.add;
  /** Put the cards at the side as they should be now. A card that stays is not drawn again. */
  function drawCards(now: number,held: boolean,none=false,quiet?: number) {
    const shown=cards.tick(now,held,none,quiet);
    for (const [card,node] of drawn) if (!shown.includes(card)) { node.remove(); drawn.delete(card); }
    shown.toReversed().forEach(card=>{
      let node=drawn.get(card);
      if (!node) {
        node=make("div","toast "+card.kind,"",...(card.find ? [make("span","scrap","",drawing("find-"+card.find,40,40))] : []),make("div","","",make("strong","",""),make("span","",card.detail)));
        drawn.set(card,node);
        $("toasts").prepend(node);
      }
      setText(node.querySelector("strong")!,card.title+(card.many>1 ? " ×"+card.many : ""));
      node.classList.toggle("gone",card.ms<400);
      // A small screen leaves some of them out. Those wait until there is room.
      card.unseen=!node.checkVisibility();
    });
  }

  /** True for so long, in milliseconds. A card at the side has said it already, so later nobody needs to hear it. */
  const fresh=(ms: number)=>{ const until=performance.now()+ms; return ()=>performance.now()<until; };
  /** Something bigger, for the middle of the screen, when there is time for it. */
  function moment(kind: string,small: string,title: string,detail: string,{still,world,told,soon=Boolean(told)}: {still?: () => boolean; world?: string; told?: () => void; soon?: boolean}={}) {
    turns.say({
      draw() {
        told?.();
        $("moment").className=kind;
        $("moment").replaceChildren(make("small","",small),...(title ? [make("strong","",title)] : []),make("span","",detail));
        $("moment").hidden=false;
      },
      erase() { $("moment").hidden=true; },
      // Long enough to read.
      ms:Math.max(4500,1800+55*(small.length+title.length+detail.length)),
      still,
      world,
      // What goes on right now does not wait for a calm moment.
      soon,
    });
  }

  /** Before anything is safe at home, numbers mean nothing. What to say of a few things instead, by their first word. */
  const EARLY: Record<string, string>={Discovered:"Your map has it now",Close:"It missed you"};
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
    case "gain": {
      if (message.why==="Close call!") audio.closeCall();
      earned.xp+=message.xp; earned.amber+=message.amber;
      // The same friend can be helped any number of times, and pays only a few times a day.
      // A place that somebody has found is theirs, so they hear of it wherever they are by then.
      const place=message.why.startsWith("Discovered ");
      toast(message.why==="Close call!" ? "scare" : place ? "place" : "",message.why,first.early() ? EARLY[message.why.split(" ")[0]!] ?? "" :
        worth(message) || (message.why==="Close call!" ? "Nerve up" : "Paid in thanks"),undefined,place ? undefined : message.world);
      return true;
    }
    case "find": {
      earned.finds++;
      if (!earned.best || message.rarity>earned.best.rarity) earned.best=message;
      audio.found(message.rarity);
      const {home}=message, alone="No room, so it went home by itself";
      if (home) { earned.xp+=home.xp; earned.amber+=home.amber; }
      toast("rarity-"+message.rarity,message.name,(message.new ? "New · " : "")+RARITY[message.rarity]+(home ? " · "+alone+" · "+worth(home) : message.full ? " · Pack full" : ""),message.id);
      if (message.rarity>=3) moment("rarity-"+message.rarity,RARITY[message.rarity]+" find",message.name,home ? alone : "Get it somewhere safe",{soon:true,still:fresh(30000)});
      return true;
    }
    case "bank": {
      earned.xp+=message.xp; earned.amber+=message.amber;
      const many=message.finds.filter(find=>find.new).length;
      if (message.lost) audio.lost(); else audio.banked(message.finds.length);
      moment(message.lost ? "lost" : "banked",message.why,
        message.lost ? message.lost+(message.lost===1 ? " find lost" : " finds lost") : message.finds.length+(message.finds.length===1 ? " find banked" : " finds banked"),
        (message.lost ? message.finds.length===1 ? "The best one is safe · " : "The best "+message.finds.length+" are safe · " : "")+
        (message.nerve>1 ? "Nerve ×"+message.nerve.toFixed(2)+" · " : "")+worth(message)+(many ? " · "+many+" new" : ""),{soon:true});
      return true;
    }
    case "contract":
      earned.xp+=message.xp; earned.amber+=message.amber;
      if (first.keeps(message)) return true;
      audio.banked(6);
      moment("contract","Request answered",message.text,worth(message));
      return true;
    case "feat":
      earned.xp+=message.xp; earned.amber+=message.amber;
      if (first.keeps(message)) return true;
      moment("feat","Feat · "+message.grade,message.name,message.text[0]!.toUpperCase()+message.text.slice(1)+": "+count(message.count)+" · "+worth(message));
      return true;
    case "mastery":
      if (first.keeps(message)) return true;
      moment("feat","Snake mastery","Level "+message.level,"This snake knows you better");
      return true;
    case "rank": {
      earned.ranks++;
      if (first.keeps(message)) return true;
      audio.fanfare();
      // Several at once are one piece of news: the highest, with all that came with the others.
      const last=risen?.told ? null : risen, now: Risen=risen={rank:message.rank,title:message.newTitle ? message.title : last?.title,amber:(last?.amber ?? 0)+message.amber,points:(last?.points ?? 0)+1,told:false};
      moment("rank",now.title ? "New title" : "Rank up",now.title ?? "Rank "+now.rank,
        "Rank "+now.rank+" · +"+count(now.amber)+" amber · "+(now.points>1 ? now.points+" craft points" : "A craft point")+" to spend at camp",{still:()=>risen===now,told:()=>{ now.told=true; },soon:false});
      learn();
      return true;
    }
    case "set":
      audio.fanfare();
      moment("rarity-4","Collection complete · "+message.name,message.petName,"A new companion walks with you");
      return true;
    case "tale": {
      // Meeting somebody is a small thing, and happens often. Whatever else is told is longer than a toast.
      if (message.quiet) toast("note",message.title,message.text,undefined,message.world);
      else {
        audio.found(1);
        turns.say({...story(message.title,message.text,message.wobble ?? "",()=>run,Boolean(message.asked)),world:message.world});
      }
      learn();
      return true;
    }
    case "vial":
      audio.fanfare();
      moment("rarity-4","It is ready",message.name,"Take it to a ring of stones");
      learn();
      return true;
    case "omen": {
      audio.omen();
      const mine=++event;
      moment("omen","Great event",message.name,message.text,{still:()=>mine===event,world:message.world,told:()=>{ told=mine; }});
      return true;
    }
    case "omenOver":
      // How it ended means nothing to somebody new who never heard that it had begun. The line at the top has said so too.
      if (told===event++ || first.has("all")) toast("omen",message.name,message.text,undefined,message.world);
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

  /** With every view, and while they read as well. */
  function watch(you: You,view: View) {
    const world=you.there?.id ?? "valley";
    if (world!==here) {
      here=world;
      turns.enter(here);
      cards.enter(here);
      // Whoever wakes up somewhere else has to see where that is.
      if (book.isOpen) book.close();
    }
    run=you;
    if (asked!==stands()) learn();
    const danger=book.isOpen ? warning(you,view) : null, kind=danger?.kind ?? "";
    book.alarm(danger?.words ?? "");
    // The page says what to do about it, and then what was next before that.
    if (book.isOpen && kind!==alarmed) ask().catch(()=>{});
    alarmed=kind;
  }

  function hud(you: You,view: View,yaw: number) {
    // Out on a far world the journal has all of this.
    const mine=you.legend, brief=Boolean(you.there);
    $("legend").hidden=!mine || brief;
    $("tasks").hidden=!mine || brief || !tasks.length;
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
    setText($("satchel-note"),!mine.room ? "All kit · No room for finds" : !mine.satchel.length ? earned.finds ? "Pack empty · What you found is safe" : "No finds yet · Look for glints" :
      full ? "Pack full · "+mine.bank : mine.bank);
    $("satchel-note").classList.toggle("full",full);
    const lying=[...mine.glints.map(([,x,z])=>({x,z})),...(you.there?.fallen ? [you.there.fallen] : [])];
    if (refused(full,you,lying)) {
      if (mine.satchel.length) toast("lost","Your pack is full",mine.bank+", and there is room again");
      else toast("lost","Your pack is all kit","There is no room for a find. Pack less next time");
    }
    const omen=view.omen && !view.omen.quiet && omenLine(view.omen,you,yaw);
    $("omen").hidden=!omen;
    if (omen) {
      told=event;
      setText($("omen-name"),omen.title);
      setText($("omen-way"),omen.way);
      setText($("omen-note"),omen.note);
      $("omen").classList.toggle("danger",omen.alarm);
      if (omen.alarm && performance.now()-lastTell>900) { lastTell=performance.now(); audio.danger(); }
    }
  }

  // ---- Camp ----

  /** Somebody asked for the whole page before the valley. */
  let whole=false;
  $("everything").onclick=()=>{ whole=true; drawCamp(); };

  function drawCamp() {
    // For somebody new it is their hiker, their name, and a way in. The rest comes with what they have met: see `first-walk.ts`.
    const {met,finds}=data.profile, learning=!met.includes("all") && (met.length>0 || !Object.keys(finds).length);
    $("outfit").classList.toggle("first",learning && !whole);
    $("outfit").classList.toggle("ranked",met.includes("rank"));
    $("everything").hidden=!learning || whole;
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
      if (what==="pack" || what==="unpack") packed();
    } catch (error) {
      book.say((error as Error).message);
    } finally { busy=false; }
  }

  /** What is in the pack at this moment, on the trail. The rest of that page is about the next one. */
  function carried({pack,room,bank}: Standing,items: Packable[]): Node[] {
    const finds=data.carried ?? [], many=finds.reduce((sum,find)=>sum+find.many,0);
    const things=items.map(({id,name})=>({name,many: pack.filter(one=>one===id).length})).filter(({many})=>many);
    return [make("p","",(things.length ? "On you now: "+things.map(({name,many})=>name.toLowerCase()+(many>1 ? " ×"+many : "")).join(", ")+". " : "")+(many ? `You have ${plural(many,"find")}, and room for ${count(Math.max(0,room-many))} more.` : `There is room for ${plural(room,"find")}, and you have none yet. Look for glints.`)),
      ...(many ? [make("ul","carried","",...finds.map(({id,name,rarity,many})=>make("li","","",drawing("find-"+id,108,108),make("strong","",name),make("span","",RARITY[rarity]+(many>1 ? " · ×"+count(many) : ""))))),
        make("p","",`None of this is yours for good yet. ${bank}.`)] : [])];
  }

  /** For a glint, and for a snake. */
  const FIRST_CRAFTS=["eye","boots"];
  let allCrafts=false;
  /** Where the next step is, on the map of where they are now. */
  const goal=()=>(data as Legend | null) && playing() && answered===here ? data.nextAt ?? null : null;

  const pages={
    /** On the left, what to do. On the right, what others are doing meanwhile, and what is in the book. */
    next() {
      const [section,leaf]=(data.nextPage ?? "").split("/"), open=data.contracts.filter(task=>task.world===here && task.count<task.need), page=sections().find(({id})=>id===section);
      const shown=goal() ? [button("Show me on the map",()=>{ book.close(); $("map-btn").click(); })] : page ? [button("Show me",()=>book.open(page.id,leaf ?? ""))] : [];
      // What was next in another place would send them the wrong way.
      const step=answered===stands() ? [make("div","next","",make("p","",data.next),...shown),...[data.then,data.also].flatMap(more=>more ? [make("p","also",more)] : [])] : [make("div","next","",make("p","","One moment. Somebody is looking around first."))];
      return [make("h4","","Next"),...step,...pages.now(),
        ...(data.omen.now && here==="valley" ? [make("p","",`Happening in the valley now: ${data.omen.now}.`)] : []),
        make("h4","","Today's requests"),
        ...(open.length ? [make("ul","notes","",...open.slice(0,4).map(task=>make("li","","",new Text(task.text+" "),make("b","",share(count(task.count),count(task.need))))))] : [make("p","","All answered. The board is grateful, in its way.")]),
        ...(open.length>4 ? [button(`And ${open.length-4} more`,()=>book.open("camp","requests"))] : [])];
    },
    /** The run now, which a far world's panel leaves out. */
    now() {
      const mine=run?.legend;
      if (!playing() || !run?.there || !mine) return [];
      const held=mine.satchel.length, gauge=run.there.gauge;
      const lines=[["Finds carried",held ? count(held)+", worth ×"+mine.nerve.toFixed(2) : "None yet"],["This run",count(run.score)+" pts"],["Rank",mine.rank+" · "+mine.title],["Amber",count(mine.amber)],
        ...(gauge && !run.there.haven && gauge.out!=null ? [["Out for",sayOut(gauge,true)]] : [])];
      return [make("dl","facts","",...lines.map(([name,value])=>make("div","","",make("dt","",name),make("dd","",value))))];
    },
    today() {
      const hours=atlas.hours(playing() ? here : ""), row=(name: string,text: string,go: () => void)=>{
        const link=make("button","","",make("span","","",make("strong","",name),make("span","",text)));
        link.type="button";
        link.onclick=go;
        return make("li","","",link);
      };
      return [...data.firsts.filter(first=>first.mine && first.answer==="asked").map(first=>question(first,act)),
        ...(hours.length ? [make("h4","","Meanwhile, elsewhere"),make("ol","contents","",...hours.map(({id,name,says})=>row(name,says,()=>book.open("stars",id))))] : []),
        make("h4","","In this book"),make("ol","contents","",...sections().slice(1).map(({id,name,line})=>row(name,line,()=>book.open(id))))];
    },
    contracts() {
      const hours=Math.max(1,Math.ceil(data.dayEnds/3600000)), asked=asking();
      const row=(task: Contract)=>{
        const done=task.count>=task.need;
        const bar=make("div","track","",make("div"));
        (bar.firstChild as HTMLElement).style.width=100*task.count/task.need+"%";
        return make("section","row"+(done ? " complete" : ""),"",
          make("div","","",make("strong","",task.text),make("span","",(done ? "Complete" : share(count(task.count),task.need)+" · "+worth(task))+(task.weekly ? " · This week" : "")),bar));
      };
      const places=[...new Set(asked.map(task=>task.place))];
      return [make("p","","New requests in "+hours+(hours===1 ? " hour" : " hours")+". "+(places.length>1 ? "Each counts where it was asked." : "They pay on their own.")),
        ...places.flatMap(place=>[...(places.length>1 ? [make("h4","",place)] : []),...asked.filter(task=>task.place===place).map(row)])];
    },
    craft() {
      const {perks}=data.profile, few=data.points>0 && !Object.keys(perks).length && !allCrafts;
      // The first point is easier to spend on one of two things that everybody has met.
      if (few) return [make("p","","You have learned something out there. Here are two ways to use it, and both help from your next run."),
        ...data.goods.perks.filter(perk=>FIRST_CRAFTS.includes(perk.id)).map(perk=>make("section","row","",make("div","","",make("strong","",perk.name),make("span","",perk.text)),button("Learn",()=>act("learn",perk.id)))),
        button(`See all ${data.goods.perks.length} crafts`,()=>{ allCrafts=true; book.refresh(); })];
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
      const cost=(ware: { rank: number; price: number })=>(data.rank<ware.rank ? "Rank "+ware.rank+" · " : "")+count(ware.price)+" amber";
      const packable=(one: Packable)=>{
        const ware=data.goods.wares.find(ware=>ware.id===one.id), buttons: Node[]=[];
        // The mask is always on, and gear is free: there is nothing to count.
        if (one.kind==="worn") return row(one.name,one.text);
        const free=one.kind==="gear";
        if (one.packed) buttons.push(button("Take out",()=>act("unpack",one.id)));
        // The case comes and goes with its medicines, so there is nothing to choose.
        if (one.id==="case") return row(one.name,(one.packed ? "Packed. " : "")+one.text+(one.packed ? "" : " It comes along with the first one."));
        if (one.have>one.packed) buttons.push(button(one.fits ? "Pack" : "No room",()=>act("pack",one.id),!one.fits));
        else if (ware && !one.have) buttons.push(button(cost(ware),()=>act("buy",ware.id),data.rank<ware.rank || amber<ware.price));
        // What is on their back now is not at camp, whatever they choose for the next trip.
        const out=free || !playing() ? 0 : run?.legend?.pack.filter(id=>id===one.id).length ?? 0, home=free ? 0 : one.have-Math.max(one.packed,out);
        const kept=(one.packed ? "Packed"+(one.packed>1 ? " ×"+one.packed : "")+". " : "")+(out>one.packed ? "On your back: "+out+". " : "")+(home>0 ? "At camp: "+home+". " : "");
        return row(one.name,kept+one.text+(one.have ? "" : one.kind==="medicine" ? " Brewed at a cabin stove." : ""),...buttons);
      };
      const spare=data.goods.sets.flatMap(set=>set.finds).find(({id,rarity})=>id && rarity<=1 && (data.profile.finds[id] ?? 0)>=4);
      const trails=data.goods.wares.filter(ware=>ware.kind!=="charm");
      const away=items.some(({id})=>id==="tank");
      const packs=make("p","",used+" of "+slots+" slots packed"+(away ? ", with the two tanks of every trip" : "")+". What is left holds what you find: three finds to a slot."+(!away ? "" : data.profile.picked ? " The Outfitter has this ready for your next trip." : " At the ring, the Outfitter packs what you took to that world last time. Change something here, and they pack this."));
      return [...(playing() && run?.legend ? [...carried(run.legend,items),make("h4","","For the next time that you set out")] : []),packs,
        ...items.map(packable),
        row("Antivenom from the Outfitter",spare ? "Three spares of one common find: "+spare.name!.toLowerCase()+". You keep the best one." : "Bring three spares of one common find. You always keep the best one.",
          button("Trade",()=>act("trade",spare?.id ?? ""),!spare)),
        make("h4","","Trails of light"),
        make("p","","You have "+count(amber)+" amber. Amber is only ever earned on the trail."),
        ...trails.map(ware=>{
          const owned=wares.includes(ware.id);
          return row(ware.name,ware.text,button(owned ? (trail===ware.id ? "Wearing" : "Wear") : cost(ware),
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
            make("span","",count(total)+" "+(total===1 ? single(feat.text) : feat.text)+(next ? " · Next at "+count(next) : ""))));
        })];
    },
    legends() {
      const list=(title: string,rows: Renowned[])=>make("section","board","",make("h4","",title),
        rows.length ? make("ol","","",...rows.map(row=>make("li",row.self ? "self" : "","",make("span","",row.name+(row.self ? " (you)" : "")),make("span","",row.title+" · "+row.rank),make("b","",count(row.xp)+" XP")))) : make("p","","Nobody yet. The first name here could be yours."));
      return [list("This week",data.week),list("All time",data.legends)];
    },
  };
  // ---- In the journal ----

  /** The camp only knows what they pack for the next time. Whoever reads on the way wants to know what is on their back. */
  function aboutPack() {
    const {slots,used}=data.pack, mine=playing() && run?.role==="hiker" ? run.legend : null;
    const filled=mine ? Math.min(slots,slots-mine.room/3+Math.ceil(mine.satchel.length/3)) : used;
    return filled+" of "+slots+" slots"+(mine ? ", on your back" : ", for next time");
  }
  /** Nothing is written before the first answer. */
  const once=(leaves: () => Leaf[])=>()=>data ? leaves() : [];
  book.add("today",once(()=>[{id:"next",title:"Today",plate:pages.next,words:pages.today}]));
  setupTreasures({book,notes,data:()=>data,call:pet=>{ act("pet",pet); }});
  book.add("stories",once(()=>curtainLeaves(data.curtain)));
  const picture=(name: string)=>()=>drawing(name,108,108);
  book.add("camp",once(()=>[
    {id:"pack",stamp:picture("gear-satchel-plain"),title:"Pack",about:aboutPack(),note:[...notes("pack").values()],words:pages.pack},
    ...(first.has("leave") ? [{id:"versions",stamp:picture("gear-canteen-canteen-enamel"),title:"Nicer versions",about:"Of everything you carry",words:()=>versions(data,act)}] : []),
    {id:"requests",stamp:picture("gear-lamp-plain"),title:"Requests",about:asking().filter(task=>task.count<task.need).length+" to answer",words:pages.contracts},
    {id:"crafts",stamp:picture("gear-rope-plain"),title:"Crafts",about:data.points>0 ? data.points+" to spend" : "One for each rank",words:pages.craft},
    // Somebody new reads of these once they have met the rest.
    ...(first.has("views") ? [{id:"feats",stamp:picture("gear-canteen-plain"),title:"Feats",about:"What you do again and again",words:pages.feats},
      {id:"ranks",stamp:picture("gear-coat-plain"),title:"Ranks",about:data.title+", rank "+data.rank,words:pages.legends}] : []),
    ...(data.longest?.length ? [{id:"longest",stamp:picture("gear-tank-plain"),title:"Longest time out",about:"On two tanks, and home again",plate:()=>longestRules(data.longest!),words:()=>longestBoards(data.longest!)}] : []),
  ]),()=>({picture:()=>drawing("cover-camp",560,490)}));
  async function open(section?: SectionId,leaf?: string) {
    opening=true;
    book.open(section,leaf);
    try { await Promise.all([ask(),atlas.ask()]); } catch (error) { book.say((error as Error).message); }
  }
  $("open-journal").onclick=$("journal-btn").onclick=()=>open();

  return {
    hear, watch, hud, open, toast, moment, notes, drawCards, goal, ask, rest:cards.rest,
    /** Since when there has been no card. */
    free:cards.free,
    /** How many craft points nobody has spent yet. */
    points:()=>(data as Legend | null)?.points ?? 0,
    /** What the server last said, once it has. */
    data:()=>data as Legend | null,
    /** What the page of a creature says of whoever was the first to understand it. */
    first:(world: string,creature: string)=>data?.firsts.filter(one=>one.world===world && one.creature===creature).map(one=>firstToFind(one,act)) ?? [],
    refresh:learn,
    /** A run begins, or goes on after the connection was gone. */
    begin(on=false) {
      if (on) return;
      earned={xp:0,amber:0,finds:0,best:null,ranks:0};
      cards.clear();
      drawCards(0,false);
    },
    /** Something to pack, by its id. */
    item:(id: string)=>data?.pack.items.find(one=>one.id===id),
    /** The ids of every place this player has discovered. */
    places:()=>data?.profile.places ?? [],
    landmarks:()=>(data?.goods.landmarks || []).map(mark=>({...mark,known:data.profile.places.includes(mark.id)})),
    /** Fill the end of a run: what it brought, and what is next. */
    async result() {
      const cells=[[count(earned.xp),"XP"],[count(earned.amber),"amber"],[count(earned.finds),"finds"]];
      if (earned.ranks) cells.push(["+"+earned.ranks,earned.ranks===1 ? "rank" : "ranks"]);
      $("spoils-list").replaceChildren(...cells.map(([value,name])=>make("div","","",make("strong","",value),make("span","",name))));
      const pot=run?.legend?.bundle ?? [];
      setText($("spoils-best"),[earned.best && "Best find · "+earned.best.name+" ("+RARITY[earned.best.rarity].toLowerCase()+")",pot.length && "For the pot, and still in your pocket · "+pot.join(", ")].filter(Boolean).join(". "));
      $("spoils").hidden=false;
      setText($("spoils-goal"),"");
      try { await ask(); } catch { return; }
      if (playing()) setText($("spoils-goal"),"Next: "+data.next);
    },
  };
}
