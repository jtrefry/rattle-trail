// SPDX-License-Identifier: MIT

// Which buttons F and Z press, when there are several things at hand. Only
// those two show a letter, so nobody presses F for one thing and gets another.
import { setText } from "./dom.ts";

const HAND=["f","z"];

/** What does not wait: somebody who is short of air, and next a creature that
 *  passes. During a walk with it this button is gone. */
const NOW=["#acts .urgent","#acts .passes"];
/** Then what there is to do right here. Air for a friend who has enough comes
 *  last: they are beside a player for hours, and the next jar is not. */
const ORDER=[...NOW,"#fish:not([hidden]), #chance:not([hidden])","#actions button:not([hidden]), #acts button:not(.shares), #doors .along","#acts .shares"];
const shown=(order: string[])=>[...new Set(order.flatMap(what=>[...document.querySelectorAll<HTMLElement>(what)]))];

/** What a button does. The same button can stand for another thing in a moment. */
const does=(button: HTMLElement)=>button.dataset.what ?? button.id+" "+(button.firstElementChild?.textContent || button.textContent);
const waits=(button: HTMLElement)=>button.matches(".shares:not(.urgent)");

/** What F and Z did when somebody last looked. */
let held: (string | undefined)[]=[];

/** The buttons for F and Z. A key goes on doing what it did for as long as that
 *  is there, whoever comes near, and Z moves up when F has nothing to do. */
function atHand() {
  const all=shown(ORDER), kept=held.map(what=>all.find(one=>does(one)===what && !waits(one))).filter(one=>one!==undefined);
  const [now]=shown(NOW), hand=[...kept,...all.filter(one=>!kept.includes(one))].slice(0,HAND.length);
  if (now && !hand.includes(now)) hand[HAND.length-1]=now;
  held=hand.map(does);
  return hand;
}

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
