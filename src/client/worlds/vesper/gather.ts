// Copyright 2026 James Trefry
// SPDX-License-Identifier: MIT

// What grows on Vesper for the pot, while somebody gets it: the dust that walks
// through the Hollow with the end of the light, a kite with a stone that is too
// small for it, black sap that must not see the sun, the one Ember that makes
// up its mind, and a cup on each side. `gather.rt` says who has what.
import * as THREE from "three";
import { stony } from "../clad.ts";
import { cupBite } from "../cup.ts";
import { dots } from "../dots.ts";
import { noise, phone, rise, speck } from "../painter.ts";
import type { Model, Now, Stage } from "../painter.ts";
import { limb, matte, put, rock } from "../props.ts";
import { cues, playing } from "../scene.ts";
import { flock } from "./embers.ts";
import { flyer, kiteSkin } from "./kites.ts";
import { trunkOf } from "./sails.ts";

/** As in `gather.rt`. */
const X=6000, HOLLOW={x:X+70,z:-110}, PEBBLE={x:X-160,z:-40}, ROCK={x:X-148,z:-49}, TREE={x:X-85,z:41.5}, POT={x:X-49,z:8};
/** Where the hole in the rock is, and where the sap comes out of the tree, over the ground. */
const HOLE=1.42, BARK=trunkOf(TREE.x,TREE.z), SPOUT=BARK(1.16);
/** Round the trunk from the side that the sun never sees, to where no old bark hangs over it. */
const ROUND=-.5, BLEEDS={x:SPOUT.x+(SPOUT.thick+.15)*Math.cos(ROUND),y:1.16,z:SPOUT.z+(SPOUT.thick+.15)*Math.sin(ROUND)};
/** The rock looks at the small stone, so that whoever comes from there sees through it. */
const LOOKS=Math.atan2(PEBBLE.x-ROCK.x,PEBBLE.z-ROCK.z);
/** Where a kite hangs from whatever holds it, and where its thread begins, from its own middle. */
const HANGS=new THREE.Vector3(-3.1,6.2,0), BELLY=new THREE.Vector3(.1,-.14,0);
const UP=new THREE.Vector3(0,1,0);

const lathe=(line: readonly (readonly [number, number])[],round=20)=>new THREE.LatheGeometry(line.map(([r,y])=>new THREE.Vector2(r,y)),phone ? Math.ceil(round*.6) : round);

/** What the little stone has done to the ground so far. The stone itself never stands still, so it is drawn below. */
export const pebble: Model=()=>{
  const one=new THREE.Group(), dust=matte(0x5a3a2e,{roughness:1});
  const furrow=put(one,new THREE.TorusGeometry(.52,.07,5,36).rotateX(Math.PI/2).scale(1.15,.14,.8),dust,0,.01,0);
  furrow.castShadow=false;
  for (let i=0;i<7;i++) put(one,rock(.05+.05*speck(i,2),i+60,{color:0xc49a80,top:0xe8c8b0,cut:.5,detail:1}),matte(0xffffff,{vertexColors:true}),(.75+.3*speck(i,1))*Math.sin(i*2.2),.02,(.6+.3*speck(i,4))*Math.cos(i*2.2)).castShadow=false;
  return one;
};

/** As heavy as a house, and with a hole right through it that the wind has made. */
export const holedRock: Model=()=>{
  const one=new THREE.Group(), look=()=>stony("vesper-rock",{size:2,color:0xffc8a8,deep:1.2,black:.25});
  const ring=new THREE.TorusGeometry(.72,.4,phone ? 10 : 18,phone ? 20 : 34), at=ring.attributes.position!;
  for (let i=0;i<at.count;i++) {
    const x=at.getX(i), y=at.getY(i), z=at.getZ(i), grow=1+.16*noise(x*1.7+3,y*1.7)+.07*noise(x*5,y*5+z*4);
    // Wide at its foot, and worn thin on one side, where the wind comes in.
    at.setXYZ(i,x*grow*(y<0 ? 1.22 : 1),y*grow*1.05,z*grow*(y<0 ? 1.35 : 1)*(x>0 ? .86 : 1.1));
  }
  ring.computeVertexNormals();
  put(one,ring,look(),0,HOLE,0);
  put(one,rock(1.15,91,{color:0xffffff,top:0xffffff,cut:.35,detail:phone ? 2 : 4}).scale(1.15,.5,.95),look(),.05,.16,.05);
  put(one,rock(.4,92,{color:0xffffff,top:0xffffff,cut:.4,detail:2}),look(),-1.1,.1,.6);
  one.rotation.y=LOOKS;
  return new THREE.Group().add(one);
};

/** A pot of fired clay in a coat of sail, so that no light gets in. Its lid is below. */
export const darkPot: Model=()=>{
  const one=new THREE.Group(), clay=matte(0x5a3a34,{roughness:.55,side:THREE.DoubleSide}), sail=matte(0x1f1720,{roughness:.7,side:THREE.DoubleSide,emissive:0x1a0a08});
  put(one,lathe([[.01,0],[.2,0],[.28,.12],[.31,.3],[.25,.48],[.19,.56],[.21,.6],[.175,.6],[.16,.55],[.2,.45]],26),clay);
  const coat=lathe([[.22,-.01],[.31,.1],[.345,.29],[.3,.45],[.24,.5]],30), at=coat.attributes.position!;
  for (let i=0;i<at.count;i++) { const x=at.getX(i), z=at.getZ(i), turn=Math.atan2(x,z), fold=1+.05*Math.sin(turn*9)+.03*Math.sin(turn*5+2); at.setX(i,x*fold); at.setZ(i,z*fold); }
  coat.computeVertexNormals();
  put(one,coat,sail);
  // Somebody has sewn it, and tied it with a bow.
  const cord=matte(0xd8b98a);
  put(one,new THREE.TorusGeometry(.245,.013,6,30).rotateX(Math.PI/2),cord,0,.485,0);
  for (const s of [-1,1]) put(one,limb([[.25,.485,0],[.3,.53,s*.05],[.34,.5,s*.09],[.26,.485,0]],.009,.009,5,8),cord);
  for (let i=0;i<9;i++) put(one,new THREE.CylinderGeometry(.004,.004,.045,4),cord,.325*Math.sin(.7)*(1+.02*i%2),.1+.04*i,.325*Math.cos(.7)).rotation.set(0,.7,i%2 ? .7 : -.7);
  // Two that came to look, and could not get off again.
  for (let i=0;i<4;i++) put(one,rock(.09+.05*speck(i,3),i+70,{color:0x9a7360,top:0xd8b098,cut:.4,detail:1}),matte(0xffffff,{vertexColors:true}),.42*Math.sin(i*1.7+1),.02,.42*Math.cos(i*1.7+1));
  return one;
};

/** A thread that goes wherever it is told, point by point. */
function strand(wide: number,color: number,points=26) {
  const spots=new Float32Array(3*4*points), faces: number[]=[], shape=new THREE.BufferGeometry(), at=new THREE.Vector3(), next=new THREE.Vector3(), side=new THREE.Vector3(), way=new THREE.Vector3();
  for (let i=0;i<points-1;i++) for (const k of [0,2]) { const a=4*i+k, b=a+4; faces.push(a,a+1,b,a+1,b+1,b); }
  const list=new THREE.BufferAttribute(spots,3);
  shape.setAttribute("position",list);
  shape.setIndex(faces);
  const mesh=new THREE.Mesh(shape,new THREE.MeshBasicMaterial({color,side:THREE.DoubleSide}));
  mesh.frustumCulled=false;
  return {mesh,lay(where: (t: number,out: THREE.Vector3) => void) {
    for (let i=0;i<points;i++) {
      where(i/(points-1),at);
      where(Math.min(1,(i+1)/(points-1)),next);
      if (i<points-1) way.subVectors(next,at);
      if (way.lengthSq()<1e-9) way.set(0,1,0);
      side.crossVectors(way,Math.abs(way.y)>.9*way.length() ? at.clone().set(1,0,0) : UP).normalize().multiplyScalar(wide);
      where(i/(points-1),at);
      list.setXYZ(4*i,at.x+side.x,at.y+side.y,at.z+side.z); list.setXYZ(4*i+1,at.x-side.x,at.y-side.y,at.z-side.z);
      side.cross(way).normalize().multiplyScalar(wide);
      list.setXYZ(4*i+2,at.x+side.x,at.y+side.y,at.z+side.z); list.setXYZ(4*i+3,at.x-side.x,at.y-side.y,at.z-side.z);
    }
    list.needsUpdate=true;
  }};
}

export function gather(stage: Stage) { const all=[dust(stage),ledKite(stage),sap(stage),chosen(stage),...cups(stage)]; return (now: Now)=>{ for (const one of all) one(now); }; }

/** Everybody who walks about here, the player first. */
const people=({you,view}: Now)=>[{id:you.id,name:you.name,x:you.x,z:you.z,stance:you.stance},...view.hikers.filter(one=>one.id!==you.id)];
const nearest=(now: Now,at: { x: number; z: number })=>people(now).reduce((best,one)=>Math.hypot(one.x-at.x,one.z-at.z)<Math.hypot(best.x-at.x,best.z-at.z) ? one : best);
const whose=(now: Now,name: string)=>people(now).find(one=>one.name===name) ?? people(now)[0]!;

// ---- Bell dust ----

const CHIMES=[523.3,587.3,698.5,784,880,1046.5,1174.7] as const;
function dust({group,height,sound,cast,close}: Stage) {
  const COUNT=phone ? 420 : 1200, ON=phone ? 70 : 170, once=cues();
  const cloud=(count: number,size: number)=>{
    const shape=new THREE.BufferGeometry(), at=new THREE.BufferAttribute(new Float32Array(3*count),3), shades=new THREE.BufferAttribute(new Float32Array(3*count),3);
    shape.setAttribute("position",at); shape.setAttribute("color",shades);
    const mesh=new THREE.Points(shape,dots({size,vertexColors:true,blending:THREE.AdditiveBlending,fog:false}));
    mesh.frustumCulled=false;
    group.add(mesh);
    return {mesh,at,shades};
  };
  const falls=cloud(COUNT,.12), clings=cloud(ON,.07);
  // What it falls into, held up so that not one of them goes past.
  const jar=new THREE.Group(), fist=new THREE.Vector3(), shine=new THREE.MeshBasicMaterial({color:0xb8701c,transparent:true,opacity:.8,depthWrite:false}), gold=put(jar,new THREE.CylinderGeometry(.036,.034,.1,14).translate(0,.05,0),shine,0,-.052,0);
  put(jar,lathe([[.001,-.058],[.04,-.058],[.045,-.045],[.045,.045],[.034,.062],[.034,.078],[.039,.082]],18),new THREE.MeshStandardMaterial({color:0xe8f4ff,transparent:true,opacity:.3,roughness:.05,side:THREE.DoubleSide,depthWrite:false}));
  put(jar,new THREE.TorusGeometry(.037,.004,5,18).rotateX(Math.PI/2),matte(0xd8b98a),0,.066,0);
  jar.traverse(node=>{ node.castShadow=false; });
  jar.visible=false;
  group.add(jar);
  let next=0, covered=0, shown=0, poured=false, stands=0;
  const before=new THREE.Vector2(), front=new THREE.Vector3();
  return (now: Now)=>{
    const {there,time,dt,focus,you}=now, end=there.dials[0] ?? 0, x=X+end, off=Math.abs(x-HOLLOW.x), away=Math.hypot(focus.x-x,Math.max(0,Math.abs(focus.z-HOLLOW.z)-18)), scene=playing(now,"bell-dust");
    const much=(1-rise(21,27,off))*(1-rise(95,130,away));
    shown+=(much-shown)*Math.min(1,dt*1.5);
    falls.mesh.visible=shown>.01;
    const inside=you.role==="hiker" && off<27 && Math.abs(you.x-x)<3.4 && Math.abs(you.z-HOLLOW.z)<24;
    covered+=((scene ? 1 : inside ? .75 : 0)-covered)*Math.min(1,dt*(inside || scene ? .55 : .25));
    if (falls.mesh.visible) {
      for (let i=0;i<COUNT;i++) {
        // It comes out of the bells, goes up, falls slowly, and lies and glitters for a moment. All of it stays with the end of the light.
        const part=(speck(i,1)+time*(.045+.03*speck(i,2)))%1, lean=(speck(i,3)+speck(i,4)+speck(i,5)-1.5)*1.6, z=HOLLOW.z+38*(speck(i,6)-.5), up=5.8*(1-Math.min(1,part/.82))**1.15, px=x+lean+.35*Math.sin(time*.8+i), pz=z+.4*Math.cos(time*.6+i*2);
        falls.at.setXYZ(i,px,height(px,pz)+.05+up,pz);
        const twinkle=shown*rise(0,.08,part)*(1-rise(.93,1,part))*(.42+.9*Math.max(0,Math.sin(time*(2+3*speck(i,7))+i*3))**4);
        falls.shades.setXYZ(i,1.1*twinkle,.74*twinkle,(.22+.36*speck(i,8))*twinkle);
      }
      falls.at.needsUpdate=falls.shades.needsUpdate=true;
      // Every bell that it touches says one thing.
      if (time>next && away<60) { next=time+.16+.5*speck(Math.floor(time*10),2); const which=Math.floor(CHIMES.length*speck(Math.floor(time*7),4)); sound.tone(CHIMES[which]!*(speck(Math.floor(time*5),1)>.6 ? 2 : 1),1.3,.045*shown*(1-away/60),"sine"); }
    }
    // What has fallen on somebody goes on shining, and sinks into their jar.
    const wears=scene ? whose(now,scene.by) : you;
    // When it is over the dust is in the jar, and not on them any more.
    if (poured && !scene) covered=0;
    poured=Boolean(scene);
    clings.mesh.visible=covered>.02;
    jar.visible=Boolean(scene);
    if (scene) {
      const holds=rise(0,.6,scene.age)*scene.ending(.8), full=scene.through("falls",3.2);
      cast.push({id:wears.id,hand:{x:.22,y:1.2+.02*Math.sin(time*2),z:.36},held:fist,steady:holds});
      jar.position.set(wears.x,height(wears.x,wears.z)+1.27,wears.z);
      if (fist.distanceTo(jar.position)<1.2) jar.position.copy(fist).setY(fist.y+.07);
      jar.scale.setScalar(Math.max(.01,holds));
      gold.scale.y=Math.max(.02,.62*full);
      shine.opacity=.75+.2*Math.sin(time*9)*Math.sin(time*5.3);
      // Whoever stands sees it fill, from in front of them. Whoever walks on with the light keeps their eyes on the way.
      const goes=Math.hypot(wears.x-before.x,wears.z-before.y)/Math.max(.001,dt);
      stands+=((goes<.5 ? 1 : 0)-stands)*Math.min(1,dt*3);
      const looks=scene.mine ? rise(.6,1.5,scene.age)*(1-rise(5.4,6.4,scene.age))*rise(.5,.95,stands) : 0, way=Math.atan2(jar.position.x-wears.x,jar.position.z-wears.z);
      if (looks>0) close(jar.position,front.set(jar.position.x+1.05*Math.sin(way-.35),jar.position.y+.3,jar.position.z+1.05*Math.cos(way-.35)),looks);
    }
    before.set(wears.x,wears.z);
    if (clings.mesh.visible) {
      const floor=height(wears.x,wears.z), pours=scene ? scene.through("falls",2.6) : 0, last=scene ? scene.ending(3) : 1;
      // So many of them in so small a jar would be one white lump, so there each shines less.
      for (let i=0;i<ON;i++) {
        const round=i*2.4+time*(.5+speck(i,2)), high=.25+1.6*speck(i,3), out=.26+.16*speck(i,4), sinks=rise(speck(i,5)*.6,.4+speck(i,5)*.6,pours);
        const x=wears.x+out*Math.sin(round), y=floor+high+.05*Math.sin(time*2+i), z=wears.z+out*Math.cos(round);
        clings.at.setXYZ(i,x+(jar.position.x+.03*Math.sin(round)-x)*sinks,y+(jar.position.y+.09*(speck(i,8)-.5)-y)*sinks,z+(jar.position.z+.03*Math.cos(round)-z)*sinks);
        const light=(speck(i,6)<covered ? 1 : 0)*last*(.35+.65*Math.max(0,Math.sin(time*(3+2*speck(i,7))+i*5))**3)*(1-.95*sinks);
        clings.shades.setXYZ(i,light,.8*light,.45*light);
      }
      clings.at.needsUpdate=clings.shades.needsUpdate=true;
    }
    once(scene,"chimes",()=>{ CHIMES.forEach((hz,i)=>sound.tone(hz*2,2.2,.05,"sine",hz*2,.13*i)); });
    once(scene,"falls",()=>{ for (let i=0;i<16;i++) sound.tone(CHIMES[(i*3)%7]!*(i%2 ? 4 : 2),.9,.018,"sine",undefined,.14*i); });
  };
}

// ---- The kite that wanted a better rock ----

function ledKite(stage: Stage) {
  const {group,height,sound}=stage, once=cues(), flap={value:.2}, animal=new THREE.Mesh(flyer(!phone,false),kiteSkin(flap)), skin=animal.material as THREE.Material & { userData: { shadow?: THREE.Material } };
  animal.customDepthMaterial=skin.userData.shadow;
  animal.castShadow=true;
  animal.frustumCulled=false;
  const thread=strand(.010,0xf0e2c4), old=strand(.013,0xf6ead0,40), little=put(group,rock(.17,95,{color:0xe0b8a0,top:0xfff0e0,cut:.35,detail:2}),matte(0xffffff,{vertexColors:true}));
  const loops=new THREE.Group();
  for (let i=0;i<4;i++) { const loop=put(loops,new THREE.TorusGeometry(.38+.012*i,.014,5,24),matte(0xf0e2c4),0,0,0); loop.rotation.set(.1*Math.sin(i*2),Math.PI/2+.12*(i-1.5),0); loop.scale.set(1,1.12,1); }
  loops.position.set(ROCK.x,height(ROCK.x,ROCK.z)+HOLE+.76,ROCK.z);
  loops.rotation.y=LOOKS;
  group.add(animal,thread.mesh,old.mesh,loops);
  const from=new THREE.Vector3(), hangs=new THREE.Vector3(NaN,0,0), belly=new THREE.Vector3(), want=new THREE.Vector3(), given=new THREE.Vector3(), hop=new THREE.Vector3(), fist=new THREE.Vector3();
  let sings=0, was=-1, bumps=0;
  return (now: Now)=>{
    const {there,time,dt,focus,you,still}=now, mark=there.marks.find(one=>one.kind==="led-kite"), away=Math.hypot(focus.x-PEBBLE.x,focus.z-PEBBLE.z), near=Boolean(mark) && away<140;
    for (const one of [animal,thread.mesh,little]) one.visible=near;
    const scene=playing(now,"kite-thread");
    old.mesh.visible=loops.visible=false;
    if (!near || !mark) return;
    const held=mark.value===1, tied=mark.value===2, holder=held ? nearest(now,mark) : null, gust=.5+.5*Math.sin(time*.9)*Math.sin(time*.37+1), ground=height(PEBBLE.x,PEBBLE.z);
    // The stone goes where the kite goes, a hop at a time, and has worn a ring into the ground.
    const beat=time*(still ? .25 : .62), step=Math.floor(beat), part=rise(.55,1,beat-step), turn=(step+part)*.7, jump=held || tied ? 0 : Math.sin(Math.PI*part)*(.1+.22*gust);
    if (!held && !tied) hop.set(PEBBLE.x+.6*Math.sin(turn),ground+.1+jump,PEBBLE.z+.42*Math.cos(turn)); else hop.y=height(hop.x || PEBBLE.x,hop.z || PEBBLE.z)+.09;
    if (!hop.x) hop.set(PEBBLE.x,ground+.09,PEBBLE.z);
    little.position.copy(hop);
    little.rotation.set(turn*1.3,turn,jump*2);
    if (!held && !tied && step!==bumps) { bumps=step; if (away<26) { sound.rustle(.06,.09*(1-away/26),420); sound.tone(150,.07,.05*(1-away/26),"triangle",90); } }

    if (held && holder) {
      if (fist.distanceTo(from.set(holder.x,height(holder.x,holder.z)+1.5,holder.z))<1.2) from.copy(fist);
      stage.cast.push({id:holder.id,hand:{x:.2,y:1.55+.05*Math.sin(time*2.3),z:.22},held:fist});
    } else if (tied) from.set(ROCK.x,height(ROCK.x,ROCK.z)+HOLE+1.16,ROCK.z);
    else from.copy(hop).setY(hop.y+.15);
    // It pulls twice, as hard as it can. The rock has not noticed.
    const pulls=scene ? Math.max(Math.sin(Math.PI*scene.through("tries",1.1)),Math.sin(Math.PI*scene.through("again",1.1))) : 0, glad=scene ? rise(0,1.2,scene.since("told"))*scene.ending(2) : 0, stoops=scene ? rise(0,2,scene.age)*scene.ending(2) : 0;
    want.copy(from).add(HANGS).add(given.set(-.6*gust-1.5*pulls,.4*Math.sin(time*.53)+1.7*pulls-.5*gust-3*stoops,1.1*Math.sin(time*.37)+.4*Math.sin(time*.9)));
    if (glad) want.add(given.set(1.5*Math.sin(time*2.4),.7*Math.sin(time*4.8),1.5*Math.cos(time*2.4)).multiplyScalar(glad));
    if (Number.isNaN(hangs.x) || hangs.distanceTo(want)>30) hangs.copy(want);
    hangs.lerp(want,1-Math.exp(-dt*(pulls ? 5 : 1.9)));
    flap.value=.14+.12*Math.sin(time*1.9)+(held ? .16*Math.sin(time*3.4) : 0)+.5*pulls*Math.sin(time*13)+.35*glad*Math.sin(time*9);
    animal.position.copy(hangs);
    animal.rotation.set(.16*Math.sin(time*.6),.2*Math.sin(time*.41),0);
    belly.copy(hangs).add(BELLY);

    // A new thread comes down from it, once it has let the old one go.
    const lets=scene ? scene.since("lets") : tied ? 99 : -1, grows=lets<0 ? 1 : rise(.5,2.6,lets), slack=held ? .5 : .32;
    const line=(t: number,out: THREE.Vector3)=>out.lerpVectors(from,belly,t).add(given.set(.05*Math.sin(t*30-time*17)*Math.sin(Math.PI*t)*.3,-slack*(1-.9*pulls)*Math.sin(Math.PI*t),0));
    thread.mesh.visible=lets<0 || lets>.5;
    if (thread.mesh.visible) thread.lay((t,out)=>line(lets>=0 && grows<1 ? 1-(1-t)*grows : t,out));
    // The old one falls in loops, on whoever tied the knot.
    if (scene && lets>=0) {
      const by=whose(now,scene.by), floor=height(by.x,by.z);
      old.mesh.visible=scene.ending(1)>.02;
      old.lay((t,out)=>{
        const down=rise(.1+.5*(1-t),1.7+.9*(1-t),lets), round=t*21, wide=.24+.05*Math.sin(t*9);
        line(t,out);
        out.x+=.5*Math.sin(t*9+lets*3)*Math.sin(Math.PI*down); out.z+=.5*Math.cos(t*7+lets*2.4)*Math.sin(Math.PI*down);
        out.lerp(given.set(by.x+wide*Math.sin(round),floor+(t<.6 ? 1.42-.55*t : 1.1-2.2*(t-.6))+.03*Math.sin(round*.5),by.z+wide*Math.cos(round)),down*down);
      });
    }
    loops.visible=tied;
    if (tied) loops.children.forEach((loop,i)=>{ loop.visible=!scene || scene.since("ties")>.45*i; });
    once(scene,"ties",()=>{ for (let i=0;i<4;i++) sound.rustle(.16,.05,1500+200*i,.45*i); });
    for (const name of ["tries","again"]) once(scene,name,()=>{ sound.rustle(.5,.1,620); sound.tone(98,.5,.11,"triangle",92,.45); sound.tone(311,.6,.03,"sine",233,.4); });
    once(scene,"lets",()=>{ sound.tone(660,.3,.05,"sine",990); sound.rustle(1.6,.05,2600,.3); for (let i=0;i<5;i++) sound.tone(392*2**(i/6),.5,.03,"sine",undefined,1+.32*i); });
    if (scene?.mine) {
      const tie=scene.since("ties");
      if (tie<2.2) stage.cast.push({id:you.id,faces:ROCK,hand:{x:.12+.08*Math.sin(tie*7),y:1.5+.08*Math.cos(tie*7),z:.5},steady:rise(0,.4,tie)*(1-rise(1.8,2.2,tie))});
      once(scene,"tries",()=>{ stage.glance(Math.atan2(you.x-hangs.x,you.z-hangs.z),.42,.2); },-.35);
      // And down again, or they would walk home with their nose in the air.
      once(scene,"told",()=>{ stage.glance(Math.atan2(you.x-ROCK.x,you.z-ROCK.z),-.04,.2); },5.4);
    }
    // It hums while it is led, a little higher when it likes where this is going.
    if (held && time>sings) { sings=time+1.4; const far=Math.hypot(mark.x-ROCK.x,mark.z-ROCK.z), hz=196+150*(1-Math.min(1,far/20)); if (Math.hypot(you.x-mark.x,you.z-mark.z)<30) sound.tone(hz,1.5,.035,"triangle",hz*1.05); }
    if (was===1 && mark.value===0) sound.rustle(.8,.08,900);
    was=mark.value;
  };
}

// ---- Black sap ----

function sap(stage: Stage) {
  const {group,height,sound}=stage, once=cues(), foot=height(TREE.x,TREE.z), black=new THREE.MeshPhysicalMaterial({color:0x0a0610,roughness:.08,clearcoat:1,emissive:0x1a0a2a,emissiveIntensity:.7});
  const wound=new THREE.Group();
  wound.position.set(TREE.x,foot,TREE.z);
  /** A spot on the bark: this high, so far round from the side that the sun never sees, and so far out. */
  const bark=(y: number,round: number,out=.006): [number, number, number]=>{ const {x,z,thick}=BARK(y); return [x+(thick+out)*Math.cos(round+ROUND),y,z+(thick+out)*Math.sin(round+ROUND)]; };
  // An old scar with a lip round it, that has never quite closed, and a spout that somebody has put there with care.
  const lip=matte(0xcabdae,{roughness:.9}), scar=bark(1.3,0,-.012);
  put(wound,new THREE.TorusGeometry(.07,.024,8,24).scale(1,1.5,.8).rotateY(Math.PI/2-ROUND),lip,...scar);
  put(wound,new THREE.SphereGeometry(.074,18,12).scale(.32,1.45,1).rotateY(-ROUND),black,...scar).castShadow=false;
  put(wound,limb([bark(1.2,0,-.02),bark(1.185,0,.07),[BLEEDS.x-.012,BLEEDS.y+.012,BLEEDS.z]],.02,.016,7,8),matte(0x9a6a44));
  // It has been running down there for longer than anybody has been here to catch it.
  for (const [round,from,long] of [[-.34,1.27,.42],[-.16,1.2,.8],[.05,1.17,.34],[.2,1.2,1.02],[.4,1.25,.56]] as const) put(wound,limb([0,.25,.5,.75,1].map(t=>bark(from-long*t,round+.05*Math.sin(t*5+round*9))),.013,t=>.013*(1-.6*t)+(t>.92 ? .007 : 0),6,14),black).castShadow=false;
  const pool=put(wound,new THREE.CircleGeometry(.2,20).rotateX(-Math.PI/2).scale(1,1,.7),black,BLEEDS.x+.06,.03,BLEEDS.z);
  pool.castShadow=false;
  group.add(wound);
  const drops=Array.from({length:3},()=>{ const one=put(group,new THREE.SphereGeometry(.021,10,8).scale(.85,1.3,.85),black); one.castShadow=false; return one; });
  // One vial for everybody who has some, as far as anybody can see.
  const vials=Array.from({length:phone ? 2 : 4},()=>{
    const one=new THREE.Group(), inside=new THREE.MeshStandardMaterial({color:0x0c0714,roughness:.12,emissive:0x140820,emissiveIntensity:.6});
    const liquid=put(one,new THREE.CylinderGeometry(.034,.03,.1,14).translate(0,.05,0),inside,0,-.05,0), glass=put(one,lathe([[.001,-.058],[.036,-.058],[.041,-.045],[.042,.06],[.026,.082],[.026,.105],[.03,.11]],16),new THREE.MeshStandardMaterial({color:0xe8f4ff,transparent:true,opacity:.34,roughness:.05,side:THREE.DoubleSide,depthWrite:false}));
    glass.castShadow=false;
    group.add(one);
    return {one,liquid,inside,lit:0,fist:new THREE.Vector3()};
  });
  const steam=new THREE.Points(new THREE.BufferGeometry().setAttribute("position",new THREE.BufferAttribute(new Float32Array(3*24),3)),dots({color:0xffd9a0,size:.09,opacity:.4}));
  steam.frustumCulled=false;
  group.add(steam);
  // The lid of the pot, with three scratches inside it, and one more for each player who has been here.
  const lid=new THREE.Group(), base=height(POT.x,POT.z), clay=matte(0x5a3a34,{roughness:.55}), stream=strand(.012,0x140a1e,14);
  put(lid,lathe([[.001,.075],[.03,.075],[.035,.05],[.02,.035],[.12,.022],[.215,.004],[.215,-.008],[.001,-.008]],26),clay);
  for (let i=0;i<4;i++) { const mark=put(lid,new THREE.BoxGeometry(.012,.003,.12),matte(0xe8c8a8),-.06+.04*i,-.0095,.01*(i%2)); mark.rotation.y=.1*(speck(i,3)-.5); mark.name="mark"+i; mark.castShadow=false; }
  group.add(lid,stream.mesh);
  const gold=new THREE.Color(0xe09a2a), dark=new THREE.Color(0x0c0714), at=new THREE.Vector3(), mouth=new THREE.Vector3();
  let hissed=0, dripped=0;
  return (now: Now)=>{
    const {there,time,focus,you}=now, scene=playing(now,"black-sap"), here=Math.hypot(focus.x-TREE.x,focus.z-TREE.z), marks=there.marks.filter(one=>one.kind==="sap");
    wound.visible=here<70;
    const fills=marks.find(one=>one.value<0 && Math.hypot(one.x-TREE.x,one.z-TREE.z)<5);
    drops.forEach((one,i)=>{
      const beat=(time*(fills ? 1.1 : .24)+i/3)%1, falls=Math.max(0,beat-.62)/.38;
      one.visible=here<40 && (fills ? true : i===0);
      one.scale.setScalar(rise(0,.55,beat)*1.1);
      one.position.set(TREE.x+BLEEDS.x,foot+BLEEDS.y-.03-(BLEEDS.y-.05)*(fills ? Math.min(.12,falls*falls) : falls*falls),TREE.z+BLEEDS.z);
    });
    if (here<14 && Math.floor(time*(fills ? 3.3 : .24))!==dripped) { dripped=Math.floor(time*(fills ? 3.3 : .24)); sound.tone(320+60*speck(dripped,1),.12,.05*(1-here/14),"sine",190); }

    // ---- In somebody's hand. It smokes in the sun, and goes gold ----
    let smokes=false;
    vials.forEach((vial,i)=>{
      const mark=marks[i];
      vial.one.visible=Boolean(mark);
      if (!mark) return;
      const by=nearest(now,mark), full=mark.value<0 ? 1+mark.value : 1, harm=Math.min(1,Math.max(0,mark.value)), pours=rise(1.6,2.1,mark.value), looks=rise(0,.25,harm)*(1-rise(2,2.15,mark.value));
      stage.cast.push({id:by.id,...mark.value<0 ? {faces:{x:by.x-9*Math.cos(ROUND),z:by.z-9*Math.sin(ROUND)}} : {},hand:mark.value<0 ? {x:.24,y:1.06,z:.5} : {x:.24+.22*looks,y:1.16+.42*looks,z:.34},held:vial.fist});
      if (mark.value<0) at.set(TREE.x+BLEEDS.x,foot+BLEEDS.y-.16,TREE.z+BLEEDS.z);
      else if (vial.fist.distanceTo(at.set(by.x,height(by.x,by.z)+1.21,by.z))<1.2) at.copy(vial.fist).setY(vial.fist.y+.05);
      vial.one.position.copy(at);
      vial.liquid.scale.y=Math.max(.04,full*(1-pours));
      vial.one.rotation.z=2.2*pours;
      vial.inside.color.copy(dark).lerp(gold,harm);
      vial.inside.emissive.setHex(0x140820).lerp(gold,.6*harm);
      if (harm>vial.lit+.001) {
        smokes=true;
        const spots=steam.geometry.attributes.position as THREE.BufferAttribute;
        for (let k=0;k<spots.count;k++) { const part=(time*.9+k/spots.count)%1; spots.setXYZ(k,at.x+.05*Math.sin(k*2.4)+.16*part*Math.sin(k+time),at.y+.08+.55*part,at.z+.05*Math.cos(k*2.4)+.12*part*Math.cos(k*1.7)); }
        spots.needsUpdate=true;
        if (time>hissed) { hissed=time+.28; sound.rustle(.3,.09*Math.max(.1,1-Math.hypot(you.x-at.x,you.z-at.z)/20),5200); }
      }
      vial.lit=Math.min(vial.lit+.002,harm);
      if (!harm) vial.lit=0;
    });
    steam.visible=smokes;
    // Whoever holds the vial sees it fill, from beside the trunk.
    const mine=marks.find(one=>Math.hypot(one.x-you.x,one.z-you.z)<1.2 && one.value<0), looks=mine ? rise(-1,-.8,mine.value)*(1-rise(-.12,0,mine.value)) : 0;
    if (looks>0) stage.close(at.set(TREE.x+BLEEDS.x+.02,foot+BLEEDS.y-.06,TREE.z+BLEEDS.z),mouth.set(TREE.x+BLEEDS.x+.95,foot+BLEEDS.y+.26,TREE.z+BLEEDS.z+.32),looks);

    // ---- Into the pot ----
    const close=Math.hypot(focus.x-POT.x,focus.z-POT.z);
    lid.visible=close<60; stream.mesh.visible=false;
    const lifts=scene ? scene.through("lid",.8)*(1-scene.through("shuts",.6)) : 0, by=scene ? whose(now,scene.by) : you, side=Math.atan2(by.x-POT.x,by.z-POT.z);
    // Whoever holds it up sees what is inside.
    lid.position.set(POT.x-.3*lifts*Math.sin(side),base+.605+.34*lifts,POT.z-.3*lifts*Math.cos(side));
    lid.rotation.set(0,side,0,"YXZ");
    lid.rotateX(-1.75*lifts);
    lid.getObjectByName("mark3")!.visible=there.known.includes("black-sap");
    if (!scene) return;
    const pours=scene.since("pours"), tips=rise(0,.5,pours)*(1-rise(2.5,3,pours)), vial=vials[0]!;
    if (pours<3) {
      const x=POT.x+.2*Math.sin(side), z=POT.z+.2*Math.cos(side);
      vial.one.visible=scene.since("lid")>0;
      vial.one.position.set(x,base+.95,z);
      vial.one.rotation.set(0,side,0,"YXZ");
      vial.one.rotateX(-1.9*tips);
      vial.liquid.scale.y=Math.max(.04,1-rise(.4,2.5,pours));
      vial.inside.color.copy(dark);
      stage.cast.push({id:by.id,faces:POT,hand:{x:.12,y:1.02,z:.46},steady:rise(0,.5,scene.age)*(1-rise(2.6,3.2,pours))});
      if (pours>.45 && pours<2.6) {
        stream.mesh.visible=true;
        vial.one.localToWorld(mouth.set(0,.11,0));
        const begins=rise(.45,.8,pours), ends=rise(2.3,2.6,pours);
        stream.lay((t,out)=>{ const s=ends+(begins-ends)*t; out.set(mouth.x+(POT.x-mouth.x)*rise(0,.5,s)*.8,mouth.y+(base+.12-mouth.y)*s*s,mouth.z+(POT.z-mouth.z)*rise(0,.5,s)*.8); });
      }
    } else { vial.one.visible=false; vial.one.rotation.set(0,0,0); }
    if (scene.mine) {
      const share=rise(.2,1,scene.age)*(1-rise(5.6,6.4,scene.age));
      if (share>0) stage.close(at.set(POT.x,base+.72,POT.z),mouth.set(POT.x+1.05*Math.sin(side+.75),base+1.5,POT.z+1.05*Math.cos(side+.75)),share);
    }
    once(scene,"lid",()=>{ sound.rustle(.3,.07,700); sound.tone(240,.2,.05,"triangle",300,.1); });
    once(scene,"pours",()=>{ for (let i=0;i<9;i++) sound.tone(170+26*i+30*speck(i,2),.2,.05,"sine",240+26*i,.4+.21*i); });
    once(scene,"shuts",()=>{ sound.tone(150,.25,.12,"triangle",90,.5); sound.rustle(.1,.08,900,.5); for (let i=0;i<4;i++) sound.rustle(.05,.05,3800,1.1+.12*i); });
  };
}

// ---- The Ember that made up its mind ----

function chosen({group,height,sound,close}: Stage) {
  const one=flock(1), light=new THREE.Points(new THREE.BufferGeometry().setAttribute("position",new THREE.BufferAttribute(new Float32Array(3*16),3)),dots({color:0xff9a4a,size:.05,opacity:.8,blending:THREE.AdditiveBlending})), once=cues();
  group.add(...one.parts,light);
  light.frustumCulled=false;
  const from=new THREE.Vector3(), at=new THREE.Vector3(), neck=new THREE.Vector3(), was=new THREE.Vector3(), eye=new THREE.Vector3(), way=new THREE.Euler(0,0,0,"YXZ"), trail=Array.from({length:16},()=>new THREE.Vector3());
  let began=false;
  return (now: Now)=>{
    const scene=playing(now,"ember-glow");
    for (const part of [...one.parts,light]) part.visible=Boolean(scene);
    if (!scene) { began=false; return; }
    const by=whose(now,scene.by), swarm=now.there.creatures[now.realm.creatures.indexOf("embers")], low=by.stance==="crouch" ? .66 : 1, turn=by.id===now.you.id ? Math.atan2(now.you.facingX,now.you.facingZ) : 0;
    if (!began) { began=true; from.set(swarm?.[0] ?? by.x+4,height(by.x,by.z)+2.2,swarm?.[1] ?? by.z); was.copy(from); for (const spot of trail) spot.copy(from); }
    neck.set(by.x+.1*Math.cos(turn)+.09*Math.sin(turn),height(by.x,by.z)+1.5*low,by.z-.1*Math.sin(turn)+.09*Math.cos(turn));
    // Out of the crowd, three times round, a little lower each time, and then a walk down into the collar.
    const goes=scene.through("leaves",1.8), rounds=scene.since("circles"), nears=scene.through("lands",1.3), round=rounds*2.35, wide=(1.15-.17*Math.max(0,rounds))*(1-nears)+.02;
    at.copy(neck).add(was.set(wide*Math.sin(round),.55*(1-rise(0,3.4,rounds))*(1-nears)+.06*Math.sin(now.time*3)*(1-nears),wide*Math.cos(round)));
    at.lerpVectors(from,at,goes);
    const sinks=rise(1.6,2.6,scene.since("lands"));
    at.y-=.07*sinks;
    // Nobody can see their own collar, except here.
    const looks=by.id===now.you.id ? rise(4.3,5.4,scene.age)*(1-rise(9,10.2,scene.age)) : 0;
    if (looks>0) close(neck,eye.set(neck.x+1.25*Math.sin(turn+.55),neck.y+.2,neck.z+1.25*Math.cos(turn+.55)),looks);
    const last=trail[0]!, facing=at.distanceToSquared(last)>1e-7 ? Math.atan2(at.x-last.x,at.z-last.z) : turn;
    way.set(nears>.9 ? -1.1 : -.35,facing,nears>.9 ? 0 : .3*Math.sin(round));
    const open=nears>.95 ? .3+.6*Math.max(0,Math.sin(now.time*1.6)) : now.still ? .3 : .2+.95*Math.sin(now.time*17);
    one.put(0,at,way,1.7*(1-.35*sinks)*scene.ending(1),open,1.1+.5*Math.sin(now.time*2.2)*nears);
    one.done();
    for (let i=trail.length-1;i>0;i--) trail[i]!.lerp(trail[i-1]!,Math.min(1,now.dt*22));
    trail[0]!.copy(at);
    const spots=light.geometry.attributes.position as THREE.BufferAttribute;
    trail.forEach((spot,i)=>spots.setXYZ(i,spot.x,spot.y-.01*i,spot.z));
    spots.needsUpdate=true;
    once(scene,"leaves",()=>sound.tone(440,1.2,.03,"sine",660));
    once(scene,"circles",()=>{ for (let i=0;i<5;i++) sound.tone(660+110*(i%3),.5,.025,"sine",700+110*(i%3),.62*i); });
    once(scene,"lands",()=>{ for (const [i,hz] of [523,659,784].entries()) sound.tone(hz,2.4,.04,"sine",hz,1.2+.16*i); sound.rustle(.3,.04,3000,1.6); });
  };
}

// ---- One cup on each side ----

function cups(stage: Stage) {
  const {group,sound,height}=stage, amber=new THREE.MeshStandardMaterial({color:0xffb040,emissive:0xff8a20,emissiveIntensity:1.4,roughness:.1}), night=new THREE.MeshStandardMaterial({color:0x2a1c5a,emissive:0x5a3ac0,emissiveIntensity:.9,roughness:.08});
  const DARK={x:X+252,z:20}, ice=new THREE.Group(), frost=new THREE.MeshStandardMaterial({color:0xe8f2ff,emissive:0x8fb0ff,emissiveIntensity:.35,roughness:.2,transparent:true,opacity:.9});
  for (let i=0;i<22;i++) {
    const turn=i/22*2*Math.PI, one=put(ice,new THREE.ConeGeometry(.012,.09+.07*speck(i,2),4),frost,.125*Math.sin(turn),.01,.125*Math.cos(turn));
    one.rotation.set(.5*Math.cos(turn),0,-.5*Math.sin(turn));
    one.castShadow=false;
  }
  ice.position.set(DARK.x,height(DARK.x,DARK.z)+.7,DARK.z);
  ice.visible=false;
  group.add(ice);
  let rang=false;
  return [
    // It looks at the sun, to show that it is still there.
    cupBite(stage,"sun-cup",{x:X-240,z:-20},{finish:"vesper-sun",beside:true,drop:amber,after(cup,out) { out.set(cup.x-9,cup.y+3.2,cup.z-.9); }}),
    cupBite(stage,"dark-cup",DARK,{finish:"vesper-dark",beside:true,drop:night,falls:1.5,after(cup,out) { out.set(cup.x+3,cup.y+6,cup.z-2); },also(scene) {
      // The drop is frozen before it lands, and the rim is not far behind.
      const grown=rise(1.3,3.4,scene.since("drop"));
      ice.visible=grown>0;
      ice.scale.set(1,Math.max(.01,grown*scene.ending(1.5)),1);
      if (grown>0 && !rang) { rang=true; for (let i=0;i<7;i++) sound.tone(2100+260*i,.5,.02,"sine",2200+260*i,.12*i); }
      if (grown<=0) rang=false;
    }}),
    (now: Now)=>{ if (!playing(now,"dark-cup")) ice.visible=false; },
  ];
}
