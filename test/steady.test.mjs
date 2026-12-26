// Copyright 2026 James Trefry
// SPDX-License-Identifier: MIT

// Nobody may be missing for one picture. A snake lies still while a phone draws
// it again and again, from where one version of it takes over from another. In
// a slow page it moves in several small steps for each picture.
import test from "node:test";
import assert from "node:assert/strict";
import { missing as skip } from "../tools/chrome.mjs";
import { SIX } from "../tools/stage/snakes.mjs";
import { openStage } from "../tools/stage/stage.mjs";

const X=5656, PICTURES=40, realm=()=>({id:"vesper",name:"vesper",ground:[5360,6640,-240,240],year:1e6,camp:{x:6000,z:0},breathes:false,trails:[],rings:[],sources:[],places:[],creatures:[],rides:[],scenes:[],gravity:1,things:[],ledges:[]});

test("a snake that lies still is there in every picture, from near and from far",{timeout:400000,skip},async()=>{
  // A busy card loses things by itself when edges are smooth, and this is about the game.
  const stage=await openStage({phone:true,realm,smooth:false});
  try {
    await stage.enter("vesper");
    for (const away of [8,15,25]) for (const steps of [1,3]) {
      const look={x:X,z:0,phase:.72,dials:[0,0,0],pitch:-Math.atan2(1.55,away)*180/Math.PI};
      const lay=many=>stage.run(`stage.lay(${JSON.stringify([{look:SIX[1],x:X,z:-away,turn:1}].slice(0,many))})`);
      /** Draws it again and again. In each picture, how many dots round the middle are not as they were in the first one with no snake? */
      const drawn=pictures=>stage.run(`(()=>{
        const canvas=document.querySelector("canvas"), small=document.createElement("canvas"), pen=small.getContext("2d",{willReadFrequently:true}), [wide,high]=[90,60], counts=[];
        small.width=wide; small.height=high;
        for (let i=0;i<${pictures};i++) {
          stage.draw("vesper",${JSON.stringify(look)},${steps});
          pen.drawImage(canvas,(canvas.width-wide)/2,(canvas.height-high)/2,wide,high,0,0,wide,high);
          const {data}=pen.getImageData(0,0,wide,high);
          if (window.bare===undefined) window.bare=data;
          let count=0;
          for (let k=0;k<data.length;k+=4) if (Math.abs(data[k]-bare[k])+Math.abs(data[k+1]-bare[k+1])>70) count++;
          counts.push(count);
        }
        return counts;
      })()`);
      await lay(0);
      await stage.run("window.bare=undefined");
      await drawn(1);
      await lay(1);
      // One version takes over from another in the first pictures.
      const dots=(await drawn(40+PICTURES)).slice(40), usual=dots.toSorted((a,b)=>a-b)[PICTURES>>1];
      assert.ok(usual>30,`there is no snake to be seen ${away} m away: ${usual} dots`);
      assert.equal(dots.filter(count=>count<.6*usual).length,0,`${away} m away, when it moves in ${steps} steps for each picture`);
    }
  } finally { stage.close(); }
});
