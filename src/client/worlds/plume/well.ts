// Copyright 2026 James Trefry
// SPDX-License-Identifier: MIT

// North of the ring a giant fell, a very long time ago, and the light has come
// in through the hole ever since. Whatever dies above drifts down through it,
// so the Drifters come here to eat. Go and look.
import * as THREE from "three";
import { dots } from "../dots.ts";
import { rise, speck } from "../painter.ts";
import type { Now, Stage } from "../painter.ts";
import { swarm, weld } from "../props.ts";
import { strand } from "./flora.ts";
import { X, floor } from "./ground.ts";
import { breathedOut, drifterBody } from "./life.ts";
import { daylight } from "./light.ts";

/** The middle of the light, and how high the hole in the roof is. */
const WELL={x:X+10,z:-60}, HIGH=58;

export function well(stage: Stage): (now: Now) => void {
  const {group}=stage, base=floor(WELL.x,WELL.z), all=new THREE.Group();
  group.add(all);
  const light=shafts(all,base), herd=grazing(all,base), sparks=fireflies(all,base);
  hanging(stage,all,base);
  return now=>{
    // Too far away, and there are trees between.
    all.visible=Math.hypot(now.focus.x-WELL.x,now.focus.z-WELL.z)<130;
    if (!all.visible) return;
    light(now); herd(now); sparks(now);
  };
}

/** Beams of light, each a strip that always turns its flat side to the camera. */
function shafts(group: THREE.Object3D,base: number) {
  const feet: number[]=[], heads: number[]=[], corners: number[]=[], faces: number[]=[], count=13;
  for (let i=0;i<count;i++) {
    const turn=i*2.4, out=17*Math.sqrt(speck(i,1)), x=WELL.x+out*Math.sin(turn), z=WELL.z+out*Math.cos(turn), wide=1+2.4*speck(i,2);
    for (const [side,up] of [[-1,0],[1,0],[-1,1],[1,1]] as const) {
      feet.push(x,base-2,z);
      // The sun stands to the southwest all day, as far as anybody down here can tell.
      heads.push(x-24+5*speck(i,3),base+HIGH,z+17);
      corners.push(side,up,wide,i);
    }
    faces.push(4*i,4*i+1,4*i+2, 4*i+1,4*i+3,4*i+2);
  }
  const shape=new THREE.BufferGeometry();
  shape.setAttribute("position",new THREE.Float32BufferAttribute(feet,3));
  shape.setAttribute("head",new THREE.Float32BufferAttribute(heads,3));
  shape.setAttribute("corner",new THREE.Float32BufferAttribute(corners,4));
  shape.setIndex(faces);
  const uniforms={tint:{value:new THREE.Color()},time:{value:0}}, day=new THREE.Color(0xffeeb0), night=new THREE.Color(0x7fc4d8);
  const mesh=new THREE.Mesh(shape,new THREE.ShaderMaterial({
    uniforms,transparent:true,depthWrite:false,side:THREE.DoubleSide,blending:THREE.AdditiveBlending,
    vertexShader:`attribute vec3 head;attribute vec4 corner;varying vec4 at;varying float away;
      void main(){
        vec3 spot=mix(position,head,corner.y),aside=normalize(cross(head-position,cameraPosition-spot));
        spot+=aside*corner.x*corner.z*(1.-.35*corner.y);
        at=corner;away=distance(spot,cameraPosition);
        gl_Position=projectionMatrix*viewMatrix*vec4(spot,1.);
      }`,
    fragmentShader:`uniform vec3 tint;uniform float time;varying vec4 at;varying float away;
      float hash(float n){return fract(sin(n*91.7)*4375.5);}
      float soft(float x){float i=floor(x),f=fract(x);return mix(hash(i),hash(i+1.),f*f*(3.-2.*f));}
      void main(){
        float across=1.-at.x*at.x,streaks=.55+.45*soft(at.x*4.+at.w*7.+time*.05);
        float dust=.7+.3*soft(at.y*14.+at.w*3.+time*.12);
        float strength=across*across*streaks*dust*smoothstep(.0,.3,at.y)*(1.-smoothstep(.7,1.,at.y));
        strength*=(.75+.25*sin(time*.17+at.w*2.))*smoothstep(3.,14.,away)*(1.-smoothstep(80.,130.,away));
        gl_FragColor=vec4(tint*strength,1.);
        #include <tonemapping_fragment>
        #include <colorspace_fragment>
      }`,
  }));
  mesh.frustumCulled=false;
  mesh.renderOrder=6;
  group.add(mesh);
  return (now: Now)=>{
    const light=daylight(now);
    uniforms.tint.value.copy(night).multiplyScalar(.2).lerp(day,light).multiplyScalar(.1+.035*light);
    uniforms.time.value=now.time;
  };
}

/** A herd of Drifters, round and round, up through the light and down again. */
function grazing(group: THREE.Object3D,base: number) {
  const count=8, bodies=(weld(drifterBody(false)).children as THREE.Mesh<THREE.BufferGeometry, THREE.Material>[]).map(({geometry,material})=>swarm(group,geometry,material,count));
  return (now: Now)=>{
    for (let i=0;i<count;i++) {
      const own=now.time*.02*(.8+.4*speck(i,1))+i*.785, out=11+15*speck(i,2), size=.42+.5*speck(i,3);
      const y=base+13+4.6*i*.9+2.4*Math.sin(own*2.3+i)+6*breathedOut(now);
      for (const {place} of bodies) place(i,WELL.x+out*Math.sin(own),y,WELL.z-4+out*.8*Math.cos(own),size,own+Math.PI/2);
    }
  };
}

/** All round the hole, whatever can hold on lets itself down into the light. It stays short where a Drifter would swim into it. */
function hanging({realm}: Stage,all: THREE.Object3D,base: number) {
  const swims=(x: number,z: number)=>realm.rides.some(ride=>ride.way.some(at=>Math.hypot(at[0]-x,at[1]-z)<6));
  const kinds=[strand(17,1),strand(11,2),strand(23,3)], each=9;
  kinds.forEach((kind,which)=>{
    for (const {geometry,material} of kind.children as THREE.Mesh<THREE.BufferGeometry, THREE.Material>[]) {
      const {mesh,place}=swarm(all,geometry,material,each);
      for (let i=0;i<each;i++) {
        const turn=(i*kinds.length+which)*.2325+.1*speck(i,which), out=21+9*speck(i,which+5), x=WELL.x+out*Math.sin(turn), z=WELL.z+out*Math.cos(turn);
        place(i,x,base+31+9*speck(i,which+9),z,swims(x,z) ? .5 : .8+.5*speck(i,which+3),turn);
      }
      mesh.castShadow=false;
    }
  });
}

/** By night the light comes from below instead. */
function fireflies(group: THREE.Object3D,base: number) {
  const count=110, spots=new Float32Array(3*count), shape=new THREE.BufferGeometry();
  shape.setAttribute("position",new THREE.BufferAttribute(spots,3));
  const look=dots({size:.24,color:0xc8ffb0,blending:THREE.AdditiveBlending});
  const cloud=new THREE.Points(shape,look);
  cloud.frustumCulled=false;
  group.add(cloud);
  return (now: Now)=>{
    look.opacity=.9*(1-rise(.1,.6,daylight(now)));
    cloud.visible=look.opacity>0;
    if (!cloud.visible) return;
    for (let i=0;i<count;i++) {
      const own=now.time*.16*(.5+speck(i,1))+i*2.4, out=2+24*speck(i,2);
      spots.set([WELL.x+out*Math.sin(own),base+2+20*speck(i,3)**2+1.4*Math.sin(own*3.1+i),WELL.z+out*Math.cos(own*.9)],3*i);
    }
    shape.attributes.position!.needsUpdate=true;
  };
}
