// Copyright 2026 James Trefry
// SPDX-License-Identifier: MIT

// How to play: the page itself, and tips that each appear once in a player's
// life. The server says when, and remembers which were read: see `tips.rt`.
import { api } from "./api.ts";
import type { ToPlayer, ToTrail } from "./api.ts";
import type { Turns } from "./calm.ts";
import { $ } from "./dom.ts";

/** Where a browser kept the tips it had shown, before the server did. */
const STORE="trail-tips";
/** What this browser still remembers by itself. That is asked once. */
function remembered(): string[] {
  try {
    const ids: unknown=JSON.parse(localStorage.getItem(STORE) ?? "[]");
    localStorage.removeItem(STORE);
    return Array.isArray(ids) ? ids.map(String) : [];
  } catch { return []; }
}

/** What to do about what is happening now. */
const SOON=["warning","hiker"];
/** A tip may be here before the view that it is about, but never by more than this. */
const SOON_MS=2000;

/** Whoever has done what a tip is about needs no more of it than they have seen. */
const DID: {[type in ToPlayer["type"]]?: string[]}={find:["hiker"],bank:["find-hiker","find-snake","find-far"]};

/** `place` is the world that the player is in, and `event` whether a great event is on there. */
export function setupGuide(turns: Turns,send: (message: ToTrail) => void,place: () => string,event: () => boolean) {
  /** Read here long ago. The server may send one of them before it has heard so. */
  let old: string[]=[];
  /** What was on the screen in this run, at least for a moment. */
  const begun=new Set<string>();
  $("tip-done").onclick=()=>turns.next();
  for (const node of document.querySelectorAll<HTMLElement>(".how-open")) node.onclick=()=>{
    if ($("menu").open) $("menu").close();
    $("how").showModal();
    $("how").scrollTop=0;
  };
  $("how-done").onclick=()=>$("how").close();
  $("tips-again").onclick=async()=>{
    $("tips-again").disabled=true;
    try {
      await api("POST /legend",{act:"tips",id:""});
      old=[];
      $("tips-again").textContent="Tips are back on";
    } catch {
      $("tips-again").disabled=false;
    }
  };

  return {
    stop:()=>turns.clear(),
    /** A run begins. */
    begin() {
      turns.clear();
      begun.clear();
      const tips=remembered();
      if (tips.length) send({type:"read",tips:old=tips});
      $("tips-again").textContent="Show the tips again";
      $("tips-again").disabled=false;
    },
    /** A tip waits for its turn, and for a calm moment. */
    hear(message: ToPlayer) {
      const did=message.type==="bank" && message.lost ? undefined : DID[message.type], done=did?.filter(id=>begun.has(id) && !old.includes(id)) ?? [];
      if (done.length) send({type:"read",tips:done});
      old.push(...done);
      if (message.type!=="tip" || old.includes(message.id)) return;
      const {id,title,text,world}=message, heard=performance.now();
      let there=false, up=false;
      turns.say({
        late:!SOON.includes(id),
        soon:SOON.includes(id),
        // Long enough to read twice.
        ms:4000+90*text.length,
        draw() {
          [$("tip-title").textContent,$("tip-text").textContent]=[title,text];
          $("tip").hidden=false;
          up=true;
          begun.add(id);
        },
        erase() {
          $("tip").hidden=true;
          up=false;
        },
        // Once they have left, or the event is over, it is not true any more.
        still() {
          const here=(!world || place()===world) && (id!=="omen" || event());
          there ||= here;
          if (!up && old.includes(id)) return false;
          return here || !there && performance.now()-heard<SOON_MS;
        },
        read() { send({type:"read",tips:[id]}); },
      });
    },
  };
}
