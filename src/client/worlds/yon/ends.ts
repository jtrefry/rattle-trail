// Copyright 2026 James Trefry
// SPDX-License-Identifier: MIT

// Where Yon ends: in the air. The whole of it is a table, and this is its rim.
// Far below there is haze, with the tops of other tables in it.
import { ragged, SIDES, stepped } from "../ends.ts";
import type { Ends } from "../ends.ts";
import { noise, rise } from "../painter.ts";

const seed={west:3,east:8,north:13,south:19};
export const ends: Ends={
  rise(side,out,along) {
    const wavers=Math.max(0,out-1.6-2.2*noise(along/11,seed[side])*rise(0,3,out));
    return .5*rise(0,1.6,out)*ragged(along,seed[side])-34*stepped(rise(0,40,wavers),4,.8);
  },
  rows:[
    {kind:"spire",sides:SIDES,out:33,wander:12,apart:17,sizes:[3.6,5.6],wide:2.4},
    {kind:"stone",sides:SIDES,out:1.7,wander:.5,apart:5.5,sizes:[.7,1.7],wide:.8},
  ],
  grows:.4,
};
