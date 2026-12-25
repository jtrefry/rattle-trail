// Copyright 2026 James Trefry
// SPDX-License-Identifier: MIT

// The Long Piece, for rattles. It is slow and sad, and then it turns out to
// be the beginning of the oldest joke in music, and stops before the end of
// it. Everybody who hears that knows what is missing. The snakes have known
// for a thousand years. `ENCORE` is how it goes when somebody is there.
//
// Everything is counted in beats, 80 to the minute, as in all of the game's
// music, and notes are numbered as pianos do: 69 is the A of 440.

/** How long a beat is, in seconds. */
export const BEAT=.75;
/** A line that sings, a line that moves, the big ones at the back, and one very young snake. */
export type Part="sings" | "moves" | "big" | "pupil";
export interface Note {
  /** When it begins, and how long it lasts, in beats. */
  at: number;
  long: number;
  key: number;
  part: Part;
  /** From 0 to 1. */
  loud: number;
}

const D3=50, E3=52, F3=53, G3=55, A3=57, B3=58, C4=60, D4=62, E4=64, F4=65, G4=67, A4=69, B4=70, C5=72, D5=74, E5=76, F5=77, G5=79, A5=81;
/** Between one note and the next, silence. */
const REST=0;

/** Notes one after another: a key and how many beats, and so on. */
function line(part: Part,at: number,loud: number,...pairs: number[]): Note[] {
  const notes: Note[]=[];
  for (let i=0;i<pairs.length;i+=2) {
    const key=pairs[i]!, long=pairs[i+1]!;
    if (key!==REST) notes.push({at,long,key,part,loud});
    at+=long;
  }
  return notes;
}
/** A chord, one key after the other, up and down again, for as long as it lasts. */
const rolled=(at: number,beats: number,loud: number,...keys: number[])=>
  Array.from({length:beats*2},(_,i): Note=>({at:at+i/2,long:.5,key:keys[[0,1,2,1][i%4]!%keys.length]!,part:"moves",loud}));

/** What everybody knows. Two notes are missing. */
const joke=(part: Part,at: number,loud: number,up=0,slow=1)=>
  line(part,at,loud,F5+up,slow,C5+up,slow/2,C5+up,slow/2,D5+up,slow,C5+up,slow);

/** It begins again after this many beats, and stops after the other. As in `concert.rt`, where they are seconds. */
export const PIECE=44, STOPS=34;
/** Where the last two notes would be, if somebody played them, and where they give up. */
export const MISSING=[35,36] as const, SIGH=39.2;

const LONG_PIECE: Note[]=[
  ...line("sings",0,.8, A4,1.5,D5,.5,C5,1,A4,1, B4,1.5,A4,.5,G4,2, F4,1,A4,1,C5,1.5,B4,.5, A4,3,REST,1),
  ...line("sings",16,.95, B4,1.5,D5,.5,F5,1,D5,1, C5,1.5,B4,.5,A4,2, G4,1,B4,1,A4,1,G4,1, F4,1,E4,1),
  ...joke("sings",30,1),
  ...rolled(0,4,.36,D4,F4,A4), ...rolled(4,4,.36,D4,G4,B4), ...rolled(8,4,.38,C4,F4,A4), ...rolled(12,4,.36,C4,E4,A4),
  ...rolled(16,4,.4,D4,G4,B4), ...rolled(20,4,.4,D4,F4,A4), ...rolled(24,4,.42,D4,E4,G4), ...rolled(28,2,.4,C4,E4,G4),
  ...line("big",0,.8, D3,4, G3,4, F3,4, A3,4, G3,4, D3,4, E3,2,A3,2, C4,2,F3,2,B3,1,F3,1),
  // They count themselves in.
  ...line("moves",42,.5,A4,.5,REST,.5,A4,.5),
];

/** How it goes when somebody sits on the rock. Its steps begin at 0, 28, 36, 72, 94 and 104. As in `umbra.rt`. */
const ENCORE_FROM=8, SEATED=2, PLAYS=36, MOONS=72, WHOLE=94;
/** Each moon brightens on one of these beats, and stays. */
export const MOON_BEATS=[MOONS,MOONS+4,MOONS+8] as const;
/** The missing note. */
export const LAST_NOTE=WHOLE;

/** A bar of two steps to dance to: the big ones on the beat, and everybody else between. */
const step=(at: number,low: number,...keys: number[]): Note[]=>[0,2].flatMap(by=>[
  {at:at+by,long:.9,key:by ? low-5 : low,part:"big",loud:.8} as const,
  ...keys.map(key=>({at:at+by+1,long:.5,key,part:"moves",loud:.42}) as const),
]);
const ENCORE_PIECE: Note[]=[
  // Somebody is there. They pull themselves together, and go on from the third bar.
  ...LONG_PIECE.filter(({at})=>at>=ENCORE_FROM && at<STOPS).map(note=>({...note,at:note.at-ENCORE_FROM+SEATED})),
  // The same sad tune, and it was a dance all the time.
  ...line("sings",PLAYS,.9, A4,.75,D5,.25,C5,.5,A4,.5,F4,1,A4,.5,C5,.5, B4,.75,D5,.25,C5,.5,B4,.5,G4,2),
  ...step(PLAYS,F3,A3,C4,F4), ...step(PLAYS+4,C4,B3,E4,G4),
  ...joke("sings",PLAYS+8,1), ...step(PLAYS+8,F3,A3,C4),
  ...line("sings",PLAYS+16,.95, B4,.75,D5,.25,F5,.5,D5,.5,B4,1,D5,.5,F5,.5, A5,.75,G5,.25,F5,.5,D5,.5,C5,2),
  ...step(PLAYS+16,B3,D4,F4), ...step(PLAYS+20,F3,A3,C4,F4),
  // The big ones have been waiting to tell it too.
  ...joke("big",PLAYS+24,1,-24), ...rolled(PLAYS+30,2,.5,C5,E5,G5),
  ...line("sings",PLAYS+32,1, C5,.5,D5,.5,E5,.5,F5,.5,G5,.5,E5,.5,C5,1),
  // One moon after another, and very slowly.
  ...line("big",MOONS,.9, F3,4,A3,4,C4,2), ...rolled(MOONS,4,.3,F4,A4,C5), ...rolled(MOONS+4,4,.34,F4,A4,C5), ...rolled(MOONS+8,2,.38,F4,A4,C5),
  ...joke("sings",MOONS+10,1,0,2), ...joke("big",MOONS+10,.9,-24,2),
  {at:WHOLE-2,long:1.5,key:E5,part:"sings",loud:1}, {at:WHOLE-2,long:1.5,key:E3,part:"big",loud:.9},
  // One young snake has practiced one note.
  {at:WHOLE,long:2.5,key:F5,part:"pupil",loud:1},
  ...[F3,C4].map(key=>({at:WHOLE+1,long:8,key,part:"big",loud:1}) as const),
  ...[A4,C5,F5,A5].map((key,i)=>({at:WHOLE+1.5+i/2,long:7-i/2,key,part:"sings",loud:.8}) as const),
  ...rolled(WHOLE+1,8,.4,F4,A4,C5),
];
const byTime=(notes: Note[])=>notes.sort((a,b)=>a.at-b.at);
export const LONG=byTime(LONG_PIECE), ENCORE=byTime(ENCORE_PIECE);

export const hertz=(key: number)=>440*2**((key-69)/12);
