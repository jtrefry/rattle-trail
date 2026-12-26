// Copyright 2026 James Trefry
// SPDX-License-Identifier: MIT

// The graphics card takes seconds to read what draws a snake, and the page
// stands still if it has to wait. So it reads all of it once, before a snake is
// there, and never again.
import test from "node:test";
import assert from "node:assert/strict";
import { slow as skip } from "../tools/chrome.mjs";
import { openStage } from "../tools/stage/stage.mjs";

const X=15000, realm=id=>({id,name:id,ground:[X-640,X+640,-240,240],year:1e6,camp:{x:X,z:0},breathes:false,trails:[],rings:[],sources:[],places:[],creatures:["tapper"],rides:[],scenes:[],gravity:1,things:[],ledges:[]});
/** One of every kind of eye, and whatever else is drawn in a way of its own. */
const LOOKS=[{pupil:"slit",rare:"albino"},{pupil:"galaxy",rare:"goldenRattle"},{pupil:"star",rare:"splitRattle"},{pupil:"ember",finish:"plume"},{pupil:"round",finish:"umbra"},{pupil:"wide",finish:"vesper",size:3},{pupil:"slit",finish:"thaw",stage:"newborn"}];
const snake=(i,x,z)=>({palette:"cream",pattern:"diamond",contrast:"high",headMark:"mask",belly:"rose",eye:"red",tailBand:"single",rattleCount:7,build:"medium",size:1,...LOOKS[i%LOOKS.length],
  id:"snake-"+i,x,z,stance:"coil",facingX:1,facingZ:0,hidden:false,eating:false,jumping:false,jumpUntil:0,rattled:false,markSeed:7,hue:4});

test("the card reads what draws a hiker once, however often everybody comes back",{timeout:1200000,skip},async()=>{
  const stage=await openStage({width:320,height:200,phone:false,realm,company:true});
  try {
    // With a new connection everybody has a new name, and is drawn anew.
    const see=turn=>stage.run(`(async()=>{ for (let i=0;i<6;i++) { company.see({id:"me-${turn}",x:13,z:40},{hikers:[company.person({id:"friend-${turn}",x:15,z:41},1)]}); await new Promise(done=>setTimeout(done,16)); } return company.pictures(); })()`);
    // Until nothing new comes for a while, they are not all there yet.
    for (let same=0,last=-1;same<12;) { const now=await see(0); same=now===last ? same+1 : 0; last=now; }
    const before=await stage.run("company.programs()");
    for (let turn=1;turn<6;turn++) await see(turn);
    assert.deepEqual(await stage.run("company.programs()"),before);
    assert.deepEqual(stage.errors,[]);
  } finally { stage.close(); }
});

for (const {phone,places} of [{phone:false,places:[null,"umbra",null]},{phone:true,places:[null]}]) test(`the card reads what draws a snake once, however many come and go${phone ? " on a phone" : ""}`,{timeout:1200000,skip},async()=>{
  const stage=await openStage({width:phone ? 195 : 320,height:phone ? 422 : 200,phone,realm,company:true});
  try {
    let known=0;
    for (const [i,id] of places.entries()) {
      const [x,z]=id ? [X+20,12] : [13,40], there=id && {id,phase:.3,dials:[0,.4,1],creatures:[[0,1e5,0]],full:[],scenes:[],known:[],found:[],marks:[],acts:[],ropes:[],caches:[],wind:[0,0],haven:false};
      const see=(snakes,frames)=>stage.run(`(async()=>{ for (let i=0;i<${frames};i++) { company.see(${JSON.stringify({x:x-5,z,there})},${JSON.stringify({snakes})}); await new Promise(done=>setTimeout(done,16)); } return company.pictures(); })()`);
      /** Look until nothing new comes for a while. */
      const rest=async snakes=>{ for (let same=0,last=-1;same<12;) { const now=await see(snakes,4); same=now===last ? same+1 : 0; last=now; } };
      while (!await stage.run(`company.enter(${JSON.stringify(id)})`)) await new Promise(done=>setTimeout(done,50));
      await rest([]);
      const before=await stage.run("company.programs()"), where=id ?? "the valley";
      if (i===2) assert.equal(before.snakes,known,"back in the valley, the card had to read again what it knew");
      for (let i=0;i<20;i++) {
        const alone=await see([],2);
        // It is there as soon as it has brought its pictures.
        for (let tries=0;await see([snake(i,x,z)],2)===alone;tries++) assert.ok(tries<600,`snake ${i} never came to ${where}`);
        await see([snake(i,x,z)],6);
      }
      await rest([]);
      const after=await stage.run("company.programs()");
      assert.equal(after.snakes,before.snakes,`the card had to read more for the snakes on ${where}`);
      assert.deepEqual(after.again,[],`the card read something twice on the way to ${where}`);
      known=after.snakes;
      assert.deepEqual(stage.errors,[],`on ${where}`);
    }
  } finally { stage.close(); }
});
