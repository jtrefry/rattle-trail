// SPDX-License-Identifier: MIT

// Embers: night moths that keep a little heat under their wings. From far away
// they are sparks that go against the wind. One swarm lives out in the cold,
// and one goes after a Pacer, over the prints that are still warm. They settle
// on whoever keeps still among them, and stay until that somebody runs.
// `server/src/game/worlds/vesper/friends.rt` says who wears them.
import * as THREE from "three";
import { mergeGeometries } from "three/addons/utils/BufferGeometryUtils.js";
import { rework } from "../../rework.ts";
import { dots } from "../dots.ts";
import { phone, rise, speck } from "../painter.ts";
import type { Creature, Now, Stage } from "../painter.ts";
import { limb } from "../props.ts";

const DARK=new THREE.Color(0x2a0f0a), RUST=new THREE.Color(0xa63c14), HOT=new THREE.Color(0xffb25a), FUR=new THREE.Color(0x6b3a22);

/** One moth: four wings with a glowing root and dark rims, a round furry body, and two feathers for a nose. It looks along z. */
export function moth(fine: boolean) {
  const parts: THREE.BufferGeometry[]=[], tint=new THREE.Color();
  const whole=(shape: THREE.BufferGeometry,shade: (x: number,y: number,z: number) => [THREE.Color, number],side: number)=>{
    const at=shape.attributes.position!, count=at.count, one=new THREE.BufferGeometry(), shades=new Float32Array(4*count);
    for (let i=0;i<count;i++) { const [color,glow]=shade(at.getX(i),at.getY(i),at.getZ(i)); shades.set([color.r,color.g,color.b,glow],4*i); }
    one.setAttribute("position",at); one.setAttribute("normal",shape.attributes.normal!);
    one.setAttribute("shade",new THREE.BufferAttribute(shades,4));
    one.setAttribute("side",new THREE.BufferAttribute(new Float32Array(count).fill(side),1));
    one.setIndex(shape.index ?? Array.from({length:count},(_,i)=>i));
    parts.push(one);
  };
  for (const side of [-1,1]) for (const [rim,far] of [[[[.012,.035],[.05,.085],[.105,.098],[.135,.07],[.118,.03],[.07,.004],[.012,-.004]],.14],[[[.012,.0],[.065,.004],[.1,-.024],[.09,-.068],[.058,-.094],[.03,-.06],[.012,-.03]],.11]] as const) {
    // From its root to its rim in three rows, so that the light can fade across it.
    const spots: number[]=[], faces: number[]=[], rows=fine ? 3 : 2, root=[.012,rim[0]![1]*.4+rim[6]![1]*.6] as const;
    const round=new THREE.SplineCurve(rim.map(([x,z])=>new THREE.Vector2(x,z))).getPoints(fine ? 18 : 10);
    for (let r=0;r<=rows;r++) for (const {x,y:z} of round) { const t=(r/rows)**.8; spots.push(side*(root[0]+(x-root[0])*t),.004*Math.sin(9*t),root[1]+(z-root[1])*t); }
    for (let r=0;r<rows;r++) for (let i=0;i<round.length-1;i++) { const a=r*round.length+i, b=a+round.length; faces.push(...(side>0 ? [a,b,a+1,a+1,b,b+1] : [a,a+1,b,a+1,b+1,b])); }
    const wing=new THREE.BufferGeometry();
    wing.setAttribute("position",new THREE.Float32BufferAttribute(spots,3));
    wing.setIndex(faces);
    wing.computeVertexNormals();
    whole(wing,(x,_y,z)=>{
      const out=Math.hypot(Math.abs(x)-root[0],z-root[1])/far, eye=Math.exp(-(((Math.abs(x)-.082)/.016)**2)-((z-(far>.12 ? .066 : -.05))/.016)**2);
      tint.copy(HOT).lerp(RUST,rise(.05,.55,out)).lerp(DARK,rise(.6,.95,out)*(1-eye));
      return [tint.clone(),(1-rise(.1,.85,out))*.9+eye*.7+.05];
    },side);
  }
  whole(limb([[0,.004,-.06],[0,.008,-.02],[0,.01,.03],[0,.006,.052]],.015,t=>.006+.0125*Math.sin(Math.PI*Math.min(1,t*1.08+.06)),fine ? 8 : 5,fine ? 8 : 4),(_x,_y,z)=>[tint.copy(FUR).lerp(RUST,Math.floor((z+.1)*90)%2 ? .5 : 0).clone(),.10],0);
  if (fine) for (const side of [-1,1]) whole(limb([[side*.004,.012,.05],[side*.02,.022,.072],[side*.034,.02,.086]],.003,t=>.0032-.002*t,3,4),()=>[RUST,.1],0);
  const shape=mergeGeometries(parts);
  for (const part of parts) part.dispose();
  return shape;
}

/** Wings that beat. `beat` is how far they are up, in radians, and how hot this one is. */
function wings() {
  const look=new THREE.MeshStandardMaterial({roughness:.8,side:THREE.DoubleSide});
  return rework(look,"ember",shader=>{
    shader.vertexShader="attribute vec4 shade;attribute float side;attribute vec2 beat;varying vec4 shade_;varying float hot_;\n"+shader.vertexShader
      .replace("#include <begin_vertex>",`#include <begin_vertex>
        shade_=shade;hot_=beat.y;
        if (side!=0.) { float a=abs(position.x);transformed.x=side*a*cos(beat.x);transformed.y+=a*sin(beat.x); }`)
      .replace("#include <beginnormal_vertex>","#include <beginnormal_vertex>\nif (side!=0.) objectNormal=vec3(-side*sin(beat.x),cos(beat.x),0.);");
    shader.fragmentShader="varying vec4 shade_;varying float hot_;\n"+shader.fragmentShader
      .replace("#include <color_fragment>","#include <color_fragment>\ndiffuseColor.rgb=shade_.rgb;")
      .replace("#include <emissivemap_fragment>","#include <emissivemap_fragment>\ntotalEmissiveRadiance+=shade_.rgb*(.05+shade_.a*hot_*2.6);");
  });
}

/** So many moths as one mesh, and a glow round each of them that can be seen from far away. */
export function flock(count: number) {
  const shape=moth(!phone), beat=new THREE.InstancedBufferAttribute(new Float32Array(2*count),2);
  shape.setAttribute("beat",beat);
  const mesh=new THREE.InstancedMesh(shape,wings(),count), halo=new THREE.BufferGeometry(), spots=new THREE.BufferAttribute(new Float32Array(3*count),3), shades=new THREE.BufferAttribute(new Float32Array(3*count),3);
  halo.setAttribute("position",spots); halo.setAttribute("color",shades);
  const glow=new THREE.Points(halo,dots({size:.42,vertexColors:true,blending:THREE.AdditiveBlending,fog:false}));
  mesh.name="embers";
  for (const one of [mesh,glow]) { one.frustumCulled=false; one.raycast=()=>{}; }
  const matrix=new THREE.Matrix4(), turn=new THREE.Quaternion(), wide=new THREE.Vector3();
  return {
    parts:[mesh,glow] as const,
    put(i: number,at: THREE.Vector3,way: THREE.Euler,size: number,open: number,hot: number) {
      mesh.setMatrixAt(i,matrix.compose(at,turn.setFromEuler(way),wide.setScalar(size)));
      beat.setXY(i,open,hot);
      spots.setXYZ(i,at.x,at.y,at.z);
      const much=size>0 ? .5*hot : 0;
      shades.setXYZ(i,much,.40*much,.11*much);
    },
    done() { mesh.instanceMatrix.needsUpdate=beat.needsUpdate=spots.needsUpdate=shades.needsUpdate=true; },
  };
}

/** How much a swarm would like to sit on somebody, from 0 to 1. */
const still={since:0,x:NaN,z:NaN,drawn:0};
/** Say once for each frame how long this player has kept still. */
function keepsStill({you,time,dt}: Now) {
  if (still.drawn!==time) {
    still.drawn=time;
    still.since=Math.hypot(you.x-still.x,you.z-still.z)>.3*dt+.004 && !you.along ? 0 : still.since+dt;
    still.x=you.x; still.z=you.z;
  }
  return still.since;
}

/** A swarm. The first of a world lives in the cold, and the next goes after a Pacer. */
export function embers(): Creature {
  const count=phone ? 24 : 46, object=new THREE.Group(), all=flock(count), spot=new THREE.Vector3(), way=new THREE.Euler(0,0,0,"YXZ"), last=Array.from({length:count},()=>new THREE.Vector3(NaN)), light=new THREE.PointLight(0xff8a3c,9,15,1.7);
  object.add(...all.parts,light);
  let near=0;
  return {object,move(now) {
    const {time,you,dt,there}=now, dx=you.x-object.position.x, dz=you.z-object.position.z, away=Math.hypot(dx,dz), low=Math.cos(object.rotation.y), side=Math.sin(object.rotation.y);
    // Beside a Pacer they stay low, where the ground is still warm.
    const trails=there.creatures.some(([x,z],i)=>now.realm.creatures[i]==="pacer" && Math.hypot(x-object.position.x,z-object.position.z)<24);
    const worn=there.marks.some(mark=>mark.kind==="coat" && mark.which===1);
    // The camera does not look as far as this.
    const seen=away<190;
    for (const part of all.parts) part.visible=seen;
    if (!seen) { near=0; return; }
    near+=((!worn && you.role==="hiker" && away<11 && keepsStill(now)>1 ? 1 : 0)-near)*Math.min(1,dt*.9);
    // Seen from the swarm, which may be turned.
    const px=dx*low-dz*side, pz=dx*side+dz*low;
    for (let i=0;i<count;i++) {
      const own=time*(.3+.4*speck(i,2))+i*2.4, out=1+(trails ? 1.6 : 3.4)*speck(i,3), comes=near*rise(.15,.7,speck(i,9)+.25);
      spot.set(out*Math.sin(own),(trails ? .22+.9*speck(i,4)**1.5 : .5+2.3*speck(i,4))+.22*Math.sin(own*2.3),out*Math.cos(own*.9)-(trails ? 5*(speck(i,6)-.4) : 0));
      if (comes>.01) { const round=time*(1.1+speck(i,8))+i*1.7, close=.5+.5*speck(i,7); spot.x+=(px+close*Math.sin(round)-spot.x)*comes; spot.y+=(.7+1.1*speck(i,5)+.1*Math.sin(round*2)-spot.y)*comes; spot.z+=(pz+close*Math.cos(round)-spot.z)*comes; }
      const was=last[i]!;
      if (Number.isNaN(was.x)) was.copy(spot);
      const vx=spot.x-was.x, vz=spot.z-was.z, facing=vx*vx+vz*vz>1e-8 ? Math.atan2(vx,vz) : own;
      was.copy(spot);
      way.set(-.45+.3*Math.sin(time*1.7+i),facing,.35*Math.sin(own*1.9));
      const wing=now.still ? .3 : .25+.95*Math.sin(time*(15+5*speck(i,3))+i);
      all.put(i,spot,way,.75+.55*speck(i,5),wing,.75+.35*Math.sin(time*(1+speck(i,1))+i));
    }
    all.done();
    light.position.set(px*near*.7,trails ? .9 : 1.6,pz*near*.7);
    light.intensity=8+1.2*Math.sin(time*3.1)+.7*Math.sin(time*7.7);
  }};
}

/** Coats of Embers, on whoever kept still for them. */
export function coats({group,height,sound,phone}: Stage) {
  const EACH=phone ? 20 : 34, MOST=phone ? 2 : 4, all=flock(EACH*MOST), light=new THREE.PointLight(0xff8a3c,0,9,1.6), spot=new THREE.Vector3(), way=new THREE.Euler(0,0,0,"YXZ");
  group.add(...all.parts,light);
  /** Where each of them sits: round the chest and the back, on the shoulders and the arms, and one on the head. */
  const seats=Array.from({length:EACH},(_,i)=>{
    if (!i) return {turn:0,y:1.79,out:.02,top:true};
    const y=.72+.8*((i*.618)%1), arm=i%5===0;
    return {turn:2.4*i,y,out:arm ? .3 : .17+.05*Math.sin(Math.PI*rise(.7,1.5,y))+.03*speck(i,3),top:false};
  });
  const wearers=Array.from({length:MOST},()=>({x:NaN,z:NaN,turn:0,has:0,left:9,key:""}));
  let had=false;
  return (now: Now)=>{
    const {there,you,time,dt}=now, marks=there.marks.filter(mark=>mark.kind==="coat").sort((a,b)=>b.which-a.which), mine=marks[0]?.which===1;
    let any=false;
    wearers.forEach((one,w)=>{
      const mark=marks[w], own=mark?.which===1;
      if (mark) {
        const x=own ? you.x : mark.x, z=own ? you.z : mark.z, body=own ? null : (now.view.hikers ?? []).find(other=>Math.hypot(other.x-x,other.z-z)<2.5), gx=body?.x ?? x, gz=body?.z ?? z;
        if (Number.isNaN(one.x) || Math.hypot(gx-one.x,gz-one.z)>8) { one.x=gx; one.z=gz; one.has=0; }
        const vx=gx-one.x, vz=gz-one.z;
        one.x+=vx*(own ? 1 : Math.min(1,dt*9)); one.z+=vz*(own ? 1 : Math.min(1,dt*9));
        const facing=own ? Math.atan2(you.facingX,you.facingZ) : Math.hypot(vx,vz)>.02 ? Math.atan2(vx,vz) : one.turn;
        one.turn+=Math.atan2(Math.sin(facing-one.turn),Math.cos(facing-one.turn))*Math.min(1,dt*10);
        one.has=Math.min(3,one.has+dt); one.left=0;
      } else { one.left+=dt; one.has=Math.max(0,one.has-dt*2); }
      // They have left, and are on their way up and out.
      const goes=mark ? 0 : rise(0,2.4,one.left), shown=!Number.isNaN(one.x) && goes<1;
      any||=shown;
      const floor=shown ? height(one.x,one.z)+(own ? you.up ?? 0 : 0) : 0, low=own && you.stance==="crouch" ? .66 : 1;
      if (!shown) one.x=NaN;
      seats.forEach((seat,i)=>{
        const n=w*EACH+i;
        if (!shown) { all.put(n,spot.set(0,-99,0),way,0,0,0); return; }
        const comes=mark ? rise(.05*i*(EACH>20 ? 1 : 1.7),.05*i*(EACH>20 ? 1 : 1.7)+.9,one.has) : 1-goes, turn=one.turn+seat.turn, far=seat.out+(1-comes)*(1.4+1.5*speck(i,4)), wild=(1-comes)*(time*3+i);
        spot.set(one.x+far*Math.sin(turn+wild),floor+seat.y*low+(1-comes)*(.4+2.2*speck(i,6)*(goes>0 ? 1 : .3)),one.z+far*Math.cos(turn+wild));
        // Sitting, its feet are on the coat and its back is to the outside.
        if (seat.top) way.set(0,one.turn,0); else way.set(comes>.95 ? -1.35 : -.4,turn+wild+Math.PI*0,comes>.95 ? .8*(speck(i,7)-.5) : 0);
        const sits=comes>.95, wing=sits ? .22+.5*Math.max(0,Math.sin(time*(.9+.5*speck(i,8))+i*1.3)) : now.still ? .3 : .25+.95*Math.sin(time*17+i);
        all.put(n,spot,way,(sits ? .82 : .95)*(.8+.4*speck(i,5))*(1-rise(.75,1,goes)),wing,.7+.4*Math.sin(time*1.1+i*.7));
      });
      if (own || !w && !mine) { light.position.set(shown ? one.x : 0,floor+1.3,shown ? one.z : 0); light.intensity=shown ? 6.5*(mark ? rise(0,2,one.has) : 1-goes)*(1+.1*Math.sin(time*4.3)) : 0; }
    });
    for (const part of all.parts) part.visible=any;
    if (any) all.done();
    if (mine!==had) { had=mine; if (mine) for (let i=0;i<7;i++) sound.rustle(.12,.02,2400+300*speck(i,1),.22*i); else for (let i=0;i<5;i++) sound.rustle(.2,.03,1600+300*speck(i,2),.05*i); }
  };
}
