// SPDX-License-Identifier: MIT

// In very cold air, small flat crystals of ice hang level, like leaves on a
// pond, and each is a mirror. So over every light in the dark stands a pillar
// of the same light, straight up, and as tall as the air is cold. It is only
// there from afar. Whoever comes near finds the light, and no pillar. So
// from the dark side one can always see where the camp is, and where the ring
// to the next world stands.
import * as THREE from "three";
import { rise } from "../painter.ts";
import type { Now, Stage } from "../painter.ts";

interface Light { x: number; z: number; color: number; tall: number; wide: number; bright: number }

export function pillars({group,realm,height}: Stage) {
  const {camp,rings}=realm, of=(kind: string)=>realm.things.filter(one=>one.kind===kind).flatMap(one=>one.at);
  const lights: Light[]=[
    {x:camp.x,z:camp.z,color:0xffb060,tall:46,wide:1.5,bright:1.1},
    ...rings.slice(1).map(([x,z])=>({x:x!,z:z!,color:0x9fe8ff,tall:62,wide:2,bright:1.25})),
    ...of("chimney").map(([x,z])=>({x,z,color:0xff8a4a,tall:17,wide:.8,bright:.62})),
    // One in four, or they would be a fence.
    ...of("lantern").filter((_,i)=>i%4===0).map(([x,z,,size])=>({x,z,color:0x8fc8ff,tall:15*size,wide:.6,bright:.34})),
  ];
  const plane=new THREE.PlaneGeometry(1,1,1,1).translate(0,.5,0), shape=new THREE.InstancedBufferGeometry();
  shape.setAttribute("position",plane.attributes.position!);
  shape.setIndex(plane.index);
  shape.setAttribute("root",new THREE.InstancedBufferAttribute(new Float32Array(lights.flatMap(({x,z,tall})=>[x,height(x,z)+1.4,z,tall])),4));
  shape.setAttribute("tint",new THREE.InstancedBufferAttribute(new Float32Array(lights.flatMap(({color,bright})=>new THREE.Color(color).multiplyScalar(bright).toArray())),3));
  shape.setAttribute("wide",new THREE.InstancedBufferAttribute(new Float32Array(lights.map(one=>one.wide)),1));
  shape.instanceCount=lights.length;
  const much={value:0}, line={value:0}, time={value:0};
  const mesh=new THREE.Mesh(shape,new THREE.ShaderMaterial({
    transparent:true,depthWrite:false,blending:THREE.AdditiveBlending,side:THREE.DoubleSide,uniforms:{much,line,time},
    vertexShader:`attribute vec4 root;attribute vec3 tint;attribute float wide;uniform float line,much,time;varying vec2 at;varying vec3 lit;
      void main(){
        vec2 off=root.xz-cameraPosition.xz;
        float away=length(off),nearer=min(1.,132./away);
        vec2 side=vec2(-off.y,off.x)/away;
        // The camera does not look as far as some of them stand. So they come nearer, and get smaller by as much.
        vec3 stands=vec3(off+side*position.x*(wide+.012*away),root.y-cameraPosition.y+position.y*root.w).xzy*nearer;
        at=vec2(position.x*2.,position.y);
        // It takes night, and a long look through cold air.
        lit=tint*much*smoothstep(-30.,-95.,line-root.x)*smoothstep(16.,58.,away)*(1.-.75*smoothstep(150.,460.,away))*(.9+.1*sin(time*.6+root.x));
        gl_Position=projectionMatrix*viewMatrix*vec4(cameraPosition+stands,1.);
      }`,
    fragmentShader:`varying vec2 at;varying vec3 lit;
      void main(){
        float across=exp(-5.*at.x*at.x)*(1.-at.x*at.x),up=exp(-2.4*at.y)*(1.-smoothstep(.72,1.,at.y))*smoothstep(0.,.03,at.y);
        gl_FragColor=vec4(lit*across*up*.5,1.);
        #include <tonemapping_fragment>
        #include <colorspace_fragment>
      }`,
  }));
  mesh.name="pillars";
  mesh.frustumCulled=false;
  mesh.raycast=()=>{};
  mesh.renderOrder=6;
  group.add(mesh);
  return (now: Now,edge: number,cold: number)=>{
    much.value=cold;
    line.value=edge;
    time.value=now.time;
    mesh.visible=cold>.01;
  };
}
/** How cold and how dark it is for whoever looks, from 0 to 1. `meters` is how far they are on the sunny side. */
export const clear=(meters: number)=>1-rise(-120,-45,meters);
