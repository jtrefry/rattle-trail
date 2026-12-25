// Copyright 2026 James Trefry
// SPDX-License-Identifier: MIT

// Names inside a sentence, as in `server/src/game/names.rt`: on its own it is
// "The valley", and in the middle of a sentence "the valley".

export const within=(name: string)=>name.replace(/^The /,"the ");
/** Where somebody is: "in the valley", "on Vesper". */
export const inOrOn=(name: string)=>(name.startsWith("The ") ? "in " : "on ")+within(name);
