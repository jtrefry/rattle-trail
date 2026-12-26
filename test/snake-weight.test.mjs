// Copyright 2026 James Trefry
// SPDX-License-Identifier: MIT

// A rattlesnake costs a phone little, from near and from far, and six of them
// do as well. This lays them down in a real browser and counts what is drawn.
import test from "node:test";
import assert from "node:assert/strict";
import { missing as skip, patience } from "../tools/chrome.mjs";
import { SIX } from "../tools/stage/snakes.mjs";
import { openStage } from "../tools/stage/stage.mjs";

const X=5656, realm=()=>({id:"vesper",name:"vesper",ground:[5360,6640,-240,240],year:1e6,camp:{x:6000,z:0},breathes:false,trails:[],rings:[],sources:[],places:[],creatures:[],rides:[],scenes:[],gravity:1,things:[],ledges:[]});
/** From this many meters away: the most triangles and calls that one snake may cost, with its shadow. */
const PHONE=[[3,6000,3],[12,1500,2],[45,750,2]], DESK=[[3,60000,3],[12,7000,3],[60,750,2]];

async function lying(phone) {
  // What it costs does not depend on how large the picture is, only on how far away the snake lies.
  const stage=await openStage({phone,realm,width:160,height:100});
  const lay=snakes=>stage.run(`stage.lay(${JSON.stringify(snakes)})`);
  /** What the snakes cost, once nobody changes any more. */
  const from=async away=>{
    const look={x:X,z:0,phase:.72,dials:[0,0,0],pitch:-Math.atan2(1.4,away)*180/Math.PI};
    // One changes after another, and only while it is seen.
    await stage.run(`(()=>{ for (let i=0;i<120;i++) stage.draw("vesper",${JSON.stringify(look)},2); })()`);
    return stage.run("stage.weight()");
  };
  await stage.enter("vesper");
  await stage.run("stage.alone(true)");
  return {stage,lay,from};
}

for (const [what,phone,limits] of [["a phone",true,PHONE],["a computer",false,DESK]])
  test(`one snake costs ${what} less the further away it is`,{timeout:patience(240000),skip},async()=>{
    const {stage,lay,from}=await lying(phone);
    try {
      // The one with the most to draw: two rattles of eight rings.
      const look={...SIX.find(one=>one.rare==="splitRattle"),rattleCount:12};
      for (const [away,triangles,calls] of limits) {
        await lay([{look,x:X,z:-away,turn:1}]);
        const cost=await from(away), said=`${away} m away it costs ${cost.triangles} triangles in ${cost.calls} calls`;
        assert.ok(cost.triangles>0,"there is no snake to be seen "+said);
        assert.ok(cost.triangles<=triangles && cost.calls<=calls,said);
      }
    } finally { stage.close(); }
  });

test("six snakes at once cost a phone less than 25,000 triangles in 15 calls, however near they are",{timeout:patience(240000),skip},async()=>{
  const {stage,lay,from}=await lying(true);
  try {
    for (const away of [3.5,8,15]) {
      await lay(SIX.map((look,i)=>({look,x:X+.8*(i%2-.5),z:-away-1.3*(i>>1),turn:i})));
      const {calls,triangles}=await from(away);
      assert.ok(triangles>0 && triangles<25000 && calls<=15,`${away} m away they cost ${triangles} triangles in ${calls} calls`);
    }
  } finally { stage.close(); }
});
