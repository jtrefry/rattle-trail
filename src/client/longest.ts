// Copyright 2026 James Trefry
// SPDX-License-Identifier: MIT

// The boards for the longest time out on each far world, in the journal.
import type { LongestBoard } from "./api.ts";
import { clock } from "./gauge.ts";
import { within } from "./names.ts";

function make(tag: string,name: string,text: string,...children: Node[]) {
  const node=document.createElement(tag);
  node.className=name;
  node.textContent=text;
  node.append(...children);
  return node;
}

/** What counts. It says so before anybody is out there, and the clock beside the map says the same. */
export function longestRules(boards: LongestBoard[]): HTMLElement[] {
  const clear=boards.filter(board=>board.clear).map(board=>board.name);
  return [
    make("p","line","How long can you stay out on your two tanks, and still come home?"),
    make("p","","The watch starts when you leave the free air of a camp or a ring, and stops when you are back in it. Then go home through the ring, or nobody writes it down. Less than 40 meters out is still the doorstep."),
    make("p","","Air that you find out there is fair. A third tank is not, and nor is air from somebody else."),
    make("p","","The watch runs while you get somewhere: out to new ground, or home by the way you came. Look at anything you like on the way. After a whole minute without a step to either, the watch stops until you walk on. Walking up and down is only standing still, with extra steps."),
    ...clear.map(name=>make("p","",`On ${name} the watch runs only in the fog. Clear air is free, so it waits while you are up there, and goes on when you come down.`)),
  ];
}

/** One board for each world that this player has seen and somebody has a time on. */
export function longestBoards(boards: LongestBoard[]): HTMLElement[] {
  const empty=boards.filter(board=>!board.rows.length).map(board=>within(board.name)), last=empty.at(-1);
  const names=empty.length>1 ? empty.slice(0,-1).join(", ")+" or "+last : last;
  return [
    ...boards.filter(board=>board.rows.length).map(({name,yours,rows})=>make("section","board longest","",
      make("header","","",make("h4","",name),make("span","",yours ? "Your longest: "+clock(yours) : "You are not on it yet")),
      make("ol","","",...rows.map(row=>make("li",row.self ? "self" : "","",make("span","",row.name+(row.self ? " (you)" : "")),make("b","",clock(row.seconds))))))),
    ...(names ? [make("p","","Nobody has stayed out a whole minute on "+names+". It is a short walk to first place.")] : []),
  ];
}
