// Copyright 2026 James Trefry
// SPDX-License-Identifier: MIT

// Six small things, half of them from the other side.
import * as THREE from "three";
import { matte, put } from "../props.ts";

const make=(fill: (group: THREE.Group) => void)=>()=>{ const group=new THREE.Group(); fill(group); return group; };

/** A feather that shows only in one color of shadow. */
const feather=(vane: number,edge: number)=>make(group=>{
  const shape=new THREE.Shape();
  shape.moveTo(0,-.12);
  shape.bezierCurveTo(.1,-.04,.08,.12,0,.18);
  shape.bezierCurveTo(-.06,.1,-.08,-.04,0,-.12);
  put(group,new THREE.ShapeGeometry(shape,10),matte(vane,{side:THREE.DoubleSide,roughness:.5}));
  put(group,new THREE.CylinderGeometry(.004,.007,.34,5),matte(0xf1ead8),0,0,.004);
  for (let i=0;i<4;i++) put(group,new THREE.BoxGeometry(.09-.012*i,.012,.003),matte(edge),0,-.04+.05*i,.003).rotation.z=.35;
});

export const finds: Record<string, () => THREE.Object3D>={
  blueback:feather(0x3f7fc4,0x163a66),
  goldback:feather(0xe0a63a,0x7a4a14),
  mirrorsalt:make(group=>{
    const pane=put(group,new THREE.CylinderGeometry(.15,.15,.025,6),matte(0xf4f7f8,{metalness:.7,roughness:.08}));
    pane.rotation.x=Math.PI/2-.2;
    for (let i=0;i<4;i++) put(group,new THREE.BoxGeometry(.035,.035,.035),matte(0xffffff,{roughness:.3}),-.09+.06*i,-.13+.015*(i%2),.03).rotation.set(i,i*2,0);
  }),
  highshell:make(group=>{
    for (let i=0;i<6;i++) put(group,new THREE.TorusGeometry(.075-.011*i,.036-.005*i,8,18),matte(i===1 || i===3 ? 0x2f7f92 : 0xf0dccb,{roughness:.3}),0,-.07+.04*i,0).rotation.x=Math.PI/2;
    put(group,new THREE.ConeGeometry(.02,.06,8),matte(0xf0dccb),0,.17,0);
  }),
  twodial:make(group=>{
    const face=put(group,new THREE.CylinderGeometry(.15,.16,.03,28),matte(0xb0a48c));
    face.rotation.x=Math.PI/2-.3;
    for (const [turn,color] of [[.5,0x4f8fd8],[-.6,0xe2893a]] as const) {
      const hand=put(group,new THREE.BoxGeometry(.014,.13,.012),matte(color,{emissive:color,emissiveIntensity:.3}),.06*Math.sin(turn),.06*Math.cos(turn),.04);
      hand.rotation.z=-turn;
    }
    put(group,new THREE.ConeGeometry(.02,.1,4),matte(0xd8b23a,{metalness:.7,roughness:.3}),0,0,.07).rotation.x=Math.PI/2;
  }),
  oldpost:make(group=>{
    put(group,new THREE.BoxGeometry(.3,.2,.015),matte(0xe9dcbb));
    const flap=new THREE.Shape();
    flap.moveTo(-.15,.1); flap.lineTo(.15,.1); flap.lineTo(0,-.01);
    put(group,new THREE.ShapeGeometry(flap),matte(0xd8c79f,{side:THREE.DoubleSide}),0,0,.01);
    put(group,new THREE.CylinderGeometry(.028,.028,.012,14),matte(0xa8323a,{roughness:.4}),0,0,.014).rotation.x=Math.PI/2;
    // The arrow is so that the post knows which way is up.
    put(group,new THREE.ConeGeometry(.018,.04,3),matte(0x33507a),.11,-.05,.012);
  }),
};
