// Copyright 2026 James Trefry
// SPDX-License-Identifier: MIT

// The wind of a far world. Everything that bends asks it the same question, so
// that one gust can be seen to cross the grass, reach a tree, and go on.
import * as THREE from "three";

export const WIND={
  /** Which way it blows, east and south, and how hard. 1 is a fresh wind. */
  blows:{value:new THREE.Vector2(.5,.2)},
  /** Seconds. It stands still for anyone who asked for less motion. */
  breeze:{value:0},
};
export const CALM: readonly [number, number]=[.5,.2];

/** How hard it blows at a point now, where 1 is a fresh wind. The same sum as `push` in the shader, for what can be heard. */
export function gustAt(x: number,z: number) {
  const {x: east,y: south}=WIND.blows.value, hard=Math.hypot(east,south) || 1e-4, t=WIND.breeze.value, along=(x*east+z*south)/hard, across=(z*east-x*south)/hard;
  const gust=.5+.5*Math.sin(t*.8-along*.12+1.9*Math.sin(across*.06+t*.13)), shiver=.6*Math.sin(t*2.1-along*.4+across*.23)+.4*Math.sin(t*3.7+across*.9);
  return hard*(.25+gust*gust*(.9+.4*shiver));
}

/** `push(at)` is how hard the air pushes at a point on the ground, east and south: a steady lean, gusts that travel, and a small shiver. */
export const WINDY=`
  uniform vec2 blows;uniform float breeze;
  vec2 push(vec2 at){
    vec2 way=normalize(blows+vec2(1e-4,0.));
    float along=dot(at,way),across=dot(at,vec2(-way.y,way.x));
    float gust=.5+.5*sin(breeze*.8-along*.12+1.9*sin(across*.06+breeze*.13));
    float shiver=.6*sin(breeze*2.1-along*.4+across*.23)+.4*sin(breeze*3.7+across*.9);
    return blows*(.25+gust*gust*(.9+.4*shiver))+.16*length(blows)*shiver*vec2(-way.y,way.x);
  }`;
