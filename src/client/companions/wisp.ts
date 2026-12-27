// Copyright 2026 James Trefry
// SPDX-License-Identifier: MIT

// Stella the star wisp. Somebody who has gathered what fell from the sky is
// followed by a small star: five soft points, two eyes that look where you are,
// and a tail of light that shows where it has been.
import * as THREE from "three";
import type { Companion, Grounds } from "../worlds/painter.ts";
import { oneBody } from "../worlds/one-body.ts";
import { phone } from "../worlds/painter.ts";
import { matte, painted, put } from "../worlds/props.ts";
import { lights } from "./lights.ts";
import { keepHeel } from "./heel.ts";
import type { Walker } from "./heel.ts";

/** From its middle to the end of a point, in meters, and how thick it is. */
const POINT=.135, THICK=.052;
/** How many sparks its tail has, and how many seconds behind it the last one is. */
const TAIL=phone ? 14 : 22, BEHIND=1.1;
/** How high it floats over the ground beside a hiker, and beside a snake, in meters. */
const HIGH=1.55, LOW=.5;
const COLD=0x9cc4ff, WARM=new THREE.Color(0xfff3cf), TIP=new THREE.Color(0xa9cdff);

/** A star like a small cushion. */
function star() {
  const around=phone ? 50 : 90, rings=phone ? 7 : 12, shape=new THREE.SphereGeometry(1,around,rings*2), spots=shape.attributes.position!, shades=new Float32Array(3*spots.count), tint=new THREE.Color();
  for (let i=0;i<spots.count;i++) {
    // The ball lies on its side: its poles are the middle of the star, in front and behind.
    const y=spots.getY(i), out=Math.sqrt(Math.max(0,1-y*y)), a=Math.atan2(spots.getZ(i),spots.getX(i)), point=(.5+.5*Math.cos(5*a))**1.5;
    const far=POINT*out*(.5+.5*point);
    spots.setXYZ(i,Math.sin(a)*far,Math.cos(a)*far,THICK*Math.sign(y)*Math.abs(y)**.8*(1-.15*point*out));
    tint.copy(WARM).lerp(TIP,THREE.MathUtils.smoothstep(far,.05,POINT));
    shades.set([tint.r,tint.g,tint.b],3*i);
  }
  shape.setAttribute("color",new THREE.BufferAttribute(shades,3));
  shape.computeVertexNormals();
  return shape;
}

/** The star, with its face to +z. */
export function stella() {
  const face=new THREE.Group(), eyes=[-1,1].map(side=>{
    const eye=new THREE.Group();
    eye.position.set(side*.026,.012,THICK*.9);
    put(eye,new THREE.SphereGeometry(1,12,8).scale(.0085,.0135,.006),matte(0x17203c,{roughness:.1}));
    put(eye,new THREE.SphereGeometry(.003,6,4),matte(0xffffff,{emissive:0xffffff,emissiveIntensity:1}),side*.002+.002,.006,.0055);
    face.add(eye);
    return eye;
  });
  put(face,star(),painted({roughness:.5,emissive:0xffe9b8,emissiveIntensity:.3}));
  for (const side of [-1,1]) put(face,new THREE.SphereGeometry(1,10,6).scale(.009,.005,.003),matte(0xffb3a0,{roughness:.8,emissive:0xff9d8a,emissiveIntensity:.25}),side*.043,-.008,THICK*.8);
  return {face,eyes};
}

export function wisp({dot,ground,water,free}: Grounds): Companion {
  const group=new THREE.Group(), body=new THREE.Group(), {face,eyes}=stella();
  body.add(face);
  const tail=lights(dot,TAIL+1,.2), halo=lights(dot,1,.85), me: Walker={x:0,z:0,vx:0,vz:0}, heel=keepHeel({side:.8,ahead:.45,leash:1.6,heavy:.32},free);
  group.add(oneBody(body),tail.points,halo.points);
  // Where it has been, the newest first.
  const past=Array.from({length:TAIL+1},()=>new THREE.Vector3()), at=new THREE.Vector3();
  let way=0, high=NaN, since=0, blinks=2, loop=0;
  return {group,fly:0,side:0,tick() {},leave() { tail.dispose(); halo.dispose(); },lives({owner,dt,time,still,found,bright}) {
    const {rest,jumped}=heel(owner,me,dt);
    me.x+=me.vx*dt;
    me.z+=me.vz*dt;
    // It does a somersault around itself when you find something.
    if (found) loop=1;
    loop=Math.max(0,loop-dt*.9);
    const sway=still ? 0 : 1, wants=Math.max(ground(me.x,me.z),water(me.x,me.z) ?? -Infinity)+(owner.low ? LOW : HIGH)+sway*.07*Math.sin(time*1.4);
    if (jumped || !Number.isFinite(high)) high=wants;
    high+=(wants-high)*(1-Math.exp(-dt*5));
    at.set(me.x+sway*.05*Math.sin(time*.9),high,me.z+sway*.05*Math.cos(time*1.1));
    if (jumped) for (const one of past) one.copy(at);
    since+=dt;
    if (since>BEHIND/TAIL) { since%=BEHIND/TAIL; past.unshift(past.pop()!.copy(at)); }
    const pace=Math.hypot(me.vx,me.vz), to=pace>.4 && !rest ? Math.atan2(me.vx,me.vz) : Math.atan2(owner.x-at.x,owner.z-at.z), off=to-way;
    way+=Math.atan2(Math.sin(off),Math.cos(off))*(1-Math.exp(-dt*4));
    group.position.copy(at);
    body.rotation.set(Math.min(.5,pace*.12),way,0,"YXZ");
    face.rotation.z=sway*.14*Math.sin(time*1.9)+2*Math.PI*THREE.MathUtils.smootherstep(loop,0,1);
    blinks-=dt;
    if (blinks<-.13) blinks=1.6+(time*7.3%3);
    for (const eye of eyes) eye.scale.y=blinks<0 && !still ? .12 : 1;
    // In daylight it is a pale thing with a face. In the dark it is a star.
    const dark=1-.6*Math.min(1,bright), twinkles=still ? 1 : 1+.12*Math.sin(time*5.1)*Math.sin(time*3.3);
    halo.set(0,0,0,0,COLD,.5*dark*twinkles);
    for (const [i,one] of past.entries()) {
      const left=1-i/(TAIL+1), drift=sway*.05*(1-left);
      tail.set(i,one.x-at.x+drift*Math.sin(time*2+i*1.9),one.y-at.y-.22*(1-left)**2+drift*Math.cos(time*1.6+i*2.3),one.z-at.z,i%3 ? COLD : 0xfff0c0,left*left*dark*(i%2 ? .5 : .85));
    }
  }};
}
