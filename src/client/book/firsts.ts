// Copyright 2026 James Trefry
// SPDX-License-Identifier: MIT

// First to find it: the player who was the first of all to understand a
// creature. They are asked once whether everybody may read their username,
// and they can change their mind on the same page.
import type { First } from "../api.ts";
import { button, make } from "../dom.ts";

/** Tells the server: `sign` puts the name there, and `decline` takes it off. */
type Answer = (act: "sign" | "decline", id: string) => unknown;

/** The question, for whoever has not answered it yet. */
export const question = ({id,creature}: First,answer: Answer) => make("section","first asked","",
  make("p","",`Nobody had ever understood the ${creature} before you. May their page say so, with your username, for everybody to read?`),
  button("Yes, put it there",()=>answer("sign",id)),
  button("No, thank you",()=>answer("decline",id)));

/** One line on a creature's page: who was first, as far as they agreed to say. */
export function firstToFind(first: First,answer: Answer) {
  const {id,name}=first, line=(text: string,...more: Node[])=>make("section","first","",make("p","",text),...more);
  if (!first.mine) return line(first.answer==="yes" ? `First to understand them: ${name}.` :
    first.answer==="no" ? "Somebody understood them first, and would rather not say who." : "Somebody understood them first. They are still thinking about whether to say so.");
  if (first.answer==="asked") return question(first,answer);
  return first.answer==="yes" ? line(`First to understand them: ${name}. That is you.`,button("Take my name off",()=>answer("decline",id))) :
    line("You were the first to understand them. Only you can see this line.",button("Put my name there",()=>answer("sign",id)));
}
