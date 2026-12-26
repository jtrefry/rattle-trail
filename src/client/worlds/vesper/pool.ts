// Copyright 2026 James Trefry
// SPDX-License-Identifier: MIT

// Where the River Ends: what stands round the last pool, and drinks.
//
// The dippers do it with their whole necks. The queue is the rest. A beetle is
// at the water and takes its time, and everything behind it waits its turn,
// down to a Pacer as large as a tent. `queue.rt` on the server says where a
// hiker stands in it, and how many are still ahead of them.
import * as THREE from "three";
import { rework } from "../../rework.ts";
import { parade, overland, stranger } from "../parade.ts";
import { phone, rise, speck } from "../painter.ts";
import type { Model, Now, Stage } from "../painter.ts";
import { limb, lump, matte, painted, put } from "../props.ts";
import { WIND } from "../wind.ts";
import { beetle, polish } from "./beetles.ts";
import { flyer, kiteSkin } from "./kites.ts";
import { pacer } from "./pacer.ts";
import { LINE, POOL } from "./river.ts";
import { ink, shape } from "./shadelings.ts";
import { side } from "./sounds.ts";

/** How far a dipper stands from the place where it drinks, and how high its neck goes, in meters. */
const REACHES=6.4, HIGH=10.5;
/** How long it takes from one gulp to the next, in seconds. */
const GULPS=4.6;

let swallowing: THREE.Material | undefined;
/** Skin over a neck that swallows. What it has drunk goes up as a lump, over the top, and down to the roots. */
function neckSkin() {
  const look=new THREE.MeshStandardMaterial({vertexColors:true,roughness:.62});
  look.userData.alone=true;
  return rework(look,"dipper",shader=>{
    shader.uniforms.breeze=WIND.breeze;
    shader.vertexShader="uniform float breeze;attribute float along;varying float lump;varying float down;\n"+shader.vertexShader.replace("#include <begin_vertex>",`
      vec3 root=modelMatrix[3].xyz;
      #ifdef USE_INSTANCING
        root=(modelMatrix*instanceMatrix[3]).xyz;
      #endif
      float mood=fract(root.x*.317+root.z*.713),at=1.16-1.32*fract(breeze/${GULPS.toFixed(1)}+mood);
      down=along;
      // The first of it is close behind the mouth, where the neck is thin.
      lump=exp(-pow((along-at)/.05,2.))+.45*exp(-pow((along-at-.11)/.04,2.));
      vec3 transformed=position+normal*lump*.17;`);
    shader.fragmentShader="varying float lump;varying float down;\n"+shader.fragmentShader.replace("#include <emissivemap_fragment>",`#include <emissivemap_fragment>
      // There is a little light in the water, and it shows through where the skin is stretched.
      totalEmissiveRadiance+=vec3(.95,.5,.26)*lump*.42*smoothstep(.1,.5,down);`);
  });
}

/** A tree that bows to drink. It looks at +z, and its mouth is `REACHES` away. */
export const dipper=(seed: number): Model=>()=>{
  const tree=new THREE.Group(), high=HIGH*(.8+.16*seed), round=phone ? 7 : 11, steps=phone ? 26 : 44;
  swallowing??=neckSkin();
  const over=.55*(seed-2);
  // Up from the root, over, and down to the water. The mouth hangs straight.
  const line=new THREE.CatmullRomCurve3([[0,-.3,0],[-.12*over,.24*high,-.75],[.3*over,.62*high,-1],[.5*over,.93*high,.35],[.42*over,high,2.1],[.2*over,.86*high,4.1],[0,.5*high,5.7],[0,.2*high,REACHES],[0,-.12,REACHES]].map(([x,y,z])=>new THREE.Vector3(x,y,z)),false,"centripetal");
  const neck=new THREE.TubeGeometry(line,steps,1,round,false), at=neck.attributes.position!, way=neck.attributes.normal!, along=new Float32Array(at.count), shades=new Float32Array(3*at.count), shade=new THREE.Color();
  const foot=new THREE.Color(0x3a2027), skin=new THREE.Color(0x9c5f58), ring=new THREE.Color(0x4d2a33), mouth=new THREE.Color(0xe8a488), middle=new THREE.Vector3();
  for (let i=0;i<at.count;i++) {
    const t=Math.floor(i/(round+1))/steps, turn=(i%(round+1))/round*2*Math.PI;
    line.getPointAt(t,middle);
    // Thick below, as thin as an arm behind the mouth, and a trumpet at the end.
    const wide=(.62*(1-t)**2.4+.15+.2*Math.exp(-((t/.05)**2))+.3*rise(.95,1,t)**2)*(1+.07*Math.sin(turn*5+t*9)*(1-t));
    at.setXYZ(i,middle.x+wide*way.getX(i),middle.y+wide*way.getY(i),middle.z+wide*way.getZ(i));
    along[i]=t;
    const band=rise(.2,.75,Math.sin(t*120+.7*Math.sin(turn*2+seed)))*(1-rise(.86,.94,t));
    shade.copy(foot).lerp(skin,rise(.03,.4,t)).lerp(ring,.75*band).lerp(mouth,rise(.93,.99,t));
    shades.set([shade.r,shade.g,shade.b],3*i);
  }
  neck.setAttribute("along",new THREE.BufferAttribute(along,1));
  neck.setAttribute("color",new THREE.BufferAttribute(shades,3));
  neck.computeVertexNormals();
  put(tree,neck,swallowing);
  // It holds on to the ground behind it, or it would fall in.
  for (let i=0;i<6;i++) {
    const turn=Math.PI+(i-2.5)*.62+.2*(speck(i,seed)-.5), long=1.7+1.1*speck(i,seed+2), x=Math.sin(turn), z=Math.cos(turn);
    put(tree,tint(limb([[.2*x,.75,.2*z],[.6*long*x,.28,.6*long*z],[long*x,-.12,long*z]],.24,.07,phone ? 5 : 7,phone ? 4 : 7),0x3a2027),painted({roughness:.85}));
  }
  // A crest on the top of the bend, which is the only part of it that wants light.
  for (let i=0;i<9;i++) {
    const t=.36+.032*i, spot=line.getPointAt(t), ahead=line.getTangentAt(t), tall=(1.25-.2*Math.abs(i-4))*(.8+.1*seed);
    const leaf=put(tree,blade(tall),painted({side:THREE.DoubleSide,roughness:.5}),spot.x,spot.y,spot.z);
    leaf.rotation.x=Math.atan2(ahead.z,ahead.y)-Math.PI/2-.5;
    leaf.position.addScaledVector(new THREE.Vector3(0,ahead.z,-ahead.y),.2);
  }
  return tree;
};

/** One dark blade, red where the light comes through. */
function blade(tall: number) {
  const shape=new THREE.PlaneGeometry(.34,tall,2,5), at=shape.attributes.position!, shades=new Float32Array(3*at.count), black=new THREE.Color(0x1c1118), wine=new THREE.Color(0x93362f), shade=new THREE.Color();
  for (let i=0;i<at.count;i++) {
    const up=at.getY(i)/tall+.5, out=at.getX(i)/.17;
    shade.copy(black).lerp(wine,.85*Math.abs(out)*rise(0,.4,up)+.3*up);
    shades.set([shade.r,shade.g,shade.b],3*i);
    at.setXYZ(i,.17*out*Math.sin(Math.PI*Math.min(1,.18+.82*up)),up*tall,-.5*tall*up*up-.05*Math.abs(out));
  }
  shape.setAttribute("color",new THREE.BufferAttribute(shades,3));
  shape.computeVertexNormals();
  return shape;
}
function tint(shape: THREE.BufferGeometry,color: number) {
  const shades=new Float32Array(3*shape.attributes.position!.count), one=new THREE.Color(color);
  for (let i=0;i<shades.length;i+=3) shades.set([one.r,one.g,one.b],i);
  return shape.setAttribute("color",new THREE.BufferAttribute(shades,3));
}

// ---- The queue ----

/** Where each animal waits, and how far it moves to let somebody by. */
const BEETLE={x:POOL.x+3.3,z:POOL.z-5.05}, SNAKES=[{x:POOL.x+3,z:POOL.z-8},{x:POOL.x+4,z:POOL.z-10.6},{x:POOL.x+15.2,z:POOL.z-24.9}], SMALL={x:POOL.x+5,z:POOL.z-12.9}, KITE={x:POOL.x+6.6,z:POOL.z-15.1}, PACER={x:POOL.x+11,z:POOL.z-20.2};
/** Which snake is the old one. It has been asleep for some time. */
const OLD=2;

export function queue(stage: Stage) {
  const {group,height,sound}=stage, whole=put2(group), to=new THREE.Vector3(), eye=new THREE.Vector3();
  const on=(object: THREE.Object3D,{x,z}: { x: number; z: number },up=0)=>{ object.position.set(x,height(x,z)+up,z); whole.add(object); return object; };
  /** Which way it is from one place to another. */
  const toward=(a: { x: number; z: number },b: { x: number; z: number })=>Math.atan2(b.x-a.x,b.z-a.z);

  // The beetle, as large as a shoe, at the water since this morning. There has been no morning.
  const bug=drinker();
  on(bug.object,BEETLE,.0).rotation.y=toward(BEETLE,POOL);

  const looks=[stranger(611,"vesper-sun"),stranger(617,"vesper-dark"),stranger(640,"vesper-sun")], snakes=parade({group,phone:stage.phone},looks,{middle:SNAKES[1]!,size:2.1});
  const ways=SNAKES.map(({x,z},i)=>overland(height,i===OLD ? [[x+2.6,z-2.4],[x+1.3,z-1.1],[x,z,"coil"]] : [[x+1.6,z-2.6],[x+.7,z-1.3],[x,z,"coil"]],2.1));
  const lets=[0,0,0,0,0,0], turns=[0,0,0];

  // How fast each runs, how far it has got, and how open its eyes are.
  const minds=new THREE.InstancedBufferAttribute(new Float32Array(9),3), three=new THREE.InstancedMesh(shape(!phone).setAttribute("mood",minds),ink(),3);
  const small=[0,1,2].map(i=>({x:SMALL.x+.42*i-.3,z:SMALL.z-.34*i+.1*(i%2),size:[1.1,.86,.66][i]!})), pose=new THREE.Object3D();
  three.castShadow=true;
  three.frustumCulled=false;
  three.name="shadeling";
  whole.add(three);

  // It brought its own stone, so as not to lose its place.
  const flier=kite(), tent=pacer();
  on(flier.object,KITE);
  on(tent.object,PACER).rotation.y=toward(PACER,LINE[3]!);

  // Where the one who looks should stand: a ring in the dust, with room for two feet.
  const ring=new THREE.Mesh(new THREE.PlaneGeometry(1.7,1.7,8,8).rotateX(-Math.PI/2),new THREE.ShaderMaterial({
    transparent:true,depthWrite:false,polygonOffset:true,polygonOffsetFactor:-3,polygonOffsetUnits:-3,uniforms:{time:{value:0},much:{value:0}},
    vertexShader:"varying vec2 at;void main(){at=uv*2.-1.;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}",
    fragmentShader:`uniform float time,much;varying vec2 at;
      float foot(vec2 p){p.x=abs(p.x)-.17;return smoothstep(.03,-.03,min(length((p-vec2(.0,.09))/vec2(1.,1.5))-.10,length(p+vec2(0.,.17))-.075));}
      void main(){
        float out_=length(at),turn=atan(at.y,at.x),dash=smoothstep(.15,.3,abs(fract(turn/6.28319*12.+time*.05)-.5));
        float line=smoothstep(.075,.045,abs(out_-.8))*dash,wave=fract(time*.4),goes=smoothstep(.06,.0,abs(out_-.8*wave))*(1.-wave)*.6;
        // Pale on a dark edge, so that it can be seen on sand at noon, and at night.
        float all=max(max(line,foot(at)),goes),edge=.62*max(smoothstep(.17,.06,abs(out_-.8)),foot(at*.88));
        gl_FragColor=vec4(mix(vec3(.10,.03,.05),vec3(1.,.93,.72),all),max(all,edge)*much);
        #include <colorspace_fragment>
      }`,
  }));
  ring.renderOrder=2;
  ring.name="place";
  whole.add(ring);
  const flat=ring.geometry.attributes.position!;

  let crossSince=-1, was=0, sipped=0, nods=0;
  return (now: Now)=>{
    const {time,dt,focus,there,still}=now, away=Math.hypot(focus.x-POOL.x,focus.z-POOL.z);
    // The Pacer is seen from the trail. The rest is as small as they are.
    whole.visible=away<230;
    if (!whole.visible) { snakes.draw(now); return; }
    const near=away<70, waits=there.marks.filter(mark=>mark.kind==="queue"), rude=there.marks.find(mark=>mark.kind==="rude");
    if (rude && crossSince<0) crossSince=time-rude.value;
    if (!rude) crossSince=-1;
    const cross=rude ? rise(.2,.7,time-crossSince)*(1-rise(5,6,time-crossSince)) : 0;
    // Whoever stands just behind one of them is let by. That one steps aside and nods.
    for (let i=0;i<lets.length;i++) {
      const asked=waits.some(mark=>mark.which===i+1 && Math.hypot(mark.x-LINE[i+1]!.x,mark.z-LINE[i+1]!.z)<2.2);
      lets[i]!+=((asked ? 1 : 0)-lets[i]!)*Math.min(1,2.2*dt);
    }
    const place=there.marks.find(mark=>mark.kind==="place"), seen=ring.material.uniforms;
    seen.much!.value+=((place ? 1 : 0)-seen.much!.value)*Math.min(1,5*dt);
    seen.time!.value=still ? 0 : time;
    ring.visible=seen.much!.value>.02;
    if (place && (ring.position.x!==place.x || ring.position.z!==place.z)) {
      ring.position.set(place.x,0,place.z);
      // Its feet point at the water.
      ring.rotation.y=toward(place,LINE[Math.max(0,place.which-1)]!)+Math.PI;
      ring.updateMatrixWorld();
      for (let i=0;i<flat.count;i++) { eye.set(flat.getX(i),0,flat.getZ(i)).applyMatrix4(ring.matrixWorld); flat.setY(i,height(eye.x,eye.z)+.03); }
      flat.needsUpdate=true;
    }
    const first=waits[0] ?? rude ?? focus;

    // It drinks one drop, looks round to see whether anybody minds, and drinks another.
    const t=time%9, drinks=rise(.2,.8,t)*(1-rise(4.6,5.2,t)), round=rise(5.4,6,t)*(1-rise(7.8,8.4,t));
    bug.move({drinks:Math.max(drinks,0)*(1-cross),round:Math.max(round,cross),time});
    if (drinks>.9 && away<14 && (sipped-=dt)<0) { sipped=.62; sound.tone(760,.05,.012*(1-away/14),"sine",1180); }

    snakes.head(0,to);
    SNAKES.forEach(({x,z},i)=>{
      const way=ways[i]!, slot=i===OLD ? 5 : i, aside=lets[slot]!, asleep=i===OLD ? 1-Math.max(aside,cross) : 0;
      // The one in front looks at the beetle. The one behind looks at the one in front. When somebody is rude, all look at them.
      const looksAt=cross>.3 || aside>.3 || Math.hypot(focus.x-x,focus.z-z)<3 ? eye.set(first.x,height(first.x,first.z)+1.3,first.z) : i===0 ? eye.set(BEETLE.x,height(BEETLE.x,BEETLE.z)+.1,BEETLE.z) : to.setY(to.y+.02);
      // An impatient tail, now and then. It is not aimed at anybody.
      const sigh=i===0 ? rise(5.2,5.6,t)*(1-rise(6.4,6.9,t)) : i===1 ? rise(6.9,7.1,t)*(1-rise(7.8,8.2,t)) : 0;
      turns[i]!+=(Math.max(cross,.35*sigh)-turns[i]!)*Math.min(1,6*dt);
      snakes.put(i,{way,at:way.rests[0]!,winds:1,neck:(.42+.04*Math.sin(time*.9+i))*(1-.9*asleep)+.02,tail:.2+.12*turns[i]!,looks:asleep>.6 ? null : looksAt,rattles:still ? 0 : turns[i]!});
    });
    snakes.draw(now);

    small.forEach((one,i)=>{
      const hop=still ? 0 : Math.max(0,Math.sin(time*(2.1+.3*i)+i*2))**8, blink=1-.95*rise(.975,1,Math.sin(time*(.8+.1*i)+i*3));
      pose.position.set(one.x-.7*lets[2]!,height(one.x,one.z)+.09*hop,one.z+.2*lets[2]!);
      pose.rotation.y=THREE.MathUtils.lerp(toward(SMALL,LINE[1]!),toward(one,first),Math.max(cross,lets[2]!));
      pose.scale.setScalar(one.size);
      pose.updateMatrix();
      three.setMatrixAt(i,pose.matrix);
      minds.setXYZ(i,0,0,blink);
    });
    three.instanceMatrix.needsUpdate=minds.needsUpdate=true;
    flier.move({time:still ? 0 : time,bows:lets[3]!,cross});

    tent.move?.({...now,there:{...there,phase:0}},0);

    if (near && lets.some(let_=>let_>.5)) {
      if (nods<=0) { nods=2.6; sound.tone(196,.18,.03,"triangle",247); sound.tone(247,.22,.025,"triangle",196,.16); }
    }
    nods-=dt;
    if (cross>.5 && was<=.5 && near) for (let k=0;k<9;k++) sound.shake(.32*(1-away/70),side(now,SNAKES[k%2]!.x,SNAKES[k%2]!.z)+.1*(k%3-1),.9+.1*(k%3));
    was=cross;
  };
}
const put2=(group: THREE.Object3D)=>{ const whole=new THREE.Group(); group.add(whole); return whole; };

/** One of the mirror beetles, that has come without the others. */
function drinker() {
  const object=new THREE.Group(), body=put(object,beetle(phone ? 1 : 2),polish({seen:{value:null},share:{value:0}}));
  body.name="beetle";
  return {object,move({drinks,round,time}: { drinks: number; round: number; time: number }) {
    // Its head goes down, and its back comes up behind it.
    body.rotation.x=.24*drinks+.015*Math.sin(time*9)*drinks;
    body.rotation.y=.55*round;
    body.position.y=.035*drinks;
  }};
}

/** A young kite, low over its stone, so that nobody can say it has pushed in. */
function kite() {
  const object=new THREE.Group(), wing=new THREE.Group(), flap={value:.2};
  put(object,lump(.24,14,.2,2).scale(1,.7,1),matte(0x7a5648),0,.08,0);
  put(wing,flyer(!phone,false),kiteSkin(flap)).name="young-kite";
  wing.scale.setScalar(.5);
  object.add(wing);
  const thread=put(object,new THREE.CylinderGeometry(.006,.006,1,3,1,true),matte(0xe8dcc8));
  thread.castShadow=false;
  const up=new THREE.Vector3(0,1,0), way=new THREE.Vector3();
  return {object,move({time,bows,cross}: { time: number; bows: number; cross: number }) {
    const high=1.9+.16*Math.sin(time*1.1)+.5*cross-.45*bows, back=-.55-.12*Math.sin(time*.7)-.9*bows;
    wing.position.set(back,high,.1*Math.sin(time*.9));
    wing.rotation.set(.08*Math.sin(time*1.7),.35+.25*Math.sin(time*.5),.1*Math.sin(time*1.3)-.4*bows);
    flap.value=.16+.12*Math.sin(time*2.1)+.35*cross;
    way.copy(wing.position);
    thread.scale.y=way.length();
    thread.position.copy(way).multiplyScalar(.5);
    thread.quaternion.setFromUnitVectors(up,way.normalize());
  }};
}
