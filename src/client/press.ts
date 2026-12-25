// Copyright 2026 James Trefry
// SPDX-License-Identifier: MIT

// Which button F presses, when there are several. Only that one shows the
// letter, so nobody presses F for one thing and gets another.
const shown=(what: string)=>document.querySelector<HTMLElement>(what);

/** Somebody who is short of air comes before everything. What is happening
 *  right now is next, and then a friend's air before anything that only lies
 *  here: a tank or a jar can wait. */
export const onF=()=>shown("#acts .urgent") ?? shown("#fish:not([hidden]), #chance:not([hidden])") ?? shown("#acts .shares")
  ?? shown("#actions button:not([hidden]), #acts button, #doors .along");

/** Put the letter on that button, and take it off the others. */
export function showF() {
  const one=onF();
  for (const letter of document.querySelectorAll<HTMLElement>("#actions kbd, #acts kbd, #doors .along kbd")) letter.hidden=letter.parentElement!==one;
}
