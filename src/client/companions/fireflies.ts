// Copyright 2026 James Trefry
// SPDX-License-Identifier: MIT

// A lantern of fireflies: seven small beetles with a lamp at the end of each.
// They blink as they please while you walk. When you stand still for a while
// they find one beat together, as some of them really do.
import * as THREE from "three";
import { cord, loft } from "../worlds/loft.ts";
import { oneBody } from "../worlds/one-body.ts";
import type { Companion, Grounds } from "../worlds/painter.ts";
import { phone } from "../worlds/painter.ts";
import { matte, put } from "../worlds/props.ts";
import { flutter, roomy } from "./flutter.ts";
import { lights } from "./lights.ts";

const MANY=7;
/** The color of their lamps, and how wide the light around one is, in meters. */
const LAMP=0xd4ff5e, GLOW=.36;
/** Seconds between two blinks. */
const BEAT=2.1;
const soft=THREE.MathUtils.smoothstep;

/** One beetle, larger than life, or nobody would see that it is one. */
export function beetle() {
  const one=new THREE.Group(), around=phone ? 6 : 10, black=matte(0x1d1712,{roughness:.45}), red=matte(0xc2502c,{roughness:.5}), wing=matte(0x2b2019,{roughness:.35}), thin=matte(0xcfc3a4,{roughness:.4,side:THREE.DoubleSide});
  const lit=matte(0xe9ff9a,{roughness:.6,emissive:LAMP,emissiveIntensity:1.5});
  const ring=(z: number,wide: number,high=wide,y=0)=>({at:[0,y,z] as [number, number, number],wide,high});
  put(one,loft([ring(.012,.0085,.006),ring(-.004,.0095,.0065),ring(-.02,.0085,.006)],{around}),black);
  // Its lamp is the last third of it.
  put(one,loft([ring(-.019,.0084,.006),ring(-.029,.008,.0062),ring(-.038,.0045,.004)],{around}),lit);
  // A red shield over the head, with a dark spot.
  put(one,loft([ring(.029,.004,.0018,.004),ring(.024,.0088,.0032,.005),ring(.012,.0098,.0036,.0062)],{around}),red);
  put(one,new THREE.SphereGeometry(.0038,6,4),black,0,.0075,.018);
  put(one,new THREE.SphereGeometry(.0058,7,5),black,0,.001,.027);
  for (const side of [-1,1]) {
    put(one,new THREE.SphereGeometry(.0026,6,4),matte(0x0b0b0b,{roughness:.15}),side*.0048,.002,.03);
    put(one,cord([[.002,.004,.031],[.009,.009,.041],[.019,.009,.049]].map(([x,y,z])=>new THREE.Vector3(side*x!,y,z)),.0007,{steps:4,around:3}),black);
    for (const [k,z] of [.012,.001,-.01].entries()) put(one,cord([[.006,-.003,z],[.015,-.002,z+.004-.004*k],[.02,-.011,z+.005-.006*k]].map(([x,y,w])=>new THREE.Vector3(side*x!,y,w)),.0009,{steps:4,around:3}),black);
  }
  const wings=[-1,1].map(side=>{
    // The hard wing is a lid, and the thin one under it does the work.
    const lid=new THREE.Group(), blade=new THREE.Group();
    lid.position.set(side*.002,.0065,.011);
    blade.position.set(side*.003,.0062,.008);
    put(lid,loft([ring(0,.0036,.0012),ring(-.012,.0056,.0022),ring(-.034,.0052,.002),ring(-.044,.0012,.0008)].map(one=>({...one,at:[side*.004,0,one.at[2]] as [number, number, number]})),{around:phone ? 5 : 8}),wing);
    const sheet=new THREE.CircleGeometry(.021,phone ? 7 : 12).scale(1,.42,1).rotateX(-Math.PI/2).translate(side*.021,0,-.004);
    put(blade,sheet,thin);
    one.add(lid,blade);
    return {lid,blade,side};
  });
  return {one,wings};
}

export function fireflies(grounds: Grounds): Companion {
  const group=new THREE.Group(), body=new THREE.Group(), glow=lights(grounds.dot,MANY,GLOW), all=Array.from({length:MANY},(_,i)=>({...beetle(),...flutter(i,MANY,{wide:.62,high:1.1,turns:.075,sits:12,flies:9},grounds),phase:(i*.381)%1}));
  for (const {one} of all) body.add(one);
  group.add(roomy(oneBody(body),.9,2.2),glow.points);
  let together=0;
  return {group,fly:0,side:0,tick() {},leave() { glow.dispose(); },lives(now) {
    const {owner,dt,time,still}=now, floor=grounds.ground(owner.x,owner.z), sitting=all.reduce((sum,{me})=>sum+me.down,0)/MANY;
    group.position.set(owner.x,floor,owner.z);
    together+=(sitting-together)*(1-Math.exp(-dt/3));
    for (const [i,each] of all.entries()) {
      const {one,wings,me}=each, x=()=>me.at.x-owner.x, z=()=>me.at.z-owner.z;
      each.fly(now);
      one.position.set(x(),me.at.y-floor+.013*me.down,z());
      one.rotation.set(-.5*(1-me.down),me.way,0,"YXZ");
      const open=1-me.down, whirr=still ? .5 : Math.sin(time*88+i*2);
      for (const {lid,blade,side} of wings) {
        lid.rotation.set(-.5*open,side*-.75*open,side*.55*open,"YXZ");
        blade.rotation.set(0,side*(1.35-1.35*open),side*open*(.15+.7*whirr));
        blade.scale.setScalar(.35+.65*open);
      }
      // A quick rise, and a slow fall. Whoever asked for less motion gets lamps that stay on.
      const beat=((time/BEAT+each.phase*(1-together))%1+1)%1, on=still ? .7 : soft(beat,0,.12)*(1-soft(beat,.22,.62)), back=.03;
      glow.set(i,x()-Math.sin(me.way)*back,me.at.y-floor+.012*me.down-.012*open,z()-Math.cos(me.way)*back,LAMP,.1+.9*on);
    }
  }};
}
