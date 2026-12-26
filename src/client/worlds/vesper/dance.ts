// Copyright 2026 James Trefry
// SPDX-License-Identifier: MIT

// The dance on the Glass Flats. Rows of kites slide over it, so high that only
// their shadows can be seen, and at each turn they drop a step. At the end they
// bow, and one of them lets down its thread. Whoever pulls it brings down a
// kite, which has never landed before.
// `server/src/game/worlds/vesper/kites.rt` has the rules, and works out the same places.
import * as THREE from "three";
import { rework } from "../../rework.ts";
import { rise } from "../painter.ts";
import type { Now, Stage } from "../painter.ts";
import { limb } from "../props.ts";
import { cues, playing } from "../scene.ts";
import { flyer, kiteSkin, SPAN } from "./kites.ts";

/** The middle of the Flats and the place of the thread, from the middle of the world. */
export const FLATS={x:-470,z:110}, THREAD={x:-470,z:86};
export const WIDE=6, DEEP=4;
const APART=5.6, ROWS=5, TOP=20, SLIDES=5.5, TURN=5, STEP=3.2, TURNS=12, READY=3;

/** Where a shadow is, `age` seconds after they began, from the middle of the world. */
export function shadowAt(row: number,place: number,age: number): [x: number, z: number] {
  const turns=Math.min(TURNS,Math.max(0,(age-READY)/TURN)), turn=Math.floor(turns), part=turns-turn;
  const aside=(turn%2 ? -1 : 1)*(2*part-1)*SLIDES, down=STEP*(turn+Math.max(0,(part-.9)/.1));
  return [FLATS.x+(place-.5*(WIDE-1))*APART+aside,FLATS.z+TOP+row*ROWS-down];
}

/** How far from the thread it lands, and how high it comes from, in meters. */
const LANDS=3.3;
const HIGH=38;

export function dance(stage: Stage) {
  const {realm,group,height,sound,close,phone,cast,stroll}=stage, X=realm.camp.x, count=WIDE*DEEP;
  // The shape of a kite as light that is not there, with the bright line that glass has round every shadow.
  const shades=new THREE.InstancedBufferAttribute(new Float32Array(3*count),3), sheet=new THREE.PlaneGeometry(1,1,1,1).rotateX(-Math.PI/2);
  sheet.setAttribute("mood",shades);
  const look=rework(new THREE.MeshBasicMaterial({transparent:true,depthWrite:false,polygonOffset:true,polygonOffsetFactor:-6,polygonOffsetUnits:-6}),"kite-dance",shader=>{
    shader.vertexShader="attribute vec3 mood;varying vec3 mood_;varying vec2 on_;\n"+shader.vertexShader.replace("#include <begin_vertex>","#include <begin_vertex>\nmood_=mood;on_=vec2(-position.z,position.x);");
    shader.fragmentShader=`varying vec3 mood_;varying vec2 on_;
      /** Below zero inside the shape, in meters, or nearly. It flies to the north. */
      float kite(vec2 p){
        float s=abs(p.y)/${SPAN.toFixed(1)},front=.72-1.22*pow(min(1.,s),1.7),back=-.92+.36*s+.09*cos(s*15.7)*(1.-s);
        float wing=max(max(p.x-front,back-p.x),abs(p.y)-${SPAN.toFixed(1)});
        float t=-.8-p.x,tail=max(abs(p.y-.14*sin(t*3.-mood_.y*4.)*t*.5)-.045-.1*max(0.,sin(t*5.)),max(-t,t-2.6));
        float horn=max(abs(abs(p.y)-.24)-.055,max(p.x-1.05,.5-p.x));
        return min(min(wing,tail),horn);
      }\n`+shader.fragmentShader.replace("#include <color_fragment>",`#include <color_fragment>
      vec2 p=on_*7.2;p.y/=1.-.55*mood_.z;p.x+=.6;
      float d=kite(p),dark=smoothstep(.10,-.10,d),line=exp(-pow((d-.13)/.07,2.));
      diffuseColor=vec4(mix(vec3(.012,.008,.025),vec3(1.,.72,.38),line*(1.-dark)),max(dark*.8,line*.55)*mood_.x);`);
  });
  const all=new THREE.InstancedMesh(sheet,look,count);
  all.frustumCulled=false;
  all.raycast=()=>{};
  all.renderOrder=2;
  all.visible=false;
  group.add(all);

  // The thread, with a bow at its end that is easy to see.
  const thread=new THREE.Mesh(limb([[0,0,0],[0,HIGH/2,0],[0,HIGH,0]],.014,.014,4,14),new THREE.MeshBasicMaterial({color:0xffe6bc}));
  const bow=new THREE.Mesh(new THREE.OctahedronGeometry(.13).scale(1.5,1,.35),new THREE.MeshBasicMaterial({color:0xffb45e}));
  const flap={value:.1}, body=new THREE.Mesh(flyer(!phone,false),kiteSkin(flap));
  // The shader puts it round its own middle, wherever its shape says that it hangs.
  body.frustumCulled=false;
  body.castShadow=true;
  body.customDepthMaterial=body.material.userData.shadow as THREE.Material;
  body.scale.setScalar(1.5);
  body.name="kite";
  thread.visible=bow.visible=body.visible=false;
  group.add(thread,bow,body);
  const dust=new THREE.Mesh(new THREE.RingGeometry(.8,1,40).rotateX(-Math.PI/2),new THREE.MeshBasicMaterial({color:0xffe2c0,transparent:true,depthWrite:false}));
  dust.visible=false;
  group.add(dust);

  const matrix=new THREE.Matrix4(), turn=new THREE.Quaternion(), up=new THREE.Vector3(0,1,0), size=new THREE.Vector3(), at=new THREE.Vector3(), from=new THREE.Vector3();
  const spots=Array.from({length:count},()=>new THREE.Vector3(NaN)), cue=cues(), floor=(x: number,z: number)=>height(X+x,z);
  let age=0, share=0, bows=99, step=-1, beat=0, went=false;
  // Where it lands, seen from the thread: on the far side of whoever pulls, with room for its wings.
  const lies=new THREE.Vector2(0,-LANDS);
  return (now: Now)=>{
    const {there,dt,focus,you,view}=now, mark=there.marks.find(one=>one.kind==="dance"), hangs=there.marks.find(one=>one.kind==="thread"), scene=playing(now,"first-landing");
    // It goes on evenly between two views. One that is much younger than it was has begun again.
    if (mark) { const off=mark.value-(age+dt); age=share===0 || Math.abs(off)>.6 ? mark.value : age+dt+off*Math.min(1,dt*3); bows=0; }
    else if (hangs) bows=Math.max(bows,hangs.value,bows+dt);
    else bows+=dt;
    if (mark && age<.4) step=-1;
    share=Math.max(0,Math.min(1,share+(mark || hangs && bows<6 ? dt*1.4 : -dt*.9)));
    all.visible=share>0;
    if (share>0) {
      beat+=dt;
      const turns=(age-READY)/TURN, at_=mark ? age : READY+TURN*TURNS;
      for (let i=0;i<count;i++) {
        const row=Math.floor(i/WIDE), [x,z]=shadowAt(row,i%WIDE,at_), spot=spots[i]!;
        // Back to the top in one breath, each from where it was.
        if (Number.isNaN(spot.x) || share<.05) spot.set(x,0,z); else { const pull=mark && age<1 ? 1-Math.exp(-dt*7) : 1; spot.x+=(x-spot.x)*pull; spot.z+=(z-spot.z)*pull; }
        // One, two, three. At the end, a bow, one row after the other.
        const counts=mark && age<READY ? .35*Math.max(0,Math.sin(age*2*Math.PI))*(now.still ? .4 : 1) : 0, bow_=mark ? 0 : Math.sin(Math.PI*rise(.4+.35*row,2.2+.35*row,bows));
        const drop=turns>0 && turns<TURNS ? Math.max(0,(turns%1-.9)/.1) : 0;
        shades.setXYZ(i,share*(1-.25*counts),beat+i,Math.min(1,.9*bow_+.25*Math.sin(Math.PI*drop)));
        turn.setFromAxisAngle(up,turns>0 && mark ? (Math.floor(turns)%2 ? 1 : -1)*.12*(1-drop) : 0);
        all.setMatrixAt(i,matrix.compose(at.set(X+spot.x,floor(spot.x,spot.z)+.05,spot.z),turn,size.set(7.2*(1+.12*counts),1,7.2*(1+.12*counts))));
      }
      all.instanceMatrix.needsUpdate=shades.needsUpdate=true;
      // Four notes that go down, over and over, as everybody knows them. Faster toward the end.
      if (mark) {
        const quick=turns<0 ? 1 : turns<6 ? 1 : 2, now_=Math.floor(age*quick);
        if (now_!==step) { step=now_; if (age<READY) sound.tone(220,.12,.05,"triangle"); else sound.tone([98,87.3,77.8,73.4][now_%4]!,.16,.07,"triangle"); }
      }
    }
    if (hangs && bows<.1+dt) for (let i=0;i<5;i++) sound.tone([392,494,587,784,988][i]!,.5,.035,"triangle",[392,494,587,784,988][i],.16*i);

    // The thread hangs until somebody pulls it, and then the kite is on it.
    const ground=floor(THREAD.x,THREAD.z), falls=scene ? 1 : hangs ? rise(0,1.6,Math.max(hangs.value,bows)) : 0;
    const pulled=scene ? .5*Math.sin(Math.PI*rise(.8,1.3,scene.age))+.35*Math.sin(Math.PI*rise(1.5,2,scene.age)) : 0;
    const sway=now.still ? 0 : .22*Math.sin(beat*1.1), bx=X+THREAD.x+sway, by=ground+1.25+(1-falls)*30-pulled;
    if (!scene) beat+=share>0 ? 0 : dt;
    const goes=scene ? 1-scene.through("comes",1) : 1;
    thread.visible=bow.visible=falls>0 && goes>0;
    if (thread.visible) { thread.position.set(bx,by,THREAD.z); thread.rotation.z=.012*Math.sin(beat*1.1+1); bow.position.set(bx,by,THREAD.z); bow.rotation.y=now.still ? 0 : beat; bow.scale.setScalar(goes); }
    // Whoever pulls takes the thread just above its bow, and lets go when it goes slack.
    if (!scene) went=false;
    else if (scene.age<3) {
      const who=scene.mine ? you : (view.hikers ?? []).find(one=>Math.hypot(one.x-scene.x,one.z-scene.z)<1.5);
      const dx=who ? who.x-bx : 0, dz=who ? who.z-THREAD.z : 0, long=Math.hypot(dx,dz);
      if (!went && long>.1) lies.set(-dx/long,-dz/long).multiplyScalar(LANDS);
      if (scene.mine && !went && long>.8) stroll(bx+.62*dx/long,THREAD.z+.62*dz/long);
      went=true;
      if (who && long<1.3) cast.push({id:who.id,faces:{x:bx,z:THREAD.z},hand:{x:.05,y:by-height(who.x,who.z)+.12,z:Math.min(.6,long)},steady:rise(0,.3,scene.age)*(1-rise(2.3,2.9,scene.age))});
    }
    body.visible=Boolean(scene);
    dust.visible=false;
    if (scene) {
      const down=scene.through("comes",5.2), lands=scene.since("lands"), rises=scene.since("rises"), away=rise(0,5,rises), low=.62;
      // Once, to try, and once more, to be sure.
      const hop=lands>0 ? .95*Math.max(0,Math.sin(Math.PI*rise(.25,1.75,lands)))+.05*Math.sin(lands*2)*rise(1.7,2.4,lands) : 0;
      const high=ground+low+(HIGH-low)*(1-down)**1.4+hop+HIGH*away*away, round=(1-down)*7+1.1*away*away*3, wide=8*(1-down)*down*2+9*away*away;
      body.position.set(X+THREAD.x+lies.x+wide*Math.sin(round),high,THREAD.z+lies.y+wide*Math.cos(round)-wide);
      // It comes down in a turn, and then looks at whoever pulled.
      const looks=Math.atan2(-(you.z-body.position.z),you.x-body.position.x), faces=lands>0 ? looks+.5*Math.sin(lands*1.3)*rise(2,2.6,lands)*(1-rise(5,6,lands)) : round;
      body.rotation.set(0,faces,.10*Math.sin(age),"YXZ");
      const quick=now.still ? 0 : 1, sits=rise(1.6,2.3,lands)*(1-rise(-.4,.1,rises));
      // Wide open in the air, and hard at work near the ground. When it sits, its wings lie down.
      flap.value=(.22+.30*quick*Math.sin(scene.age*3))*(1-sits)*(1-rise(-1.5,-.3,lands)*(lands<0 ? 1 : 0))+rise(-1.5,-.2,lands)*(1-sits)*(.25+.38*quick*Math.sin(scene.age*9))*(1-rise(1.5,4,rises))+sits*(-.16+.04*Math.sin(scene.age*2));
      for (const touch of [.1,1.7]) { const part=(lands-touch)/1.3; if (part>0 && part<1) { dust.visible=true; dust.position.set(X+THREAD.x+lies.x,ground+.06,THREAD.z+lies.y); dust.scale.setScalar(1.2+3*part); (dust.material as THREE.MeshBasicMaterial).opacity=.5*(1-part); } }
      if (scene.mine) {
        // From the side, so that nobody's back is between them and the kite, and from farther off on a narrow screen.
        const {aspect}=now.camera as THREE.PerspectiveCamera, off=7.4*THREE.MathUtils.clamp(.75/aspect,1,1.6);
        const side=Math.atan2(focus.x-X-THREAD.x,focus.z-THREAD.z)+(aspect<1 ? .62 : 1.05), landed=rise(5,.5,body.position.y-ground);
        // With reduced motion the view waits where it is going to land, and does not go up into the sky after it.
        if (now.still) at.set(X+THREAD.x+lies.x,Math.min(body.position.y,ground+low),THREAD.z+lies.y); else at.copy(body.position);
        at.y+=.2+.5*landed;
        at.x+=.4*landed*(focus.x-at.x); at.z+=.4*landed*(focus.z-at.z);
        from.set(X+THREAD.x+off*Math.sin(side),0,THREAD.z+off*Math.cos(side));
        from.y=height(from.x,from.z)+1.9;
        close(at,from,rise(.4,1.6,scene.age)*scene.ending(2.5));
      }
    }
    cue(scene,"pulls",()=>{ sound.tone(196,.4,.06,"triangle",170); sound.tone(1175,.5,.02,"sine",1175,.6); },.9);
    for (let i=0;i<6;i++) cue(scene,"comes",()=>sound.rustle(.5,.05+.01*i,420+40*i),.8*i);
    cue(scene,"lands",()=>{ sound.tone(82,.25,.10,"sine",55); sound.rustle(.3,.06,600); },.1);
    cue(scene,"lands",()=>{ sound.tone(82,.25,.10,"sine",55); sound.rustle(.3,.06,600); },1.75);
    cue(scene,"lands",()=>{ sound.tone(660,.18,.035,"triangle",880); sound.tone(880,.25,.035,"triangle",990,.2); },3);
    for (let i=0;i<5;i++) cue(scene,"rises",()=>sound.rustle(.35,.08-.012*i,520),.45*i);
  };
}
