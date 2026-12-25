// Copyright 2026 James Trefry
// SPDX-License-Identifier: MIT

// The boards for the longest time out on each far world, in the journal.
import type { LongestBoard } from "./api.ts";
import { clock } from "./gauge.ts";

function make(tag: string,name: string,text: string,...children: Node[]) {
  const node=document.createElement(tag);
  node.className=name;
  node.textContent=text;
  node.append(...children);
  return node;
}

/** One board for each world that this player has seen. */
export const longestBoards=(boards: LongestBoard[]): HTMLElement[]=>[
  make("p","","Air that you find out there counts. An extra tank, or air from somebody else, does not. Neither does standing still."),
  ...boards.map(({name,yours,rows})=>make("section","board longest","",
    make("header","","",make("h4","",name),make("span","",yours ? "Your longest: "+clock(yours) : "You are not on it yet")),
    rows.length ? make("ol","","",...rows.map(row=>make("li",row.self ? "self" : "","",make("span","",row.name+(row.self ? " (you)" : "")),make("b","",clock(row.seconds)))))
      : make("p","","Nobody has stayed out a whole minute. It is a short walk to first place."))),
];
