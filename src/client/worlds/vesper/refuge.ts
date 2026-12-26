// Copyright 2026 James Trefry
// SPDX-License-Identifier: MIT

// The way to the nearest shade, for whoever is on their first trip. Everybody
// else has to watch the kites. The server says where it is, with a mark called
// `shade`, from the first signs of a flare until the white is over: a pool of
// cool light, and a row of arrows on the ground that run to it.
import * as THREE from "three";
import { rise } from "../painter.ts";
import type { Now, Stage } from "../painter.ts";

/** Meters from one arrow to the next, and how many there are at most. */
const APART=2, MOST=12;

export function refuge({group,height,sound}: Stage) {
  const all=new THREE.Group(), glow={value:0}, time={value:0}, look={transparent:true,depthWrite:false,side:THREE.DoubleSide,blending:THREE.AdditiveBlending,fog:false};
  const fade=`#include <tonemapping_fragment>
        #include <colorspace_fragment>`;
  // A wall of light round it, as high as somebody, that thins out toward the top.
  const wall=new THREE.Mesh(new THREE.CylinderGeometry(1.15,1.25,2.2,36,1,true).translate(0,1.1,0),new THREE.ShaderMaterial({...look,uniforms:{glow,time},
    vertexShader:"varying vec2 v;void main(){v=uv;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}",
    fragmentShader:`uniform float glow,time;varying vec2 v;
      void main(){float bars=.6+.4*sin(v.x*75.4+sin(v.y*3.+time));gl_FragColor=vec4(vec3(.1,.5,.72)*glow*pow(1.-v.y,2.4)*bars*.62,1.);
        ${fade}
      }`}));
  const pool=new THREE.Mesh(new THREE.CircleGeometry(1.25,40).rotateX(-Math.PI/2).translate(0,.06,0),new THREE.ShaderMaterial({...look,polygonOffset:true,polygonOffsetFactor:-3,polygonOffsetUnits:-6,uniforms:{glow,time},
    vertexShader:"varying vec2 v;void main(){v=uv*2.-1.;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}",
    fragmentShader:`uniform float glow,time;varying vec2 v;
      void main(){float out_=length(v),ring=smoothstep(.1,0.,abs(out_-fract(1.-time*.45))*1.4);
        gl_FragColor=vec4(vec3(.1,.5,.72)*glow*(.16*smoothstep(1.,.8,out_)+.7*smoothstep(.05,0.,abs(out_-.93))+.3*ring*out_),1.);
        ${fade}
      }`}));
  all.add(wall,pool);
  // An arrow that lies flat and points along +z. It is broader than whoever walks there, or their own back would hide all of them.
  const shape=new THREE.Shape([[-1,-.62],[0,.1],[1,-.62],[1,-.34],[0,.42],[-1,-.34]].map(([x,y])=>new THREE.Vector2(x,y)));
  const arrows=new THREE.InstancedMesh(new THREE.ShapeGeometry(shape).rotateX(-Math.PI/2).rotateY(Math.PI),new THREE.MeshBasicMaterial({...look,color:0x1f6f9c,polygonOffset:true,polygonOffsetFactor:-3,polygonOffsetUnits:-6}),MOST);
  arrows.setColorAt(0,new THREE.Color());
  arrows.frustumCulled=false;
  group.add(all,arrows);
  for (const one of [wall,pool,arrows]) one.raycast=()=>{};
  all.visible=arrows.visible=false;
  const matrix=new THREE.Matrix4(), turn=new THREE.Quaternion(), up=new THREE.Vector3(0,1,0), size=new THREE.Vector3(), at=new THREE.Vector3(), shade=new THREE.Color();
  let shown=0, there: { x: number; z: number } | null=null, inside=false;
  return (now: Now)=>{
    const mark=now.there.marks.find(one=>one.kind==="shade");
    if (mark && !there) sound.tone(880,.5,.05,"sine",1320);
    there=mark ?? null;
    shown+=((mark ? 1 : 0)-shown)*Math.min(1,now.dt*3);
    all.visible=arrows.visible=shown>.02;
    if (!all.visible) return;
    if (mark) all.position.set(mark.x,height(mark.x,mark.z),mark.z);
    glow.value=shown*(now.still ? .8 : .8+.2*Math.sin(now.time*3));
    time.value=now.time;
    const {x,z}=all.position, {you}=now, dx=x-you.x, dz=z-you.z, long=Math.hypot(dx,dz), here=long<1.4;
    if (here && !inside && mark) sound.tone(660,.7,.05,"sine",990);
    inside=here;
    // One stays at the feet of whoever has to go, or a narrow screen would show none to somebody who looks aside. The others run ahead of it.
    const count=here ? 0 : Math.min(MOST,1+Math.max(0,Math.floor((long-1.6)/APART))), runs=now.still ? 0 : now.time*2.2%1;
    turn.setFromAxisAngle(up,Math.atan2(dx,dz));
    for (let i=0;i<count;i++) {
      const first=i===0, far=first ? Math.min(.8,long) : 1.3+APART*(i-1+runs), px=you.x+dx*far/long, pz=you.z+dz*far/long;
      arrows.setMatrixAt(i,matrix.compose(at.set(px,height(px,pz)+.07,pz),turn,size.setScalar(first ? .5 : 1)));
      arrows.setColorAt(i,shade.setScalar(shown*(first ? 1 : (1-.7*i/MOST)*rise(0,1,i-1+runs)*(1-rise(long-1.6,long,far)))));
    }
    arrows.count=count;
    arrows.instanceMatrix.needsUpdate=true;
    arrows.instanceColor!.needsUpdate=true;
  };
}
