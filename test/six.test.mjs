// SPDX-License-Identifier: MIT

// Six snakes lie side by side in the brightest and in the darkest light that
// Vesper has. Whoever knows one from its picture finds it there, and nobody
// loses sight of a rattle.
import test from "node:test";
import assert from "node:assert/strict";
import { missing as skip, patience } from "../tools/chrome.mjs";
import { six, SIX } from "../tools/stage/snakes.mjs";
import { openStage } from "../tools/stage/stage.mjs";

const X=6000, realm=()=>({id:"vesper",name:"vesper",ground:[5360,6640,-240,240],year:1e6,camp:{x:X,z:0},breathes:false,trails:[],rings:[],cold:[],sources:[],places:[],creatures:[],rides:[],scenes:[],gravity:1,things:[],ledges:[]});
const PLACES={
  "in the glare of the far west":{x:X-596,phase:.25,shade:1},
  "in the dark of the far east":{x:X+590,phase:.75,shade:-1},
  "in the dark, too far away for a lamp":{x:X+590,phase:.75,shade:-1,away:9},
};

/** Their colors beside each other. The light of a place colors all six alike, and an eye takes that away again. */
function beside(all) {
  const logs=all.map(({color})=>color.map(one=>Math.log(one+.002))), middle=[0,1,2].map(k=>logs.reduce((sum,one)=>sum+one[k],0)/logs.length);
  return logs.map(one=>one.map((much,k)=>much-middle[k]));
}

const apart=(a,b)=>Math.hypot(...a.map((much,k)=>much-b[k]));

test("each of six snakes can be picked out from its picture, and every rattle can be seen",{timeout:patience(240000),skip},async()=>{
  const stage=await openStage({realm,width:960,height:600});
  try {
    const look=async place=>{ await six(stage,{world:"vesper",z:-14,frames:12,...place}); return stage.run("stage.shown()"); };
    // Their pictures are taken at camp, in the evening.
    const pictures=beside(await look({x:X,phase:0,shade:0}));
    for (const [where,place] of Object.entries(PLACES)) {
      const seen=await look(place), colors=beside(seen);
      seen.forEach(({dots,rattle},i)=>{
        const name=`the ${SIX[i].palette} one ${where}`;
        assert.ok(dots>500,`${name} has ${dots} dots`);
        assert.ok(rattle.dots>25 && rattle.apart>.07,`the rattle of ${name} has ${rattle.dots} dots, ${rattle.apart.toFixed(3)} from what is behind it`);
        // Whoever lays the two pictures beside the two snakes has to find the right way round.
        for (let j=0;j<i;j++) {
          const right=apart(colors[i],pictures[i])+apart(colors[j],pictures[j]), wrong=apart(colors[i],pictures[j])+apart(colors[j],pictures[i]);
          assert.ok(right<wrong-.1,`${name} could be the ${SIX[j].palette} one: ${right.toFixed(2)} and ${wrong.toFixed(2)}`);
        }
      });
    }
    assert.deepEqual(stage.errors,[]);
  } finally { stage.close(); }
});
