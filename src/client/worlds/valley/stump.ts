// Copyright 2026 James Trefry
// SPDX-License-Identifier: MIT

// The top of one stump. It is a little wider than the stump, like a brim, and
// that is all there is to see until somebody is polite to it.
import * as THREE from "three";
import { standardSurface } from "../../maps.ts";
import { picture } from "../ink.ts";
import { rise, speck } from "../painter.ts";
import { matte, put } from "../props.ts";
import { playing } from "../scene.ts";
import type { Build } from "./setting.ts";

/** How far up a stump is cut, and how thick a slice it takes off for you. */
const CUT=.535, THICK=.075, WIDE=.335;

/** Sawn wood, with a ring for each year. */
const rings=()=>picture(256,256,pen=>{
  pen.fillStyle="#b98f5c"; pen.fillRect(0,0,256,256);
  for (let year=24;year>0;year--) {
    pen.beginPath();
    for (let i=0;i<=60;i++) {
      const a=i/60*Math.PI*2, r=year*5.1*(1+.05*Math.sin(a*3+year*.12)+.03*Math.cos(a*5));
      pen.lineTo(122+Math.cos(a)*r,131+Math.sin(a)*r);
    }
    pen.lineWidth=1.2+1.6*speck(year,3);
    pen.strokeStyle=`rgba(92,56,28,${(.35+.4*speck(year,5)).toFixed(2)})`;
    pen.stroke();
  }
  // It has dried since, and split.
  pen.strokeStyle="#4a2f1b"; pen.lineWidth=3;
  for (const a of [.4,2.7,4.4]) { pen.beginPath(); pen.moveTo(122+Math.cos(a)*22,131+Math.sin(a)*22); pen.lineTo(122+Math.cos(a+.05)*124,131+Math.sin(a+.05)*124); pen.stroke(); }
});

export const stumpTop: Build=(at,{forest,sound})=>{
  const object=new THREE.Group(), hat=new THREE.Group(), sawn=matte(0xffffff,{map:rings(),roughness:.9});
  const slice=new THREE.CylinderGeometry(WIDE*.97,WIDE,THICK,30,1), spots=slice.attributes.position!;
  for (let i=0;i<spots.count;i++) {
    const x=spots.getX(i), z=spots.getZ(i), a=Math.atan2(z,x), n=1+.03*Math.sin(3*a+1)+.022*Math.cos(7*a);
    spots.setXYZ(i,x*n,spots.getY(i),z*n);
  }
  slice.computeVertexNormals();
  const bark=standardSurface(forest.maps.bark,{bumpScale:.14}), top=new THREE.Mesh(slice,[bark,sawn,sawn]);
  top.castShadow=true;
  top.position.y=THICK/2;
  hat.add(top);
  object.add(hat);
  // What it wears the hat over is the same wood, and has not seen the sun.
  const head=put(object,new THREE.CircleGeometry(.287,28).rotateX(-Math.PI/2),matte(0xe2c79c,{map:sawn.map}),0,.578,0);
  const axis=new THREE.Vector3(), way={x:0,z:1};
  let creaked="";
  return {object,move(now) {
    const scene=playing(now,"polite-stump"), {you,view}=now;
    head.visible=scene!==null;
    if (!scene) { hat.position.set(0,CUT,0); hat.quaternion.identity(); creaked=""; return; }
    // It turns to whoever tipped theirs, and stays with them.
    if (scene.since("tip")<0) {
      const they=[you,...view.hikers].filter(one=>one.says?.does==="hat").sort((a,b)=>Math.hypot(a.x-at.x,a.z-at.z)-Math.hypot(b.x-at.x,b.z-at.z))[0] ?? you;
      const x=they.x-at.x, z=they.z-at.z, away=Math.hypot(x,z) || 1;
      way.x=x/away; way.z=z/away;
    }
    const up=scene.through("tip",.55)*(1-rise(.15,.75,scene.since("back"))), bow=rise(.3,.95,scene.since("tip"))*(1-rise(-.25,.35,scene.since("back")));
    // Up first, then over, by the edge that is nearest to them.
    hat.position.set(way.x*.1*bow,CUT+.15*up+.05*bow,way.z*.1*bow);
    hat.quaternion.setFromAxisAngle(axis.set(way.z,0,-way.x),.72*bow);
    const step=scene.since("back")>.6 ? "down" : scene.since("tip")>0 ? "up" : "";
    if (step && step!==creaked) {
      if (step==="up") { sound.tone(148,.34,.05,"sawtooth",205); sound.rustle(.3,.05,900); } else { sound.tone(112,.12,.16,"sine",64); sound.rustle(.08,.07,520); }
    }
    creaked=step;
  }};
};
