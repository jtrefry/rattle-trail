// SPDX-License-Identifier: MIT

// A hiker costs a phone little, with all that they carry and their shadow, and
// a small crowd does as well. This puts them in the game's own picture, in a
// real browser, and counts what is drawn.
import test from "node:test";
import assert from "node:assert/strict";
import { missing as skip, patience } from "../tools/chrome.mjs";
import { openStage } from "../tools/stage/stage.mjs";

const X=6000, realm=()=>({id:"vesper",name:"vesper",ground:[5360,6640,-240,240],year:1e6,camp:{x:6300,z:0},breathes:false,trails:[],rings:[],cold:[],sources:[],places:[],creatures:[],rides:[],scenes:[],gravity:1,things:[],ledges:[]});
const PACK=[{id:"mask",much:1,on:true},{id:"tank",much:2},{id:"canteen",much:1},{id:"lamp",much:1},{id:"rope",much:1},{id:"case",much:1},{id:"satchel",much:1}], STAFF={hand:"staff",cuts:2,tools:true,flax:false,rod:false,busy:0,fedUntil:0};
const FULL={gear:PACK,kit:STAFF}, COLD={gear:[{id:"coat",much:1,on:true},{id:"tank",much:2},{id:"sunshade",much:1,on:true}]};
/** From this many meters away: the most triangles and calls that somebody may cost, with a full pack, a staff, and their shadow. */
const PHONE=[[3,12000,4],[10,4000,4],[30,1000,3]], DESK=[[3,60000,20],[14,9000,5],[34,1600,4]];

async function company(phone) {
  const page=await openStage({phone,realm,company:true,counting:true});
  // A browser that nobody closes keeps the whole test waiting for ever.
  try { return {page,cost:await costs(page)}; } catch (error) { page.close(); throw new Error(error.message+": "+page.errors.slice(0,2).join("\n"),{cause:error}); }
}
async function costs(page) {
  const nap=()=>new Promise(resolve=>setTimeout(resolve,50));
  for (let i=0;!await page.run('company.enter("vesper")');i++) { if (i>600) throw new Error("no way there"); await nap(); }
  const see=(others,frames=60)=>page.run(`company.cost("vesper",${X},0,${JSON.stringify(others)},${frames})`);
  // The bodies come a moment after the world.
  let none=await see([]);
  for (let i=0;(await see([{away:4}])).triangles<=none.triangles;i++) { if (i>200) throw new Error("nobody came"); await nap(); none=await see([]); }
  /** What these cost, once nobody changes any more. The world still brings things of its own for a while, so it must weigh the same before and after. */
  return async others=>{
    for (let tries=0;tries<20;tries++) {
      const before=await see([]);
      for (let i=0;i<6;i++) { await see(others); await nap(); }
      const all=await see(others), {calls,triangles}=await see([]);
      if (calls===before.calls && Math.abs(triangles-before.triangles)<100) return {calls:all.calls-calls,triangles:all.triangles-triangles};
    }
    throw new Error("the world never came to rest");
  };
}

for (const [what,phone,limits] of [["a phone",true,PHONE],["a computer",false,DESK]])
  test(`a hiker with a full pack costs ${what} less the further away they are`,{timeout:patience(300000),skip},async()=>{
    const {page,cost}=await company(phone);
    try {
      for (const [away,triangles,calls] of limits) for (const body of ["Male_Adult_01","Female_Adult_01"]) {
        const one=await cost([{away,...FULL,look:{body}}]), said=`${away} m away ${body} costs ${one.triangles} triangles in ${one.calls} calls`;
        assert.ok(one.triangles>300,"nobody is to be seen: "+said);
        assert.ok(one.triangles<=triangles && one.calls<=calls,said);
      }
      assert.deepEqual(page.errors,[]);
    } finally { page.close(); }
  });

test("ten hikers around you cost a phone less than 50,000 triangles",{timeout:patience(300000),skip},async()=>{
  const {page,cost}=await company(true);
  try {
    const ten=await cost(Array.from({length:10},(_,i)=>({away:3+1.5*i,aside:.6*(i%3-1),...i%2 ? FULL : COLD})));
    assert.ok(ten.triangles>5000 && ten.triangles<50000 && ten.calls<=45,`${ten.triangles} triangles in ${ten.calls} calls`);
  } finally { page.close(); }
});
