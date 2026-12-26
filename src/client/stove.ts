// Copyright 2026 James Trefry
// SPDX-License-Identifier: MIT

// A hot stove in a cabin: which medicine, what goes in, and what came out.
// The rules are in `server/src/game/stove.rt`.
import type { ToTrail, You } from "./api.ts";
import { drawing } from "./book/drawings.ts";
import { $, make, setText } from "./dom.ts";
import { icon } from "./icons.ts";

/** The common finds in one medicine. */
const NEEDED=2;
/** What a stove makes, and for whom. The second three are for beyond the rings. */
const MEDICINES=[
  ["antivenom","For a snakebite, here and anywhere."],
  ["salve","For a burn, and for eyes that saw too much sun."],
  ["wrap","For a deep chill."],
  ["breath","For a cough from bad air."],
] as const;

type Going=NonNullable<NonNullable<You["legend"]>["stove"]>;
/** The names of what goes in next, as the server chose them. */
export function stoveNote(next: Going) {
  const [one,other]=next;
  if (!one) return "Two common finds make one medicine, and you have none now. They lie along every trail, above a glowing ring.";
  if (!other) return "Two common finds make one medicine, and you have one: "+one.name.toLowerCase()+". One more will do.";
  return "Two common finds make one medicine. Next in: "+(one.id===other.id ? one.name+", twice." : one.name+" and "+other.name.toLowerCase()+".");
}

/**
 * `item` is what the journal calls it. On a server without far worlds there is
 * only the first. `opened` hears that somebody has found the stove.
 */
export function setupStove(send: (message: ToTrail) => void,item: (id: string) => { name: string } | undefined,opened: () => void) {
  const sheet=$("stove");
  $("cook").onclick=open;

  function open() {
    if ($("bag").open) $("bag").close();
    setText($("stove-says"),"");
    sheet.showModal();
    sheet.scrollTop=0;
    opened();
  }

  function draw(next: Going,pack: string[]) {
    const names=MEDICINES.map(([id])=>item(id)?.name ?? (id==="antivenom" ? "Antivenom" : "")), key=JSON.stringify([next,pack,names]);
    if (sheet.dataset.key===key) return;
    sheet.dataset.key=key;
    const ready=next.length>=NEEDED;
    $("stove-in").replaceChildren(...Array.from({length:NEEDED},(_,i)=>make("li",next[i] ? "" : "open","",...(next[i] ? [drawing("find-"+next[i]!.id,72,72)] : []))));
    setText($("stove-note"),stoveNote(next));
    for (const [i,[id,use]] of MEDICINES.entries()) {
      const have=pack.filter(one=>one===id).length;
      let button=$("stove-shelf").querySelector<HTMLButtonElement>(`[data-ware="${id}"]`);
      if (!button) {
        button=make("button","","",icon(id),make("strong"),make("em","",use),make("small"));
        button.type="button";
        button.dataset.ware=id;
        button.onclick=()=>send({type:"brew",what:id});
        $("stove-shelf").append(make("li","","",button));
      }
      button.parentElement!.hidden=!names[i];
      setText(button.querySelector("strong")!,names[i]!);
      setText(button.querySelector("small")!,have ? have+" in your pack" : "");
      // It can still be pressed, and the answer says what is missing.
      button.setAttribute("aria-disabled",String(!ready));
    }
  }

  return {
    open,
    /** Follow a new view. Whoever walks away from the stove leaves it alone. */
    watch(you: You) {
      const next=you.finished || you.cellar ? null : you.legend?.stove;
      $("cook").hidden=!next;
      if (next) draw(next,you.legend?.pack ?? []);
      else if (sheet.open) sheet.close();
    },
  };
}
