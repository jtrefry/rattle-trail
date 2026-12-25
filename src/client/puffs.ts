// Copyright 2026 James Trefry
// SPDX-License-Identifier: MIT

// Breath, sweat, snow, and the rings of a sound: small things in the air
// around a body. All of the puffs are drawn in one piece.
import * as THREE from "three";

/** What a puff looks like. Each has a shape of its own, so nobody has to see its color. */
export const SHAPES={breath:0,drop:1,flake:2,spore:3,leaf:4} as const;

export interface Puff {
  shape: keyof typeof SHAPES;
  at: THREE.Vector3;
  /** Meters each second. */
  way?: THREE.Vector3;
  /** Meters each second, more each second, downward. */
  falls?: number;
  size: number;
  /** How many times as large it is at the end. */
  grows?: number;
  color: number;
  alpha: number;
  /** Seconds. */
  lasts: number;
}

/** A ring that spreads from a sound. */
export interface Ripple {
  at: THREE.Vector3;
  /** What makes the sound. The ring stays around it, wherever that goes. */
  on?: THREE.Object3D;
  /** How it lies: flat on the ground, or turned to whoever looks. */
  flat: boolean;
  from: number;
  to: number;
  color: number;
  alpha: number;
  lasts: number;
  /** Felt more than seen, so nothing stands in front of it. */
  through?: boolean;
}

type Alive=Puff & { age: number; at: THREE.Vector3; way: THREE.Vector3; turn: number; tint: THREE.Color };

const MOST=320, RINGS=16;

export type Puffs=ReturnType<typeof createPuffs>;

/** `still` is for people who asked for less motion: a puff stays where it began, and fades. */
export function createPuffs(scene: THREE.Scene,still: boolean) {
  const shape=new THREE.BufferGeometry();
  const place=new THREE.BufferAttribute(new Float32Array(MOST*3),3), tint=new THREE.BufferAttribute(new Float32Array(MOST*4),4), look=new THREE.BufferAttribute(new Float32Array(MOST*3),3);
  shape.setAttribute("position",place);
  shape.setAttribute("tint",tint);
  shape.setAttribute("look",look);
  const view={tall:{value:1},light:{value:1}};
  const points=new THREE.Points(shape,new THREE.ShaderMaterial({
    transparent:true,depthWrite:false,uniforms:view,
    vertexShader:`attribute vec4 tint;attribute vec3 look;uniform float tall;varying vec4 vTint;varying vec2 vLook;
      void main(){vTint=tint;vLook=look.yz;vec4 at=modelViewMatrix*vec4(position,1.);
      // A flake right in front of somebody's eyes stays a flake.
      float most=look.y>1.5&&look.y<2.5?.04:.6;
      gl_Position=projectionMatrix*at;gl_PointSize=clamp(look.x*tall*projectionMatrix[1][1]/max(.05,-at.z),1.,tall*most);}`,
    fragmentShader:`uniform float light;varying vec4 vTint;varying vec2 vLook;
      float lump(vec2 p){return sin(p.x*7.1+vLook.y*9.)*sin(p.y*6.3-vLook.y*5.)*.5+sin(p.x*13.7-p.y*11.+vLook.y*3.)*.25;}
      void main(){
        vec2 p=gl_PointCoord*2.-1.;p.y=-p.y;float r=length(p),a,shine=1.;
        if(vLook.x<.5){a=smoothstep(1.,.15,r+.28*lump(p));}
        else if(vLook.x<1.5){ // A drop: round below, and drawn to a point above.
          float wide=p.y<0.?sqrt(max(0.,1.-p.y*p.y*2.8)):pow(max(0.,1.-p.y),1.4);
          a=smoothstep(.0,.16,wide*.6-abs(p.x));shine=1.+1.1*smoothstep(.22,.0,length(p-vec2(-.15,-.2)));}
        else if(vLook.x<2.5){ // Six arms.
          float turn=atan(p.y,p.x)+vLook.y,arm=abs(mod(turn,1.0472)-.5236);
          a=max(smoothstep(.12,.02,(.5236-arm)*r)*step(r,.95),smoothstep(.3,.15,r));shine=1.15;}
        else if(vLook.x<3.5){ // A round seed with short hairs.
          float turn=atan(p.y,p.x);a=max(smoothstep(.50,.36,r),.7*smoothstep(.90,1.,sin(turn*13.+vLook.y))*smoothstep(1.,.6,r));shine=1.3-.9*r;}
        else { // A leaf with a rib.
          float c=cos(vLook.y),s=sin(vLook.y);p=mat2(c,-s,s,c)*p;
          float w=.42*sqrt(max(0.,1.-p.x*p.x));a=smoothstep(0.,.1,w-abs(p.y));shine=1.-.35*smoothstep(.07,.0,abs(p.y));}
        if(a*vTint.a<.01)discard;
        gl_FragColor=vec4(vTint.rgb*light*shine,a*vTint.a);
        #include <tonemapping_fragment>
        #include <colorspace_fragment>
      }`,
  }));
  points.frustumCulled=false;
  points.renderOrder=6;
  scene.add(points);
  let alive: Alive[]=[];

  const ring=new THREE.RingGeometry(.93,1,56), rings=Array.from({length:RINGS},()=>{
    const mesh=new THREE.Mesh(ring,new THREE.MeshBasicMaterial({transparent:true,depthWrite:false,side:THREE.DoubleSide,fog:false}));
    mesh.visible=false;
    mesh.renderOrder=5;
    scene.add(mesh);
    return {mesh,now:null as (Ripple & { age: number }) | null};
  });

  return {
    emit(puff: Puff) {
      if (alive.length>=MOST) alive.shift();
      const way=puff.way?.clone() ?? new THREE.Vector3(), at=puff.at.clone();
      // One that may not fly begins on its way, so that many from one mouth are a cloud and not a ball.
      if (still) at.addScaledVector(way,.3*Math.random());
      alive.push({...puff,at,way,age:0,turn:Math.random()*6.28,tint:new THREE.Color(puff.color)});
    },
    ripple(wave: Ripple) {
      const free=rings.find(one=>!one.now) ?? rings.reduce((old,one)=>one.now!.age/one.now!.lasts>old.now!.age/old.now!.lasts ? one : old);
      free.now={...wave,at:wave.at.clone(),age:0};
      free.mesh.material.color.set(wave.color);
      free.mesh.material.depthTest=!wave.through;
      free.mesh.visible=true;
    },
    /** `light` is how bright the world is, from 0 to 1. */
    tick(dt: number,camera: THREE.Camera,pixels: number,light: number) {
      view.tall.value=pixels;
      view.light.value=light;
      alive=alive.filter(one=>(one.age+=dt)<one.lasts);
      alive.forEach((one,i)=>{
        if (!still) {
          one.way.y-=(one.falls ?? 0)*dt;
          one.at.addScaledVector(one.way,dt);
          if (!one.falls) one.way.multiplyScalar(1-Math.min(1,dt*1.6));
        }
        const part=one.age/one.lasts, share=still ? .5 : part;
        place.setXYZ(i,one.at.x,one.at.y,one.at.z);
        tint.setXYZW(i,one.tint.r,one.tint.g,one.tint.b,one.alpha*Math.min(1,part*8)*(1-part)**.8);
        look.setXYZ(i,one.size*(1+((one.grows ?? 1)-1)*Math.sqrt(share)),SHAPES[one.shape],one.turn);
      });
      shape.setDrawRange(0,alive.length);
      points.visible=alive.length>0;
      place.needsUpdate=tint.needsUpdate=look.needsUpdate=true;
      for (const one of rings) {
        if (!one.now) continue;
        one.now.age+=dt;
        const part=one.now.age/one.now.lasts, {at,flat,from,to,alpha}=one.now;
        if (part>=1) { one.now=null; one.mesh.visible=false; continue; }
        if (one.now.on) one.now.on.getWorldPosition(one.mesh.position);
        else one.mesh.position.copy(at);
        if (flat) one.mesh.rotation.set(-Math.PI/2,0,0);
        else one.mesh.quaternion.copy(camera.quaternion);
        one.mesh.scale.setScalar(still ? from+(to-from)*.6 : from+(to-from)*(1-(1-part)**2));
        one.mesh.material.opacity=alpha*Math.min(1,part*10)*(1-part);
      }
    },
  };
}
