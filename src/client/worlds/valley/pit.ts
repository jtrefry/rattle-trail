// Copyright 2026 James Trefry
// SPDX-License-Identifier: MIT

// Two places where the ground gives way to a story. One is in the bank by the
// northern trail: a short stair down to a small room. The other is the doorstep
// of Bear cave, which is level, on a hillside that is not. The map knows nothing
// of either. The ground is only not drawn there, and a hiker who walks over it is
// drawn walking on what is there instead.
import * as THREE from "three";

/** The floor of the room, in the same height as the ground. */
export const FLOOR=-.75;
/** The stair and the room, as two rectangles: the middle of each, and half its size. */
export const STAIR={x:-61,z:17.62,wide:.66,long:.78}, ROOM={x:-61.05,z:19.2,wide:1.38,long:.86};
/** Its steps, how deep each one is, and where the first begins. */
export const STEPS=5, TREAD=.28, TOP=.42;

/** How much of it is open, from 0 to 1. The ground asks for it as it is drawn. */
export const dug={value:0};

/** The doorstep of Bear cave, and how high it is once somebody has come near enough for it to be there. */
export const STEP={x:70,z:54.5,wide:1.16,long:1.94}, step={value:0,high:0};

const inside=(x: number,z: number,{x: cx,z: cz,wide,long}: typeof STAIR)=>Math.max(Math.abs(x-cx)-wide,Math.abs(z-cz)-long);

/** How high a hiker stands there, or null where the ground is whole. */
export function pitHeight(x: number,z: number,ground: number): number | null {
  if (step.value && inside(x,z,STEP)<0) return step.high;
  if (dug.value<.9 || Math.abs(x+61)>2 || Math.abs(z-18.5)>2) return null;
  const stair=inside(x,z,STAIR), room=inside(x,z,ROOM);
  if (Math.min(stair,room)>0) return null;
  if (room>0) return TOP+(FLOOR-TOP)*Math.min(STEPS,Math.max(0,Math.floor((z-STAIR.z+STAIR.long)/TREAD)+1))/STEPS;
  // Down the wall in a few steps, not in one frame.
  return stair<0 ? FLOOR : THREE.MathUtils.lerp(FLOOR,ground,THREE.MathUtils.smoothstep(room,-.12,0));
}

type Compiled=Parameters<THREE.Material["onBeforeCompile"]>[0];
/** Have a ground leave out what is dug away. Its edge crumbles, and so does its opening. */
export function diggable(shader: Compiled) {
  shader.uniforms.dug=dug;
  shader.uniforms.step1=step;
  shader.vertexShader="varying vec2 vDug;\n"+shader.vertexShader.replace("#include <begin_vertex>","#include <begin_vertex>\nvDug=(modelMatrix*vec4(position,1.)).xz;");
  const box=({x,z,wide,long}: typeof STAIR)=>`dugBox(vDug-vec2(${x.toFixed(3)},${z.toFixed(3)}),vec2(${wide.toFixed(3)},${long.toFixed(3)}))`;
  shader.fragmentShader=`uniform float dug,step1;varying vec2 vDug;
    float dugBox(vec2 p,vec2 b){vec2 q=abs(p)-b;return length(max(q,0.))+min(max(q.x,q.y),0.);}
    ${shader.fragmentShader}`.replace("#include <clipping_planes_fragment>",`#include <clipping_planes_fragment>
    if (step1>0. && ${box(STEP)}<0.) discard;
    if (dug>0.) {
      float edge=min(${box({...STAIR,z:STAIR.z+.2,long:STAIR.long+.2})},${box(ROOM)})+.035*sin(vDug.x*9.+vDug.y*4.)+.03*sin(vDug.y*13.-vDug.x*7.);
      if (edge+(1.-dug)*1.05<0.) discard;
    }`);
}

/** The outline of what is dug, once round, as [x, z, outward x, outward z]. */
export function rim(step=.11): [number, number, number, number][] {
  const {x: sx,z: sz,wide: sw,long: sl}=STAIR, {x: rx,z: rz,wide: rw,long: rl}=ROOM;
  const corners: [number, number][]=[[sx-sw,sz-sl],[sx+sw,sz-sl],[sx+sw,rz-rl],[rx+rw,rz-rl],[rx+rw,rz+rl],[rx-rw,rz+rl],[rx-rw,rz-rl],[sx-sw,rz-rl]];
  const all: [number, number, number, number][]=[];
  corners.forEach(([ax,az],i)=>{
    const [bx,bz]=corners[(i+1)%corners.length]!, long=Math.hypot(bx-ax,bz-az), many=Math.max(1,Math.round(long/step));
    for (let k=0;k<many;k++) all.push([ax+(bx-ax)*k/many,az+(bz-az)*k/many,(bz-az)/long,-(bx-ax)/long]);
  });
  // A spade leaves no sharp corners.
  return all.map(([x,z,nx,nz],i)=>{
    const [px,pz,pnx,pnz]=all.at(i-1)!, [qx,qz]=all[(i+1)%all.length]!, mx=nx+pnx, mz=nz+pnz, m=Math.hypot(mx,mz) || 1;
    return [(x*2+px+qx)/4,(z*2+pz+qz)/4,mx/m,mz/m];
  });
}

/** Small plants stand where the ground opens. They go with it, and come back. */
export function weeds(surface: THREE.Object3D,places=[STAIR,ROOM]) {
  const found: { mesh: THREE.InstancedMesh; which: number; was: THREE.Matrix4 }[]=[], one=new THREE.Matrix4(), at=new THREE.Vector3(), none=new THREE.Matrix4().makeScale(0,0,0);
  surface.traverse(node=>{
    const mesh=node as THREE.InstancedMesh;
    if (!mesh.isInstancedMesh || mesh.userData.cameraBlock) return;
    for (let i=0;i<mesh.count;i++) {
      mesh.getMatrixAt(i,one);
      at.setFromMatrixPosition(one);
      if (Math.min(...places.map(place=>inside(at.x,at.z,place)))<.3) found.push({mesh,which:i,was:one.clone()});
    }
  });
  let gone=false;
  return (away: boolean)=>{
    if (away===gone) return;
    gone=away;
    for (const {mesh,which,was} of found) { mesh.setMatrixAt(which,away ? none : was); mesh.instanceMatrix.needsUpdate=true; }
  };
}
