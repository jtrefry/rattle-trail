// Copyright 2026 James Trefry
// SPDX-License-Identifier: MIT

// The page for readers. It is in nobody's journal until they do something that
// only the code tells of. Hello.
import type { Legend } from "../api.ts";
import { make } from "../dom.ts";
import { wobbly } from "../handwriting.ts";
import type { Leaf } from "./leaf.ts";

const REPO="https://github.com/jtrefry/rattle-trail/blob/main/";

/** Where to read on. `test/curtain.test.mjs` looks whether each is still there. */
export const WORTH_READING=[
  ["server/src/game/clock.rt","The time of day","One clock for every world, and nobody can move it."],
  ["server/src/game/worlds/vesper.rt","A whole world","Its paths, its creatures, and one sun that stays where it is."],
  ["src/client/snake-skin.ts","Every rattlesnake","They are painted with arithmetic, one at a time. This is the arithmetic."],
  ["server/README.md","A server that cannot panic","The compiler has checked, and it will not be talked out of it."],
] as const;

function link(text: string,file: string,line?: number) {
  const to=make("a","",text);
  to.href=REPO+file+(line ? "#L"+line : "");
  to.target="_blank";
  to.rel="noopener";
  return to;
}

/** The lines that gave it away, between two halves of a curtain. */
function stage({file,line,code}: Legend["curtain"]["secrets"][number]) {
  const lines=make("pre","","",...code.map((text,i)=>{
    const row=make("span","",text+"\n");
    row.dataset.line=String(line+i);
    return row;
  }));
  const folds=(side: string)=>{ const half=make("i",side); half.ariaHidden="true"; return half; };
  return make("figure","curtain","",make("figcaption","",file),lines,folds("near"),folds("far"));
}

export function curtainLeaves({secrets,more}: Legend["curtain"]): Leaf[] {
  const newest=secrets.at(-1);
  if (!newest) return [];
  return [{
    id:"curtain",
    title:"You looked behind the curtain",
    about:"For those who read",
    plate:()=>secrets.map(stage),
    words:()=>[
      wobbly("so did we. it is warm back there"),
      make("p","","Nothing in the game tells of this. It is written in the code, in plain words, where anybody may read it. You did, or you are very lucky."),
      make("ul","behind","",...secrets.map(({text,file,line})=>make("li","",text+" ",link("It begins here.",file,line)))),
      ...(more ? [make("p","","There are others. None of them is marked.")] : []),
      make("h4","","While you are back here"),
      make("ul","aside","",...WORTH_READING.map(([file,name,why])=>make("li","","",link(name,file),new Text(". "+why)))),
    ],
  }];
}
