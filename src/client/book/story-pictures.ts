// SPDX-License-Identifier: MIT

// The picture that a story opens with. It grows: every piece that somebody has
// found is drawn into it, in its own place, and until then there is only a ring
// in pencil, which says that something belongs there and not what.
// tools/drawings/pieces.ts makes the drawings.
import type { Piece } from "../api.ts";
import { drawing } from "./drawings.ts";

const SVG="http://www.w3.org/2000/svg", WIDE=480, HIGH=420;
/** The left edge, the top, and how wide it is. Then how high, if it is not like the others. */
type Spot=readonly [x: number, y: number, wide: number, high?: number];
interface Picture {
  /** Where each piece goes, by its id, in the order in which they are told. */
  spots: Record<string, Spot>;
  /** What is on the page before, and round, all of them. `got` says for each piece whether it is known. */
  ground(got: boolean[]): SVGElement[];
}

function shape(name: string,of: Record<string, string | number>,...inside: SVGElement[]) {
  const one=document.createElementNS(SVG,name);
  for (const [key,value] of Object.entries(of)) one.setAttribute(key,String(value));
  one.append(...inside);
  return one;
}
const line=(d: string,kind="")=>shape("path",{d,class:kind});
/** What a wide, wet brush leaves in five strokes, from the first of these to the second. */
const wash=(color: string,ends: readonly (readonly [number, number])[])=>ends.map(([from,to],i)=>shape("path",{d:`M${from} ${32+34*i}C${from+(to-from)*.3} ${26+34*i} ${to-(to-from)*.3} ${40+34*i} ${to} ${33+34*i}`,stroke:color,class:"wash"}));

const PICTURES: Record<string, Picture>={
  // The Mitten Problem. All of it hangs on one thread, and that is red as far as somebody has followed it.
  valley:{
    spots:{notice:[-8,0,150],drawer:[146,2,146],thread:[312,24,166],nest:[300,166,178],knitter:[136,158,166],gift:[4,252,136],ending:[166,300,172]},
    ground:got=>[
      "M99 96C112 118 122 60 138 84C148 100 152 112 166 104","M276 92C296 66 300 132 322 122C330 118 334 124 338 130","M430 128C462 138 470 158 452 172C444 180 434 180 428 190",
      "M306 246C296 232 300 214 288 226C278 238 282 262 270 262","M148 226C126 214 134 252 114 246C98 242 92 250 88 262","M116 366C132 392 142 344 156 372C164 388 172 372 182 370",
    ].map((d,i)=>line(d,got[i] && got[i+1] ? "yarn" : "pencil")),
  },
  // The Bet. One side has the light, and the other has the dark. The sun stands between them, and does not take sides, until it does.
  vesper:{
    spots:{seats:[0,236,164],tied:[348,38,124],scoreboard:[6,34,146],sleepers:[150,282,176],deckchair:[322,232,154],sunrise:[120,204,240,90]},
    ground(got) {
      const up=got.length>0 && got.every(Boolean), y=up ? 118 : 196;
      return [...wash("#f0a94a",[[34,150],[24,196],[30,176],[22,190],[28,168]]),...wash("#46527c",[[318,452],[292,458],[306,450],[288,460],[312,454]]),
        line("M0 199C40 194 78 201 120 197C150 194 170 198 192 196M288 196C318 199 352 193 392 198C424 201 452 195 480 197"),
        line(up ? `M196 ${y}c1-26 20-44 45-43 25 1 43 20 42 44-1 25-20 43-44 42-25-1-44-19-43-43Z` : `M194 ${y}c2-25 21-42 46-41 25 1 44 17 46 41`,"sun"),
        ...(up ? [line("M240 58V34M282 76L298 58M198 76L182 58M302 118H326M178 118H154M284 158L298 172M197 158L183 172","sun"),line("M192 196C220 199 262 193 288 196")] : []),
        // Stars, on the side that has gone to bed.
        line("M330 22v10M325 27h10M402 12v8M398 16h8M462 40v10M457 45h10M340 150v8M336 154h8M470 164v8M466 168h8","star"),
      ];
    },
  },
};

/** The picture of a story as far as these pieces go. Null if it has none of its own yet. */
export function storyPicture(id: string,pieces: Piece[]): SVGElement | null {
  const picture=PICTURES[id];
  if (!picture) return null;
  const spots=Object.entries(picture.spots), got=spots.map(([name])=>pieces.some(piece=>piece.id===name));
  const svg=shape("svg",{viewBox:`0 0 ${WIDE} ${HIGH}`,class:"growing","aria-hidden":"true"},...picture.ground(got));
  spots.forEach(([name,[x,y,wide,high=wide*7/8]],i)=>{
    if (got[i]) svg.append(shape("image",{href:`/drawings/story-${id}-${name}.webp`,x,y,width:wide,height:high}));
    else svg.append(shape("ellipse",{cx:x+wide/2,cy:y+high/2,rx:11,ry:10,class:"gap"}));
  });
  return svg;
}

/** Beside its name there is room for one thing only: the last piece of it that somebody has found, and that is not too flat to be seen so small. */
export function storyStamp(id: string,pieces: Piece[]): Node | null {
  const spots=Object.entries(PICTURES[id]?.spots ?? {}), last=spots.filter(([name,spot])=>!spot[3] && pieces.some(piece=>piece.id===name)).pop()?.[0];
  return last ? drawing(`story-${id}-${last}`,120,105) : null;
}
