// Copyright 2026 James Trefry
// SPDX-License-Identifier: MIT

// Somebody may sit at the trail all evening, in one world after another. In a
// real browser, a page that has been everywhere draws what a new one does.
import test from "node:test";
import assert from "node:assert/strict";
import { slow as skip } from "../tools/chrome.mjs";
import { openStage } from "../tools/stage/stage.mjs";

const MIDDLES={gray:3000,vesper:6000,plume:9000,thaw:12000,umbra:15000,hither:18000,yon:21000};
/** A world with only its ground, its sky, what grows by itself, and one Tapper to walk with. */
const realm=id=>({id,name:id,ground:[MIDDLES[id]-640,MIDDLES[id]+640,-240,240],year:1e6,camp:{x:MIDDLES[id],z:0},breathes:false,trails:[],rings:[],sources:[],places:[],creatures:["tapper"],rides:[{which:0,says:"With a Tapper",places:[[2,-.6]],hangs:false,follows:false,way:[],gives:["light"]}],scenes:[],gravity:1,things:[],ledges:[]});
const nap=()=>new Promise(resolve=>setTimeout(resolve,50));
const PLACES=[null,...Object.keys(MIDDLES)];
/** With ROUNDS=4 it sits there all evening, and every place loses its card. Otherwise a few of them stand for the rest. */
const ROUNDS=Number(process.env.ROUNDS ?? 1), LONG=ROUNDS>1, LOSE=[null,"umbra"], RIDE="thaw";
/** Where they stand: in the valley, a little way up the trail. */
const at=id=>id ? [MIDDLES[id]+20,12] : [6,6];

/** How far two pictures are apart in light, on average, from 0 to 255. */
const apart=(one,other)=>one.light.reduce((sum,light,i)=>sum+Math.abs(light-other.light[i]),0)/one.light.length;

async function sit() {
  // For less motion nothing drifts or sways, so two pictures of a place are the same.
  const stage=await openStage({width:320,height:200,realm,company:true,args:["--force-prefers-reduced-motion"]});
  const draw=(id,frames,along=false)=>stage.run(`(async()=>{ for (let i=0;i<${frames};i++) { company.draw(${JSON.stringify(id)},${at(id)},2,${along}); await new Promise(done=>setTimeout(done,16)); } })()`);
  const seen=id=>stage.run(`(company.draw(${JSON.stringify(id)},${at(id)},2),company.seen())`);
  /** Look until `enough` says so. Things and their pictures take a moment to come. */
  const look=async(id,enough)=>{ let now; for (let i=0;i<300;i++) { now=await seen(id); if (enough(now)) break; await nap(); } return now; };
  return {...stage,draw,
    async go(id) { while (!await stage.run(`company.enter(${JSON.stringify(id)})`)) await nap(); },
    /** What is drawn once all of it has come: the same amount in ten pictures one after the other. */
    first(id) { let last=-1, same=0; return look(id,({calls})=>{ same=calls===last ? same+1 : 0; last=calls; return same===10; }); },
    /** It comes to look as it did on a new page. */
    async alike(id,fresh,when) {
      const now=await look(id,one=>one.calls===fresh.calls && apart(one,fresh)<4), where=`${id ?? "the valley"} ${when}`;
      assert.equal(now.calls,fresh.calls,`${where}: ${now.calls} things are drawn, and ${fresh.calls} on a new page`);
      assert.ok(apart(now,fresh)<4,`${where}: the light is ${apart(now,fresh).toFixed(1)} off`);
    }};
}

test("after many rounds of every world, and a lost graphics card, a page draws all that a new one does",{timeout:LONG ? 3600000 : 900000,skip},async()=>{
  const fresh=new Map(), page=await sit(), alike=(id,when)=>page.alike(id,fresh.get(id),when);
  try {
    // Every place for the first time, and nothing has gone wrong yet.
    const first=LONG ? await sit() : page;
    for (const id of PLACES) { await first.go(id); fresh.set(id,await first.first(id)); }
    if (LONG) first.close();
    for (let round=0;round<ROUNDS;round++) for (const [i,id] of PLACES.entries()) {
      await page.go(id);
      await alike(id,`in round ${round}`);
      // Nobody sees most of it from here, and it is there as well.
      await page.run(`company.whole(${JSON.stringify(id)},${at(id)})`);
      assert.deepEqual(page.errors,[],`${id ?? "the valley"} in round ${round}`);
      // Each time in other places, so that in the end every one of them has lost it.
      if (LONG ? i%ROUNDS===round : LOSE.includes(id)) { await page.run("company.lose()"); await alike(id,`after a loss, in round ${round}`); }
      if (LONG ? id : id===RIDE) { await page.draw(id,3,true); await page.go(null); await alike(null,`after a walk with a Tapper on ${id}, in round ${round}`); }
    }
    for (const id of LONG ? PLACES : [null]) { await page.go(id); await alike(id,"at the end"); }
    assert.deepEqual(page.errors,[]);
  } finally { page.close(); }
});
