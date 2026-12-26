// Copyright 2026 James Trefry
// SPDX-License-Identifier: MIT

// Where Umbra ends. Three moons pull at this ground, and here it gave up. It
// broke along the joints that it cooled in: first a crack, too wide to step
// over, and then columns, each at a height of its own.
import { noise, rise, speck } from "../painter.ts";
import { ragged, SIDES } from "../ends.ts";
import type { Ends } from "../ends.ts";

const seed={west:4,east:9,north:14,south:21};
export const ends: Ends={
  rise(side,out,along) {
    const wavers=out+1.6*noise(along/7,seed[side]), crack=-8*rise(.6,3.4,wavers)*(1-rise(5.6,9,wavers));
    // In the east one looks out over it, at the giant.
    if (side==="east") return crack-11*rise(7,30,out)+3*speck(Math.floor(along/6),Math.floor(out/6))*rise(8,12,out);
    if (side==="west") return crack*.4;
    const block=speck(Math.floor((along+3*noise(out/5,seed[side]))/7),Math.floor(out/6)+seed[side]);
    return crack+(5.5*rise(7,13,out)+4.5*rise(16,34,out))*(.55+.7*block)*ragged(along,seed[side]);
  },
  rows:[
    {kind:"column",sides:["north","south"],out:9.5,wander:1.4,apart:4.6,sizes:[1.5,3.4],wide:1.5},
    {kind:"column",sides:["north","south"],out:16,wander:3,apart:6.5,sizes:[2.4,4.6],wide:1.5},
    {kind:"column",sides:["west"],out:3.4,wander:.8,apart:5,sizes:[1.4,3.8],wide:.9},
    {kind:"column",sides:["east"],out:9,wander:2.6,apart:5.4,sizes:[1.6,3],wide:1.5},
    {kind:"stone",sides:SIDES,out:1.4,wander:.7,apart:3.2,sizes:[.5,1.2],wide:.8},
  ],
  grows:.3,
};
