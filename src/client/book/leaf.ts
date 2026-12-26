// SPDX-License-Identifier: MIT

// How a page of the journal is described. `docs/architecture/journal.md` shows
// how to add one.

/** The sections of the journal, in their order in the book. */
export const SECTIONS = [
  { id:"today", name:"Today", short:"Today", line:"" },
  { id:"stars", name:"Star map", short:"Stars", line:"Every sun you know of, and what goes round it.", far:true },
  { id:"worlds", name:"Worlds", short:"Worlds", line:"Where the rings go, and what to bring.", far:true },
  { id:"snakes", name:"Rattlesnakes", short:"Snakes", line:"They have read this section. They have notes." },
  { id:"life", name:"Living things", short:"Life", line:"Everybody else who lives here, and who depends on whom.", far:true },
  { id:"stories", name:"Stories", short:"Stories", line:"The pieces so far, with gaps where the others go.", far:true },
  { id:"vials", name:"Vials", short:"Vials", line:"What to brew, and what has to go in.", far:true },
  { id:"finds", name:"Treasures", short:"Finds", line:"What you have carried home, and who came with it." },
  { id:"camp", name:"Camp", short:"Camp", line:"Your pack, your requests, and how you are doing." },
] as const;

export type SectionId = typeof SECTIONS[number]["id"];

let rings = false;
/** Whether the server lets anybody through the rings. */
export const openRings = (open: boolean) => { rings = open; };
/** The sections in this book. While the rings are shut, nothing in it says that there are any. */
export const sections = () => SECTIONS.filter(section => rings || !("far" in section));

/**
 * One opening of the book. On a wide screen the title and the plate lie on the
 * left, and the words on the right. On a phone they are one page, in that order.
 */
export interface Leaf {
  /** Links, the bookmark, and the notes use it, so it stays the same forever. */
  id: string;
  /** Leaves that somebody may ask for before they are here. This one opens in their place. */
  instead?: string[];
  title: string;
  /** A few words under its name in the contents of its section. */
  about?: string;
  /** Leaves of one group stand under its name in the contents. */
  group?: string;
  /** Not met yet. It is an empty outline, and says no more than that. */
  blank?: boolean;
  /** The small picture beside its name in the contents. */
  stamp?(): Node;
  /** The left side, under the title: mostly one large drawing. Without it, the words have both sides. */
  plate?(): Node[];
  /** The right side. `noted` is true when somebody comes back, for notes of its own among the words. */
  words(noted: boolean): Node[];
  /** Notes in the margin, by somebody else. They appear when you come back. */
  note?: string | string[];
  /** Called when the leaf lies open. What it returns is called when it is turned. */
  opened?(): () => void;
}

/** What is on a contents page besides the contents. */
export interface Cover {
  /** What its left page shows in place of the sign on its tab: something that this player has, or knows. */
  picture?: () => Node | undefined;
  /** The whole left page. */
  plate?: Node[];
  note?: string[];
  /** How far a player has come with this section, in a few words. */
  tally?: string;
  /** As for a leaf. */
  opened?(): () => void;
}

export interface Book {
  /** Put leaves in a section, after those that are there. It is asked again each time, so leaves are never stale. `cover` is for the contents page. */
  add(section: SectionId, leaves: () => Leaf[], cover?: () => Cover): void;
  /** Open the book, at a section or at one leaf. Without either, where it was left. */
  open(section?: SectionId, leaf?: string): void;
  close(): void;
  readonly isOpen: boolean;
  /** Draw what lies open again, after news. */
  refresh(): void;
  /** One line above the page, such as why something could not be bought. */
  say(text: string): void;
  /** Something out there that cannot wait until they have read on. Without words, it is over. */
  alarm(text: string): void;
}
