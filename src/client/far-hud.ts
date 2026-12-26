// SPDX-License-Identifier: MIT

// What a player can do at a ring, on a far world, and with their pack.
import { atRange, RING } from "../layout.ts";
import { setupStove } from "./stove.ts";
import type { createAudio } from "./audio.ts";
import type { Doable, Goal, Packable, Realm, ToTrail, View, You } from "./api.ts";
import { tap } from "./beat.ts";
import { over } from "./brink.ts";
import { drawGoal } from "./goal.ts";
import { ailsOf, setupCare, TROUBLES } from "./care.ts";
import { $, make } from "./dom.ts";
import { sayCompany } from "./company.ts";
import { atCounter, farewell, setupOutfitter, smallTalk } from "./outfitter.ts";
import { setupDoors } from "./doors.ts";
import { clock, drawGauge, runOn, sayOut, worry } from "./gauge.ts";
import { ringHears } from "./far.ts";
import { foundLines } from "./found.ts";
import { nameLeft } from "./lasting.ts";
import { keyed } from "./keys.ts";
import { called } from "./names.ts";
import { directionArrow } from "./navigation.ts";
import { nameHand } from "./press.ts";
import { toLine } from "./worlds/painter.ts";
import { drawOn } from "./draw-on.ts";
import { humWords } from "./worlds/vesper/hum.ts";

interface Tools {
  send(message: ToTrail): void;
  audio: ReturnType<typeof createAudio>;
  realm(): Realm | null;
  /** Ask for a world before anybody is in it. */
  expect(world: string): void;
  /** Open the star map at a world. Returns whether there is one. */
  look(world: string): Promise<boolean>;
  /** Every kind of thing that can be packed, by its id. */
  item(id: string): Packable | undefined;
  /** Somebody by the ring says this to the player. */
  say(words: string): void;
  /** The player has just done what this tip asks for. */
  done(tip: string): void;
}

export function setupFar({send,audio,realm,expect,look,item,say,done}: Tools) {
  let now: You | null=null, seen: View | null=null;
  /** When the server last said something. */
  let seenAt=0;
  /** For how many seconds the gauge has counted on by itself since then. */
  let counted=0;
  /** When the snake overhead may be heard again. */
  let shaken=0;
  /** Places this player has stood in since the page opened. */
  const reached=new Set<string>();

  const parcelNear=()=>now?.role==="hiker" ? now.parcels?.find(one=>Math.hypot(one.x-now!.x,one.z-now!.z)<2.6) : undefined;
  /** The deed whose button was pressed last, and when. It looks pressed at once, and not only when the server has heard of it. */
  let pressed={id:"",at:-Infinity};
  $("chance").onclick=()=>{ if (now?.chance) { send({type:"act",id:now.chance.id}); pressed={id:now.chance.id,at:performance.now()}; $("chance").classList.add("going"); } };
  $("take").onclick=()=>{ const parcel=parcelNear(); if (parcel) send({type:"take",id:parcel.id}); };
  $("stir").onclick=()=>send({type:"brew",what:"tonic"});

  function label(id: "chance" | "take",text: string | undefined) {
    $(id).hidden=!text;
    const words=$(id).firstElementChild!;
    if (text && words.textContent!==text) words.textContent=text;
  }

  const care=setupCare(send), stove=setupStove(send,item,()=>done("stove")), outfitter=setupOutfitter(send), doors=setupDoors({send,expect,pack:outfitter.visit,look});

  /** The kind of thing to leave whose choices are shown. */
  let choosing="";
  /** What a player could plant or leave here for good. One button, and then what it could be. */
  function offers(you: You): { words: string; press(): void }[] {
    const leaves=(you.leaves ?? []).filter(one=>one.open), open=leaves.find(one=>one.what===choosing);
    const choose=(what: string)=>{ choosing=what; if (now) drawActs(now); };
    if (!open) {
      choosing="";
      return leaves.map(({what,words,choices})=>({words,press:()=>choices.length ? choose(what) : send({type:"play",what,value:0})}));
    }
    const pick=open.choices.map((words,value)=>({words,press:()=>{ send({type:"play",what:open.what,value}); choose(""); }}));
    return [...pick,{words:"Not now",press:()=>choose("")}];
  }

  /** What only this place lets a player do, what their own hands could do, and what they could leave here. */
  function drawActs(you: You) {
    // Where a voice carries, the button only opens the phrases: nobody can say anything else.
    const speak=()=>$("talk-toggle").click();
    const plays=(type: "play" | "gear",list: Doable[] = [])=>list.map(({what,value,words})=>({words,kind:what==="air" ? value ? "shares urgent" : "shares" : what==="along" ? "passes" : "",press:what==="speak" ? speak : ()=>send({type,what,value:what==="beat" ? tap() : value})}));
    const chat=atCounter(you), acts: { words: string; press(): void; kind?: string }[]=[...plays("play",you.there?.acts),...plays("gear",you.handy ?? []),...offers(you)];
    if (!chat) { const words=farewell(); if (words) say(words); }
    if (chat) acts.push({words:"Talk to the Outfitter",press:()=>{ if (now) say(smallTalk(now)); }});
    const key=JSON.stringify([you.there?.acts,you.handy,you.leaves,choosing,chat]);
    $("acts").hidden=!acts.length;
    if ($("acts").dataset.key===key) return;
    $("acts").dataset.key=key;
    // A button keeps its place while its words change, so a finger that is on its way still finds it.
    const old=[...$("acts").children] as HTMLButtonElement[];
    $("acts").replaceChildren(...acts.map(({words,press,kind},i)=>{
      const button=old[i] ?? document.createElement("button");
      button.type="button";
      button.textContent=words+" ";
      button.append(make("kbd"));
      button.className=kind ?? "";
      button.onclick=press;
      return button;
    }));
    nameHand();
  }

  /** What can be out of the pack: a lamp, and a sunshade. */
  const TAKEN_OUT=[
    ["lamp","lamp-btn","Light the lamp","Put out the lamp","T"],
    ["sunshade","sunshade-btn","Open the sunshade","Close the sunshade","U"],
  ] as const;
  for (const [what,id] of TAKEN_OUT) $(id).onclick=()=>send({type:"gear",what,value:$(id).getAttribute("aria-pressed")==="true" ? 0 : 1});
  function drawGear(you: You) {
    for (const [what,id,off,on,key] of TAKEN_OUT) {
      const one=you.role==="hiker" && !you.cellar ? you.gear?.find(other=>other.id===what) : undefined, button=$(id);
      // Neither while there is something to choose: that needs the room.
      button.hidden=!one || Boolean(you.climb?.how) || Boolean(choosing);
      button.setAttribute("aria-pressed",String(Boolean(one?.on)));
      keyed(button,one?.on ? on : off,key);
      button.classList.toggle("pulls",(one?.pull ?? 0)>.35);
    }
  }

  /** The hiker close enough to help, if there is one. */
  function friend() {
    const near=(seen?.hikers ?? []).filter(one=>one.id!==now?.id && one.bites<3 && Math.hypot(one.x-now!.x,one.z-now!.z)<3);
    // Whoever needs it most is first.
    return near.sort((a,b)=>ailsOf(b).length-ailsOf(a).length)[0];
  }

  function drawPack(you: You) {
    const pack=you.legend?.pack ?? [], other=friend(), hot=Boolean(you.legend?.stove);
    const gauge=you.there?.gauge, spare=gauge && gauge.air>gauge.tank+10+gauge.home;
    const ails=(one: Parameters<typeof ailsOf>[0] | undefined)=>one ? ailsOf(one).map(ail=>TROUBLES[ail.kind].medicine) : [];
    const key=JSON.stringify([pack,you.legend?.carried,you.legend?.bank,you.legend?.bundle,other?.id,ails(you),ails(other),hot,spare,Boolean(you.there)]);
    if ($("carried").dataset.key===key) return;
    $("carried").dataset.key=key;
    const rows=[...new Set(pack)].map(id=>{
      const kind=item(id), many=pack.filter(other=>other===id).length, row=document.createElement("div"), name=document.createElement("strong");
      name.textContent=(kind?.name ?? id)+(many>1 ? " ×"+many : "");
      row.append(name);
      const button=(text: string,message: ToTrail)=>{
        const node=document.createElement("button");
        node.type="button";
        node.textContent=text;
        // It takes a moment of holding still, and that is worth seeing.
        node.onclick=()=>{ if (message.type!=="brew") $("bag").close(); send(message); };
        row.append(node);
      };
      if (kind?.kind==="medicine") {
        if (ails(you).includes(id)) button("Use",{type:"treat",what:id,whom:""});
        if (other && ails(other).includes(id)) button("Give to "+called(other.name),{type:"treat",what:id,whom:other.id});
        button("Leave here",{type:"leave",what:id});
      }
      return row;
    });
    const extra=(text: string,press: () => void)=>{
      const node=document.createElement("button");
      node.type="button";
      node.textContent=text;
      node.onclick=press;
      return node;
    };
    const more: HTMLElement[]=[];
    // The answer comes under the bag, so the bag makes way for it.
    if (spare) more.push(extra("Leave a tank here · "+clock(gauge.tank)+" of your air",()=>{ $("bag").close(); send({type:"leave",what:"tank"}); }));
    if (hot) more.push(extra("The stove is hot: cook a medicine",stove.open));
    if (you.legend?.bundle.length) {
      const note=document.createElement("p");
      note.textContent="For the pot: "+you.legend.bundle.join(", ")+". Bring "+(you.legend.bundle.length>1 ? "them" : "it")+" to a cabin stove.";
      more.unshift(note);
    }
    more.push(...foundLines(you.legend));
    if (!rows.length && !more.length) more.push(Object.assign(document.createElement("p"),{textContent:"Nothing packed. Fill your pack from the journal, at camp."}));
    // Whoever is at a button by keyboard stays at it.
    const at=document.activeElement, held=at instanceof HTMLButtonElement && $("carried").contains(at) ? at.textContent : null;
    $("carried").replaceChildren(...rows,...more);
    if (held) ([...$("carried").querySelectorAll("button")].find(node=>node.textContent===held) ?? $("bag-says")).focus();
  }

  return {
    way:doors.way,
    /** What the Outfitter answers. */
    outfit:outfitter.hear,
    /** Their pack is another one now, by their own hand. */
    repacked:outfitter.forget,
    /** Follow a new view. */
    watch(you: You,view: View) {
      // A view can say the same air as the last one: that of the last breath.
      if (you.there?.gauge?.air!==now?.there?.gauge?.air) seenAt=performance.now();
      now=you; seen=view;
      const chance=you.chance;
      label("chance",chance ? chance.act : undefined);
      $("chance").style.setProperty("--done",String(chance?.done ?? 0));
      // While it goes on it is no button, but shows how much of it is done.
      $("chance").classList.toggle("going",chance?.done!==undefined || chance?.id===pressed.id && performance.now()-pressed.at<1200);
      const parcel=parcelNear();
      const what=parcel && (parcel.what==="tank" ? "tank" : item(parcel.what)?.name.toLowerCase() ?? "thing");
      label("take",parcel && (parcel.own ? "Take back your "+what+" · It waits "+parcel.days+(parcel.days===1 ? " more day" : " more days") : "Take the "+what+" · from "+called(parcel.name,"another hiker")));
      $("stir").hidden=!(you.role==="hiker" && !you.there && !you.cellar && atRange(you) && you.legend?.bundle.length);
      doors.draw(you);
      outfitter.rope(you.company?.tied && you.company.part==="guest" ? called(you.company.name) : "");
      if (you.there || !you.ring || you.role!=="hiker") outfitter.leave();
      drawActs(you);
      care.watch(you,view,friend());
      nameLeft(you);
      drawGear(you);
      drawPack(you);
      stove.watch(you);
      const world=realm();
      for (const place of world?.places ?? []) if (Math.hypot(you.x-place.at.x,you.z-place.at.z)<place.range) reached.add(place.id);
    },
    /** Every frame: the gauge, and the sounds that go on. */
    tick(you: You,yaw: number) {
      // Nobody breathes while the trail cannot be heard, or while there is no picture.
      const said=you.role==="hiker" ? you.there?.gauge : null, waits=you.held || $("play").classList.contains("unheard");
      // The count stands still meanwhile, and does not go back up to the last word of the server.
      if (waits) seenAt=performance.now()-counted*1000; else counted=(performance.now()-seenAt)/1000;
      const gauge=said ? runOn(said,counted) : said;
      drawGauge(gauge && !you.there!.haven ? gauge : null,you.there ? over(you.there.marks) : undefined);
      // Where the air is good, the mask comes off.
      audio.breathe(gauge && !gauge.clear && !you.there!.haven ? worry(gauge) : null);
      // A snake in the air rattles all the way down, louder the nearer it is.
      const glider=you.role==="hiker" ? overhead(you,seen) : null;
      if (glider && performance.now()>shaken) {
        const gap=distance(glider,you);
        shaken=performance.now()+420;
        audio.shake(.03+.4*(1-Math.min(1,gap/HEARD))**2,Math.sin(yaw-Math.atan2(you.x-glider.x,you.z-glider.z)));
      }
      audio.wind(you.flight ? Math.hypot(you.flight.ahead,you.flight.climb) : 0);
      audio.flow(Boolean(you.hose));
      const world=realm(), rings=you.there ? (world?.rings ?? []) : you.ring ? [[RING.x,RING.z] as const] : [];
      const away=Math.min(Infinity,...rings.map(([x,z])=>Math.hypot(you.x-x,you.z-z)));
      audio.hum(Math.max(0,1-away/16)*(seen && ringHears(you,seen) ? 1 : .22));
    },
    quiet() { audio.breathe(null); audio.hum(0); audio.wind(0); audio.flow(false); $("gauge").hidden=true; },
    reached,
    /** Whoever carries this player along or shares air with them, and how that ends. */
    company(you: You) {
      const {hose}=you, friend=hose && seen?.hikers.find(one=>one.id===hose.to)?.name;
      if (hose) return hose.gives ? "Your air goes to "+called(friend ?? "a friend")+" · Stay close" : called(friend ?? "A friend","The hiker beside you")+" shares air with you · Stay close";
      return sayCompany(realm(),you.along);
    },
    /** What is good about a camp. Where there is no map, that is the way home. Further off nothing says so: it would tell whoever walks on that the hall comes round. */
    haven(you: You,yaw: number) {
      const world=realm(), ring=world?.loops ? world.rings[0] : undefined;
      const dx=ring ? you.x-near(world!,ring[0],you.x) : Infinity;
      if (!ring || Math.abs(dx)>30) return "Nothing bites here · Free air";
      return "The ring home is "+(dx*Math.sin(yaw)+(you.z-ring[1])*Math.cos(yaw)>0 ? "ahead of you" : "behind you");
    },
    /** What a hiker should know about a rattle, or about a hum. */
    rattles(you: You,view: View,yaw: number) {
      if (you.role!=="hiker") return "";
      const glider=overhead(you,view);
      if (glider) return glider.flight ? "A rattle overhead · Move, or get higher" : "A rattle in the trees · Look up";
      return view.snakes.some(one=>one.rattled) ? "A rattle nearby" : humWords(you,view,yaw);
    },
    /** The way to camp, or the place this is. */
    meters(you: You,yaw: number) {
      const world=realm();
      // Where there is no end, nothing gives that away.
      if (!world || world.loops) return "";
      const dx=near(world,world.camp.x,you.x)-you.x, dz=world.camp.z-you.z, away=Math.hypot(dx,dz);
      // A guide or a guest who is out of sight is somewhere, and this says where.
      const friend=you.company, far=friend?.at ? Math.hypot(friend.at.x-you.x,friend.at.z-you.z) : 0;
      const beside=friend?.at && far>12 ? " · "+called(friend.name,"your friend")+" "+directionArrow(Math.atan2(you.x-friend.at.x,you.z-friend.at.z)-yaw)+" "+Math.round(far)+"\u00a0m" : "";
      // The way to a friend takes the place of the watch, which is in the journal too.
      const gauge=you.there?.gauge, out=!beside && gauge && !you.there!.haven && sayOut(gauge), since=out ? " · Out for "+out : "";
      const climb=you.flight?.climb ?? 0;
      const high=you.up!>1 && Math.round(you.up!)+" m up"+(climb>.5 ? ", rising" : climb<-4 ? ", falling" : "");
      if (away<10 && !high) return "At camp"+beside;
      const trail=world.trails.some(one=>toLine(you.x,you.z,one)<1.2);
      return directionArrow(Math.atan2(-dx,-dz)-yaw)+" "+Math.round(away)+" m to camp · "+(high || (trail ? "On trail" : "Off trail"))+since+beside;
    },
  };
}

/** How far a glide can be heard, as the server has it. */
const HEARD=45;
const distance=(one: { x: number; z: number; up?: number | null },other: typeof one)=>Math.hypot(one.x-other.x,one.z-other.z,(one.up ?? 0)-(other.up ?? 0));
/** The nearest snake that comes down through the air, or is about to. */
function overhead(you: You,view: View | null) {
  const [first]=(view?.snakes ?? []).filter(one=>one.id!==you.id && !one.carriedBy && (one.flight || one.rattled && (one.up ?? 0)>3)).sort((a,b)=>distance(a,you)-distance(b,you));
  return first && distance(first,you)<HEARD ? first : null;
}

/** The nearest copy of `x`, in a world that comes round to itself. */
export const near=(world: Realm,x: number,by: number)=>world.loops ? x+world.loops*Math.round((by-x)/world.loops) : x;

const homeRing=({rings,camp}: Realm)=>[...rings].sort((a,b)=>Math.hypot(a[0]-camp.x,a[1]-camp.z)-Math.hypot(b[0]-camp.x,b[1]-camp.z))[0];
/** What the marks on that map mean. */
export const realmKey=(world: Realm,known: (id: string) => boolean)=>"You’re the white arrow. The gold circle by the camp is the ring home. "+(world.rings.length>1 ? "The broken one is a ring that leads on from here. " : "")+"Air is where the green dots are."+(world.ledges.some(one=>known(one.id)) ? " A hook is a place for a rope." : "");

/** The map of a far world: its trails, its rings, and the places this player knows. */
export function drawRealm(canvas: HTMLCanvasElement,world: Realm,you: You,known: (id: string) => boolean,goal: Goal | null,mark: (ctx: CanvasRenderingContext2D,x: number,z: number) => void) {
  const [west,east,north,south]=world.ground as [number, number, number, number];
  const xs=world.trails.flatMap(([a,,b])=>[a,b]).concat(you.x,world.camp.x), zs=world.trails.flatMap(([,a,,b])=>[a,b]).concat(you.z,world.camp.z);
  const left=Math.max(west,Math.min(...xs)-60), right=Math.min(east,Math.max(...xs)+60), top=Math.max(north,Math.min(...zs)-60), low=Math.min(south,Math.max(...zs)+60);
  // Half as wide on a phone, so that everything on it is twice as large.
  const wide=innerWidth<700 ? 640 : 1280, scale=wide/Math.max(right-left,1);
  canvas.width=wide;
  canvas.height=Math.max(wide/4,Math.min(1100,(low-top)*scale));
  const ctx=drawOn(canvas), x=(value: number)=>(value-left)*scale, z=(value: number)=>(value-top)*scale;
  ctx.fillStyle="#17211f";
  ctx.fillRect(0,0,canvas.width,canvas.height);
  ctx.strokeStyle="#ddc599";
  ctx.lineWidth=4;
  ctx.lineCap="round";
  for (const [a,b,c,d] of world.trails) { ctx.beginPath(); ctx.moveTo(x(a),z(b)); ctx.lineTo(x(c),z(d)); ctx.stroke(); }
  ctx.font="bold 24px system-ui";
  ctx.textAlign="center";
  const name=(text: string,px: number,pz: number)=>{ ctx.fillText(text,Math.max(110,Math.min(canvas.width-110,px)),pz<40 ? pz+34 : pz-16); };
  for (const [px,pz] of world.sources) { ctx.fillStyle="#9fe8da"; ctx.beginPath(); ctx.arc(x(px),z(pz),5,0,7); ctx.fill(); }
  for (const place of world.places) {
    const met=known(place.id);
    ctx.fillStyle=met ? "#ffd58c" : "#8fa79c";
    ctx.beginPath(); ctx.arc(x(place.at.x),z(place.at.z),8,0,7); ctx.fill();
    name(met ? place.name : "?",x(place.at.x),z(place.at.z));
  }
  // A ledge has a rope on it: a line down, and a loop at the end.
  ctx.lineWidth=4;
  ctx.strokeStyle=ctx.fillStyle="#e2c792";
  for (const ledge of world.ledges.filter(one=>known(one.id))) {
    const px=x(ledge.shelf.x), pz=z(ledge.shelf.z);
    ctx.beginPath(); ctx.moveTo(px-9,pz-10); ctx.lineTo(px+4,pz-10); ctx.lineTo(px+4,pz+2); ctx.arc(px+4,pz+7,5,-Math.PI/2,Math.PI*1.4); ctx.stroke();
    name(ledge.name,px,pz-2);
  }
  ctx.lineWidth=5;
  for (const ring of world.rings) {
    const [px,pz]=ring, home=ring===homeRing(world);
    ctx.strokeStyle=home ? "#ffb656" : "#cfb4ff";
    // Round ends would close the gaps again.
    ctx.lineCap="butt";
    ctx.setLineDash(home ? [] : [10,8.85]);
    ctx.beginPath(); ctx.arc(x(px),z(pz),12,0,2*Math.PI); ctx.stroke();
  }
  ctx.setLineDash([]);
  ctx.fillStyle="#ffb656";
  name("Camp",x(world.camp.x),z(world.camp.z)+54);
  if (you.there?.fallen) { ctx.fillStyle="#ff9f82"; ctx.beginPath(); ctx.arc(x(you.there.fallen.x),z(you.there.fallen.z),9,0,7); ctx.fill(); name("What you dropped",x(you.there.fallen.x),z(you.there.fallen.z)); }
  if (goal) drawGoal(ctx,goal,x,z,scale);
  mark(ctx,x(you.x),z(you.z));
}
