// SPDX-License-Identifier: MIT

// Stars that fall. On most evenings there is one in a while, for whoever
// happens to look up. On an evening of falling stars there is one every few
// seconds, all from the same corner of the sky, because that is where the dust
// comes from that this world runs into. Everybody sees the same ones.
import * as THREE from "three";
import { rise, speck } from "../painter.ts";
import type { Now, Stage } from "../painter.ts";
import { SHEER } from "../vista.ts";
import { evening, seconds, swing } from "./evenings.ts";

/** As many as can be seen at once, and how far off the dome is that they fall down. */
const MOST=5, DOME=138;

export function falling({sky}: Stage) {
  const shape=new THREE.InstancedBufferGeometry(), head=new THREE.InstancedBufferAttribute(new Float32Array(4*MOST),4), way=new THREE.InstancedBufferAttribute(new Float32Array(4*MOST),4);
  const plane=new THREE.PlaneGeometry(1,1).translate(-.5,0,0);
  shape.setAttribute("position",plane.attributes.position!);
  shape.setIndex(plane.index);
  shape.setAttribute("head",head);
  shape.setAttribute("way",way);
  const mesh=new THREE.Mesh(shape,new THREE.ShaderMaterial({
    ...SHEER,blending:THREE.AdditiveBlending,side:THREE.DoubleSide,
    vertexShader:`attribute vec4 head,way;varying vec2 at;varying float lit;
      void main(){
        // A long thin tail, always broadside to the eye, in a sky that comes along.
        vec3 side=normalize(cross(way.xyz,head.xyz));
        at=vec2(-position.x,position.y*2.);
        lit=head.w;
        vec3 spot=head.xyz+way.xyz*position.x*way.w+side*position.y*(.5+.5*min(1.,head.w))*.9;
        gl_Position=projectionMatrix*viewMatrix*modelMatrix*vec4(spot,1.);
      }`,
    fragmentShader:`varying vec2 at;varying float lit;
      void main(){
        float tail=pow(1.-at.x,2.2),thin=exp(-at.y*at.y*(4.+26.*at.x))*(1.-at.y*at.y);
        gl_FragColor=vec4(mix(vec3(.55,.8,1.),vec3(1.,.95,.82),tail)*tail*thin*lit*1.7,1.);
        #include <tonemapping_fragment>
        #include <colorspace_fragment>
      }`,
  }));
  mesh.name="falling stars";
  mesh.renderOrder=-17;
  mesh.frustumCulled=false;
  mesh.raycast=()=>{};
  sky.add(mesh);
  const from=new THREE.Vector3(), to=new THREE.Vector3(), here=new THREE.Vector3();
  /** `night` is how many stars can be seen, from 0 to 1. */
  return ({still}: Now,night: number)=>{
    const every=evening()==="stars" ? 2.6 : 41, t=seconds(), first=Math.floor(t/every);
    let n=0;
    if (night>.05) for (let k=first;k>first-MOST && k>=0;k--) {
      const roll=(use: number)=>speck(k+swing()%997*31,use), began=(k+.8*roll(1))*every, age=t-began, lasts=.55+1.1*roll(2)**2;
      if (age<0 || age>lasts) continue;
      // They come out of the east, where it is darkest, and spread as they come.
      const turn=.35+1.9*(roll(3)-.5), high=.42+.75*roll(4), long=.35+.4*roll(5), wide=2.2*(roll(6)-.5);
      from.set(Math.cos(turn)*Math.cos(high),Math.sin(high),Math.sin(turn)*Math.cos(high));
      to.set(Math.cos(turn+wide*.35)*Math.cos(high-long),Math.sin(high-long),Math.sin(turn+wide*.35)*Math.cos(high-long));
      const share=still ? .6 : age/lasts, bright=(.45+roll(7))*night*rise(0,.12,age/lasts)*(1-rise(.6,1,age/lasts));
      here.copy(from).lerp(to,share).setLength(DOME);
      to.sub(from).normalize();
      head.setXYZW(n,here.x,here.y,here.z,bright);
      way.setXYZW(n,to.x,to.y,to.z,(10+24*roll(8))*(still ? 1 : Math.min(1,share*3)));
      n++;
    }
    shape.instanceCount=n;
    mesh.visible=n>0;
    head.needsUpdate=way.needsUpdate=true;
  };
}
