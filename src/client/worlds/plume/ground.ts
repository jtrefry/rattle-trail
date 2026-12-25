// Copyright 2026 James Trefry
// SPDX-License-Identifier: MIT

// The shape of Plume: great roots above a floor of fog in the west, and the
// roof of the forest in the east. The server's world is flat, so this is only
// for show, but the fog stops on this ground just where the server says.
import * as THREE from "three";
import { hills, noise, rise, speck, toLine } from "../painter.ts";

/** The server's middle of Plume, and where its places are. */
export const X=9000;
export const SNOW={x:X-400,z:-12}, HOLLOW={x:X-176,z:48}, SHELF={x:X+164,z:-40}, FALL={x:X+300,z:48}, TOP={x:X+420,z:0}, VINES={x:X+114,z:-108}, UPDRAFT={x:X+352,z:-10}, TOWER={x:X+356,z:-20};
/** East of here nobody walks on the floor. The leaves hold them up. */
export const ROOF=X+232;

/** The great roots, the same as `ROOTS` in the server's file. */
const ROOTS: [number, number, number, number][]=([
  [-350,-6,-270,8], [-270,8,-170,28], [-170,28,-90,12], [-90,12,0,0], [0,0,90,-18], [90,-18,170,-26],
  [170,-26,280,20], [280,20,360,10], [360,10,420,0], [90,-18,112,-98], [280,20,236,100],
] as const).map(([a,b,c,d])=>[X+a,b,X+c,d]);

/** How far a point is from the nearest high ground, in meters. */
export function stray(x: number,z: number) {
  let away=Math.hypot(x-HOLLOW.x,z-HOLLOW.z);
  for (const root of ROOTS) away=Math.min(away,toLine(x,z,root));
  return away;
}

/** How high a root stands over the floor, this far from its middle. It never
 * climbs again on the way out, so one height of fog means one distance. */
export const ridge=(away: number)=>3.7*(1-rise(1.5,30,away));

/** The floor under the roots. It climbs all the way from the snow to a hill of leaves at Topmost. */
export function floor(x: number,z: number) {
  const east=x-X, calm=rise(6,22,Math.hypot(east,z))*rise(14,34,Math.hypot(x-TOP.x,z));
  return 7*rise(0,230,east)+6*rise(250,350,east)+11*(1-rise(26,92,Math.hypot(x-TOP.x,z)))-5*rise(0,380,-east)+.8*calm*hills(east/24,z/24);
}

/** The top of the fog, when it is clear for `dry` meters around a root. */
export const fogTop=(x: number,z: number,dry: number)=>floor(x,z)+ridge(dry);

export function height(x: number,z: number) {
  const roof=rise(ROOF-10,ROOF+8,x);
  return floor(x,z)+4*roof+ridge(stray(x,z))*(1-.55*roof);
}

const HUMUS=new THREE.Color(0x4a3a28), MOSS=new THREE.Color(0x5a6b34), BARK=new THREE.Color(0x8a6a48), PALE=new THREE.Color(0xd9d2bd), LEAF=new THREE.Color(0x2f6a30), YOUNG=new THREE.Color(0x6f9c40), OLD=new THREE.Color(0x1f5a3c), BRIGHT=new THREE.Color(0x93ad3a);

export function soil(x: number,z: number,color: THREE.Color) {
  const away=stray(x,z), patch=noise(x/9,z/9), grain=1+.3*hills(x/3,z/3);
  color.copy(HUMUS).lerp(MOSS,rise(-.1,.7,patch));
  // What falls from above lies everywhere, and deepest in the Snowfields.
  color.lerp(PALE,Math.max(.85*(1-rise(40,96,Math.hypot(x-SNOW.x,z-SNOW.z)+14*patch)),.5*rise(.35,.75,noise(x/5+40,z/5))));
  color.multiplyScalar(furrow(x+350-X,z+6));
  // Bark runs along a root in long ridges.
  color.lerp(BARK,(1-rise(4,10,away+2*patch))*(.85+.15*noise(away*2.4,(x+z)/11)));
  const roof=rise(ROOF-6,ROOF+4,x+4*patch);
  if (roof) color.lerp(canopy(x,z),roof*(.35+.65*rise(1,6,away)));
  color.multiplyScalar(grain);
}
/**
 * One tree next to the other, as far as anybody can see. From among the leaves
 * it is only green. From above, every tree is as wide as the next, and every
 * other row is of another kind. The server plants on the same lines.
 */
const APART=19;
function canopy(x: number,z: number) {
  // Nobody's leaves end in a straight line.
  const u=(x-X-254)/APART+.1*noise(x/2.3,z/2.3), v=(z+190)/APART+.13*noise(z/2.3+9,x/2.3)+.05*noise(x/.8,z/.8), i=Math.round(u), j=Math.round(v), sway=.07*noise(x/3.1,z/3.1);
  const away=Math.hypot(u-i,v-j)+sway, kind=((j%2)+2)%2, own=speck(i+40,j+40);
  scratch.copy(LEAF).lerp(YOUNG,rise(-.6,.8,.6*noise(x/7,z/7)+.7*noise(x/1.3,z/1.3)));
  scratch.lerp(kind ? OLD : BRIGHT,.34+.16*own);
  // Light on the top of each, and shade where four of them do not quite meet.
  return scratch.multiplyScalar((1.16-.2*rise(.1,.46,away))*(1-.5*rise(.45,.56,away)));
}
/** The Snowherds sweep in straight rows, and every row begins at the end of the great root. */
function furrow(west: number,z: number) {
  const out=Math.hypot(west,z), rows=(Math.atan2(-z,-west)-.127)/.3, row=Math.round(rows);
  if (out<5 || out>86 || Math.abs(row)>2) return 1;
  const aside=Math.abs(rows-row)*.3*out;
  return aside<.45 ? .5 : aside<1 ? 1.15 : 1;
}
const scratch=new THREE.Color();
