// Copyright 2026 James Trefry
// SPDX-License-Identifier: MIT

// Steam, smoke, and breath: soft balls of it, all drawn in one go.
import * as THREE from "three";
import { X } from "./seasons.ts";

/** Room for this many, in one color. `shade` is how dark they are underneath: smoke is, and steam is not. `each` says for every one where it is, how wide, and how much of it there is. */
export function steam(group: THREE.Group,count: number,color=0xffffff,shade=.12) {
  const shape=new THREE.BufferGeometry(), spots=new THREE.BufferAttribute(new Float32Array(3*count),3), look=new THREE.BufferAttribute(new Float32Array(2*count),2), tall={value:900};
  shape.setAttribute("position",spots);
  shape.setAttribute("look",look);
  const material=new THREE.ShaderMaterial({transparent:true,depthWrite:false,uniforms:{color:{value:new THREE.Color(color)},shade:{value:shade},tall},
    vertexShader:`attribute vec2 look; uniform float tall; varying float much, own;
      void main(){ vec4 at=modelViewMatrix*vec4(position,1.); much=look.y*smoothstep(.3,1.4,-at.z); own=fract(position.x*7.3+position.z*3.1)*6.28; gl_Position=projectionMatrix*at; gl_PointSize=min(700.,look.x*projectionMatrix[1][1]*tall/max(.1,-at.z)); }`,
    fragmentShader:`uniform vec3 color; uniform float shade; varying float much, own;
      void main(){ vec2 p=2.*gl_PointCoord-1.; float turn=atan(p.y,p.x), r=length(p)*(1.+.09*sin(turn*3.+own)+.06*sin(turn*5.-own*2.)); float soft=1.-smoothstep(.0,1.,r); gl_FragColor=vec4(color*(1.-shade*smoothstep(-.7,.7,p.y+.35*sin(p.x*4.+own))),much*soft*soft*1.5); if (gl_FragColor.a<.004) discard;
        #include <colorspace_fragment>
      }`});
  const cloud=new THREE.Points(shape,material);
  cloud.frustumCulled=false;
  cloud.renderOrder=6;
  cloud.position.x=X;
  const size=new THREE.Vector2();
  cloud.onBeforeRender=renderer=>{ tall.value=renderer.getDrawingBufferSize(size).y; };
  group.add(cloud);
  return {cloud,each(place: (i: number,set: (x: number,y: number,z: number,wide: number,much: number) => void) => void) {
    for (let i=0;i<count;i++) { look.setXY(i,0,0); place(i,(x,y,z,wide,much)=>{ spots.setXYZ(i,x-X,y,z); look.setXY(i,wide,much); }); }
    spots.needsUpdate=look.needsUpdate=true;
  }};
}
