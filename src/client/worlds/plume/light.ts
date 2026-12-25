// Copyright 2026 James Trefry
// SPDX-License-Identifier: MIT

// Brown and green under the forest, thick and yellow in the fog, and a clear
// sky at the top. The way up is the way into the light.
import * as THREE from "three";
import { rise } from "../painter.ts";
import type { Light, Now } from "../painter.ts";
import { ROOF, TOWER, fogTop, height } from "./ground.ts";

/** How high the sun is, from -1 to 1, and how much day there is, from 0 to 1. */
export const sunHigh=({there}: Pick<Now,"there">)=>Math.sin(2*Math.PI*there.phase);
export const daylight=(now: Pick<Now,"there">)=>rise(-.3,.25,sunHigh(now));
/** How far somebody has come out of the forest, from 0 to 1. */
export const outside=({focus}: Pick<Now,"focus">)=>rise(ROOF+40,ROOF+165,focus.x);
/** How deep in the fog they are, from 0 to 1. Whoever flies over it sees a long way. */
const sunk=({there,focus}: Now)=>rise(0,1.5,fogTop(focus.x,focus.z,there.dials[0] ?? 22)-focus.y+1.3)*(1-rise(ROOF-8,ROOF,focus.x));

/** Under the boughs of the tallest tree it is still the forest. Whoever goes up beside it comes out into the sun. */
const under=({focus}: Now)=>{ const up=focus.y-height(TOWER.x,TOWER.z); return (1-rise(11,19,Math.hypot(focus.x-TOWER.x,focus.z-TOWER.z)))*(1-rise(17,35,up)); };

/** Four colors: under the forest by night and by day, and above it by night and by day. */
function shade(...hexes: [number, number, number, number]) {
  const [low,lowDay,high,highDay]=hexes.map(hex=>new THREE.Color(hex)) as [THREE.Color, THREE.Color, THREE.Color, THREE.Color];
  const into=new THREE.Color(), above=new THREE.Color();
  return (up: number,day: number)=>into.copy(low).lerp(lowDay,day).lerp(above.copy(high).lerp(highDay,day),up);
}
const sun=shade(0x7f98b8,0xffe3a0,0x9fb8e8,0xfff0cf), sky=shade(0x1b3a38,0x3c5528,0x101f42,0x4fa4d6);
const horizon=shade(0x2c4a48,0x9aa066,0x2b3c5c,0xdcebd6), bounce=shade(0x3a4438,0xa08a58,0x24361f,0x6f9a48);
const MURK=new THREE.Color(0xa8954c), MURK_NIGHT=new THREE.Color(0x262b1e), murk=new THREE.Color();

export function light(now: Now): Light {
  const day=daylight(now), up=outside(now)*(1-.6*under(now)), deep=sunk(now), high=Math.abs(sunHigh(now));
  murk.copy(MURK_NIGHT).lerp(MURK,day);
  // From high over the leaves you can see how far they go.
  const over=now.focus.x>ROOF ? rise(16,38,now.focus.y-height(now.focus.x,now.focus.z)) : 0;
  const far=THREE.MathUtils.lerp(90+30*day,200+140*over,up);
  return {
    sun:sun(up,day),
    strength:(1.15+1.45*day+.9*up*day)*(1-.55*deep),
    from:[-16+30*up,16+16*high,10],
    sky:sky(up,day).lerp(murk,deep*.85),
    horizon:horizon(up,day).lerp(murk,deep),
    fill:2.3+.6*day*(1-.5*up)+.25*deep,
    bounce:bounce(up,day),
    haze:[THREE.MathUtils.lerp(THREE.MathUtils.lerp(12,60+70*over,up),.5,deep),THREE.MathUtils.lerp(far,24,deep)],
    gloom:Math.max(1-rise(.1,.6,day),.5*deep),
  };
}
