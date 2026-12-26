// Copyright 2026 James Trefry
// SPDX-License-Identifier: MIT

// A raven of the east half. It sits on a post beside the trail, says something,
// and flies ahead to the next post as somebody comes near, and looks back. At
// the last one lies what it has collected, in a neat row.
//
// Each player has its flight on their own page: it goes by whoever is nearest,
// so two who walk together see the same bird in the same place.
import * as THREE from "three";
import { standardSurface } from "../../maps.ts";
import { cord, loft, mirrored } from "../loft.ts";
import type { Ring } from "../loft.ts";
import { rise, speck } from "../painter.ts";
import { grain, lump, matte, put, weld } from "../props.ts";
import { cues, playing } from "../scene.ts";
import { rest } from "./setting.ts";
import type { Build, Now, Spot } from "./setting.ts";
import { ball, yarn } from "./wool.ts";

const V=THREE.Vector3;
/** Where its posts are, for the place at the end of them. They stand beside the three trails of the east. */
const POSTS: [x: number, z: number][][]=[
  [[104.7,17.9],[117.7,13.3],[130.6,12.3],[143.6,15.8]],
  [[104.8,39.4],[116,43],[128,36.3],[141.5,36]],
  [[105.3,66.7],[118.3,71],[130.1,63.6],[142.2,62]],
];
/** How high a post is. It lets somebody come this near, in meters. */
const HIGH=1.3, NEAR=7;
/** How fast it flies, in meters a second, and how long it says something, in seconds. */
const FAST=8.5, TALK=.95;

/** The bird, with its feet at the origin and its beak toward z. */
function bird() {
  const black=matte(0x14161d,{roughness:.46,metalness:.12}), shine=matte(0x1d2431,{roughness:.32,metalness:.25,side:THREE.DoubleSide}), horn=matte(0x17171a,{roughness:.28}), object=new THREE.Group();
  const rings=(list: [z: number, y: number, wide: number, high: number][]): Ring[]=>list.map(([z,y,wide,high])=>({at:[0,y,z],wide,high}));
  // From the root of the tail to the breast. It stands with its breast up.
  const body=weld((()=>{
    const all=new THREE.Group();
    put(all,loft(rings([[-.17,.128,.016,.012],[-.13,.138,.044,.036],[-.06,.158,.069,.066],[.02,.181,.078,.079],[.08,.204,.07,.072],[.115,.224,.052,.055],[.135,.236,.034,.036]]),{around:22}),black);
    // Tail: feathers side by side, the middle ones longest.
    for (let i=-3;i<=3;i++) {
      const long=.2-.014*Math.abs(i), feather=new THREE.PlaneGeometry(.034,long,1,3).rotateX(-Math.PI/2).translate(0,0,-long/2);
      const one=put(all,feather,shine,.007*i,.13-.0015*Math.abs(i),-.13);
      one.rotation.set(-.16,-.085*i,0);
    }
    for (const s of [-1,1]) {
      put(all,cord([new V(s*.03,.12,.01),new V(s*.033,.06,.018),new V(s*.034,.008,.012)],.0062,{steps:10,around:7}),horn);
      for (const [x,z] of [[-.016,.045],[0,.052],[.016,.045],[0,-.03]] as const) put(all,cord([new V(s*.034,.009,.012),new V(s*.034+x*.6,.011,.012+z*.6),new V(s*.034+x,.003,.012+z)],.0042,{steps:7,around:6}),horn);
    }
    return all;
  })());
  object.add(body);

  // The head turns by itself. A raven has a thick neck, with loose feathers under it.
  const head=new THREE.Group();
  head.position.set(0,.232,.1);
  const skull=new THREE.Group();
  put(skull,loft(rings([[-.035,-.02,.04,.04],[-.004,.018,.048,.047],[.03,.046,.045,.043],[.062,.054,.036,.034],[.085,.052,.022,.021]]),{around:20}),black);
  for (let i=0;i<7;i++) {
    const tuft=new THREE.ConeGeometry(.008,.045,5).rotateX(2.5+.12*speck(i,1));
    put(skull,tuft,black,.03*(speck(i,2)-.5)*2,-.004-.014*speck(i,3),.045+.014*speck(i,4));
  }
  put(skull,loft(rings([[.075,.057,.0165,.013],[.105,.058,.0135,.0125],[.135,.053,.009,.009],[.155,.043,.003,.004]]),{around:12}),horn);
  for (const s of [-1,1]) {
    put(skull,new THREE.SphereGeometry(.0088,12,10),matte(0x2a1a10,{roughness:.08}),s*.0335,.062,.058);
    put(skull,new THREE.SphereGeometry(.0024,6,5),new THREE.MeshBasicMaterial({color:0xe9f2ff}),s*.0412,.066,.0615);
  }
  head.add(weld(skull));
  const jaw=new THREE.Group();
  put(jaw,loft(rings([[0,0,.013,.008],[.03,-.001,.0105,.0065],[.066,-.001,.003,.003]]),{around:10}),horn);
  jaw.position.set(0,.044,.078);
  head.add(jaw);
  object.add(head);

  // Folded wings, that reach over the tail.
  const folded=new THREE.Group();
  const side=loft([{at:[.052,.205,.085],wide:.012,high:.02},{at:[.069,.192,.05],wide:.017,high:.05},{at:[.074,.17,-.03],wide:.016,high:.058},{at:[.06,.147,-.12],wide:.011,high:.04},{at:[.036,.13,-.21],wide:.007,high:.022},{at:[.016,.12,-.29],wide:.003,high:.006}],{around:14});
  put(folded,side,shine); put(folded,mirrored(side),shine);
  object.add(weld(folded));

  /** An open wing: the arm, and then the hand with its fingers, which goes a little after the arm. */
  const wings=([1,-1] as const).map(s=>{
    const arm=new THREE.Group(), hand=new THREE.Group(), feathers=(count: number,from: number,wide: number,long: (i: number)=>number,lean: (i: number)=>number,parent: THREE.Group)=>{
      const all=new THREE.Group();
      for (let i=0;i<count;i++) {
        const shape=new THREE.PlaneGeometry(wide,long(i),2,4), spots=shape.attributes.position!;
        for (let k=0;k<spots.count;k++) {
          // Round at its end, and bent down a little on both sides of the shaft.
          const down=.5-spots.getY(k)/long(i), narrow=1-.75*Math.max(0,down-.72)/.28;
          spots.setXYZ(k,spots.getX(k)*narrow,-Math.abs(spots.getX(k))*.18-.012*down,-long(i)*down);
        }
        shape.computeVertexNormals();
        const one=put(all,shape,shine,s*(from+i*wide*.72),.0015*i,0);
        one.rotation.y=-s*lean(i);
      }
      parent.add(weld(all));
    };
    feathers(8,.02,.046,i=>.17+.02*Math.sin(i/7*Math.PI),i=>.05*i,arm);
    feathers(7,.01,.036,i=>.2+.03*Math.sin(i/6*Math.PI),i=>.18+.17*i,hand);
    // Skin and short feathers over the bones.
    put(arm,loft([{at:[0,0,.02],wide:.016,high:.02},{at:[s*.13,.008,.025],wide:.014,high:.05},{at:[s*.27,0,.012],wide:.011,high:.035}],{around:10,up:[0,0,1]}),black);
    put(hand,loft([{at:[0,0,.012],wide:.011,high:.035},{at:[s*.1,.003,.012],wide:.007,high:.028},{at:[s*.19,0,-.015],wide:.003,high:.01}],{around:8,up:[0,0,1]}),black);
    hand.position.set(s*.265,0,0);
    arm.position.set(s*.045,.205,.055);
    arm.add(hand);
    object.add(arm);
    return {arm,hand,s};
  });
  object.traverse(one=>{ one.castShadow=true; });
  return {object,body,head,jaw,folded:object.children.at(-3)!,wings};
}

/** An old post, gray at the top, with a piece of red wool that somebody tied to it. */
function post(bark: THREE.Material,i: number,high: number) {
  const object=new THREE.Group(), wood=matte(0xa89478,{map:grain(),roughness:.95}), shape=new THREE.CylinderGeometry(.052,.066,high+.25,14,8), spots=shape.attributes.position!;
  for (let k=0;k<spots.count;k++) {
    const x=spots.getX(k), y=spots.getY(k), z=spots.getZ(k), rough=1+.06*Math.sin(5*Math.atan2(z,x)+i)+.03*Math.sin(y*9+i*2);
    spots.setXYZ(k,x*rough+.012*Math.sin(y*2+i),y,z*rough);
  }
  shape.computeVertexNormals();
  put(object,shape,i%2 ? bark : wood,0,(high+.25)/2-.25,0);
  put(object,new THREE.CylinderGeometry(.04,.052,.018,14),wood,0,high+.004,0);
  rest(object,.42);
  const round: THREE.Vector3[]=[], tied=high*.72;
  for (let k=0;k<=18;k++) { const a=k/9*2*Math.PI; round.push(new V(.064*Math.cos(a),tied+.012*Math.sin(a*1.4+k)-.0012*k,.064*Math.sin(a))); }
  round.push(new V(.075,tied-.04,.03),new V(.082,tied-.12,.034),new V(.074,tied-.19,.05));
  object.add(yarn(round,undefined,.0055));
  object.rotation.set(.05*Math.sin(i*2.1),i*1.7,.05*Math.cos(i*3.3));
  return object;
}

/** What it has found so far, on a flat stone, from the largest to the smallest. */
function hoard() {
  const object=new THREE.Group(), brass=matte(0xc2913d,{metalness:.8,roughness:.3}), tin=matte(0xb9bfc4,{metalness:.75,roughness:.32}), glass=new THREE.MeshPhysicalMaterial({color:0xcfeaf2,roughness:.04,transparent:true,opacity:.55,depthWrite:false});
  const slab=lump(.42,7,.1,4).scale(1,.24,.62).translate(0,.07,0);
  put(object,slab,matte(0x8b8a80,{map:grain(),roughness:.92}));
  rest(object,1.15,.8);
  const top=.166;
  // A spoon, a lens, a compass, a button, and the end of a ball of red wool.
  const spoon=new THREE.Group();
  put(spoon,cord([new V(0,.004,.09),new V(0,.009,.02),new V(0,.005,-.045)],.0036,{steps:14,around:7}),tin);
  put(spoon,new THREE.SphereGeometry(.018,16,8,0,2*Math.PI,Math.PI/2,Math.PI/2).scale(1,.42,1.45),matte(0xb9bfc4,{metalness:.75,roughness:.25,side:THREE.DoubleSide}),0,.009,-.066);
  spoon.position.set(-.24,top,.02); spoon.rotation.y=.2;
  const lens=new THREE.Group();
  put(lens,new THREE.SphereGeometry(.036,20,10).scale(1,.3,1),glass,0,.012,0).castShadow=false;
  put(lens,new THREE.TorusGeometry(.036,.0038,8,26).rotateX(Math.PI/2),brass,0,.011,0);
  lens.position.set(-.12,top+.002,.02);
  const compass=new THREE.Group();
  put(compass,new THREE.CylinderGeometry(.03,.032,.014,24),brass,0,.007,0);
  put(compass,new THREE.CircleGeometry(.0255,24).rotateX(-Math.PI/2),matte(0xf0e8d2),0,.0146,0);
  put(compass,new THREE.BoxGeometry(.004,.0016,.021),matte(0xb0322b),0,.0162,-.0105);
  put(compass,new THREE.BoxGeometry(.004,.0016,.021),matte(0x20242a),0,.0162,.0105);
  compass.position.set(0,top+.003,.02); compass.rotation.y=.7;
  const button=new THREE.Group();
  put(button,new THREE.CylinderGeometry(.0135,.0135,.004,20),brass,0,.002,0);
  put(button,new THREE.TorusGeometry(.0125,.0022,8,20).rotateX(Math.PI/2),brass,0,.004,0);
  for (const s of [-1,1]) put(button,new THREE.CylinderGeometry(.0018,.0018,.002,8),matte(0x2a1c0a),s*.004,.0046,0);
  button.position.set(.1,top+.001,.02);
  const red=ball(0xb0322b,.034);
  red.position.set(.215,top+.028,.01);
  object.add(weld(spoon),lens,weld(compass),button,red);
  object.add(yarn([new V(.215,top+.004,.04),new V(.26,top+.004,.08),new V(.31,.12,.14),new V(.36,.02,.22),new V(.46,.008,.2),new V(.52,.008,.31)],undefined,.005));
  return {object,button};
}

export const raven: Build=(at,{forest,ground,sound,still})=>{
  const object=new THREE.Group(), bark=standardSurface(forest.maps.bark,{bumpScale:.12});
  const line=POSTS.reduce((best,posts)=>Math.abs(posts[2]![1]-at.z)<Math.abs(best[2]![1]-at.z) ? posts : best);
  // The last post is a short one behind the stone.
  const last: Spot={...at,x:at.x-.75*Math.sin(at.turn),z:at.z-.75*Math.cos(at.turn),y:0};
  const stands=[...line.map(([x,z])=>({x,z,high:HIGH})),{x:last.x,z:last.z,high:.78}].map(({x,z,high},i)=>{
    const one=post(bark,i,high), y=ground(x,z);
    one.position.set(x-at.x,y-at.y,z-at.z);
    object.add(one);
    return new V(x,y+high+.012,z);
  });
  const found=hoard();
  found.object.rotation.y=at.turn;
  object.add(found.object);
  const it=bird(), body=it.object;
  body.scale.setScalar(1.12);
  object.add(body);
  // The things stand as the valley does, so that a place on it is a place on the map. Only the stone is turned.
  object.rotation.y=1e-9;

  let sits=0, heading=Math.PI/2, look=0, clock=0, spoke=-9, hops=-9, flight: {from: THREE.Vector3; to: THREE.Vector3; began: number; lasts: number} | null=null;
  const where=stands[0]!.clone(), cue=cues(), dot=new V(), gift=new V(), step=new V(), rested=found.button.position.clone();
  const nearest=({you,view}: Now)=>[you,...view.hikers].reduce((best,one)=>Math.hypot(one.x-where.x,one.z-where.z)<Math.hypot(best.x-where.x,best.z-where.z) ? one : best,{x:1e4,z:1e4} as {x: number; z: number});
  const loud=(now: Now)=>.09/(1+Math.hypot(now.you.x-where.x,now.you.z-where.z)/9);
  /** Two words, the second lower than the first. */
  function speak(now: Now) {
    if (clock-spoke<3.4) return;
    spoke=clock;
    const much=loud(now);
    for (const [k,hz] of [[0,610],[1,540]] as const) {
      sound.tone(hz,.17,much,"sawtooth",hz*.66,k*.36);
      sound.rustle(.17,much*.9,1300-160*k,k*.36);
    }
  }
  function leave(now: Now,to: number) {
    const goal=stands[to]!;
    sits=to;
    if (still) { where.copy(goal); return; }
    flight={from:where.clone(),to:goal,began:clock,lasts:.5+where.distanceTo(goal)/FAST};
    speak(now);
    for (let i=0;i<4;i++) sound.rustle(.1,loud(now)*1.3,520,.16*i);
  }

  return {object,reach:92,move(now) {
    clock+=now.dt;
    const who=nearest(now), gap=Math.hypot(who.x-where.x,who.z-where.z), end=stands.length-1;
    if (!flight) {
      // Whoever comes the other way finds it at home. When everybody has gone, it goes back to its first post.
      if (Math.min(...stands.map(({x,z})=>Math.hypot(who.x-x,who.z-z)))>34) { if (sits) { sits=0; where.copy(stands[0]!); } }
      else if (sits<end && Math.hypot(who.x-at.x,who.z-at.z)<16) leave(now,end);
      else if (sits<end && (gap<NEAR || who.x>where.x+2)) {
        const next=stands.findIndex((one,i)=>i>sits && one.x>who.x+5);
        leave(now,next<0 ? end : next);
      } else if (gap<15) speak(now);
    }
    const scene=playing(now,"raven");
    // Whoever is quick enough finds it there already.
    if (scene && (flight || sits<end)) { sits=end; flight=null; where.copy(stands[end]!); }
    let open=0, beat=0, tilt=0;
    if (flight) {
      const t=(clock-flight.began)/flight.lasts;
      if (t>=1) { where.copy(flight.to); flight=null; hops=clock; }
      else {
        const share=t*t*(3-2*t), far=flight.from.distanceTo(flight.to);
        where.lerpVectors(flight.from,flight.to,share);
        // Up, along, and a short glide down to the post.
        where.y+=Math.min(2.4,.16*far)*Math.sin(Math.PI*t)**.8;
        heading=Math.atan2(flight.to.x-flight.from.x,flight.to.z-flight.from.z);
        open=rise(0,.08,t)*(1-rise(.93,1,t));
        const works=1-rise(.66,.78,t)*(1-rise(.88,.94,t));
        beat=Math.sin(clock*21)*works;
        tilt=.5-1.1*rise(.86,1,t)-.25*Math.cos(Math.PI*t);
      }
    }
    // It looks at whoever is near, first with one eye and then with the other.
    const toward=Math.atan2(who.x-where.x,who.z-where.z), away=Math.atan2(Math.sin(toward-heading),Math.cos(toward-heading));
    if (!flight && Math.abs(away)>1.9 && gap<16 && clock-hops>1) { heading+=Math.sign(away)*Math.min(Math.abs(away),2.2)*Math.min(1,now.dt*5); }
    const wants=flight ? 0 : gap<24 ? THREE.MathUtils.clamp(away+.55*Math.sign(Math.sin(now.time*.62)),-2,2) : .9*Math.sin(now.time*.5+2*Math.sin(now.time*.23));
    look+=(wants-look)*Math.min(1,now.dt*9);
    body.position.set(where.x-at.x,where.y-at.y+.03*Math.max(0,Math.sin((clock-hops)*16))*(clock-hops<.2 ? 1 : 0),where.z-at.z);
    body.rotation.set(tilt*open,heading,0,"YXZ");
    // When somebody looks at the row, it hops down to it, bends over the button, and pushes it with its beak.
    const pushes=scene?.since("pushes") ?? -9, down=scene ? rise(.2,.7,scene.age)*(1-rise(5.3,5.9,scene.age)) : 0, much=rise(0,.9,pushes);
    const bends=down*rise(-.45,-.05,pushes)*(1-rise(1.05,1.5,pushes));
    if (down) {
      found.object.updateWorldMatrix(true,false);
      body.position.lerp(step.set(.1,.158,-.275+.15*much).applyMatrix4(found.object.matrixWorld).sub(object.position),down);
      body.position.y+=.16*Math.sin(Math.PI*down);
      body.rotation.set(.45*bends,heading+down*Math.atan2(Math.sin(at.turn-heading),Math.cos(at.turn-heading)),0,"YXZ");
      open=.9*Math.sin(Math.PI*down);
      beat=Math.sin(clock*24);
    }
    const talks=clock-spoke, word=talks<TALK ? Math.max(0,Math.sin(talks*8.7))*(1-rise(.75,TALK,talks)) : 0;
    it.head.rotation.set(-.12*word+(flight ? .1 : .16*Math.sin(now.time*1.3)*.4)+.95*bends,look*(1-.9*down),0,"YXZ");
    it.head.position.z=.1+.022*word+.03*open;
    it.jaw.rotation.x=.42*word;
    it.body.rotation.x=-.12*word;
    it.folded.visible=open<.35;
    for (const {arm,hand,s} of it.wings) {
      arm.visible=open>=.35;
      arm.rotation.z=s*(.12+.72*beat);
      hand.rotation.z=s*(-.1+.55*Math.sin(clock*21-.9)*Math.min(1,Math.abs(beat)*3+.15));
      arm.scale.setScalar(Math.max(.01,open));
    }
    // It waits, with the button in front of whoever came.
    const mine=scene?.mine ? scene : null;
    if (mine) {
      found.object.updateWorldMatrix(true,false);
      now.close(dot.set(.02,.26,0).applyMatrix4(found.object.matrixWorld),gift.set(.12,.75,.95).applyMatrix4(found.object.matrixWorld),rise(0,1.1,mine.age)*mine.ending(1.4));
    }
    cue(mine,"pushes",()=>speak(now));
    cue(mine,"pushes",()=>sound.tone(1900,.05,.03,"triangle",1500),.7);
    found.button.position.set(rested.x-.03*much,rested.y,rested.z+.15*much);
    found.button.visible=!now.known("raven") || much>0;
  }};
};
