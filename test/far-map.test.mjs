// SPDX-License-Identifier: MIT
import test from "node:test";
import assert from "node:assert/strict";
import { drawRealm, realmKey } from "../src/client/far-map.ts";

globalThis.Path2D=class { ellipse() {} moveTo() {} quadraticCurveTo() {} };

/** As much of a canvas as a map needs. It remembers the names, the dashes, and how far each word reaches. */
function paper(width) {
  const names=[], dashes=[];
  const canvas={width:0,height:0,clientWidth:Math.min(896,width-48)}, own={canvas,font:""};
  const wide=text=>text.length*.56*parseFloat(own.font.replace(/^\D*/,""));
  const kept={measureText:text=>({width:wide(text)}),fillText:(text,x,line)=>names.push({text,left:x-wide(text)/2,right:x+wide(text)/2,line}),setLineDash:all=>dashes.push(all.length)};
  const ctx=new Proxy(own,{get:(_,key)=>own[key] ?? kept[key] ?? (()=>{}),set:(_,key,value)=>{ own[key]=value; return true; }});
  canvas.getContext=()=>ctx;
  globalThis.innerWidth=width;
  return {canvas,names,dashes};
}

const X=6000, place=(id,name,x,z)=>({id,name,at:{x:X+x,z},range:30});
/** Vesper's own shape, where the camp, a wood, and a shelf are close together. */
const vesper=cold=>({id:"vesper",name:"Vesper",ground:[X-640,X+640,-220,220],camp:{x:X,z:0},trails:[[X-600,4,X,4],[X,4,X+560,60]],sources:[[X-120,20],[X-60,-10]],
  rings:[[X,-6],[X+540,60]],cold,places:[place("wood","Sail Wood",-96,48),place("dark","The Long Dark",540,60),place("near","Bell Hollow",70,-90)],
  ledges:[{id:"shelf",name:"The High Shelf",shelf:{x:X-250,z:45}}]});
const draw=(world,known,width,goal=null)=>{ const at=paper(width); drawRealm(at.canvas,world,{x:X,z:0,there:{fallen:null}},known,goal,()=>{}); return at; };

test("a map speaks of a ring that leads on only when it does",()=>{
  const shut=vesper([[X+540,60]]), open=vesper([]), all=()=>true;
  assert.match(realmKey(open,all),/leads on from here/);
  assert.doesNotMatch(realmKey(shut,all),/leads on|broken/);
  assert.ok(draw(open,all,1440).dashes.includes(2));
  assert.ok(!draw(shut,all,1440).dashes.includes(2),"no broken ring is drawn");
  assert.ok(draw(shut,()=>false,1440).names.some(({text})=>text==="?"),"the place is still there to be found");
});

test("no two names on a map run into each other, on a computer or a phone",()=>{
  for (const width of [1440,390]) for (const goal of [null,{x:X-90,z:44,about:40},{x:X-52,z:32}]) {
    const {names}=draw(vesper([]),()=>true,width,goal);
    for (const name of ["Camp","Sail Wood","The High Shelf","Bell Hollow","The Long Dark"]) assert.ok(names.some(({text})=>text===name),name);
    names.forEach((one,i)=>names.slice(i+1).forEach(other=>{
      const apart=Math.max(one.left,other.left)-Math.min(one.right,other.right);
      assert.ok(Math.abs(one.line-other.line)>=24 || apart>=12,`${one.text} and ${other.text} at ${width}: ${apart}`);
    }));
  }
});
