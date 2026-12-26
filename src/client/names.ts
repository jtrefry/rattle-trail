// Copyright 2026 James Trefry
// SPDX-License-Identifier: MIT

// Names inside a sentence, as in `server/src/game/names.rt`: on its own it is
// "The valley", and in the middle of a sentence "the valley".

/** What everybody is called who has chosen no name yet. */
const NOBODY="hiker";
/** A player. "Bandage hiker" does not say whom, so whoever has no name yet is
    called by who they are here. */
export const called=(name: string,unnamed="the hiker beside you")=>name===NOBODY ? unnamed : name;

/** One of these players: "Ann or the hiker beside you". Several without a name are said once. */
export function anyOf(names: string[]) {
  const known=names.filter(name=>name!==NOBODY), rest=names.length-known.length;
  return [...known,...(rest ? [rest>1 ? "one of the hikers beside you" : called(NOBODY)] : [])].join(" or ");
}

export const within=(name: string)=>name.replace(/^The /,"the ");
/** Where somebody is: "in the valley", "on Vesper". */
export const inOrOn=(name: string)=>(name.startsWith("The ") ? "in " : "on ")+within(name);
