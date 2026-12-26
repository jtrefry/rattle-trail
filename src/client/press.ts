// Copyright 2026 James Trefry
// SPDX-License-Identifier: MIT

// Which button F presses, when there are several. Only that one shows the
// letter, so nobody presses F for one thing and gets another.
const shown=(what: string)=>document.querySelector<HTMLElement>(what);

/** Somebody who is short of air comes before everything. Next is a creature
 *  that passes, because it does not wait, and during a walk with it this button
 *  is gone. Then what there is to do right here, then a friend's air, and last
 *  what only lies here: a tank or a jar is still there in a minute. */
export const onF=()=>shown("#acts .urgent") ?? shown("#acts .passes") ?? shown("#fish:not([hidden]), #chance:not([hidden])") ?? shown("#acts .shares")
  ?? shown("#actions button:not([hidden]), #acts button, #doors .along");

/** Put the letter on that button, and take it off the others. */
export function showF() {
  const one=onF();
  for (const letter of document.querySelectorAll<HTMLElement>("#actions kbd, #acts kbd, #doors .along kbd")) letter.hidden=letter.parentElement!==one;
}
