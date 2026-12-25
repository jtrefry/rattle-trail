// Copyright 2026 James Trefry
// SPDX-License-Identifier: MIT

// Keys, for whoever has them. A phone has none, so nothing there names one,
// and what a key does has a button of its own.
import type { ToTrail, You } from "./api.ts";
import { $, make, setText } from "./dom.ts";

const fingers=matchMedia("(pointer:coarse)");

/** A line of words: one for hands on a keyboard, and one for a finger. */
export const hands=(keys: string,finger: string)=>fingers.matches ? finger : keys;

/** The words of a button, and its key. The style leaves every key out on a phone. */
export function keyed(button: HTMLElement,words: string,key: string) {
  if (button.textContent!==words+" "+key) button.replaceChildren(words+" ",make("kbd","",key));
}

/** How long a tap can take to become a click. */
const TAP_MS=700;

/** Do it as the finger lands. A click would not come at all while the other
    thumb is walking. Whoever has no finger on it, such as a screen reader,
    still clicks. */
function press(button: HTMLElement,action: () => void) {
  let at=-Infinity;
  button.onpointerdown=event=>{ at=event.timeStamp; action(); };
  button.onclick=event=>{ if (event.timeStamp-at>TAP_MS) action(); };
}

/** The two buttons for the legs of a hiker. */
export function setupMoves(send: (message: ToTrail) => void) {
  // One button is enough for up: at the foot of the cliff a jump becomes a climb.
  press($("jump"),()=>{ send({type:"climb"}); send({type:"jump"}); });
  press($("crouch"),()=>send({type:"crouch"}));
  return (you: You)=>{
    // In the air, on a branch, and with a line in the water the legs have nothing to do.
    $("moves").hidden=you.role!=="hiker" || Boolean(you.cellar || you.finished || you.flight || you.line) || you.climbed!=null;
    setText($("crouch"),you.stance==="crouch" ? "Stand" : "Crouch");
  };
}
