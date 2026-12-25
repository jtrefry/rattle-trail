// Copyright 2026 James Trefry
// SPDX-License-Identifier: MIT

// The wobbly notes in the margins are rare, about one page in four, and never
// two on the same page. When several belong to one page they take turns: a new
// one comes first, and then the one that was there longest ago. So every note
// is found, one at a time, and a page is never full of jokes.

const KEPT="journal-notes";
/** How many pages without a note come before one that somebody has read already. */
export const PLAIN=3;

export interface Told {
  /** Every note that somebody has read, the one of longest ago first. */
  read: string[];
  /** How many pages without a note they have opened since. */
  plain: number;
}

/** Which of the notes on a page is there now, if any. The last of them is the newest. */
export function choose(notes: readonly string[],{read,plain}: Told): string | null {
  const fresh=notes.findLast(note=>!read.includes(note));
  return fresh ?? (plain>=PLAIN ? read.find(note=>notes.includes(note)) ?? null : null);
}

/** Remember what somebody has just read, or that there was nothing to read. */
export const after=({read,plain}: Told,note: string | null): Told =>
  note===null ? {read,plain:plain+1} : {read:[...read.filter(one=>one!==note),note],plain:0};

function before(): Told {
  try {
    const {read=[],plain=PLAIN}=JSON.parse(localStorage.getItem(KEPT) ?? "{}") as Partial<Told>;
    return {read,plain};
  } catch { return {read:[],plain:PLAIN}; }
}

/** Keeps to one note a page. */
export function oneNote() {
  let told=before(), here: {page: string; note: string | null} | null=null;
  return {
    /** Somebody turns to another page, or closes the book. */
    turn() { here=null; },
    /** Take all notes but one off a page. It stays as long as the page is open. None is there on the first visit. */
    thin(page: string,spread: HTMLElement,back: boolean) {
      const notes=[...spread.querySelectorAll<HTMLElement>(".wobble")], says=(note: HTMLElement)=>note.dataset.says ?? "";
      if (here?.page!==page) {
        here={page,note:back ? choose(notes.map(says),told) : null};
        told=after(told,here.note);
        try { localStorage.setItem(KEPT,JSON.stringify(told)); } catch { /* They take turns until the page is closed. */ }
      }
      const stays=notes.findLast(note=>says(note)===here!.note);
      for (const note of notes) if (note!==stays) note.remove();
    },
  };
}
