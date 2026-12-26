// Copyright 2026 James Trefry
// SPDX-License-Identifier: MIT

// The light of Vesper. The sun never moves for anybody who stands still, so
// everything here follows one number: how many meters somebody is on the sunny
// side of the line. Below zero they stand in the dark. The colors run through
// lists of such numbers, one into the next, so there is no step anywhere.
import * as THREE from "three";
import { over } from "../../brink.ts";
import { rise } from "../painter.ts";
import type { Light, Now } from "../painter.ts";
import { flared } from "./flash.ts";
import { weather } from "./sunrise.ts";
import type { Weather } from "./sunrise.ts";

/** The sun stands a little north of west. */
const WEST=new THREE.Vector3(-138,0,-14).normalize();

/** How far it is from the middle to each end of the map, in meters. */
export const HALF=624;
/**
 * Whoever walks on over the east end comes down in the west. On the last
 * meters of the dark it begins to dawn in front of them. Over there the sun
 * comes up in the east, red and huge, and goes over their head to where it
 * always stands. Only they see it. It takes this many seconds, and less on
 * the way back.
 */
const ROSE=26, SETS=14;
/** `day` is how far the sun has come, `goes` is which way it is going, and `gone` is how much of it is forgotten in the dark. */
let seen: Now | null=null, stood=NaN, day=1, goes=0, gone=1;
function follow(now: Now,east: number) {
  if (now===seen) return;
  seen=now;
  const step=east-stood;
  stood=east;
  // One whole round in one step is the way over the end, and nothing else is.
  if (Math.abs(Math.abs(step)-2*HALF)<20) {
    if (!goes) day=step<0 ? 0 : 1;
    goes=step<0 ? 1 : -1;
    gone=0;
  } else if (Math.abs(step)>60) goes=0;
  if (!goes) return;
  day=THREE.MathUtils.clamp(day+now.dt*(goes>0 ? 1/ROSE : -1/SETS),0,1);
  if (goes<0 && !day) gone+=now.dt/6;
  if (goes>0 ? day===1 : gone>=1) goes=0;
}
/**
 * How many meters somebody is on the sunny side of the line, as it looks, and
 * how high the sun stands, in degrees up from the west. `edge` is how much the
 * edge of the day on the ground counts: nothing, while the sun goes round, or
 * on the one real day that there is. `day` is how much of that there is.
 */
export function daylight(now: Now,middle: number) {
  const east=now.focus.x-middle, {meters,sun,day: noon}=weather(now,east), high=sunHigh(sun);
  follow(now,east);
  if (goes>0 || goes<0 && day) {
    const all=meters+(east>0 ? 2*HALF : 0), at=ROSE*day, up=rise(0,7,at), rests=rise(5,12,at), climbs=rise(10,ROSE,at);
    return {meters:-110+125*up+45*rests+(all-60)*climbs,high:188-11*up-4*rests+(sunHigh(all)-173)*climbs,edge:rise(.85,1,day),day:noon*day};
  }
  const near=Math.max(goes ? 1-rise(0,1,gone) : 0,east>0 && over(now.there.marks)?.open ? rise(HALF-30,HALF-1,east) : 0);
  // The sun is far below the ground there, so nobody sees it go round.
  return {meters:meters+(-110-meters)*rise(.35,1,near),high:high+(-172-high)*rise(0,.35,near),edge:(1-rise(0,.35,near))*(1-noon),day:noon*(1-near)};
}
/** Only how many meters it is. */
export const sunny=(now: Now,middle: number)=>daylight(now,middle).meters;

/** How high the middle of the sun stands, in degrees. It touches the ground at the line, and climbs as somebody walks west. Nobody can walk so far that it stands higher than 42 degrees, but on that one day it does. */
export const sunHigh=(meters: number)=>THREE.MathUtils.clamp(2.5+.055*meters,-16,42)+9*rise(720,1000,meters);
/** The way to it. */
export const sunWay=(high: number,into=new THREE.Vector3())=>toward(THREE.MathUtils.degToRad(high),into);
const toward=(high: number,into: THREE.Vector3)=>into.copy(WEST).multiplyScalar(Math.cos(high)).setY(Math.sin(high));
/** What it lights is lit from a little higher, or no light would reach the ground at all. */
export function lightHigh(degrees: number) {
  const up=degrees<-90 ? degrees+360 : degrees, east=up>90, high=THREE.MathUtils.degToRad(east ? 180-up : up), least=.17, lit=least+.11*Math.log1p(Math.exp((high-least)/.11));
  return east ? Math.PI-lit : lit;
}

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
  sky:ramp([[-420,0x060a1d],[-300,0x080d23],[-190,0x141729],[-90,0x18182f],[0,0x231c44],[110,0x3f3058],[270,0x7a5468],[470,0xc09880],[720,0xf6e4cc]]),
  horizon:ramp([[-420,0x0f2130],[-300,0x122336],[-190,0x171a2d],[-95,0x2a1520],[-20,0x7c2a20],[70,0xb84a28],[200,0xcf6a34],[330,0xe89a5c],[500,0xffd8a8],[720,0xfffaf0]]),
  lee:ramp([[-420,0x0c1e2c],[-300,0x0f2032],[-190,0x15182a],[-90,0x17182d],[0,0x17142e],[110,0x2b2140],[270,0x5c4256],[470,0xb0907e],[720,0xf4e4d0]]),
  glow:ramp([[-150,0x000000],[-60,0x4a100a],[20,0xb03614],[130,0xc85a28],[330,0xe89a5c],[720,0xffffff]]),
  bounce:ramp([[-300,0x0a1420],[-100,0x0c0c1a],[0,0x34222e],[110,0x583a40],[300,0x9a6a58],[720,0xffe8cc]]),
  // From the west, where the sky burns, for as long as it does.
  west:ramp([[-300,0x8a94aa],[-190,0x959eb1],[-90,0xa098aa],[-10,0xb89c9c],[90,0xc6aaa0],[270,0xd0b8a6],[470,0xdcc8b8],[720,0xfff2e2]]),
  face:ramp([[-120,0xc81a04],[0,0xff3a10],[110,0xff5a1c],[260,0xff863c],[470,0xffd0a0],[720,0xffffff]]),
  fill:dim([-300,1.15],[-190,.8],[-90,1.1],[0,2.6],[110,3.3],[300,3.3],[720,3.6]),
};

/** The morning that nobody has ever seen. The sky is blue, because it had been saving that. */
const DAY={
  sun:new THREE.Color(0xfff0d2),strength:4.3,sky:new THREE.Color(0x2f7fd0),horizon:new THREE.Color(0xcfe3ea),lee:new THREE.Color(0x9cc6e4),glow:new THREE.Color(0xffdf9e),
  bounce:new THREE.Color(0x9c7a56),fillColor:new THREE.Color(0xd4e6ff),fill:3,face:new THREE.Color(0xfff3cf),
};

/** The same for the ground, from the dark to the light, so that whoever is on one side sees how it is on the other. */
const SUNLIT=[-72,-28,10,60,260,720].map(meters=>[meters,LOOK.sun(meters).clone().multiplyScalar(LOOK.strength(meters))] as const), SKYLIT=[-190,-90,0,110,720].map(meters=>[meters,LOOK.fill(meters)] as const);
/** As long as somebody can see lit ground from the dark, the sun gives at least this much. The ground takes away what it does not get. */
const LEAST=.3;

const from=new THREE.Vector3(), at=new THREE.Vector3(), lit=new THREE.Color(), STARLIGHT=new THREE.Color(0x8fa6e0);
export function light(now: Now,middle: number): Light {
  const {meters,high,edge,day}=daylight(now,middle), mix=THREE.MathUtils.lerp, usual=Math.max(LOOK.strength(meters),LEAST*edge*rise(-150,-118,meters)), way=toward(lightHigh(high),from);
  // Long after the sun has gone, and when it gives no light at all, the stars take its place.
  const stars=starlight(meters);
  lit.copy(LOOK.sun(meters)).multiplyScalar(usual);
  return flared({
    sun:stars>0 ? STARLIGHT : LOOK.sun(meters).lerp(DAY.sun,day),
    strength:stars || mix(usual,DAY.strength,day),
    // Between the two there is a stretch where neither gives any, so nobody sees the shadows go.
    shadows:stars>0 ? 0 : 1,
    from:stars>0 ? [-14,30,10] : [way.x,way.y,way.z],
    sky:LOOK.sky(meters).lerp(DAY.sky,day),horizon:LOOK.horizon(meters).lerp(DAY.horizon,day),lee:LOOK.lee(meters).lerp(DAY.lee,day),glow:LOOK.glow(meters).lerp(DAY.glow,day),bounce:LOOK.bounce(meters).lerp(DAY.bounce,day),
    disc:sunWay(high,at).toArray(),
    fill:mix(LOOK.fill(meters),DAY.fill,day),fillColor:LOOK.west(meters).lerp(DAY.fillColor,day),fillFrom:[-1.1*rise(-120,40,meters)*THREE.MathUtils.clamp(2*way.x/WEST.x,-1,1),1,0],
    haze:[34,142],mist:.6,
    gloom:1-rise(-130,-15,meters),
    edge:{x:now.focus.x+meters,high:now.focus.y-1.6,share:edge*rise(-150,-125,meters),sun:SUNLIT,sky:SKYLIT,given:[lit.r,lit.g,lit.b],fills:LOOK.fill(meters)},
  },meters,now.still);
}
/** What the sun sends to whatever stands this far on its sunny side. */
export const sunColor=(meters: number,day=0)=>LOOK.sun(meters).lerp(DAY.sun,day);
const starlight=(meters: number)=>.16*(1-rise(-215,-150,meters));
/** What falls on something far away, that is not lit like the rest: `sun` on whatever looks straight at it, and `shade` everywhere. Returns how high the light stands. */
export function fallsOn({meters,sun: high,day}: Weather,still: boolean,sun: THREE.Color,shade: THREE.Color): number {
  const stars=starlight(meters), mix=THREE.MathUtils.lerp;
  const falls=flared({sun:sunColor(meters,day),strength:mix(LOOK.strength(meters),DAY.strength,day),fill:mix(LOOK.fill(meters),DAY.fill,day),fillColor:LOOK.west(meters).lerp(DAY.fillColor,day),from:[0,1,0],sky:0,horizon:0,bounce:0,haze:[0,1]},meters,still);
  shade.set(falls.fillColor!).multiplyScalar(.8*falls.fill/Math.PI);
  shade.r+=stars*.1; shade.g+=stars*.13; shade.b+=stars*.2;
  sun.set(falls.sun).multiplyScalar(falls.strength/Math.PI);
  return lightHigh(sunHigh(high));
}
/** The colors of the sun's own face, and how many stars can be seen. */
export const faceOf=(meters: number,day=0)=>LOOK.face(meters).lerp(DAY.face,day);
export const starry=(meters: number)=>1-rise(-190,-10,meters);
