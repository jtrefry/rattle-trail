// Copyright 2026 James Trefry
// SPDX-License-Identifier: MIT

// Which buttons F and Z press, when there are several things at hand. Only
// those two show a letter, so nobody presses F for one thing and gets another.
import { setText } from "./dom.ts";

const HAND=["f","z"];

/** Somebody who is short of air comes before everything. Next is a creature
 *  that passes, because it does not wait, and during a walk with it this button
 *  is gone. Then what there is to do right here, then a friend's air, and last
 *  what only lies here: a tank or a jar is still there in a minute. */
const ORDER=["#acts .urgent","#acts .passes","#fish:not([hidden]), #chance:not([hidden])","#acts .shares","#actions button:not([hidden]), #acts button, #doors .along"];
const atHand=()=>[...new Set(ORDER.flatMap(what=>[...document.querySelectorAll<HTMLElement>(what)]))];

/** Do the first or the second thing at hand, if this is its key. */
export function useHand(key: string): boolean {
  const button=atHand()[HAND.indexOf(key)];
  button?.click();
  return Boolean(button);
}

/** Two buttons never share a key: each of the two says its own, and the others have none. */
export function nameHand() {
  const hand=atHand();
  for (const letter of document.querySelectorAll<HTMLElement>("#actions kbd, #acts kbd, #doors .along kbd")) {
    const key=HAND[hand.indexOf(letter.parentElement!)];
    letter.hidden=!key;
    if (key) setText(letter,key.toUpperCase());
  }
}
