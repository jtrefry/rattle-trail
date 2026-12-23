// Copyright 2026 James Trefry
// SPDX-License-Identifier: MIT
// Tunnel plans are shared by collision, the renderer, and the survey map.
// Each open cell is seven meters across. Ore sits on north-facing dead ends.
import type { Point } from "./layout.ts";

/** One open square of a mine's plan. */
export interface Cell extends Point {
  /** Column and row in the plan. Rows above the entrance hall are negative. */
  i: number;
  j: number;
  symbol: string;
  /** What the place is called, when it has a name. */
  name: string;
  /** The symbol of the chamber this cell is part of. */
  chamber?: string;
  cave: boolean;
  /** The cell's middle, after the caves are bent. */
  point: Point;
  high?: boolean;
  bridge?: boolean;
  stairs?: boolean;
  /** The axis across a tight passage. */
  narrow?: "x" | "z";
}

export interface Vein extends Point {
  id: string;
  name: string;
}

export interface Stalagmite extends Point {
  radius: number;
  height: number;
}

export interface Mine extends Point {
  name: string;
  /** Where the plan's first column is, far to the west of the trail. */
  origin: number;
  /** The plan, one string for each row. Also holds rows with negative numbers. */
  rows: Rows;
  cells: Cell[];
  veins: Vein[];
  exit: Cell;
  stalagmites: Stalagmite[];
}

type Rows = Record<number, string>;
type Names = Record<string, string>;

export const CELL = 7;
export const MINE_HITS = 4;

// Below the railhead, two reversible bends turn the survey grid into eroded
// passages. Keep the faces of the ore seams and the rail junctions fixed.
const first = CELL/2;
export const RAIL_END = 8.5*CELL;
const ramp = 14;
function lateral(mine: Mine,z: number) {
  if (z <= first || z >= RAIL_END) return 0;
  const k = Math.min(1,(z-first)/ramp,(RAIL_END-z)/ramp);
  return k*k*(3-2*k)*(4.6*Math.sin(z/6.7+mine.origin)+1.25*Math.cos(z/2.9));
}
function longitudinal(x: number) {
  return 4.3*Math.sin(x/8.6)+1.6*Math.cos(x/3.9);
}
export function cavePoint(mine: Mine,x: number,z: number): Point {
  if (z <= first || z >= RAIL_END) return {x,z};
  x += lateral(mine,z);
  z += longitudinal(x)*Math.min(1,(z-first)/ramp,(RAIL_END-z)/ramp);
  return {x,z};
}
export function surveyPoint(mine: Mine,x: number,z: number): Point {
  if (z <= first || z >= RAIL_END) return {x,z};
  const shift = longitudinal(x);
  if (z < first+ramp+shift) z = first+(z-first)/(1+shift/ramp);
  else if (z > RAIL_END-ramp+shift) z = RAIL_END-(RAIL_END-z)/(1-shift/ramp);
  else z -= shift;
  return {x:x-lateral(mine,z),z};
}

// The same profile drives the steps, actors and camera. The bridge dips
// between its abutments and meets both stone landings at the same height.
export const SPAN = 5*CELL;
export function deckHeight(offset: number) {
  return 5.6-1.35*(1-(2*offset/SPAN)**2);
}
export function mineFloor(mine: Mine,x: number,z: number) {
  if (z>=-1.5*CELL) return 0;
  if (Math.abs(z+6*CELL)<=CELL/2 && Math.abs(x-mine.exit.x)<SPAN/2)
    return deckHeight(x-mine.exit.x);
  const rise=(start: number)=>Math.min(5.6,Math.max(0,(-z-start*CELL)*.4));
  return rise(1.5)+rise(7.5);
}

// Negative survey rows preserve the original seams and fissure coordinates.
// B runs between open banks. S is a stair flight, not a separate level load.
function highCountry(rows: Rows,west: boolean) {
  const upper=west ? [
    "   .     .       .",
    "   S     S       S",
    "   S     S       S",
    "  ........F.    ...",
    "  .....       .....",
    "  ...A..BBBBB..D...",
    "    ..         ..",
    "     S         S",
    "     S         S",
    "    .... ... ....",
    "       ...K..."
  ] : [
    "      .        .",
    "      S        S",
    "      S        S",
    "   .......     ...",
    "   ..  .      ...",
    "   ..A..BBBBB..D...",
    "   ..           ..",
    "   S             S",
    "   S             S",
    "  ...    ...    ...",
    "  ...    .K.    ...",
    "    ............."
  ];
  for (const [i,ch] of [...rows[0]].entries()) {
    if (!/\d/.test(ch)) continue;
    const side=i<10 ? i+1 : i-1;
    rows[0]=rows[0].slice(0,side)+"."+rows[0].slice(side+1);
  }
  for (const [i,row] of upper.entries()) rows[-i-1]=row!;
}

function survey(name: string, x: number, z: number, origin: number, rows: Rows, names: Names): Mine {
  const cells: Cell[] = [];
  const veins: Vein[] = [];
  // The exit and the stalagmites are filled in below.
  const mine = { name, x, z, origin, rows, cells, veins } as Mine;
  const west=origin===-500;
  highCountry(rows,west);
  Object.assign(names,west ? {A:"West trestle",D:"Bell tower",F:"Blind drift",K:"Survey camp"}
    : {A:"Calcite falls",D:"Opal shelf",K:"Star grotto"});
  Object.keys(rows).forEach(key => {
    const j=Number(key);
    [...(rows as Record<string, string>)[key]!].forEach((symbol,i) => {
      if (symbol === " ") return;
      const cell = { i,j,x:origin+i*CELL,z:j*CELL,symbol,name:names[symbol] } as Cell;
      cells.push(cell);
      if (symbol === "E") mine.exit = cell;
      if (/\d/.test(symbol)) {
        veins.push({ id:"gem-"+symbol, x:cell.x, z:cell.z-CELL/2+0.68, name:cell.name });
      }
    });
  });
  const chambers = cells.filter(c => "PCWHL".includes(c.symbol));
  for (const cell of cells) {
    const center = chambers.find(c => Math.max(Math.abs(cell.i-c.i), Math.abs(cell.j-c.j)) <= 1);
    if (center) cell.chamber = center.symbol;
    cell.cave = cell.z < RAIL_END;
    cell.point = cavePoint(mine,cell.x,cell.z);
    if (cell.j<0) {
      cell.high=true;
      if (cell.symbol==="B") cell.bridge=true;
      if (cell.symbol==="S") cell.stairs=true;
      continue;
    }
    if (cell.symbol !== "." || center) continue;
    const open = (dx: number,dz: number) => tunnelOpen(mine,cell.i+dx,cell.j+dz);
    if ((cell.i + cell.j) % 4 === 1 || (cell.cave && (cell.i*3+cell.j*7)%5 === 0)) {
      if (open(0,1) && open(0,-1) && !open(1,0) && !open(-1,0)) cell.narrow = "x";
      if (open(1,0) && open(-1,0) && !open(0,1) && !open(0,-1)) cell.narrow = "z";
    }
  }
  // Islands at four-way joins leave the marked paths, stair landings and
  // bridge deck open. Paired formations give a choice of two loops or a cut
  // through the middle. Use world-space circles even in the warped caves.
  const zones=west ? [
    [6,4,1.52,4.6],[6,5,1.32,3.4], // flooded stope
    [9,5,1.47,4.2],[15,4,1.7,5.4], // lift and crystal vault
    [3,-5,1.69,4.8],[4,-6,1.45,3.9], // west approach to the span
    [16,-6,1.8,5.6], // east return past the bell
  ] : [
    [1,5,1.48,4.1],[2,4,1.6,5.3], // quartz cathedral
    [15,5,1.46,4.2],[16,4,1.36,3.5], // blue spring
    [3,-5,1.58,4.5],[15,-5,1.8,5.5], // stair approaches
    [3,-11,1.55,4.3],[16,-11,1.68,5.1], // high loop
  ];
  mine.stalagmites=zones.map(([i,j,radius,height])=>({
    ...cavePoint(mine,origin+(i+.5)*CELL,(j+.5)*CELL),radius,height
  }));
  return mine;
}

export const MINES = [
  survey("Old mine",64,62,-500,[
    "  2       1       3  ",
    "  .       .       .  ",
    "  ....... . .......  ",
    "  .   . . . .   . .  ",
    "  .  ... ...   ... . ",
    "  ...P....L.....C... ",
    "     ... ...   ... . ",
    "      .   .     .  . ",
    "  ......... .......  ",
    "  .   .   . .   .    ",
    " ...  .   . .  ...   ",
    " .H.............W.   ",
    " ...      .    ...   ",
    "  .       .     .    ",
    "  ................   ",
    "          .          ",
    "          E          ",
  ],{ E:"Shaft entrance",1:"Turquoise",2:"Amethyst",3:"Amber",P:"Flooded stope",L:"Ore lift",C:"Crystal vault",H:"Haulage yard",W:"Winch room" }),
  survey("Juniper mine",-50,60,-750,[
    "     5          6   ",
    "     .          .   ",
    "  ......... .....   ",
    "  .  .    . .   .   ",
    " ... .    . .  ...  ",
    " .C...    ......P.  ",
    " ... .    .    ...  ",
    "  .  .    .     .   ",
    "  .  .........  .   ",
    "  .       .  .  .   ",
    "  .   4   . ... .   ",
    "  .   .   ...H...   ",
    " .... ... . ... .   ",
    " .W....L...  .  .   ",
    " .... ... .  ....   ",
    "          .         ",
    "          E         ",
  ],{ E:"Shaft entrance",4:"Malachite",5:"Sapphire",6:"Rose quartz",C:"Quartz cathedral",P:"Blue spring",H:"Abandoned depot",W:"Steam works",L:"Pump house" }),
];

export const VEINS = MINES.flatMap(mine => mine.veins);
export function mineAt(x: number) {
  return MINES.find(mine => x >= mine.origin-CELL && x < mine.origin+22*CELL);
}
export function entranceAt(x: number,z: number) {
  return MINES.find(mine => Math.abs(x-mine.x)<2 && z>=mine.z && z<=mine.z+4.5);
}
export function nearExit(mine: Mine | undefined,x: number,z: number) {
  return mine && Math.hypot(x-mine.exit.x,z-mine.exit.z) < 3.3;
}
export function veinAt(x: number,z: number) {
  return VEINS.find(v => Math.abs(x-v.x) <= 1.2 && z>=v.z && z<=v.z+2.15);
}
export function tunnelOpen(mine: Mine,i: number,j: number) {
  return Boolean(mine.rows[j]?.[i]?.trim());
}
export function mineBlocked(mine: Mine,x: number,z: number,radius: number): boolean {
  for(const p of mine.stalagmites) {
    if ((x-p.x)**2+(z-p.z)**2 < (radius+p.radius)**2) return true;
  }
  ({x,z} = surveyPoint(mine,x,z));
  for (const dx of [-radius,radius]) {
    for (const dz of [-radius,radius]) {
      if (!tunnelOpen(mine,Math.round((x+dx-mine.origin)/CELL),Math.round((z+dz)/CELL))) return true;
    }
  }
  const i=Math.round((x-mine.origin)/CELL);
  const j=Math.round(z/CELL);
  // Keep players inside handrails, including on the approach to an edge.
  for (const dx of [-radius,radius]) {
    const symbol=mine.rows[j]?.[Math.round((x+dx-mine.origin)/CELL)];
    if (symbol==="B" && Math.abs(z+6*CELL)>1.43-radius) return true;
  }
  if (mine.rows[j]?.[i]==="S" && Math.abs(x-mine.origin-i*CELL)>1.85-radius) return true;
  for (const cell of mine.cells) {
    const dx = Math.abs(cell.x-x);
    const dz = Math.abs(cell.z-z);
    if (cell.symbol === "H" && Math.abs(dx-3)<0.9+radius && Math.abs(z-cell.z-3)<1.32+radius) return true;
    if ("WL".includes(cell.symbol) && Math.abs(dx-3)<1.52+radius && Math.abs(z-cell.z+2.8)<0.4+radius) return true;
    if (!cell.narrow || Math.max(dx,dz) > CELL/2) continue;
    const across = cell.narrow === "x" ? dx : dz;
    const along = cell.narrow === "x" ? dz : dx;
    if (across > 1.8 + 1.55*(along/(CELL/2))**2 - radius) return true;
  }
  return mine.veins.some(v => z < v.z + 1.06 && z > v.z - 0.8 && Math.abs(x-v.x)<1.5);
}
