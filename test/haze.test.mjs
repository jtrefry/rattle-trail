// SPDX-License-Identifier: MIT

// The air of a far world hides what is far away. What stands there goes over
// into what is behind it, and never into something paler: a tree in front of a
// dark hill was once a hole in that hill. A black wall shows nothing but haze.
import test from "node:test";
import assert from "node:assert/strict";
import { missing as skip, patience } from "../tools/chrome.mjs";
import { openStage } from "../tools/stage/stage.mjs";

/** Where the middle of each world is. */
const WORLDS={vesper:6000,plume:9000,thaw:12000,umbra:15000,hither:18000,yon:21000};
const realm=id=>{ const x=WORLDS[id]; return {id,name:id,ground:[x-640,x+640,-640,640],year:1e6,camp:{x,z:0},breathes:false,trails:[[x-600,-600,x-560,-600]],rings:[],cold:[],sources:[],places:[],creatures:[],rides:[],scenes:[],gravity:1,things:[],ledges:[]}; };

test("whatever the haze takes goes over into what stands behind it",{timeout:patience(400000),skip},async()=>{
  const stage=await openStage({width:200,height:130,smooth:false,realm});
  try {
    await stage.run(`window.dots=()=>{ const c=document.querySelector("canvas"),gl=c.getContext("webgl2"),all=new Uint8Array(4*c.width*c.height); gl.readPixels(0,0,c.width,c.height,gl.RGBA,gl.UNSIGNED_BYTE,all); return all; }, 1`);
    for (const [id,x] of Object.entries(WORLDS)) for (const phase of id==="vesper" ? [.2,.47,.75] : [.3]) {
      await stage.enter(id);
      for (const yaw of [0,90,180,270]) {
        const where=`on ${id}, looking to ${yaw} at ${phase}`, turn=yaw*Math.PI/180, look={x:x+30,z:120,yaw,pitch:12,phase,up:2.5};
        /** How many in a thousand of the dots over the ground are paler than without the wall, and how many are not the same. Small things that fly are never where they were. */
        const behind=async away=>{
          await stage.run(`stage.wall(${JSON.stringify([x+30+away*Math.sin(turn),120-away*Math.cos(turn)])},${yaw}), 1`);
          await stage.draw(id,look,1);
          return stage.run(`(()=>{ const now=dots().slice(${4*200*46}), was=window.empty.slice(${4*200*46}); let paler=0, other=0; now.forEach((one,i)=>{ if (one>was[i]+4) paler++; if (Math.abs(one-was[i])>4) other++; }); return {paler:1000*paler/now.length,other:1000*other/now.length}; })()`);
        };
        await stage.run("stage.wall(null), 1");
        await stage.draw(id,look,20);
        await stage.run("window.empty=dots(), 1");
        for (const away of [15,40,70,100,130]) {
          const {paler}=await behind(away);
          assert.ok(paler<40,`${where}, ${paler} of 1000 dots of something ${away} meters off are paler than what is behind it`);
        }
        // Where the haze lies low, the top of something tall is lost a little later. The camera sees 1.4 times as far as the haze.
        const lost=1.25*await stage.run("stage.scene.fog.far"), {other}=await behind(lost);
        assert.ok(other<40,`${where}, ${other} of 1000 dots of something ${lost} meters off can still be seen`);
      }
      await stage.run("stage.wall(null), 1");
    }
    assert.deepEqual(stage.errors,[]);
  } finally { stage.close(); }
});

test("the haze leaves the Sunstair to steer by, from the middle of the world",{timeout:patience(240000),skip},async()=>{
  const stage=await openStage({width:240,height:150,smooth:false,realm});
  try {
    await stage.enter("vesper");
    for (const phase of [.2,.47,.6]) {
      await stage.draw("vesper",{x:5800,z:-20,yaw:281,pitch:6,phase,up:2.4},20);
      // Its top stands in the middle of the picture, above every hill.
      const share=await stage.run(`(()=>{ const c=document.querySelector("canvas"),gl=c.getContext("webgl2"),wide=c.width/3|0,box=new Uint8Array(4*wide*5); gl.readPixels(wide,c.height/2|0,wide,5,gl.RGBA,gl.UNSIGNED_BYTE,box);
        const light=[]; for (let i=0;i<box.length;i+=4) light.push(box[i]+box[i+1]+box[i+2]); light.sort((a,b)=>a-b); return light[light.length*.03|0]/light[light.length>>1]; })()`);
      assert.ok(share<.53,`at ${phase} it is ${share} times as bright as the sky beside it`);
    }
    assert.deepEqual(stage.errors,[]);
  } finally { stage.close(); }
});

test("the Sunstair stands on its hill, from everywhere and at every hour",{timeout:patience(400000),skip},async()=>{
  const stage=await openStage({width:240,height:150,smooth:false,realm});
  try {
    await stage.enter("vesper");
    await stage.run(`window.dots=()=>{ const c=document.querySelector("canvas"),gl=c.getContext("webgl2"),all=new Uint8Array(4*c.width*c.height); gl.readPixels(0,0,c.width,c.height,gl.RGBA,gl.UNSIGNED_BYTE,all); return all; }, 1`);
    // Before the camp, in front of Sail Wood, from the far east, and high in the air. From nearer by the ground reaches as far as its foot, and hides the hill.
    for (const [x,z,up] of [[5958,-30,2.6],[5868,10,2.6],[6390,30,2.6],[5958,-30,20]]) for (const phase of [.2,.565,.8]) {
      const yaw=Math.atan2(5580-x,66+z)*180/Math.PI, look={x,z,yaw,pitch:up>9 ? -3 : 0,phase,up,fov:16};
      const seen=async on=>{ await stage.run(`stage.scene.getObjectByName("sunstair").children[0].visible=${on}, 1`); await stage.draw("vesper",look,12); };
      await seen(true);
      await stage.run("window.rock=dots(), 1");
      await seen(false);
      // How much of a difference it makes in the middle of the picture, in each row from the ground up.
      const rows=await stage.run(`(()=>{ const none=dots(), wide=240, rows=[]; for (let y=0;y<150;y++) { const all=[]; for (let x=114;x<126;x++) { const i=4*(y*wide+x); all.push(Math.abs(rock[i]-none[i])+Math.abs(rock[i+1]-none[i+1])+Math.abs(rock[i+2]-none[i+2])); } rows.push(all.sort((a,b)=>a-b)[6]); } return rows; })()`);
      const most=Math.max(...rows), foot=rows.findIndex(one=>one>2), step=Math.max(...rows.slice(foot,foot+2));
      assert.ok(most>60,`from ${[x,z,up]} at ${phase} one hardly sees it: ${rows}`);
      assert.ok(step<.3*most,`from ${[x,z,up]} at ${phase} it ends at once above the ground, as if it hung in the air: ${rows}`);
    }
    assert.deepEqual(stage.errors,[]);
  } finally { stage.close(); }
});
