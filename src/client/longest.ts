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

/** One board for each world that this player has seen and somebody has a time on. */
export function longestBoards(boards: LongestBoard[]): HTMLElement[] {
  const empty=boards.filter(board=>!board.rows.length).map(board=>board.name), last=empty.at(-1);
  const names=empty.length>1 ? empty.slice(0,-1).join(", ")+" or "+last : last;
  return [
    make("p","","Air that you find out there counts. An extra tank, or air from somebody else, does not. Neither does standing still."),
    ...boards.filter(board=>board.rows.length).map(({name,yours,rows})=>make("section","board longest","",
      make("header","","",make("h4","",name),make("span","",yours ? "Your longest: "+clock(yours) : "You are not on it yet")),
      make("ol","","",...rows.map(row=>make("li",row.self ? "self" : "","",make("span","",row.name+(row.self ? " (you)" : "")),make("b","",clock(row.seconds))))))),
    ...(names ? [make("p","","Nobody has stayed out a whole minute on "+names+". It is a short walk to first place.")] : []),
  ];
}
