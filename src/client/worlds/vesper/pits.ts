// SPDX-License-Identifier: MIT

// What the pits in a snake's face see. They feel warmth, as a camera for heat
// does, and in the dark east of Vesper somebody on two legs is the only warm
// thing for a long way. So a player's snake sees each of them glow there, and
// the ground where they have stepped, for as long as that stays warm. Rock and
// ice are in the way of it, as they are in the way of any light.
//
// The locals are a little warm too, because they shiver. So are the flat stones
// that the sun has lain on.
import * as THREE from "three";
import { rise } from "../painter.ts";
import type { Now, Stage } from "../painter.ts";
import { X } from "./river.ts";

/** A warm body, and a warm place on the ground, are each one square that glows in the middle. */
const BODIES=14, PRINTS=90;
/** Between two warm steps, in meters, and how many seconds one stays warm. */
const APART=.85, COOLS=48;

const GLOW=`varying vec2 v; varying vec2 heat;
  void main(){
    float r=dot(v,v); if (r>=1.) discard;
    float soft=(1.-r)*(1.-r), core=smoothstep(.55,1.,1.-r);
    // As hot things look to a camera for heat: from dark red to nearly white.
    float t=clamp(heat.x*(.35+.75*core),0.,1.);
    vec3 color=mix(mix(vec3(.45,.03,.02),vec3(1.,.32,.04),smoothstep(0.,.5,t)),vec3(1.,.88,.55),smoothstep(.55,1.,t));
    gl_FragColor=vec4(color*soft*heat.y,1.);
    #include <tonemapping_fragment>
    #include <colorspace_fragment>
  }`;

/** `flat` squares lie on the ground, and the others face whoever looks. */
function squares(most: number,flat: boolean) {
  const shape=new THREE.InstancedBufferGeometry(), at=new THREE.InstancedBufferAttribute(new Float32Array(4*most),4).setUsage(THREE.DynamicDrawUsage), heat=new THREE.InstancedBufferAttribute(new Float32Array(3*most),3).setUsage(THREE.DynamicDrawUsage);
  shape.setAttribute("position",new THREE.Float32BufferAttribute([-1,-1,0, 1,-1,0, 1,1,0, -1,1,0],3));
  shape.setIndex([0,1,2, 0,2,3]);
  shape.setAttribute("spot",at);
  shape.setAttribute("warm",heat);
  shape.instanceCount=0;
  const mesh=new THREE.Mesh(shape,new THREE.ShaderMaterial({
    transparent:true,depthWrite:false,blending:THREE.AdditiveBlending,side:THREE.DoubleSide,
    vertexShader:`attribute vec4 spot; attribute vec3 warm; varying vec2 v; varying vec2 heat;
      void main(){
        v=position.xy; heat=warm.xy;
        ${flat ? `vec4 seen=viewMatrix*vec4(spot.xyz+vec3(position.x,0.,position.y)*spot.w,1.);` : `vec4 seen=viewMatrix*vec4(spot.xyz,1.);
        // Far off it still has to be larger than a dot.
        float size=max(spot.w,-seen.z*.011);
        seen.xy+=position.xy*vec2(size,size*warm.z);
        // It is not behind the coat of whoever it belongs to.
        seen.xyz*=1.-.45/max(1.,-seen.z);`}
        // Near by, a snake has eyes for them too, and they are not to be blinded.
        heat.y*=mix(${flat ? ".45" : ".16"},1.,smoothstep(4.,22.,-seen.z));
        gl_Position=projectionMatrix*seen;
      }`,
    fragmentShader:GLOW,
  }));
  mesh.name="heat";
  mesh.frustumCulled=false;
  mesh.renderOrder=5;
  mesh.raycast=()=>{};
  let count=0;
  return {mesh,begin() { count=0; },
    /** `hot` is from 0 to 1, and so is how much of it can be seen. */
    add(x: number,y: number,z: number,size: number,hot: number,seen: number,tall=1) {
      if (count>=most || seen<=.01) return;
      at.setXYZW(count,x,y,z,size);
      heat.setXYZ(count++,hot,seen,tall);
    },
    end() { shape.instanceCount=count; mesh.visible=count>0; at.needsUpdate=heat.needsUpdate=count>0; }};
}

export function pits({group,height}: Stage) {
  const bodies=squares(BODIES,false), ground=squares(PRINTS,true);
  group.add(bodies.mesh,ground.mesh);
  const steps: { x: number; z: number; at: number }[]=[], last=new Map<string, { x: number; z: number }>();
  let clock=0, line=0;
  /** From 0 in the light, where everything is warm, to 1 where nothing else is. */
  const dark=(x: number)=>rise(12,45,x-X-line)*rise(25,60,x-X);
  return ({you,view,there,dt}: Now)=>{
    clock+=dt;
    line=there.dials[0] ?? 0;
    const snake=you.role==="snake";
    bodies.mesh.visible=ground.mesh.visible=snake;
    // Their steps are kept for whoever becomes a snake in the middle of all this.
    for (const {id,x,z,bites} of view.hikers) {
      const before=last.get(id);
      if (bites>=3 || before && Math.hypot(before.x-x,before.z-z)<APART) continue;
      last.set(id,{x,z});
      steps.push({x,z,at:clock});
      if (steps.length>PRINTS-10) steps.shift();
    }
    for (const id of last.keys()) if (!view.hikers.some(one=>one.id===id)) last.delete(id);
    while (steps[0] && clock-steps[0].at>COOLS) steps.shift();
    if (!snake) return;
    bodies.begin(); ground.begin();
    for (const {x,z,fallAge} of view.hikers) {
      const much=dark(x), y=height(x,z), lies=fallAge!=null;
      bodies.add(x,y+(lies ? .3 : 1),z,lies ? .75 : .62,1,much,lies ? .7 : 1.75);
      bodies.add(x,y+(lies ? .3 : 1),z,1.9,.35,.45*much,1.2);
    }
    // The locals shiver to keep warm. It is not much.
    for (const {id,x,z,finish} of view.snakes) if (id!==you.id && finish==="vesper-dark") bodies.add(x,height(x,z)+.18,z,.6,.3,.5*dark(x),.6);
    for (const {x,z,at} of steps) {
      const cools=1-(clock-at)/COOLS;
      ground.add(x,height(x,z)+.035,z,.34,.55*cools,.7*cools*dark(x));
    }
    for (const one of there.marks ?? []) if (one.kind==="stone-heat") ground.add(one.x,height(one.x,one.z)+.15,one.z,1.75,.6*one.value,.5*one.value*dark(one.x));
    bodies.end(); ground.end();
  };
}
