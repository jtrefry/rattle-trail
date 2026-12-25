// Copyright 2026 James Trefry
// SPDX-License-Identifier: MIT

import type { Ids } from "./page.ts";

/** An element of the page by its id. A wrong id is a type error. */
export const $ = <K extends keyof Ids>(id: K) => document.getElementById(id) as Ids[K];

/** A new element with a class, text, and children. */
export function make<T extends keyof HTMLElementTagNameMap>(tag: T,name="",text="",...children: Node[]): HTMLElementTagNameMap[T] {
  const node=document.createElement(tag);
  if (name) node.className=name;
  if (text!=="") node.textContent=text;
  node.append(...children);
  return node;
}

/** A button that does one thing. `pressed` is for one that stays down. */
export function button(label: string,action: () => unknown,disabled=false,pressed?: boolean) {
  const node=make("button","",label);
  node.type="button";
  node.disabled=disabled;
  if (pressed!=null) node.setAttribute("aria-pressed",String(pressed));
  node.onclick=action;
  return node;
}

/** Change the text of an element only when it differs, so that nothing is read aloud twice. */
export const setText=(node: HTMLElement,text: string)=>{ if (node.textContent!==text) node.textContent=text; };
