// Copyright 2026 James Trefry
// SPDX-License-Identifier: MIT

// The small burst where somebody has caught something: one soft flash, and
// motes of light that fly up out of it, lose their speed as anything so light
// does, and drift and go out one by one. All of it is one draw call, and the
// graphics card does the flying.
import * as THREE from "three";

/** How many motes there can be, how many fly up at once, and how many seconds the last of them lasts. */
const MOST=192, EACH=46, LASTS=1.9;

export function sparks(parent: THREE.Object3D,color: number) {
  const still=matchMedia("(prefers-reduced-motion: reduce)").matches;
  const shape=new THREE.BufferGeometry(), from=new Float32Array(3*MOST), way=new Float32Array(3*MOST), life=new Float32Array(3*MOST);
  // When it began, how long it lasts, and how large it is. None has begun yet.
  for (let i=0;i<MOST;i++) life.set([-99,1,0],3*i);
  for (const [name,values] of [["position",from],["way",way],["life",life]] as const) shape.setAttribute(name,new THREE.BufferAttribute(values,3).setUsage(THREE.DynamicDrawUsage));
  const time={value:0}, tint=new THREE.Color(color), look=new THREE.ShaderMaterial({
    // Each hides a little of what is behind it. Light that is only added is white in front of a bright sky, whatever its color.
    transparent:true,depthWrite:false,blending:THREE.CustomBlending,blendSrc:THREE.OneFactor,blendDst:THREE.OneMinusSrcAlphaFactor,uniforms:{time,tint:{value:tint},tall:{value:900}},
    vertexShader:`attribute vec3 way,life;uniform float time,tall;varying float left,hot,flash,clear;
      void main(){
        float age=time-life.x,part=age/life.y;
        flash=step(.4,life.z);
        left=part<0. || part>1. ? 0. : 1.-part;
        // Fast at first, and then the air has it.
        vec3 at=position+way*(1.-exp(-3.4*age))/3.4+vec3(.07*sin(age*5.+way.z*9.),-.16*age*age,.07*cos(age*4.3+way.x*9.))*min(1.,age);
        hot=exp(-3.*age);
        vec4 seen=viewMatrix*vec4(at,1.);
        gl_Position=projectionMatrix*seen;
        // Right in front of somebody's eyes it would be a disk.
        clear=smoothstep(.3,1.5,-seen.z);
        float size=life.z*mix(.45+.55*sqrt(left),.4+.6*min(1.,part*3.),flash);
        gl_PointSize=left>0. ? clamp(size*tall*projectionMatrix[1][1]/-seen.z,1.5,.11*tall) : 0.;
      }`,
    fragmentShader:`uniform vec3 tint;varying float left,hot,flash,clear;
      void main(){
        if (left<=0.) discard;
        float off=2.*length(gl_PointCoord-.5);
        if (off>=1.) discard;
        // A small pale heart, and its own color round it, deeper toward the rim.
        float halo=pow(1.-off,3.2),heart=smoothstep(.26,0.,off)*(1.-flash);
        float much=min(1.,halo*mix(1.1,.5,flash)+heart)*smoothstep(0.,.45,left)*mix(1.,left,flash)*clear;
        gl_FragColor=vec4(mix(tint*tint,mix(tint,vec3(1.),.15+.45*hot),max(heart,.35*halo)),1.);
        #include <colorspace_fragment>
        gl_FragColor=vec4(gl_FragColor.rgb*much,min(1.,.8*much));
      }`,
  });
  const motes=new THREE.Points(shape,look), size=new THREE.Vector2();
  motes.frustumCulled=false;
  motes.visible=false;
  motes.renderOrder=8;
  // A point is as large as it looks from there, whatever the screen.
  motes.onBeforeRender=renderer=>{ look.uniforms.tall!.value=renderer.getDrawingBufferSize(size).y/2; };
  parent.add(motes);
  let next=0, until=0;
  const add=(x: number,y: number,z: number,[vx,vy,vz]: readonly [number, number, number],lasts: number,wide: number)=>{
    from.set([x,y,z],3*next); way.set([vx,vy,vz],3*next); life.set([time.value,lasts,wide],3*next);
    next=(next+1)%MOST;
  };
  return {
    burst(x: number,y: number,z: number,many=14) {
      add(x,y,z,[0,0,0],.55,1.5);
      const all=Math.round(EACH*many/14);
      for (let i=0;i<all;i++) {
        // Up and out, evenly round, a few of them far. For whoever asked for less motion they only shine where they are.
        const turn=2.4*i+.6*Math.random(), up=.15+.85*Math.sqrt(Math.random()), out=(1.6+5*Math.random()**2)*(still ? .12 : 1), flat=Math.sqrt(1-up*up), spread=still ? .5*Math.random() : .04;
        add(x+spread*flat*Math.sin(turn),y+spread*up,z+spread*flat*Math.cos(turn),[out*flat*Math.sin(turn),out*up,out*flat*Math.cos(turn)],LASTS*(.45+.55*Math.random()),i%6 ? .05+.07*Math.random()**2 : .15+.1*Math.random());
      }
      for (const name of ["position","way","life"]) shape.getAttribute(name).needsUpdate=true;
      until=time.value+LASTS;
    },
    fly(dt: number) {
      motes.visible=time.value<until;
      time.value+=dt;
    },
  };
}
