// Copyright 2026 James Trefry
// SPDX-License-Identifier: MIT

// The words of a story. They are about what somebody is looking at, so they
// are told there and then, and not a minute later beside another stone. In
// danger only those come that they asked for. A long one comes in parts, so
// that it covers little. The journal has all of it.
import type { Message } from "./calm.ts";
import { $, make } from "./dom.ts";
import { wobbly } from "./handwriting.ts";

/** The words in parts of at most this many letters. A part ends with a sentence if it can, or else at a comma. */
export function parts(text: string,most=120): string[] {
  const all: string[]=[];
  let rest=text.trim();
  while (rest.length>most) {
    const start=rest.slice(0,most+1);
    const ends=[/^.*[.!?]["\u201d]?(?=\s)/s,/^.*[,;:](?=\s)/s,/^.*(?=\s)/s].map(end=>start.match(end)?.[0].length ?? 0);
    const at=ends.find(length=>length>most/3) ?? most;
    all.push(rest.slice(0,at));
    rest=rest.slice(at).trim();
  }
  return [...all,rest];
}

/** Which of the parts to read when this share of the time is over. A short one still takes a moment to find. */
export function partAt(all: string[],share: number): number {
  const takes=all.map(part=>part.length+30), sum=takes.reduce((a,b)=>a+b,0);
  let over=0;
  const at=takes.findIndex(one=>(over+=one)/sum>share);
  return at<0 ? all.length-1 : at;
}

/** Whoever has gone this far from where they read it has something else before their eyes, in meters. */
const GONE=6;

export function story(title: string,text: string,wobble: string,where: () => { x: number; z: number } | null,asked=false): Message {
  const said=parts(text), all=wobble ? [...said,wobble] : said;
  let nodes: HTMLElement[]=[], read: { x: number; z: number } | null=null;
  return {
    now:true,
    helps:asked,
    // Long enough for a slow reader, because a part does not come back.
    ms:Math.max(3600,1600+70*(title.length+text.length+wobble.length)+400*(all.length-1)),
    draw() {
      read=where();
      nodes=[...said.map(part=>make("span","",part)),...(wobble ? [wobbly(wobble)] : [])];
      nodes.forEach(node=>node.classList.add("part"));
      $("moment").className="tale";
      $("moment").replaceChildren(make("small","",title),...nodes);
      $("moment").hidden=false;
    },
    erase() { $("moment").hidden=true; },
    go(share) {
      const at=partAt(all,share);
      nodes.forEach((node,i)=>node.classList.toggle("now",i===at));
    },
    still() {
      const here=where();
      return !read || !here || Math.hypot(here.x-read.x,here.z-read.z)<GONE;
    },
  };
}
