// Copyright 2026 James Trefry
// SPDX-License-Identifier: MIT

// At the Sleepers somebody has left a night light on, and three of the small
// ones have kicked off their moss. Whoever comes by can put it back. Then one
// sees that the one under it breathes, very slowly, all winter.
import * as THREE from "three";
import { faceWest, noise, rise, speck } from "../painter.ts";
import type { Model, Now, Stage } from "../painter.ts";
import { limb, lump, matte, painted, put, weld } from "../props.ts";
import { playing } from "../scene.ts";
import { writing } from "../writing.ts";
import { mossy } from "./land.ts";
import { isFrozen, phone, season, X } from "./seasons.ts";
import { steam } from "./steam.ts";

/** The same three as `KICKED` in thaw.rt, and where the lamp stands. */
const KICKED=[[281.5,48.05],[285.25,48.05],[287.75,50.65]] as const, LAMP={x:X+277.6,z:53,high:5.6,out:1.15};

/** A blanket of moss, 1 wide, that hangs over whatever is under it. */
function blanket(seed: number) {
  const shape=new THREE.SphereGeometry(.56,phone ? 14 : 24,phone ? 6 : 10,0,2*Math.PI,0,Math.PI/2), at=shape.attributes.position!;
  for (let i=0;i<at.count;i++) {
    const x=at.getX(i), y=at.getY(i), z=at.getZ(i), out=Math.hypot(x,z)/.56, ragged=1+.1*noise(x*5+seed*3,z*5)*rise(.6,1,out);
    at.setXYZ(i,x*ragged,.27*(y/.56)**.6+.035*noise(x*7+seed,z*7),z*ragged);
  }
  shape.computeVertexNormals();
  const one=new THREE.Mesh(mossy(shape),painted({roughness:1,side:THREE.DoubleSide}));
  one.castShadow=!phone;
  one.receiveShadow=true;
  return one;
}

/** A larch that was bent into a crook, with a paper lamp on it as large as a full moon. The light itself comes from `tucks`. */
export const nightLight: Model=()=>{
  const one=new THREE.Group(), parts=new THREE.Group(), {high,out}=LAMP;
  put(parts,limb([[0,-.4,0],[.05,1.6,.04],[-.04,3.6,0],[.02,high+.2,0],[.35,high+.95,0],[.85,high+1.05,0],[out,high+.72,0]],.13,.05,8,16),matte(0x6b4e38));
  put(parts,limb([[out,high+.72,0],[out,high+.45,0]],.02,.02,5,2),matte(0xcbb88e));
  for (let i=0;i<6;i++) put(parts,lump(.24,i+40,.25,2),matte(0x7b8088),.36*Math.sin(i*1.05),.03,.36*Math.cos(i*1.05)).scale.y=.7;
  for (let i=0;i<9;i++) put(parts,new THREE.TorusGeometry(Math.max(.03,.5*Math.sin(Math.PI*(i+.5)/9)),.012,4,24).rotateX(Math.PI/2),matte(0xa8895a),out,high+.5*Math.cos(Math.PI*(i+.5)/9),0);
  one.add(weld(parts));
  const board=writing(["SHH"],{wide:.8,high:.36,paper:"#d8bd90",seed:71,lit:.2});
  board.position.set(.03,1.55,.13);
  one.add(board);
  return faceWest(one);
};

export function tucks({group,height,sound}: Stage) {
  // The lamp. In summer nobody needs it, so it is only paper.
  const paper=new THREE.MeshStandardMaterial({color:0xf3e3bd,emissive:0xffb24a,roughness:.9}), ground=height(LAMP.x,LAMP.z), moon=put(group,new THREE.SphereGeometry(.5,22,16),paper,LAMP.x,ground+LAMP.high,LAMP.z-LAMP.out);
  const shine=new THREE.Mesh(new THREE.PlaneGeometry(1,1),new THREE.ShaderMaterial({transparent:true,depthWrite:false,blending:THREE.AdditiveBlending,uniforms:{much:{value:0}},
    vertexShader:"varying vec2 over; void main(){ over=uv*2.-1.; vec4 at=modelViewMatrix*vec4(0.,0.,0.,1.); at.xy+=position.xy*(7.+.05*max(0.,-at.z)); gl_Position=projectionMatrix*at; }",
    fragmentShader:"uniform float much; varying vec2 over; void main(){ float r=length(over); gl_FragColor=vec4(vec3(1.,.72,.34)*much*(pow(max(0.,1.-r),2.6)*.75+.5*smoothstep(.16,.05,r)),1.); }"}));
  shine.position.copy(moon.position);
  shine.renderOrder=8;
  shine.frustumCulled=false;
  group.add(shine);

  const beds=KICKED.map(([x,z],i)=>{
    const moss=blanket(i+1), home=new THREE.Vector3(X+x,height(X+x,z)+.1,z), turn=2.2+i*2.1, off=new THREE.Vector3(home.x+.86*Math.sin(turn),height(X+x+.86*Math.sin(turn),z+.86*Math.cos(turn))-.02,z+.86*Math.cos(turn));
    group.add(moss);
    return {moss,home,off,put:0,here:false};
  });
  const sigh=steam(group,phone ? 5 : 9);
  let which=-1, sighed=false;
  return (now: Now)=>{
    const {focus,dt,time,you,view}=now, scene=playing(now,"tuck"), lit=season.snow.value;
    paper.emissiveIntensity=lit*(1.05+.05*Math.sin(time*1.3));
    shine.visible=lit>.02;
    (shine.material.uniforms.much as { value: number }).value=lit*(.8+.06*Math.sin(time*1.3));
    if (!scene) { which=-1; sighed=false; }
    else if (which<0) {
      // Whoever tucked one in stands beside it.
      const near=(spot: { x: number; z: number })=>beds.map(({home})=>Math.hypot(home.x-spot.x,home.z-spot.z)), all=scene.mine ? [near(you)] : (view.hikers ?? []).map(near);
      const least=beds.map((_,i)=>Math.min(9,...all.map(away=>away[i]!)));
      which=least.indexOf(Math.min(...least));
      beds[which]!.here=true;
    }
    // They kick it off again when it gets warm, and once more every winter.
    const near=Math.hypot(focus.x-beds[0]!.home.x,focus.z-beds[0]!.home.z)<90;
    beds.forEach((bed,i)=>{
      const {moss,home,off}=bed;
      if (!isFrozen()) bed.here=false;
      const goes=scene && i===which ? rise(.2,2.2,scene.since("over")) : bed.here ? 1 : 0;
      bed.put+=(goes-bed.put)*Math.min(1,dt*9);
      const on=bed.put, breath=on*.5*(1+Math.sin(time*1.15+i));
      moss.visible=near;
      moss.position.lerpVectors(off,home,on);
      moss.position.y+=.75*Math.sin(Math.PI*on);
      moss.rotation.set(.12*(1-on)+.7*Math.sin(Math.PI*on),i*1.7,.1*(1-on));
      moss.scale.set(1+.02*breath,(.42+.72*on)*(1+.14*breath),1+.02*breath);
    });
    const t=scene ? scene.since("sighs") : -1, bed=beds[which];
    sigh.cloud.visible=t>0 && t<4;
    if (!bed || t<=0) return;
    if (!sighed) { sighed=true; sound.tone(720,.9,.05,"sine",390); sound.rustle(1.1,.06,1900,.05); }
    sigh.each((i,set)=>{ const age=t-.09*i; if (age>0 && age<2.6) set(bed.home.x+.1*Math.sin(i*2)+.12*age,bed.home.y+.34+.3*age,bed.home.z-.35-.12*age+.08*speck(i,2),.12+.3*age,.4*rise(0,.2,age)*(1-rise(.9,2.6,age))); });
  };
}
