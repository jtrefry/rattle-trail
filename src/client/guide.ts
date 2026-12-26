// Copyright 2026 James Trefry
// SPDX-License-Identifier: MIT

// How to play: the page itself, and tips that each appear once in a player's
// life. The server says when, and remembers which were read: see `tips.rt`.
import { api } from "./api.ts";
import type { ToPlayer, ToTrail, View, You } from "./api.ts";
import type { Turns } from "./calm.ts";
import { $ } from "./dom.ts";
import { soon } from "./patience.ts";
import { helps, holds, timely } from "./tips.ts";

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
const SOON=["warning","hiker","bite","bite-far"];
/** A tip may be here before the view that it is about, but never by more than this. */
const SOON_MS=2000;

/** Whoever has done what a tip is about needs no more of it than they have seen. */
const DID: {[type in ToPlayer["type"]]?: string[]}={find:["hiker"],bank:["find-hiker","find-snake","find-far"]};

/** `seen` is the last view, `points` how many craft points are left to spend, `sees` whether a place is in the picture, and `shows` hears of each tip as it comes up. */
export function setupGuide(turns: Turns,send: (message: ToTrail) => void,seen: () => { you: You; view: View } | null,points: () => number,sees: (x: number,z: number) => boolean=()=>true,shows: (id: string) => void=()=>{}) {
  /** Read here long ago. The server may send one of them before it has heard so. */
  let old: string[]=[];
  /** What was on the screen in this run, at least for a moment. */
  const begun=new Set<string>();
  /** Where and when each was heard that nobody has read yet. The server sends one again when it is true again. */
  const heard=new Map<string, { at: number; x?: number; z?: number }>();
  /** The tip that is on the screen. */
  let up="";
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
      await api("POST /legend",{act:"tips",id:""},soon());
      old=[];
      $("tips-again").textContent="Tips are back on";
    } catch {
      $("tips-again").disabled=false;
    }
  };

  return {
    stop() { turns.clear(); heard.clear(); },
    /** A run begins. */
    begin() {
      turns.clear();
      begun.clear();
      heard.clear();
      const tips=remembered();
      if (tips.length) send({type:"read",tips:old=tips});
      $("tips-again").textContent="Show the tips again";
      $("tips-again").disabled=false;
    },
    /** They have just done what this tip is about. So it has been read, also if it was still waiting for its turn. */
    done(id: string) {
      if (up===id) return turns.next();
      if (old.includes(id)) return;
      old.push(id);
      send({type:"read",tips:[id]});
    },
    /** A tip waits for its turn, and for a calm moment. */
    hear(message: ToPlayer) {
      // Whoever has something safe at home knows how, also if that tip was still waiting for its turn.
      const home=message.type==="bank" && !message.lost, did=home || message.type!=="bank" ? DID[message.type] : undefined;
      const done=did?.filter(id=>(begun.has(id) || home && heard.has(id)) && !old.includes(id)) ?? [];
      if (done.length) send({type:"read",tips:done});
      old.push(...done);
      if (message.type!=="tip" || old.includes(message.id)) return;
      const {id,title,text,world}=message, waits=heard.has(id);
      heard.set(id,{at:performance.now(),x:seen()?.you.x,z:seen()?.you.z});
      if (waits) return;
      const now=()=>{
        const {you,view}=seen()!, {at,x=you.x,z=you.z}=heard.get(id)!;
        return {you,view,sees,points:points(),waited:performance.now()-at,gone:Math.hypot(you.x-x,you.z-z)};
      };
      let there=false;
      turns.say({
        late:!SOON.includes(id),
        soon:SOON.includes(id),
        helps:helps(id),
        when:()=>!seen() || timely(id,now()),
        // Long enough to read twice.
        ms:4000+90*text.length,
        draw() {
          [$("tip-title").textContent,$("tip-text").textContent]=[title,text];
          $("tip").hidden=false;
          up=id;
          begun.add(id);
          shows(id);
        },
        erase() {
          $("tip").hidden=true;
          up="";
        },
        still() {
          if (!seen()) return true;
          const about=now(), here=(!world || (about.you.there?.id ?? "valley")===world) && holds(id,about);
          there ||= here;
          // What they have done meanwhile needs no words, unless they are reading them.
          const still=(up===id || !old.includes(id)) && (here || !there && about.waited<SOON_MS);
          if (!still) heard.delete(id);
          return still;
        },
        read() { heard.delete(id); send({type:"read",tips:[id]}); },
      });
    },
  };
}
