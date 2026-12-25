// Copyright 2026 James Trefry
// SPDX-License-Identifier: MIT

// The big lamp at each camp, when somebody flashes it. On Hither that is a
// player. On Yon it is whoever does the repairs, who comes running.
import * as THREE from "three";
import { rise } from "../painter.ts";
import type { Now, Stage } from "../painter.ts";
import { playing } from "../scene.ts";
import { flashes } from "./faraway.ts";
import { neighbor } from "./neighbor.ts";
import { LAMP_UP, TWIN } from "./sky.ts";

/** Where the lamp stands, from the middle of the camp, and how high its flame is. The server's `LAMP` is where somebody stands to reach it. */
export const LAMP={x:7,z:6.4,high:LAMP_UP};
/** The way from behind the tent to the lamp, and round it to where its handle is. */
const PATH=[[-7.6,-4.4],[-2.2,1.8],[2.6,5.4],[5.6,7.2]] as const;

export function bigLamp({group,cast,sound,height}: Stage,middle: { x: number; z: number },here: "hither" | "yon") {
  const flame=new THREE.Vector3(middle.x+LAMP.x,height(middle.x,middle.z)+LAMP.high,middle.z+LAMP.z).addScaledVector(TWIN,.3), LONG=46;
  // Light has no edges in clean air. This much of it can be seen because it is damp.
  const beam=new THREE.Mesh(new THREE.CylinderGeometry(4.4,.6,LONG,36,24,true).translate(0,LONG/2,0),new THREE.ShaderMaterial({
    transparent:true,depthWrite:false,blending:THREE.AdditiveBlending,uniforms:{much:{value:0}},
    vertexShader:"varying vec3 n,eye;varying float far;void main(){vec4 at=modelViewMatrix*vec4(position,1.);n=normalMatrix*normal;eye=-at.xyz;far=position.y/"+LONG.toFixed(1)+";gl_Position=projectionMatrix*at;}",
    // It is thickest in the middle, wherever somebody looks at it from, and it thins out along the way.
    fragmentShader:"uniform float much;varying vec3 n,eye;varying float far;void main(){float deep=abs(dot(normalize(n),normalize(eye)));gl_FragColor=vec4(vec3(1.,.8,.48)*much*(.62*smoothstep(0.,.55,deep)+.5*pow(deep,7.))*pow(1.-far,1.7)*smoothstep(0.,.012,far),1.);}",
  }));
  beam.position.copy(flame);
  beam.quaternion.setFromUnitVectors(new THREE.Vector3(0,1,0),TWIN);
  // And what it does to an eye that looks into it.
  const dazzle=new THREE.Mesh(new THREE.PlaneGeometry(2,2),new THREE.ShaderMaterial({
    transparent:true,depthWrite:false,blending:THREE.AdditiveBlending,uniforms:{much:{value:0}},
    vertexShader:"varying vec2 v;void main(){v=uv*2.-1.;vec4 at=modelViewMatrix*vec4(0.,0.,0.,1.);at.xy+=position.xy*3.4;at.z+=.9;gl_Position=projectionMatrix*at;}",
    fragmentShader:"uniform float much;varying vec2 v;void main(){float d=max(0.,1.-length(v));gl_FragColor=vec4(vec3(1.,.86,.6)*(pow(d,3.)*.9+pow(d,14.)*2.+.35*max(0.,1.-18.*abs(v.x*v.y))*d*d)*much,1.);}",
  }));
  dazzle.position.copy(flame);
  dazzle.frustumCulled=false;
  const all=new THREE.Group();
  all.add(beam,dazzle);
  all.visible=false;
  group.add(all);
  const them=neighbor("lamplighter"), way=new THREE.CatmullRomCurve3(PATH.map(([x,z])=>new THREE.Vector3(middle.x+x,0,middle.z+z)),false,"centripetal"), at=new THREE.Vector3();
  let before=-1;
  return (now: Now)=>{
    const play=playing(now,here==="hither" ? "lamp" : "hither/lamp");
    all.visible=false;
    if (!play || Math.hypot(now.you.x-middle.x,now.you.z-middle.z)>110) { before=-1; return; }
    if (before<0 || play.age<before-1) before=play.age<2 ? 0 : play.age;
    const age=here==="hither" ? play.since("flash") : play.since("answer"), on=flashes(age,now.still), near=Math.hypot(now.you.x-flame.x,now.you.z-flame.z)<30;
    // A shutter, and what a hand sounds like on it.
    for (const from of now.still ? [0] : [0,1.15,2.3]) {
      const then=age-(play.age-before);
      if (near && then<from && age>=from) { sound.rustle(.05,.09,2600); sound.tone(170,.12,.05,"square",120); }
      if (near && then<from+.62 && age>=from+.62) sound.rustle(.04,.05,1700);
    }
    before=Math.max(before,play.age);
    all.visible=on>.01;
    beam.material.uniforms.much!.value=on;
    dazzle.material.uniforms.much!.value=on;
    if (here==="hither") return;
    // They come out from behind the tent, flash it, wave, and go back to whatever they were mending.
    const comes=rise(.2,4.2,play.age), goes=rise(play.lasts-5.5,play.lasts-.3,play.age), share=comes*(1-goes), waves=rise(.2,.9,play.since("waves"))*(1-rise(play.lasts-7,play.lasts-6,play.age));
    if (share<=0) return;
    way.getPointAt(Math.min(1,share),at);
    const swing=now.still ? .3 : .3*Math.sin(now.time*6.5), pulls=rise(-.2,.2,age)*(1-rise(3.4,3.9,age));
    const up=waves>0 ? {x:.42+.32*swing,y:1.98,z:.12} : {x:.16,y:1.5+.1*on,z:.46};
    cast.push(them.part(at.x,at.z,share<.98,{faces:goes>0 ? {x:at.x+(way.getPointAt(Math.max(0,share-.05)).x-at.x)*9,z:at.z+(way.getPointAt(Math.max(0,share-.05)).z-at.z)*9} : waves>0 ? {x:at.x+TWIN.x*20,z:at.z+TWIN.z*20} : share>.97 ? {x:flame.x,z:flame.z} : way.getPointAt(Math.min(1,share+.05)).setY(0),hand:up,steady:Math.max(waves,pulls)}));
  };
}
