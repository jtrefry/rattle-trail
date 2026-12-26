// Copyright 2026 James Trefry
// SPDX-License-Identifier: MIT

// The light of Vesper. The sun never moves for anybody who stands still, so
// everything here follows one number: how many meters somebody is on the sunny
// side of the line. Below zero they stand in the dark. The colors run through
// lists of such numbers, one into the next, so there is no step anywhere.
import * as THREE from "three";
import { rise } from "../painter.ts";
import type { Light, Now } from "../painter.ts";
import { flared } from "./flash.ts";

/** The sun stands a little north of west. */
const WEST=new THREE.Vector3(-138,0,-14).normalize();

/** While the end of the story plays, the sun comes all the way up. */
function dawn({there}: Now) {
  const scene=there.scenes.find(one=>one.id==="sunrise");
  return scene ? rise(0,12,scene.age)*(1-rise(scene.lasts-10,scene.lasts,scene.age)) : 0;
}
/** How many meters somebody is on the sunny side of the line. `middle` is the middle of the world. */
export function sunny(now: Now,middle: number) {
  const meters=(now.there.dials[0] ?? 0)-(now.focus.x-middle);
  return meters+Math.max(0,280-meters)*dawn(now);
}

/** How high the middle of the sun stands, in radians. It touches the ground at the line, and climbs as somebody walks west. */
export const sunHigh=(meters: number)=>THREE.MathUtils.degToRad(THREE.MathUtils.clamp(2.5+.055*meters,-16,42));
/** The way to it. */
export const sunWay=(meters: number,into=new THREE.Vector3())=>toward(sunHigh(meters),into);
const toward=(high: number,into: THREE.Vector3)=>into.copy(WEST).multiplyScalar(Math.cos(high)).setY(Math.sin(high));
/** What it lights is lit from a little higher, or no light would reach the ground at all. */
export const lightHigh=(meters: number)=>{ const high=sunHigh(meters), least=.17; return least+.11*Math.log1p(Math.exp((high-least)/.11)); };

type Stops=readonly (readonly [meters: number, color: number])[];
/** A color for each distance, and one that runs into the next between them. */
function ramp(stops: Stops) {
  const all=stops.map(([at,color])=>[at,new THREE.Color(color)] as const), color=new THREE.Color();
  return (meters: number)=>{
    const next=all.findIndex(([at])=>at>meters), [b,to]=all[next<0 ? all.length-1 : next]!, [a,from]=all[Math.max(0,(next<0 ? all.length : next)-1)]!;
    return color.copy(from).lerp(to,b>a ? rise(a,b,meters) : 0);
  };
}
const dim=(...stops: readonly (readonly [meters: number, much: number])[])=>(meters: number)=>{
  const next=stops.findIndex(([at])=>at>meters), [b,to]=stops[next<0 ? stops.length-1 : next]!, [a,from]=stops[Math.max(0,(next<0 ? stops.length : next)-1)]!;
  return from+(to-from)*(b>a ? rise(a,b,meters) : 0);
};

const LOOK={
  sun:ramp([[-70,0xff3a14],[0,0xff6630],[110,0xff8a48],[260,0xffae74],[470,0xffd8ae],[720,0xfff4e4]]),
  strength:dim([-72,0],[-28,.28],[10,1.75],[60,2.9],[260,3.7],[720,5.6]),
  sky:ramp([[-300,0x0b0d1b],[-190,0x141729],[-90,0x18182f],[0,0x231c44],[110,0x3f3058],[270,0x7a5468],[470,0xc09880],[720,0xf6e4cc]]),
  horizon:ramp([[-300,0x0b0d1b],[-190,0x171a2d],[-95,0x2a1520],[-20,0x7c2a20],[70,0xb84a28],[200,0xcf6a34],[330,0xe89a5c],[500,0xffd8a8],[720,0xfffaf0]]),
  lee:ramp([[-300,0x0b0d1b],[-190,0x15182a],[-90,0x17182d],[0,0x17142e],[110,0x2b2140],[270,0x5c4256],[470,0xb0907e],[720,0xf4e4d0]]),
  glow:ramp([[-150,0x000000],[-60,0x4a100a],[20,0xb03614],[130,0xc85a28],[330,0xe89a5c],[720,0xffffff]]),
  bounce:ramp([[-300,0x0b0c18],[-100,0x0c0c1a],[0,0x34222e],[110,0x583a40],[300,0x9a6a58],[720,0xffe8cc]]),
  // From the west, where the sky burns, for as long as it does.
  west:ramp([[-300,0x8a94aa],[-190,0x959eb1],[-90,0xa098aa],[-10,0xb89c9c],[90,0xc6aaa0],[270,0xd0b8a6],[470,0xdcc8b8],[720,0xfff2e2]]),
  face:ramp([[-120,0xc81a04],[0,0xff3a10],[110,0xff5a1c],[260,0xff863c],[470,0xffd0a0],[720,0xffffff]]),
  fill:dim([-300,.46],[-190,.52],[-90,1.1],[0,2.6],[110,3.3],[300,3.3],[720,3.6]),
};

/** The same for the ground, from the dark to the light, so that whoever is on one side sees how it is on the other. */
const SUNLIT=[-72,-28,10,60,260,720].map(meters=>[meters,LOOK.sun(meters).clone().multiplyScalar(LOOK.strength(meters))] as const), SKYLIT=[-190,-90,0,110,720].map(meters=>[meters,LOOK.fill(meters)] as const);
/** As long as somebody can see lit ground from the dark, the sun gives at least this much. The ground takes away what it does not get. */
const LEAST=.3;

const from=new THREE.Vector3(), at=new THREE.Vector3(), lit=new THREE.Color(), STARLIGHT=new THREE.Color(0x8fa6e0);
export function light(now: Now,middle: number): Light {
  const meters=sunny(now,middle), strength=Math.max(LOOK.strength(meters),LEAST*rise(-150,-118,meters)), way=toward(lightHigh(meters),from);
  // Long after the sun has gone, and when it gives no light at all, the stars take its place.
  const stars=.1*(1-rise(-215,-150,meters));
  lit.copy(LOOK.sun(meters)).multiplyScalar(strength);
  return flared({
    sun:stars>0 ? STARLIGHT : LOOK.sun(meters),
    strength:stars || strength,
    // Between the two there is a stretch where neither gives any, so nobody sees the shadows go.
    shadows:stars>0 ? 0 : 1,
    from:stars>0 ? [-14,30,10] : [way.x,way.y,way.z],
    sky:LOOK.sky(meters),horizon:LOOK.horizon(meters),lee:LOOK.lee(meters),glow:LOOK.glow(meters),bounce:LOOK.bounce(meters),
    disc:sunWay(meters,at).toArray(),
    fill:LOOK.fill(meters),fillColor:LOOK.west(meters),fillFrom:[-1.1*rise(-120,40,meters),1,0],
    haze:[34,142],mist:.6,
    gloom:1-rise(-130,-15,meters),
    edge:{x:now.focus.x+meters,high:now.focus.y-1.6,share:rise(-150,-125,meters),sun:SUNLIT,sky:SKYLIT,given:[lit.r,lit.g,lit.b],fills:LOOK.fill(meters)},
  },meters,now.still);
}
/** The colors of the sun's own face, and how many stars can be seen. */
export const faceOf=(meters: number)=>LOOK.face(meters);
export const starry=(meters: number)=>1-rise(-190,-10,meters);
