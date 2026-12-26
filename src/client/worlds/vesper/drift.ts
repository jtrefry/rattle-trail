// Copyright 2026 James Trefry
// SPDX-License-Identifier: MIT

// The small life of Sail Wood: seeds that ride the wind from the cold side to
// the hot one, and moths with wings like fallen sails. A moth sits on the sunny
// side of a pole, and nobody sees it until it leaves.
import * as THREE from "three";
import { rework } from "../../rework.ts";
import { noise, rise, speck } from "../painter.ts";
import type { Now, Painter, Stage } from "../painter.ts";
import { clad } from "../surfaces.ts";
import { cutOut, EDGES, letThrough } from "../thin.ts";
import { WIND, WINDY } from "../wind.ts";
import { AIR } from "../haze.ts";

/** The seeds fly in a box this large round the player, in meters, and come in again on the other side. */
const BOX=new THREE.Vector3(34,8,34);

/** Seeds, each under a parasol of hairs. The card moves them all. */
function seeds(count: number) {
  const spots: number[]=[], faces: number[]=[], hairs=7;
  for (let i=0;i<hairs;i++) {
    const turn=2*Math.PI*i/hairs, x=Math.sin(turn), z=Math.cos(turn), first=spots.length/3;
    spots.push(0,0,0, x-.09*z,.55,z+.09*x, x+.09*z,.62,z-.09*x);
    faces.push(first,first+1,first+2);
  }
  // The seed itself, on its thread.
  spots.push(-.03,0,0, .03,0,0, 0,-1.1,0, -.09,-1.05,0, .09,-1.05,0, 0,-1.45,.05);
  const last=spots.length/3; faces.push(last-6,last-5,last-4, last-3,last-2,last-1);
  const shape=new THREE.InstancedBufferGeometry(), starts=new Float32Array(4*count);
  for (let i=0;i<count;i++) starts.set([speck(i,1),speck(i,2),speck(i,3),speck(i,4)],4*i);
  shape.setAttribute("position",new THREE.Float32BufferAttribute(spots,3));
  shape.setAttribute("start",new THREE.InstancedBufferAttribute(starts,4));
  shape.setIndex(faces);
  shape.instanceCount=count;
  const focus={value:new THREE.Vector3()}, light={value:new THREE.Color()}, much={value:0};
  const mesh=new THREE.Mesh(shape,new THREE.ShaderMaterial({
    side:THREE.DoubleSide,transparent:true,depthWrite:false,uniforms:{...WIND,...AIR,focus,light,much},
    vertexShader:`attribute vec4 start;uniform vec3 focus,airSun;varying float toward,seen;${WINDY}
      void main(){
        vec3 box=vec3(${BOX.toArray().map(one=>one.toFixed(1)).join()}),at=start.xyz*box;
        at.xz+=blows*breeze*(.7+.6*start.w);
        at.y+=.5*sin(breeze*(.5+start.w)+start.x*40.);
        at.z+=.7*sin(breeze*(.35+.3*start.w)+start.y*30.);
        vec3 near=mod(at-focus,box)-.5*box;
        near.y=mod(at.y,box.y)+.25;
        float tilt=.5*sin(breeze*1.3+start.w*20.),size=.028+.03*start.w;
        vec3 p=position*size;p=vec3(p.x*cos(tilt)-p.y*sin(tilt),p.x*sin(tilt)+p.y*cos(tilt),p.z);
        vec3 w=vec3(focus.x+near.x,focus.y-1.6+near.y,focus.z+near.z)+p;
        // They fade in at the edge of the box, and never touch anybody's nose.
        seen=smoothstep(.5,.38,max(abs(near.x)/box.x,abs(near.z)/box.z))*smoothstep(1.6,4.5,distance(w,cameraPosition));
        toward=pow(max(0.,dot(normalize(w-cameraPosition),normalize(airSun))),3.);
        gl_Position=projectionMatrix*viewMatrix*vec4(w,1.);
      }`,
    fragmentShader:`uniform vec3 light;uniform float much;varying float toward,seen;
      void main(){gl_FragColor=vec4(light*(.12+1.5*toward),seen*much*(.35+.65*toward));
        #include <tonemapping_fragment>
        #include <colorspace_fragment>
      }`,
  }));
  mesh.frustumCulled=false;
  mesh.raycast=()=>{};
  return {mesh,follow(at: THREE.Vector3,sun: THREE.Color,share: number) { focus.value.copy(at); light.value.copy(sun); much.value=share; mesh.visible=share>.01; }};
}

const WINGS=.17;
/** Two small sails, hinged along the back. `beat` is how far each is open, in radians. */
function mothShape() {
  const shape=new THREE.BufferGeometry(), spots: number[]=[], uv: number[]=[], side: number[]=[], faces: number[]=[];
  for (const s of [-1,1]) {
    const first=spots.length/3;
    // The whole leaf from the picture, with its foot at the head of the moth.
    for (const [a,b] of [[0,0],[1,0],[0,1],[1,1]] as const) {
      spots.push(s*WINGS*(.9*a+.02),WINGS*(.95-1.75*b+.35*a),.004);
      uv.push((1.03+.94*a)/3,1-b); side.push(s);
    }
    faces.push(first,first+1,first+2, first+1,first+3,first+2);
  }
  shape.setAttribute("position",new THREE.Float32BufferAttribute(spots,3));
  shape.setAttribute("normal",new THREE.Float32BufferAttribute(spots.map((_,i)=>i%3===2 ? 1 : 0),3));
  shape.setAttribute("uv",new THREE.Float32BufferAttribute(uv,2));
  shape.setAttribute("side",new THREE.Float32BufferAttribute(side,1));
  shape.setIndex(faces);
  return shape;
}

/** Moths, and the poles that they go between. */
function moths(poles: THREE.Vector4[],count: number,height: Painter["height"]) {
  const shape=mothShape(), beat=new THREE.InstancedBufferAttribute(new Float32Array(count),1);
  shape.setAttribute("beat",beat);
  const look=clad("vesper-sail-cut","moth",map=>{
    const wing=cutOut(new THREE.MeshLambertMaterial({map,color:0xffffff,...EDGES}));
    rework(wing,"moth",shader=>{
      shader.vertexShader="attribute float side,beat;\n"+shader.vertexShader.replace("#include <begin_vertex>","vec3 transformed=vec3(position.x*cos(beat),position.y,position.z+abs(position.x)*sin(beat));");
    });
    return letThrough(wing,{color:0xff7a3a,much:.8,share:"vesper-sail-share",both:.1});
  });
  const mesh=new THREE.InstancedMesh(shape,look,count), matrix=new THREE.Matrix4(), turn=new THREE.Quaternion(), way=new THREE.Euler(), one=new THREE.Vector3(), a=new THREE.Vector3(), b=new THREE.Vector3();
  mesh.name="moths";
  mesh.frustumCulled=false;
  mesh.raycast=()=>{};
  mesh.castShadow=false;
  /** Where it sits on its pole for the `n`th time: on the side of the sun, at about the height of somebody's eyes. */
  const seat=(moth: number,n: number,into: THREE.Vector3)=>{
    const {x,z,w,y}=poles[Math.floor(poles.length*speck(moth*7+n,n*3+moth))]!, high=(1+1.7*speck(moth,n+9))*w;
    return into.set(x-(.05*high+y*(1-.055*high)+.03),height(x,z)+high,z+.12*w*(speck(n,moth+5)-.5));
  };
  return {mesh,fly({time,focus}: Now) {
    for (let i=0;i<count;i++) {
      const long=17+9*speck(i,20), at=time/long+speck(i,21), n=Math.floor(at), part=(at-n)*long, air=5.5;
      seat(i,n,a); seat(i,n+1,b);
      // It sits for most of the time, and then it remembers something, somewhere else.
      const t=rise(long-air,long,part), up=Math.sin(Math.PI*t), stir=up>.01 ? 1 : 0;
      one.copy(a).lerp(b,t);
      one.y+=1.8*up+.28*up*Math.sin(time*7+i);
      one.x-=1.1*up; one.z+=1.3*up*noise(time*.9+i*9,i);
      const facing=Math.atan2(b.x-a.x,b.z-a.z);
      way.set(stir*-.9,stir ? facing : -Math.PI/2+.5*(speck(i,n)-.5),stir ? .3*Math.sin(time*5+i) : .4*(speck(n,i)-.5),"YXZ");
      beat.setX(i,stir ? .2+.95*Math.sin(time*(19+4*speck(i,3))) : .18+.5*Math.max(0,Math.sin(time*(.5+.4*speck(i,8))+i))**6);
      const near=Math.hypot(one.x-focus.x,one.z-focus.z)<60 ? .8+.6*speck(i,30) : 0;
      mesh.setMatrixAt(i,matrix.compose(one,turn.setFromEuler(way),b.setScalar(near)));
    }
    beat.needsUpdate=mesh.instanceMatrix.needsUpdate=true;
  }};
}

/** Everything small that flies in the wood. `within` is from 0 outside it to 1 inside. */
export function drift({realm,group,phone,height}: Stage,within: (x: number,z: number)=>number) {
  const some=seeds(phone ? 70 : 160);
  // The server's size and place of each tree, and how thick its foot is.
  const poles=realm.things.filter(one=>one.kind==="sail-tree").flatMap(one=>one.at.filter(([x,z])=>within(x,z)>.5).map(([x,z,,size])=>new THREE.Vector4(x,.2*size,z,size)));
  const flock=poles.length ? moths(poles,phone ? 10 : 22,height) : null;
  group.add(some.mesh);
  if (flock) group.add(flock.mesh);
  return (now: Now,sun: THREE.Color,day: number)=>{
    const here=within(now.focus.x,now.focus.z);
    some.follow(now.focus,sun,day*(.25+.75*here));
    if (flock) { flock.mesh.visible=here>.02; if (flock.mesh.visible) flock.fly(now); }
  };
}
