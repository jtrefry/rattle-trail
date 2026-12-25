// Copyright 2026 James Trefry
// SPDX-License-Identifier: MIT

// The page may start only its own workers, and the browser holds it to that:
// the policy in `pages.rt` allows no other name, and this one no other file.
const ANIMALS="/animal-worker.js";
/** The page's own script. Its name is another one after each change. */
const own=()=>document.querySelector<HTMLScriptElement>("script[src]")!.src;

// Not `window`: a worker may start another, and a test has neither.
const policy=globalThis.trustedTypes?.createPolicy("rattle-animal",{createScriptURL(url) {
  if (url===ANIMALS || url===own()) return url;
  throw new Error("not one of our workers: "+url);
}});
const start=(url: string)=>new Worker(policy ? policy.createScriptURL(url) : url);

/** One that builds animals. */
export const animalWorker=()=>start(ANIMALS);
/** One that draws for the journal: see `start.ts`. */
export const journalWorker=()=>start(own());
