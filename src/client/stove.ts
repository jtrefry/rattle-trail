// Copyright 2026 James Trefry
// SPDX-License-Identifier: MIT

/** The common finds in one medicine. */
const NEEDED=2;

/** What the bag says beside a hot stove. `next` names the finds that would go in, and the server chose them. */
export function stoveNote(next: readonly string[]) {
  const rule="The stove is hot. Two common finds make one medicine", [one,other]=next;
  if (!one) return rule+", and you have none.";
  if (!other) return rule+", and you have one: "+one+".";
  return rule+". Next in: "+(one===other ? one+", twice." : one+" and "+other+".");
}

export const canBrew=(next: readonly string[])=>next.length>=NEEDED;
