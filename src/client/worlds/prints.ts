// Copyright 2026 James Trefry
// SPDX-License-Identifier: MIT

// What a creature's feet leave in the ground. `tread.ts` knows where every foot
// has been, so the prints are there for everybody, also for somebody who comes
// a minute later. Each print is one flat square. Whoever looks into it looks at
// a floor some way down, at a wall, and at a shadow on both: that is worked out
// for each point of the picture, and costs no more shapes than a leaf.
import * as THREE from "three";
import type { Along, Tread } from "./tread.ts";

/** How a print looks in one place. */
export interface Mark {
  /** The floor of it, and what was pushed up around it. */
  floor: THREE.Color;
  rim: THREE.Color;
  /** How far down the floor is, in meters. Where nothing gives way, 0: then whatever was on the foot is left there. */
  deep: number;
  /** How well it shows, from 0 to 1. */
  show: number;
}

/** One creature that leaves prints. */
export interface Treader {
  tread: Tread;
  /** For how many meters its prints last. Whoever comes behind treads on them. */
  lasts: number;
}

/** Prints fade out this far from the player, in meters. */
const NEAR=46, FAR=78;
/** So many old prints are looked at again in each frame, because snow melts and grass gets up. */
const AGAIN=10;

export function makePrints(group: THREE.Object3D,middle: number,treaders: Treader[],floor: (x: number,z: number) => number,look: (x: number,z: number,mark: Mark) => void) {
  const feet=treaders.flatMap(({tread,lasts})=>tread.gait.feet.map((_,foot)=>({tread,foot,...tread.gait.print!,many:Math.max(1,Math.floor(lasts/tread.gait.stride)),from:0,done:NaN})));
  let count=0;
  for (const one of feet) { one.from=count; count+=one.many; }
  const shape=new THREE.PlaneGeometry(2,2).rotateX(-Math.PI/2), numbers=(size: number)=>new THREE.InstancedBufferAttribute(new Float32Array(size*count),size);
  // How deep, how well it shows, which way the toes point, and how many there are.
  const floors=numbers(3), rims=numbers(3), hows=numbers(4), wides=numbers(1);
  for (const [name,values] of Object.entries({pressed:floors,heaped:rims,how:hows,wide:wides})) shape.setAttribute(name,values);
  const mesh=new THREE.InstancedMesh(shape,material(),count);
  // Counted from the middle of the camp, because numbers as large as a world's place are too coarse for a graphics card.
  mesh.position.x=middle;
  mesh.name="prints";
  mesh.frustumCulled=false;
  mesh.receiveShadow=true;
  mesh.renderOrder=2;
  mesh.raycast=()=>{};
  group.add(mesh);
  const on: Along={x:0,z:0,dx:0,dz:1}, mark: Mark={floor:new THREE.Color(),rim:new THREE.Color(),deep:0,show:0}, spot=new THREE.Matrix4(), at=new THREE.Vector3(), lies=new THREE.Quaternion(), size=new THREE.Vector3(), up=new THREE.Vector3(0,1,0), out=new THREE.Vector3();
  const slot=({from,many}: typeof feet[number],n: number)=>from+((n%many)+many)%many;

  function lay(one: typeof feet[number],n: number) {
    const {tread,foot,many,wide,toes}=one, i=slot(one,n);
    tread.spot(foot,n,on);
    look(on.x,on.z,mark);
    const age=THREE.MathUtils.clamp((tread.gone-tread.lands(foot,n))/(many*tread.stride),0,1), slope=.35;
    out.set(floor(on.x-slope,on.z)-floor(on.x+slope,on.z),2*slope,floor(on.x,on.z-slope)-floor(on.x,on.z+slope)).normalize();
    mesh.setMatrixAt(i,spot.compose(at.set(on.x-middle,floor(on.x,on.z)+.02,on.z),lies.setFromUnitVectors(up,out),size.setScalar(wide*1.8)));
    floors.setXYZ(i,mark.floor.r,mark.floor.g,mark.floor.b);
    rims.setXYZ(i,mark.rim.r,mark.rim.g,mark.rim.b);
    hows.setXYZW(i,mark.deep*(1-.5*age),mark.show*(1-THREE.MathUtils.smoothstep(age,.7,1)),Math.atan2(on.dx,on.dz),toes);
    wides.setX(i,wide);
  }

  let turn=0;
  return {
    mesh,
    follow() {
      let changed=false;
      for (const one of feet) {
        if (!one.tread.walk || Number.isNaN(one.tread.gone)) continue;
        const last=one.tread.steps(one.foot), first=last-one.many+1;
        if (one.done===last) continue;
        // One that has only just come here has walked before that, too.
        for (let n=one.done<last && one.done>=first ? one.done+1 : first;n<=last;n++) lay(one,n);
        one.done=last;
        changed=true;
      }
      for (let k=0;k<AGAIN;k++) {
        turn=(turn+1)%count;
        const one=feet.find(({from,many})=>turn<from+many)!;
        if (Number.isNaN(one.done)) continue;
        // The nth step that lies in this slot now.
        lay(one,one.done-(((slot(one,one.done)-turn)%one.many)+one.many)%one.many);
        changed=true;
      }
      if (changed) for (const values of [mesh.instanceMatrix,floors,rims,hows,wides]) values.needsUpdate=true;
    },
  };
}

function material() {
  const look=new THREE.MeshStandardMaterial({roughness:.95,transparent:true,depthWrite:false,polygonOffset:true,polygonOffsetFactor:-2,polygonOffsetUnits:-2});
  look.onBeforeCompile=shader=>{
    shader.vertexShader=`attribute vec3 pressed,heaped; attribute vec4 how; attribute float wide;
      varying vec3 low,high,ray; varying vec4 print; varying vec3 here;
      `+shader.vertexShader.replace("#include <project_vertex>",`#include <project_vertex>
      low=pressed; high=heaped; print=how;
      here=vec3(position.xz*wide*1.8,wide);
      // The ground is nearly level, so a print is worked out as if it were.
      ray=(modelMatrix*instanceMatrix*vec4(position,1.)).xyz-cameraPosition;`);
    shader.fragmentShader=`varying vec3 low,high,ray; varying vec4 print; varying vec3 here;
      vec3 leans;
      float chance(vec2 p){ return fract(sin(dot(p,vec2(127.1,311.7)))*43758.5453); }
      float cloudy(vec2 p){ vec2 i=floor(p),f=fract(p); f=f*f*(3.-2.*f); return mix(mix(chance(i),chance(i+vec2(1.,0.)),f.x),mix(chance(i+vec2(0.,1.)),chance(i+1.),f.x),f.y); }
      /** How far out the edge of the print is, on the side of p: round, and with toes in front. */
      float edge(vec2 p,float own){
        float a=atan(p.x,p.y)-print.z; a=atan(sin(a),cos(a));
        float ahead=1.-smoothstep(.75,1.05,abs(a)), toe=print.w>0. ? abs(sin(a*print.w*1.55)) : 0.;
        if (mod(print.w,2.)<.5) toe=print.w>0. ? abs(cos(a*print.w*1.55-1.5708)) : 0.;
        return here.z*(1.+.05*sin(a*3.+own*6.)+ahead*.13*smoothstep(.25,.9,toe));
      }
      `+shader.fragmentShader.replace("#include <color_fragment>",`#include <color_fragment>
      float deep=print.x, own=chance(floor(low.xy*99.)+print.zz), far=length(ray), r=length(here.xy), brim=edge(here.xy,own);
      vec2 out2=here.xy/max(r,1e-4);
      vec3 sun=vec3(0.,1.,0.);
      #if NUM_DIR_LIGHTS > 0
        sun=(vec4(directionalLights[0].direction,0.)*viewMatrix).xyz;
      #endif
      // Where the eye meets the floor, and whether the sun does.
      vec2 on=here.xy+ray.xz/max(.12*far,-ray.y)*deep, lit=on+sun.xz/max(.25,sun.y)*deep;
      float grain=cloudy(here.xy*38.+own*50.), inside=1.-smoothstep(brim*.96,brim*1.03,r);
      float floored=1.-smoothstep(.94,1.04,length(on)/edge(on,own)), dark=smoothstep(.86,1.08,length(lit)/edge(lit,own));
      float heap=exp(-pow((r/brim-1.14)/.16,2.))*step(.001,deep);
      vec3 floors=low*(.90+.2*grain)*(1.-.34*dark), walls=mix(low,high,.45)*(.92+.16*grain);
      diffuseColor.rgb=mix(high*(.95+.1*grain),mix(walls,floors,floored),inside);
      // On ice it is only the snow that was on the foot, and the scratch of a claw.
      float left=smoothstep(.34,.62,cloudy(here.xy*16.+own*30.)+.35*(1.-r/brim)-.12*abs(sin(r*60.)));
      float shows=deep>.001 ? max(inside,heap*smoothstep(.35,.95,.55*grain+.75*cloudy(here.xy*7.+own*20.))) : inside*left;
      diffuseColor.a=shows*print.y*(1.-smoothstep(${NEAR}.,${FAR}.,far));
      if (diffuseColor.a<.01) discard;
      // The wall leans inward, and the heap falls away to both sides.
      vec2 side=inside>.5 ? -out2*(1.-floored)*1.6 : out2*clamp((r/brim-1.14)*5.,-1.,1.)*.8*heap;
      leans=vec3(side.x+.16*(grain-.5),1.,side.y+.16*(cloudy(here.yx*38.)-.5));`)
      .replace("#include <normal_fragment_maps>","#include <normal_fragment_maps>\nnormal=normalize((viewMatrix*vec4(normalize(leans),0.)).xyz);");
  };
  look.customProgramCacheKey=()=>"prints";
  return look;
}
