// Copyright 2026 James Trefry
// SPDX-License-Identifier: MIT

// A bite, picture by picture, as somebody who stands beside it sees it. A
// neck is too quick to be judged in play, and here every moment is kept. The
// coil has to stay on the ground, and the mouth has to come to the leg.
//   node tools/stage/bite.mjs FILE.jpg [WAY [AWAY [SIZE]]]
// WAY is where the hiker stands, in radians from south, and AWAY is how far
// from the snake, in meters. Whoever watches looks east from behind the snake.
import {writeFileSync} from "node:fs";
import {SIX} from "./snakes.mjs";
import {openStage} from "./stage.mjs";

const [file,way=.2,away=1.1,size=1]=process.argv.slice(2).map((word,i)=>i ? Number(word) : word);
const stage=await openStage({company:true,width:900,height:600,smooth:false,realm:async()=>({})});

/** Runs in the page, with a clock that goes on only from one picture to the next. */
async function strip(look,way,away) {
  let now=performance.now()+1000, date=Date.now()+1000, bite=null;
  performance.now=()=>now;
  Date.now=()=>date;
  const canvas=document.querySelector("canvas"), wait=ms=>new Promise(done=>setTimeout(done,ms));
  const at={x:13,z:40}, facing=[Math.sin(way),Math.cos(way)];
  const moment=(ms,here=true)=>{
    now+=ms;
    date+=ms;
    const jumping=bite!==null && date<bite+850;
    const hiker=company.person({id:"them",x:at.x+away*facing[0],z:at.z+away*facing[1],facingX:-facing[0],facingZ:-facing[1],...(bite && {bites:1,bitten:{by:"snake",at:bite}})},1);
    const snake={...look,...at,id:"snake",stance:"coil",facingX:facing[0],facingZ:facing[1],jumping,jumpUntil:jumping ? bite+850 : 0,rattled:!bite,hidden:false,eating:false,...(bite && {threat:1.6})};
    company.see({x:at.x-2.8,z:at.z+.4},{hikers:[hiker],snakes:here ? [snake] : []});
  };
  while (!company.enter(null)) await wait(50);
  // Everybody is made in the background. The snake is there once the map of its skin is on the card.
  let maps=0;
  for (let same=0;same<30;) { moment(33,false); await wait(100); same=company.pictures()===maps ? same+1 : 0; maps=company.pictures(); }
  while (company.pictures()===maps) { moment(33); await wait(100); }
  for (let i=0;i<60;i++) moment(33);
  canvas.setPointerCapture=()=>{};
  for (const [type,y] of [["down",300],["move",455],["up",455]]) canvas.dispatchEvent(new PointerEvent("pointer"+type,{pointerId:1,clientX:450,clientY:y,pointerType:"mouse"}));
  for (let i=0;i<60;i++) moment(33);
  const [wide,high]=[320,214], sheet=document.createElement("canvas"), pen=sheet.getContext("2d");
  sheet.width=6*wide;
  sheet.height=6*high;
  pen.font="16px sans-serif";
  pen.fillStyle="#fff";
  bite=date;
  for (let i=0;i<36;i++) {
    moment(33);
    canvas.getContext("webgl2").finish();
    const [x,y]=[wide*(i%6),high*Math.floor(i/6)], w=.9*canvas.width, h=w*high/wide;
    pen.drawImage(canvas,(canvas.width-w)/2,(canvas.height-h)/2,w,h,x,y,wide,high);
    pen.fillText(`${date-bite} ms`,x+6,y+18);
  }
  return sheet.toDataURL("image/jpeg",.92).split(",")[1];
}

writeFileSync(file,Buffer.from(await stage.run(`(${strip})(${JSON.stringify({...SIX[2],size})},${way},${away})`),"base64"));
if (stage.errors.length) console.log([...new Set(stage.errors)].join("\n"));
stage.close();
process.exit(0);
