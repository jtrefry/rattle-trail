// SPDX-License-Identifier: MIT

// The buttons beside a ring: where it leads, how many people are there, and
// tying on to a guide. The first nine stones have the keys 1 to 9.
import type { ToTrail, You } from "./api.ts";
import { $ } from "./dom.ts";
import { anyOf, called, within } from "./names.ts";

interface Tools {
  send(message: ToTrail): void;
  /** Ask for a world before anybody is in it. */
  expect(world: string): void;
  /** Pack for a world that has no air, before going there. */
  pack(world: string): void;
  /** Open the star map at a world, for somebody who may go there. Returns whether there is a map of it. */
  look(world: string): Promise<boolean>;
}

const people=(many: number)=>many ? many+(many===1 ? " person " : " people ") : "nobody ";

export function setupDoors({send,expect,pack,look}: Tools) {
  let now: You | null=null;
  /** The way through to a world, if it is open from here, and what its button says. */
  function way(to: string) {
    const door=now?.role==="hiker" ? now.ring?.find(one=>one.to===to && one.open && !one.alone) : undefined;
    return door ? {words:(door.kit ? "Pack for " : "Step through to ")+within(door.name),go() { expect(to); if (door.kit) pack(to); else send({type:"ring",to}); }} : null;
  }

  function button(words: string,note: string,key: string,name: string,act: () => void) {
    const node=document.createElement("button");
    node.type="button";
    node.className=name;
    node.onclick=act;
    node.append(Object.assign(document.createElement("span"),{textContent:words}));
    if (note) node.append(Object.assign(document.createElement("small"),{textContent:note}));
    if (key) node.append(Object.assign(document.createElement("kbd"),{textContent:key}));
    return node;
  }
  const say=(text: string)=>Object.assign(document.createElement("p"),{textContent:text});
  const untie=()=>button("Untie","","","untie",()=>send({type:"tie",whom:""}));

  function stones(all: NonNullable<You["ring"]>,friend: string) {
    const doors=all.filter(door=>!door.alone), alone=all.find(door=>door.alone);
    // With many ways to go, the words that they share stand above them once.
    const many=doors.length>3;
    const row=doors.map(({to,name,open,here,kit},i)=>{
      const home=to==="valley", way=many ? name : home ? "Go home to the valley" : (kit ? "Pack for " : "Step through to ")+within(name);
      const stone=button(open ? way : "A cold stone",people(here)+(open ? "there now" : "on the other side"),i<9 ? String(i+1) : "","stone"+(open ? " open" : ""),
        // Every open stone shows the map first, on the first visit and on the tenth. Home needs no map, and
        // somebody in trouble has no time for one. A cold stone says what it wants.
        async ()=>{ if (home || !open || !await look(to)) { expect(to); if (kit) pack(to); else send({type:"ring",to}); } });
      stone.classList.toggle("lively",here>0);
      // Whoever is about to go there needs it drawn.
      stone.onpointerenter=stone.onfocus=()=>{ if (open) expect(to); };
      return stone;
    });
    const above=friend ? "Step through with "+friend+" to" : many ? "Step through to" : "";
    return [...(above ? [say(above)] : []),...row,...(alone ? [say(alone.name+" takes one at a time. Untie to go there")] : [])];
  }

  /** Tying on to a guide, or being one, and the stones. */
  function choices({company,offers,ring}: You) {
    // A ring to a world that is not ready has no stones to press.
    if (ring && !ring.length && !company?.tied) return [say("The ring is cold. What is on the other side is not ready yet")];
    const doors=ring ?? [], first=(name: string)=>called(name,"The hiker beside you");
    if (company?.tied) return company.part==="guide" ? [say(first(company.name)+" picks the stone, and you both go. The Outfitter packs for you"),untie()] :
      [...stones(doors,called(company.name)),untie()];
    const guides=(offers ?? []).filter(one=>one.part==="guide"), guests=(offers ?? []).filter(one=>one.part==="guest");
    return [
      ...guides.filter(one=>!one.taken).map(({id,name},i)=>button("Go along with "+called(name),first(name)+" has been to the end, and can take you through",i ? "" : "F","along",()=>send({type:"tie",whom:id}))),
      ...guides.filter(one=>one.taken).map(({name})=>say(first(name)+" is a guide, and has somebody on the rope already. One at a time")),
      ...(guests.length ? [say("If "+anyOf(guests.map(one=>one.name))+" ties on to you, you are the guide")] : []),
      ...stones(doors,""),
    ];
  }

  /** Draw what this player can do at the ring. */
  function draw(you: You) {
    now=you;
    const box=$("doors"), ring=you.role==="hiker" ? you.ring : undefined, doors=ring ?? [], key=JSON.stringify([ring,you.offers,you.company?.at ? null : you.company]);
    box.hidden=!ring;
    if (box.dataset.key===key) return;
    box.dataset.key=key;
    const focus=[...box.querySelectorAll("button")].indexOf(document.activeElement as HTMLButtonElement);
    box.classList.toggle("many",doors.length>3);
    box.replaceChildren(...choices(you));
    // The number of people changes under somebody's finger, or their tab key.
    if (focus>=0) box.querySelectorAll("button")[focus]?.focus();
  }
  return {draw,way};
}
