// Copyright 2026 James Trefry
// SPDX-License-Identifier: MIT

// The Outfitter's counter, by the ring. The last kit for a world is packed
// again before anybody asks, a first trip comes packed, and the last hikers'
// kits lie beside it, with how they got on. The rules are in
// `server/src/game/outfitter.rt`.
import { STALL } from "../layout.ts";
import type { Hiked, Outfit, Packable, ToTrail, You } from "./api.ts";
import { $ } from "./dom.ts";
import { icon } from "./icons.ts";
import { ago } from "./lasting.ts";

const make=<K extends keyof HTMLElementTagNameMap>(tag: K,name="",text="",...inside: Node[])=>{ const node=document.createElement(tag); node.className=name; node.textContent=text; node.append(...inside); return node; };
/** A case holds three medicines, and a slot three finds. */
const THREE=3;

/** For somebody who has no way to go yet, and for everybody else. */
const HOW_TO=[
  "The ring opens for a tonic. There is a pot on the stove in either cabin, and your journal says what goes in",
  "One stone for each world, and one tonic for each stone. Bring me a tonic, and you are as good as packed",
  "A first trip comes packed. Nobody has ever packed right for a first trip",
];
const SMALL_TALK=[
  "Have I been there? I have a counter",
  "The board is what the last ones took. The little house means that they came home",
  "I serve everybody. Some of them have no pockets",
  "Air is the only thing here that nobody has ever brought back",
  "If it is hot, take the canteen. If it is cold, take the coat. If it is quiet, take a friend",
];
let talked=0, wished=false;
/** What it says after whoever has talked to it and walks away. It is only ever said once. */
export function farewell() {
  if (!talked || wished) return "";
  wished=true;
  return "\u201cHave a nice session,\u201d says the Outfitter. Then: \u201cSeason. Have a nice season.\u201d";
}
/** What the Outfitter has to say, to whoever stands at the counter. */
export function smallTalk(you: You) {
  const lines=you.ring?.some(door=>door.kit) ? SMALL_TALK : HOW_TO;
  return "\u201c"+lines[talked++%lines.length]+"\u201d";
}
/** Anywhere along the counter, from one end to the other. */
export const atCounter=(you: You)=>{
  const dx=you.x-STALL.x, dz=you.z-STALL.z, [east,south]=STALL.ahead, front=dx*east+dz*south, side=dx*south-dz*east;
  return you.role==="hiker" && !you.there && !you.cellar && front>0 && front<2.2 && Math.abs(side)<2;
};

export function setupOutfitter(send: (message: ToTrail) => void) {
  const sheet=$("outfitter");
  let shown: Outfit | null=null;
  /** What somebody has just asked for, and what of that had no room. */
  let asked="", refused="";
  const count=(pack: string[] | undefined,id: string)=>pack?.filter(one=>one===id).length ?? 0;
  /** Whoever is tied on to this player, and whoever was when the counter was last looked at. */
  let guest="", missed="", rests=0;
  /** What was packed when somebody closed the window without going, so that it is still packed when they come back. */
  let left: { to: string; pack: string[] } | null=null, going=false;

  const named=(id: string)=>shown?.shelf.items.find(one=>one.id===id)?.name ?? (id==="tank" ? "Extra tank" : id);
  /** Ask for another kit. The counter answers with what fits. */
  const ask=(pack: string[])=>{ if (shown) send({type:"outfit",to:shown.to,pack}); };
  function add(id: string) { if (shown) ask([...shown.pack,asked=id]); }
  function remove(id: string) {
    if (!shown) return;
    const pack=[...shown.pack], at=pack.lastIndexOf(id);
    if (at<0) return;
    pack.splice(at,1);
    // An empty case would only be carried about.
    const doses=pack.filter(one=>shown!.shelf.items.find(item=>item.id===one)?.kind==="medicine").length;
    if (id!=="case") while (pack.filter(one=>one==="case").length>Math.ceil(doses/THREE)) pack.splice(pack.lastIndexOf("case"),1);
    ask(pack);
  }

  /** Every slot of the pack, and what is in it. */
  function slots({pack,charms,shelf}: Outfit) {
    const kind=(id: string)=>shelf.items.find(one=>one.id===id)?.kind, doses=pack.filter(id=>kind(id)==="medicine");
    const boxes: HTMLElement[]=[make("li","fixed","",icon("tank"),make("span","","Tank")),make("li","fixed","",icon("tank"),make("span","","Tank"))];
    for (const id of charms) boxes.push(make("li","fixed","",icon(id),make("span","",named(id))));
    for (const id of pack) {
      if (id==="case") {
        const inside=doses.splice(0,THREE);
        const many=inside.length>1;
        boxes.push(make("li",many ? "many" : "","",...(many ? [make("div","","",...inside.map(one=>icon(one,named(one))))] : [icon("case")]),make("span","",many ? inside.length+" medicines" : inside[0] ? named(inside[0]) : "Empty case")));
      } else if (kind(id)!=="medicine") boxes.push(make("li","","",icon(id),make("span","",named(id))));
    }
    while (boxes.length<shelf.slots) boxes.push(make("li","open","",icon("finds"),make("span","","3 finds")));
    return boxes;
  }

  /** Something on the shelf. One tap packs it, and one tap takes it out. */
  function ware(one: Packable) {
    const row=make("li",one.id===refused ? "full" : one.packed ? "packed" : ""), more=one.have>one.packed, several=Boolean(one.packed) && more && (one.kind==="medicine" || ["tank","jar"].includes(one.id));
    // Said here, where the finger is: the top of the counter may be out of sight.
    const full=one.id===refused;
    const none=!one.packed && !more, button=make("button","","",icon(one.id),make("strong","",one.name),make("em","",full ? "Take something out first." : one.text+(none && one.kind==="medicine" ? " It is brewed at a cabin stove." : "")));
    button.type="button";
    button.dataset.ware=one.id;
    button.setAttribute("aria-pressed",String(one.packed>0));
    button.disabled=none;
    button.onclick=()=>one.packed ? remove(one.id) : add(one.id);
    const note=full ? "No room" : one.packed ? (several ? String(one.packed) : one.packed>1 ? one.packed+" packed" : "Packed") : more ? (one.kind==="medicine" ? one.have+" at camp" : "") : "None at camp";
    button.append(make("small","",note));
    row.append(button);
    if (several) {
      const plus=make("button","plus","+");
      plus.type="button";
      plus.dataset.ware=one.id+"+";
      plus.setAttribute("aria-label","Pack one more: "+one.name);
      plus.onclick=()=>add(one.id);
      row.append(plus);
    }
    return row;
  }

  /** How somebody got on, and with what. */
  function trip({pack,how,says,home,minutesAgo,yours}: Hiked) {
    const kit=make("div","kit-row","",...(pack.length ? pack.map(id=>icon(id,named(id))) : [make("span","","Nothing at all")]));
    const card=make("li",home ? "home" : "lost","",make("small","",ago(minutesAgo*60_000)+(yours ? " · That was you" : "")),kit,make("p","",how),make("q","",says));
    if (shown && !shown.first && pack.length) {
      const same=make("button","","Pack the same");
      same.type="button";
      same.onclick=()=>ask(pack);
      card.append(same);
    }
    return card;
  }

  /** Who goes along. A guide whose guest has gone is asked before they leave alone. */
  function drawRope() {
    if (!shown) return;
    const lost=!guest && Boolean(missed);
    $("outfitter-rope").hidden=!guest && !lost;
    $("outfitter-rope").textContent=guest ? guest.charAt(0).toUpperCase()+guest.slice(1)+" is on the rope, and goes with you. I pack for guests myself." : lost ? "There is nobody on the rope any more. Close this to wait for your guest." : "";
    $("outfitter-rope").classList.toggle("over",lost);
    $("outfitter-go").textContent=lost ? "Go alone to "+shown.name : "Step through to "+shown.name+(guest ? " with "+guest : "");
    // A finger on its way to one question does not answer another.
    $("outfitter-go").disabled=shown.finds>shown.room || performance.now()<rests;
  }

  function draw(data: Outfit) {
    refused=asked && count(data.pack,asked)<=count(shown?.pack,asked) ? asked : "";
    asked="";
    shown=data;
    $("outfitter-title").textContent="Packing for "+data.name;
    $("outfitter-says").textContent="\u201c"+data.says+"\u201d";
    $("outfitter-note").textContent=data.first ? "A first trip comes packed. "+(data.picked ? "What you chose in the journal is in it too." : "From the next one on, you choose.") : data.picked ? "This is what you packed in the journal." : data.again ? "This is what you took last time." : "";
    $("outfitter-short").hidden=!data.short.length;
    $("outfitter-short").textContent=data.short.length ? "There is no more of this at camp: "+data.short.join(", ")+". Two common finds make one, at a cabin stove." : "";
    $("outfitter-slots").replaceChildren(...slots(data));
    const over=data.finds>data.room;
    $("outfitter-room").textContent=data.used+" of "+data.shelf.slots+" slots. Room for "+data.room+" finds"+(data.finds ? ", and you have "+data.finds+" already" : "")+(over ? ". Take something out, or bank them at a cabin first" : "")+".";
    $("outfitter-room").classList.toggle("over",over);
    const focus=(document.activeElement as HTMLElement | null)?.dataset.ware || refused;
    // A case comes with the medicines in it, and goes with them.
    $("outfitter-shelf").hidden=data.first;
    sheet.classList.toggle("first",data.first);
    $("outfitter-shelf").replaceChildren(...data.shelf.items.filter(one=>(one.kind==="gear" || one.kind==="medicine") && one.id!=="case").map(ware));
    // The one that was just pressed is a new button now.
    const again=focus && ($("outfitter-shelf").querySelector<HTMLElement>(`[data-ware="${focus}"]`) ?? $("outfitter-shelf").querySelector<HTMLElement>(`[data-ware="${focus.replace("+","")}"]`));
    if (again) again.focus({preventScroll:true});
    $("outfitter-last").hidden=data.first || !data.took.length || JSON.stringify([...data.took].sort())===JSON.stringify([...data.pack].sort());
    drawRope();
    $("outfitter-others").replaceChildren(...data.others.map(trip));
    $("outfitter-nobody").hidden=data.others.length>0;
  }

  $("outfitter-go").onclick=()=>{
    if (!shown) return;
    going=true;
    send({type:"setOut",to:shown.to,pack:shown.pack,alone:!guest && Boolean(missed)});
    sheet.close();
  };
  $("outfitter-last").onclick=()=>{ if (shown) ask(shown.took); };
  sheet.addEventListener("close",()=>{
    // A page can hear this twice for one window.
    if (shown) left=!shown.first && !going ? {to:shown.to,pack:shown.pack} : null;
    going=false; shown=null; missed="";
  });

  return {
    /** Go to the counter, to pack for a world. */
    visit(to: string) {
      send({type:"outfit",to,...(left?.to===to ? {pack:left.pack} : {})});
    },
    /** They have packed something else since, in the journal. */
    forget() { left=null; },
    /** The counter answers. */
    hear(data: Outfit) {
      if (!sheet.open) {
        draw(data);
        sheet.showModal();
        sheet.scrollTop=0;
        $("outfitter-go").focus();
      } else if (!shown || shown.to===data.to) draw(data);
    },
    /** Somebody is on the rope, by this name, or nobody is. */
    rope(name: string) {
      if (name===guest) return;
      if (sheet.open && !name) { missed=guest; rests=performance.now()+900; setTimeout(drawRope,1000); }
      guest=name;
      drawRope();
    },
    /** The ring is out of reach, or the player is through it. */
    leave() { if (sheet.open) sheet.close(); },
  };
}
