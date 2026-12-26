// Copyright 2026 James Trefry
// SPDX-License-Identifier: MIT

// What each sun, planet and moon looks like: its seas and ice, its clouds, and
// whatever grows there, true to its page. `brush.ts` paints them. To change one,
// change its line in `LANDS`. A body with no line is plain rock in its two colors.
import type { Body } from "../api.ts";

/** What a planet is made of. Colors are what a brush would mix for it. */
export interface Land {
  /** `rock` has craters, `cloud` hides everything, `giant` is all bands, `alive` has seas and weather, and a `sun` has its own light. */
  kind: typeof KINDS[number];
  /** The low ground, or the first band, and the high ground, or the second one. */
  low: string;
  high: string;
  sea?: string;
  ice?: string;
  /** How much of it is under the sea, how far down the ice comes, and how much of it is behind clouds: each from 0 to 1. */
  wet?: number;
  cold?: number;
  clouds?: number;
  /** Holes, and long cracks. */
  craters?: number;
  cracks?: number;
  /** How large its lands are. */
  size?: number;
  /** Bands of a giant from pole to pole, which `clouds` makes uneven, and a storm in one of them. */
  bands?: number;
  storm?: string;
  rings?: string;
  /** How far it leans over, and how far north its standing stones are, in degrees. */
  leans?: number;
  north?: number;
  /** One of its own ways to be, that no other has. */
  own?: typeof OWN[number];
}
export const KINDS=["rock","cloud","giant","alive","sun"] as const;
/** Earth has its real lands. Vesper is what its sun makes of each side. Thaw is as its year is. Umbra glows in the dark. Plume is all woods, and Yon all canyons. */
export const OWN=["earth","vesper","thaw","umbra","plume","yon"] as const;

const LANDS: Partial<Record<string, Land>>={
  // Round the Sun.
  mercury:{kind:"rock",low:"#8d8073",high:"#cbbca6",craters:1},
  venus:{kind:"cloud",low:"#d8b36a",high:"#f6e8bf"},
  valley:{kind:"alive",own:"earth",low:"#5f8f4a",high:"#c2a468",sea:"#4f8fb5",ice:"#f4f7f5",north:35,cold:.1,clouds:.36},
  moon:{kind:"rock",low:"#8f8c86",high:"#dedad0",craters:.9,size:1.2},
  mars:{kind:"rock",low:"#9a4a32",high:"#dc8b5c",ice:"#f6efe6",cold:.13,craters:.4,cracks:.25},
  jupiter:{kind:"giant",low:"#b9794f",high:"#f0dcb8",bands:9,clouds:.8,storm:"#b5452f"},
  saturn:{kind:"giant",low:"#cda765",high:"#f2e2b6",bands:11,clouds:.5,rings:"#c9ad78",leans:27},
  // Round Old Red.
  cinder:{kind:"rock",low:"#4a241c",high:"#c56a3e",cracks:.9,craters:.3},
  vesper:{kind:"alive",own:"vesper",low:"#3d3a44",high:"#d98b4c",sea:"#3f6f8f",ice:"#e4eef4",wet:.4,clouds:.2},
  hark:{kind:"rock",low:"#8fb6cd",high:"#eef6f8",cracks:1,size:.8},
  porter:{kind:"giant",low:"#7d6496",high:"#dccbe2",bands:8,clouds:.7},
  // Round Goldie.
  skillet:{kind:"rock",low:"#7a4a2c",high:"#d59a62",craters:.45,cracks:.5},
  plume:{kind:"alive",own:"plume",low:"#2f6b3f",high:"#8fbb55",sea:"#4f8a80",wet:.3,clouds:.62},
  pip:{kind:"rock",low:"#8d836a",high:"#e2d9c0",craters:.8},
  husk:{kind:"rock",low:"#7d3f2c",high:"#c98260",craters:.5,cracks:.45,size:.8},
  humbug:{kind:"giant",low:"#8a4a34",high:"#fbeed2",bands:11},
  // Round Coin.
  thaw:{kind:"alive",own:"thaw",low:"#6fa35a",high:"#e39ab0",sea:"#4a93b8",ice:"#f3f8fa",wet:.42,clouds:.25},
  elbow:{kind:"giant",low:"#6c86a3",high:"#d3e0ea",bands:6,clouds:.6},
  cuff:{kind:"rock",low:"#8c877b",high:"#e4dfd2",craters:.7},
  // Round Early.
  stripe:{kind:"giant",low:"#a35f45",high:"#f0cfa2",bands:10,clouds:.6,storm:"#7a3a34"},
  umbra:{kind:"alive",own:"umbra",low:"#4c4a72",high:"#a9a3cc",sea:"#3a5f78",wet:.22,clouds:.2},
  slow:{kind:"rock",low:"#8f8776",high:"#ddd5c2",craters:.9},
  even:{kind:"rock",low:"#9a6f58",high:"#e6c9b0",cracks:.8},
  quick:{kind:"rock",low:"#6f8872",high:"#d9e6d2",craters:.4,cracks:.4},
  drizzle:{kind:"cloud",low:"#8f8570",high:"#ded2bc"},
  // Round Milk and Marmalade.
  hither:{kind:"alive",low:"#4a7f74",high:"#8fa9a0",sea:"#3f7fae",ice:"#eef4f6",wet:.62,cold:.08,clouds:.55,size:1.1},
  yon:{kind:"alive",own:"yon",low:"#c98f3c",high:"#f0d188",sea:"#4f8fa0",wet:.13,clouds:.1},
  witness:{kind:"giant",low:"#5f7699",high:"#cad6e6",bands:6,clouds:.9},
};
/** Suns are painted in the colors that the server gives, and so is whoever has no line above. */
export const landOf=({id,shape,light,dark}: Body): Land=>LANDS[id] ?? (shape==="sun" ? {kind:"sun",low:dark,high:light} : {kind:shape==="giant" ? "giant" : "rock",low:dark,high:light,craters:.5,bands:6});

/** Earth, by hand: where each land lies, how far it reaches, and how it is turned. In degrees. */
export const CONTINENTS: [east: number, north: number, wide: number, high: number, turned: number][]=[
  // North America, down to where it is thin.
  [-100,48,25,14,-8],[-92,37,20,8,-6],[-112,62,25,9,0],[-150,65,13,6,0],[-72,54,11,9,0],[-80,70,14,5,0],[-81,28,3,5,10],[-103,24,7,8,-30],[-91,16,8,3,-28],[-83,10,4,2,-30],[-41,72,12,10,0],
  // South America.
  [-62,-5,17,11,0],[-52,-11,14,10,0],[-64,-23,9,14,-10],[-69,-42,4,12,-6],
  // Africa.
  [2,20,18,13,0],[20,18,17,14,0],[24,-4,14,14,0],[24,-20,10,14,8],[44,8,7,4,20],[47,-20,2.5,6,15],
  // Europe and Asia.
  [10,49,13,6,15],[28,54,18,9,0],[17,64,6,8,30],[62,58,34,13,0],[102,60,36,13,0],[95,43,34,13,0],[45,24,11,10,-25],[52,34,12,6,-15],[78,24,10,7,0],[78,14,5,8,0],[108,30,13,10,0],[102,16,6,8,0],[138,37,3,8,35],[165,66,14,5,0],
  // And the rest.
  [102,0,4,7,-40],[114,1,6,5,10],[141,-5,8,3,-15],[134,-25,18,10,0],[173,-41,3,7,35],[-3,54,3,5,0],
];
/** Home is where the stones are, a long way west. */
export const HOME=-112;

/** How far past its rim there may be something to see, such as rings. */
export const reachOf=(body: Body)=>landOf(body).rings ? 2.2 : 1.06;

/** How a body hangs on the sheet. */
export interface Seen {
  /** Its radius on the paper, in dots. */
  radius: number;
  /** How the map is held, and how far the ground of this one has turned, as a share of a turn. */
  yaw: number;
  tilt: number;
  turned: number;
  /** The way to each sun that shines on it, on the map, and the color of its light. In the shadow of a neighbor there is none. */
  suns: { x: number; z: number; light: string }[];
  /** For a world with one great summer: how much of it there is, from 0 to 1. */
  warm: number;
}
