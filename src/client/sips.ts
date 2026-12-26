// Copyright 2026 James Trefry
// SPDX-License-Identifier: MIT

// Ten seconds of a tonic. The light goes through the veins first, and then
// each world's tonic has a side effect of its own, for everybody to see. The
// last one has none, and that is on purpose.
import * as THREE from "three";
import type { Actor } from "./actor.ts";
import { trailTime } from "./clock.ts";
import { STIRS } from "./gear/stuff.ts";
import { VIALS } from "./gear/vials.ts";
import { hang, lean, pinned, reach, whereIs } from "./limbs.ts";
import type { Noise } from "./body-audio.ts";
import type { Puffs } from "./puffs.ts";
import type { Patient } from "./troubles.ts";
import { drawOn } from "./draw-on.ts";

const V=THREE.Vector3, {smoothstep,clamp,lerp}=THREE.MathUtils;
/** As in `server/src/game/health.rt`. */
const LASTS=10;
/** How fast everybody else seems to be, for whoever drank the Frost Tonic, and when they begin to catch up. */
const SLOW=.3, CATCH_UP=8.4;
/** How much faster than life they are until they have, and how quickly they change their pace, down and up. */
const HURRY=.6, SLOWS=2, SPEEDS=1.1;
/** Nobody walks this many meters between two pictures. */
const JUMP=6;

/** What a tonic has done to a body, until it is over. */
export interface Sipped {
  at: number;
  id: string;
  things: THREE.Object3D[];
  hat?: THREE.Object3D;
  rattle?: THREE.Object3D;
  vial?: THREE.Object3D;
  /** Which foot was ahead, and when the last step was. */
  ahead: number;
  step: number;
  steps: number;
  crouch: number;
}

/** How long ago somebody drank, in seconds, while it still does something. */
const since=(person: Patient)=>{
  const sip=person.health?.sip, age=sip ? (trailTime()-sip.at)/1000 : Infinity;
  return age>=0 && age<LASTS ? age : null;
};

/** A picture that took longer than this is part of a world still being built, in milliseconds. One that took very long counts as this much waiting. */
const QUICK=250, ENOUGH=4, MOST=1000;
/**
 * Says once when a world can be seen. A world somebody comes to takes a moment
 * to draw, and the ten seconds of a tonic begin after that, for them and for
 * everybody who looks at them. On a machine where the pictures never get quick
 * it is after `patience` milliseconds. Asked after every picture.
 */
export function awaking(patience=6000) {
  let place="", quick=0, waited=0, last=0, told=false;
  return (here: string,clock: number)=>{
    if (here!==place) { place=here; quick=waited=0; last=clock; told=false; }
    quick=clock-last<QUICK && clock>last ? quick+1 : 0;
    waited+=Math.min(MOST,clock-last);
    last=clock;
    const first=!told && (quick>=ENOUGH || waited>patience);
    told||=first;
    return first;
  };
}

const mesh=(to: THREE.Object3D,shape: THREE.BufferGeometry,look: THREE.Material,x=0,y=0,z=0)=>{
  const one=new THREE.Mesh(shape,look);
  one.position.set(x,y,z);
  one.castShadow=true;
  to.add(one);
  return one;
};
const turned=(points: [number, number][],around=28)=>new THREE.LatheGeometry(points.map(([x,y])=>new THREE.Vector2(x,y)),around);

/** A felt hat that has been sat on, and forgiven. */
export function felt() {
  const hat=new THREE.Group(), wool=new THREE.MeshStandardMaterial({color:0x7d5a37,roughness:.95,side:THREE.DoubleSide}), band=new THREE.MeshStandardMaterial({color:0x2f4a3f,roughness:.8});
  const shape=turned([[.205,.012],[.200,.004],[.165,.0],[.118,.008],[.113,.03],[.108,.085],[.096,.118],[.062,.128],[0,.112]],40), at=shape.attributes.position!;
  for (let i=0;i<at.count;i++) {
    const x=at.getX(i), y=at.getY(i), z=at.getZ(i), out=Math.hypot(x,z), a=Math.atan2(x,z);
    // The brim turns up at the sides, and the crown has a crease along the middle.
    const brim=smoothstep(out,.12,.205), crown=smoothstep(y,.07,.125);
    at.setXYZ(i,x*(1-.10*crown*Math.abs(Math.cos(a))),y+brim*(.034*Math.sin(a)**2-.016*Math.cos(a)**2)-crown*.03*Math.exp(-((x/.03)**2)),z*1.12);
  }
  shape.computeVertexNormals();
  mesh(hat,shape,wool);
  mesh(hat,turned([[.1185,.012],[.1165,.036]],36),band).scale.z=1.12;
  const quill=new THREE.PlaneGeometry(.026,.15,2,10), q=quill.attributes.position!;
  for (let i=0;i<q.count;i++) { const up=q.getY(i)/.15+.5; q.setXYZ(i,q.getX(i)*Math.sin(Math.PI*Math.min(1,.12+up*.86)),q.getY(i)+.075,-.05*up*up); }
  quill.computeVertexNormals();
  const plume=mesh(hat,quill,new THREE.MeshStandardMaterial({color:0xbfe8c6,roughness:.7,side:THREE.DoubleSide}),.114,.02,-.01);
  plume.rotation.set(-.55,1.3,-.2);
  return hat;
}

/** A rattle like a snake's, only as long as a hand, on a loop of cord. */
function belled() {
  const whole=new THREE.Group(), horn=new THREE.MeshStandardMaterial({color:0xcfae74,roughness:.42}), dark=new THREE.MeshStandardMaterial({color:0x5a4324,roughness:.7});
  mesh(whole,new THREE.TorusGeometry(.016,.004,6,16),dark,0,-.005,0);
  for (let i=0;i<7;i++) {
    const wide=.036-.0026*i, y=-.032-i*.0205;
    const ring=mesh(whole,turned([[.006,.013],[wide*.72,.011],[wide,.003],[wide*.96,-.005],[wide*.62,-.011],[.006,-.012]],20),horn,0,y,0);
    ring.scale.set(1,1,.66);
    ring.rotation.set(.05*Math.sin(i*2.3),0,.05*Math.cos(i*1.7));
    const seam=mesh(whole,new THREE.TorusGeometry(wide*.66,.0022,5,18),dark,0,y-.0115,0);
    seam.rotation.x=Math.PI/2; seam.scale.y=.66;
  }
  return whole;
}

export function vial(tones: [number, number]) {
  const whole=new THREE.Group(), ball=new THREE.SphereGeometry(.032,20,14);
  const liquid=new THREE.ShaderMaterial({uniforms:{a:{value:new THREE.Color(tones[0])},b:{value:new THREE.Color(tones[1])},stirs:STIRS},
    vertexShader:"varying vec3 v;void main(){v=position;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}",
    fragmentShader:`uniform vec3 a,b;uniform float stirs;varying vec3 v;void main(){
      // One color lies on the other, and the light between them has never once been level.
      float round=atan(v.x,v.z),s=v.y-.0042*sin(2.*round+stirs*2.1)-.0034*sin(3.*round-stirs*3.3)-.0026*sin(round+stirs*.9);
      vec3 c=mix(b,a,smoothstep(-.004,.004,s))*(.82+.18*sin(v.y*190.+3.*sin(round*2.+stirs)));
      gl_FragColor=vec4(c*.9+vec3(1.9,1.7,1.35)*smoothstep(.0042,.0006,abs(s))+vec3(.5,.42,.3)*smoothstep(.014,.0,abs(s)),1.);
      #include <tonemapping_fragment>
      #include <colorspace_fragment>
    }`});
  mesh(whole,ball,liquid).scale.setScalar(.88);
  const glass=new THREE.MeshStandardMaterial({color:0xffffff,transparent:true,opacity:.28,roughness:.06,metalness:.1,depthWrite:false});
  mesh(whole,ball,glass);
  mesh(whole,new THREE.CylinderGeometry(.010,.012,.034,14,1,true),glass,0,.044,0);
  return whole;
}

export type Sips=ReturnType<typeof createSips>;

export function createSips({scene,puffs,still,noise,ground}: {
  scene: THREE.Scene;
  puffs: Puffs;
  still: boolean;
  /** Something is heard from a place. */
  noise(what: Noise,at: THREE.Vector3,person: Patient): void;
  ground(x: number,z: number): number;
}) {
  const extra=createExtraShadow(scene,ground,still);
  /** Where everybody has been, for whoever sees them slowly: how many seconds behind they are, and how fast they seem to be now. */
  const paths=new Map<string, { way: { t: number; x: number; z: number }[]; behind: number; pace: number }>();
  let clock=0;

  function start(actor: Actor,id: string,at: number): Sipped {
    end(actor);
    const own: Sipped={id,at,things:[],ahead:0,step:-9,steps:0,crouch:actor.crouch ?? 0}, tones=VIALS[id];
    const hips=pinned(actor,"Pelvis");
    if (id==="feather") own.hat=putOn(actor);
    else if (id==="dusk") {
      const loop=new THREE.Group();
      loop.position.set(.185,hips.y+.075,-.03);
      loop.rotation.z=.20;
      own.rattle=belled();
      own.rattle.scale.setScalar(1.6);
      loop.add(own.rattle);
      hang(actor,"Pelvis",loop);
      own.things.push(loop);
    }
    if (tones) {
      own.vial=vial(tones);
      own.vial.position.set(.085,.045,0);
      own.vial.rotation.set(0,0,-Math.PI/2);
      actor.bones?.get("R_Hand")?.add(own.vial);
      own.things.push(own.vial);
      actor.marks?.veinTones.value.forEach((tone,i)=>tone.set(tones[i]!));
    }
    return own;
  }
  function putOn(actor: Actor) {
    const hat=felt(), brow=pinned(actor,"LEye");
    hat.position.set(0,brow.y+.052,brow.z-.075);
    hang(actor,"Head",hat);
    return hat;
  }
  /** Somebody whose ten seconds nobody here saw, with their hat on. */
  const hatted=(actor: Actor): Sipped=>({id:"feather",at:0,things:[],ahead:0,step:-9,steps:0,crouch:0,hat:putOn(actor)});
  /** A hat stays on, once it has come down. The rest goes. */
  function end(actor: Actor) {
    for (const one of actor.sipped?.things ?? []) one.removeFromParent();
    if (actor.marks) actor.marks.veins.value.set(0,0);
  }

  function drink(actor: Actor,own: Sipped,age: number,free: boolean) {
    const {marks}=actor;
    // The light spreads from the heart, stays a while, and goes.
    if (marks && VIALS[own.id]) marks.veins.value.set((1-smoothstep(age,2.6,4.6))*(still ? .8 : .85+.15*Math.sin(age*9)),still ? 3 : .15+age*1.15);
    if (own.vial) {
      const up=1-smoothstep(age,.9,1.6);
      own.vial.visible=up>.02 && free;
      if (free && up>.02) {
        const mouth=whereIs(actor,"LMouthBottom");
        lean(actor,"Neck",-.32*up);
        if (mouth) reach(actor,"R",mouth.add(new V(-.065,-.055,.10)),{along:[.72,.55,-.35],palm:[.1,.55,-.8],curl:.8,elbow:[-1,-.35,.35]},up);
      }
    }
  }

  /** Whether a foot has just come down. */
  function stepped(actor: Actor,own: Sipped,time: number) {
    const gap=whereIs(actor,"L_Foot")!.z-whereIs(actor,"R_Foot")!.z, side=gap>.03 ? 1 : gap<-.03 ? -1 : own.ahead;
    const down=side!==own.ahead && own.ahead!==0 && (actor.stride ?? 0)>.35 && time-own.step>.16;
    own.ahead=side;
    if (down) { own.step=time; own.steps++; }
    return down ? side : 0;
  }

  const spot=new V();
  return {
    /** Somebody just moved. Lay what their tonic does over it. */
    pose(actor: Actor,person: Patient,dt: number,time: number,free: boolean,light: THREE.Vector3,eyes: THREE.Camera | null) {
      if (!actor.bones?.size) return;
      const age=since(person), sip=person.health?.sip;
      if (age===null || !sip || actor.fallen) {
        // The hat comes down, and stays on until they go home. Whoever meets them later sees it too.
        const hat=person.health?.hat || sip?.id==="feather", over=actor.sipped;
        if (over) {
          end(actor);
          over.things=[];
          if (over.id==="twin") extra.hide(actor);
        }
        if (hat) seatHat((actor.sipped=over?.hat ? over : hatted(actor)),LASTS,time);
        else { over?.hat?.removeFromParent(); actor.sipped=null; }
        return;
      }
      if (actor.sipped?.at!==sip.at) {
        actor.sipped?.hat?.removeFromParent();
        actor.sipped=start(actor,sip.id,sip.at);
      }
      const own=actor.sipped!;
      const foot=stepped(actor,own,time);
      if (own.id==="dusk") {
        const shaken=Math.max(0,1-(time-own.step)/.42);
        if (own.rattle) {
          own.rattle.rotation.z=still ? 0 : shaken*.42*Math.sin(time*118);
          own.rattle.rotation.x=still ? 0 : shaken*.20*Math.sin(time*97)+.25*(actor.armDrive ?? 0);
        }
        if (foot && own.rattle) {
          own.rattle.getWorldPosition(spot);
          noise("rattle",spot,person);
          for (const [from,to] of [[.06,.34],[.04,.52]] as const) puffs.ripple({at:spot,on:own.rattle,flat:false,from,to,color:0xffe0a0,alpha:.75,lasts:from===.06 ? .38 : .55});
        }
      } else if (own.id==="eclipse") {
        // A knee also has an opinion about going down, and about coming up.
        const bent=actor.crouch ?? 0, folded=Math.abs(bent-own.crouch)>.55;
        if (folded) own.crouch=bent>.5 ? 1 : 0;
        for (const side of folded ? [1,-1] : foot ? [foot] : []) {
          const knee=actor.bones.get(side>0 ? "L_Calf" : "R_Calf")!;
          knee.getWorldPosition(spot);
          noise("knee",spot,person);
          for (const [to,lasts] of [[.42,.55],[.80,.95]] as const) puffs.ripple({at:spot,on:knee,flat:false,from:.05,to,color:0xfff0c4,alpha:.95,lasts});
          puffs.ripple({at:spot.clone().setY(ground(spot.x,spot.z)+.05),flat:true,from:.1,to:5,color:0xffd887,alpha:.7,lasts:1.7});
        }
      } else if (own.id==="feather") seatHat(own,age,time);
      else if (own.id==="twin") extra.show(actor,person,age,time,eyes ? spot.set(0,0,-1).applyQuaternion(eyes.quaternion) : light,Boolean(eyes));
      else if (own.id==="frost" && !person.self) fuss(actor,time,free);
      if (own.id==="frost" && Math.random()<dt*(still ? 4 : 16)) {
        actor.bones.get("Spine2")!.getWorldPosition(spot).add(new V((Math.random()-.5)*1.1,.75+Math.random()*.4,(Math.random()-.5)*1.1));
        puffs.emit({shape:"flake",at:spot,way:new V((Math.random()-.5)*.35,-.35,(Math.random()-.5)*.35),falls:.12,size:.045+.03*Math.random(),color:0xf4fbff,alpha:.95,lasts:1.9});
      }
      drink(actor,own,age,free);
    },
    /** How fast somebody's own animation runs, as `me` sees it. */
    pace(person: Patient,me: Patient | null) {
      const path=me && person.id!==me.id ? paths.get(person.id) : null;
      if (path) return path.pace;
      return !still && !person.self && since(person)!==null && person.health!.sip!.id==="frost" ? 2.9 : 1;
    },
    /** How fast the world around `me` seems to go. */
    world(me: Patient | null) {
      const age=me ? since(me) : null;
      if (age===null || me!.health!.sip!.id!=="frost") return 1;
      return age>CATCH_UP ? lerp(SLOW,1,smoothstep(age,CATCH_UP,LASTS)) : lerp(1,SLOW,smoothstep(age,0,.5));
    },
    /**
     * Where `me` sees another hiker: some way behind on the way that they took.
     * After that they catch up, at a pace that somebody can walk. A snake is
     * always where it is. It would be a poor joke otherwise.
     */
    follow<P extends Patient & { role?: string }>(people: P[],me: Patient | null,dt: number): P[] {
      // This is asked for once in each frame, so the light in the vials moves on here as well.
      STIRS.value+=dt*(still ? .3 : 1);
      const age=me ? since(me) : null, slows=age!==null && me!.health!.sip!.id==="frost" && age<CATCH_UP;
      if (!slows && !paths.size) return people;
      clock+=dt;
      for (const id of paths.keys()) if (!people.some(person=>person.id===id)) paths.delete(id);
      return people.map(person=>{
        if (person.id===me?.id || person.role==="snake") return person;
        let path=paths.get(person.id);
        const here=path?.way.at(-1);
        // They went through a ring, or fell down a shaft.
        if (here && Math.hypot(person.x-here.x,person.z-here.z)>JUMP) { paths.delete(person.id); path=undefined; }
        if (!path) {
          if (!slows) return person;
          paths.set(person.id,path={way:[],behind:0,pace:1});
        }
        const {way}=path, wanted=slows ? SLOW : 1+HURRY*Math.min(1,.25+path.behind);
        path.pace=clamp(wanted,path.pace-SLOWS*dt,path.pace+SPEEDS*dt);
        path.behind+=dt*(1-path.pace);
        if (path.behind<=0) {
          path.behind=0;
          if (!slows) { paths.delete(person.id); return person; }
        }
        way.push({t:clock,x:person.x,z:person.z});
        const then=clock-path.behind;
        while (way.length>1 && way[1]!.t<=then) way.shift();
        const [a,b]=way, share=b ? clamp((then-a!.t)/(b.t-a!.t),0,1) : 0;
        return {...person,x:lerp(a!.x,b?.x ?? a!.x,share),z:lerp(a!.z,b?.z ?? a!.z,share)};
      });
    },
    /** A body is gone. */
    forget(actor: Actor) { extra.hide(actor); },
  };

  /** Up, about, and down again. */
  function seatHat(own: Sipped,age: number,time: number) {
    const hat=own.hat!, up=smoothstep(age,.9,2.1)*(1-smoothstep(age,8.8,9.9));
    hat.userData.home??=hat.position.clone();
    hat.userData.turn??=hat.quaternion.clone();
    const sway=still ? 0 : up;
    // The head's own axes lie along the neck: x is up.
    hat.position.copy(hat.userData.home as THREE.Vector3);
    hat.position.x+=up*.27+sway*.045*Math.sin(time*2.1);
    hat.quaternion.copy(hat.userData.turn as THREE.Quaternion);
    hat.rotateY(sway*.5*Math.sin(time*.9));
    hat.rotateZ(sway*.13*Math.sin(time*1.7)+(still ? .10*up : 0));
    hat.rotateX(sway*.09*Math.cos(time*1.4));
  }

  /** Somebody who has a great deal to do, all of it at once. */
  function fuss(actor: Actor,time: number,free: boolean) {
    const beat=still ? time*.45 : time*3.4, which=Math.floor(beat)%5, t=beat%1, much=(still ? 1 : Math.min(1,t*5)*Math.min(1,(1-t)*5));
    lean(actor,"Neck",which===3 ? .3*much : 0,[.75,-.75,.4,0,-.5][which]!*much);
    if (!free || (actor.stride ?? 0)>.5) return;
    const chest=whereIs(actor,"Spine2")!, brow=whereIs(actor,"LEye")!;
    if (which===0) reach(actor,"R",new V(-.115,brow.y+.05,brow.z+.07),{along:[.95,.16,.2],palm:[0,-.96,-.2],elbow:[-1.2,-.4,.3]},much);
    else if (which===1) reach(actor,"L",new V(.30,chest.y+.28,.42),{along:[.3,.6,.7],palm:[.6,0,-.8]},much);
    else if (which===2) { reach(actor,"R",chest.clone().add(new V(-.11,.10,.16)),{along:[.2,.95,0],palm:[0,0,-1],curl:.8},much); reach(actor,"L",chest.clone().add(new V(.11,.10,.16)),{along:[-.2,.95,0],palm:[0,0,-1],curl:.8},much); }
    else if (which===3) reach(actor,"L",chest.clone().add(new V(-.02,-.02,.30)),{along:[-.95,.1,.1],palm:[0,-.3,-1]},much);
    else { reach(actor,"R",new V(-.17,chest.y-.38,.06),{along:[.1,-.95,.2],palm:[.95,0,0]},much); reach(actor,"L",new V(.17,chest.y-.38,.06),{along:[-.1,-.95,.2],palm:[-.95,0,0]},much); }
  }
}

// ---- An extra shadow ----

/** Where the joints of a paper person are. Up is +y, and the feet are at 0. */
interface Paper { hop: number; sit: number; arms: [number, number]; elbows: [number, number]; legs: number; nod: number }

const CELLS=14, WIDE=2.5;

/** A shadow with plans of its own. It lies on the ground, whatever shape that has. */
function createExtraShadow(scene: THREE.Scene,ground: (x: number,z: number) => number,still: boolean) {
  const all=new Map<Actor, { mesh: THREE.Mesh<THREE.BufferGeometry, THREE.MeshBasicMaterial>; pen: CanvasRenderingContext2D; now: Paper; way?: number }>();
  const SIZE=192;

  function make() {
    const canvas=document.createElement("canvas");
    canvas.width=canvas.height=SIZE;
    const map=new THREE.CanvasTexture(canvas), shape=new THREE.PlaneGeometry(1,1,CELLS,CELLS);
    const look=new THREE.MeshBasicMaterial({map,transparent:true,depthWrite:false,color:0x05030a,side:THREE.DoubleSide,polygonOffset:true,polygonOffsetFactor:-2,polygonOffsetUnits:-2});
    // A shadow falls on the grass too, and not only on the ground under it. So it counts as nearer than it is, but never as near as whoever threw it.
    const lift=new Float32Array((CELLS+1)**2);
    for (let i=0;i<lift.length;i++) lift[i]=Math.min(1.1,.7*WIDE*(1-Math.floor(i/(CELLS+1))/CELLS));
    shape.setAttribute("lift",new THREE.BufferAttribute(lift,1));
    look.onBeforeCompile=shader=>{ shader.vertexShader=shader.vertexShader.replace("void main() {","attribute float lift;\nvoid main() {").replace("#include <project_vertex>",`#include <project_vertex>
      vec4 closer=projectionMatrix*vec4(mvPosition.xyz*max(.2,1.-lift/length(mvPosition.xyz)),1.);
      gl_Position.z=closer.z/closer.w*gl_Position.w;`); };
    const mesh=new THREE.Mesh(shape,look);
    mesh.frustumCulled=false;
    mesh.renderOrder=2;
    scene.add(mesh);
    return {mesh,pen:drawOn(canvas),now:{hop:0,sit:0,arms:[.2,.2],elbows:[.1,.1],legs:.12,nod:0} as Paper};
  }

  /** Draw a person of paper, with their feet in the middle of the picture. */
  function draw(pen: CanvasRenderingContext2D,p: Paper) {
    const m=SIZE/WIDE, x=(value: number)=>SIZE/2+value*m, y=(value: number)=>SIZE*.96-value*m;
    pen.clearRect(0,0,SIZE,SIZE);
    pen.strokeStyle=pen.fillStyle="#fff";
    pen.lineCap=pen.lineJoin="round";
    pen.filter="blur(1.6px)";
    const line=(wide: number,...at: [number, number][])=>{ pen.lineWidth=wide*m; pen.beginPath(); at.forEach(([a,b],i)=>i ? pen.lineTo(x(a),y(b)) : pen.moveTo(x(a),y(b))); pen.stroke(); };
    const low=p.hop+.05, hips=lerp(.93,.24,p.sit)+p.hop, neck=hips+.50;
    for (const side of [-1,1]) {
      const spread=p.legs*side, knee: [number, number]=[lerp(side*.09+spread*.40,side*.34,p.sit),lerp(hips-.42,hips+.30,p.sit)], foot: [number, number]=[lerp(side*.09+spread*.85,side*.50,p.sit),low];
      line(.155,[side*.085,hips],knee); line(.115,knee,foot); line(.10,foot,[foot[0]+side*.09,low]);
      const [raised,bent]=side<0 ? [p.arms[0],p.elbows[0]] : [p.arms[1],p.elbows[1]];
      const shoulder: [number, number]=[side*.18,neck-.02], elbow: [number, number]=[shoulder[0]+side*Math.sin(raised)*.29,shoulder[1]-Math.cos(raised)*.29], on=raised+bent;
      line(.105,shoulder,elbow); line(.085,elbow,[elbow[0]+side*Math.sin(on)*.29,elbow[1]-Math.cos(on)*.29]);
    }
    line(.27,[0,hips+.03],[0,neck-.08]); line(.12,[-.14,neck-.03],[.14,neck-.03]); line(.10,[0,neck],[p.nod*.03,neck+.12]);
    pen.beginPath(); pen.ellipse(x(p.nod*.07),y(neck+.225),.105*m,.135*m,p.nod*.3,0,7); pen.fill();
    // The pack, a little to one side.
    pen.beginPath(); pen.roundRect(x(-.21),y(neck+.04),.40*m,.47*m,.08*m); pen.fill();
    pen.filter="none";
  }

  return {
    show(actor: Actor,person: Patient,age: number,time: number,toward: THREE.Vector3,eyes: boolean) {
      let one=all.get(actor);
      if (!one) all.set(actor,one=make());
      const walks=(actor.stride ?? 0)>.4, runs=walks && (actor.sprint ?? 0)>.5, jumps=Boolean(person.jumping), low=(actor.crouch ?? 0)>.4;
      // Whatever you do, it does something else.
      const beat=still ? .25 : (time*1.45)%1, open=.5-.5*Math.cos(beat*2*Math.PI);
      const to: Paper=jumps ? {hop:0,sit:1,arms:[.5,.5],elbows:[-.9,-.9],legs:.2,nod:0}
        : low ? {hop:0,sit:0,arms:[2.75,2.75],elbows:[.1,.1],legs:.22,nod:still ? 0 : Math.sin(time*2)}
        : runs ? {hop:0,sit:0,arms:[.95,2.55],elbows:[-1.75,still ? .3 : .3+.42*Math.sin(time*8)],legs:.24,nod:.6}
        : walks ? {hop:0,sit:0,arms:[.95,.95],elbows:[-1.85,-1.85],legs:.24,nod:still ? .5 : .8*Math.sin(time*2.4)}
        : {hop:still ? 0 : .17*Math.sin(beat*2*Math.PI)**2,sit:0,arms:[.25+2.5*open,.25+2.5*open],elbows:[.12,.12],legs:.10+.62*open,nod:0};
      const share=Math.min(1,walks || low || jumps ? .16 : .45), now=one.now;
      for (const key of ["hop","sit","legs","nod"] as const) now[key]=lerp(now[key],to[key],share);
      for (const key of ["arms","elbows"] as const) for (const i of [0,1] as const) now[key][i]=lerp(now[key][i],to[key][i],share);
      draw(one.pen,now);
      one.mesh.material.map!.needsUpdate=true;
      one.mesh.material.opacity=.74*smoothstep(age,1,1.8)*(1-smoothstep(age,9.2,9.95));
      // It lies well away from the shadow that the sun made, or where the player's own eyes are.
      one.way??=eyes ? Math.atan2(toward.x,toward.z)+.35 : Math.atan2(-toward.x,-toward.z)+2.35;
      const way=one.way, ahead=[Math.sin(way),Math.cos(way)] as const, {x,z}=actor.group.position, tall=1.12;
      const at=one.mesh.geometry.attributes.position!;
      for (let j=0;j<=CELLS;j++) for (let i=0;i<=CELLS;i++) {
        const across=(i/CELLS-.5)*WIDE, along=((1-j/CELLS)-.04)*WIDE*tall;
        const px=x+ahead[1]*across+ahead[0]*along, pz=z-ahead[0]*across+ahead[1]*along;
        at.setXYZ(j*(CELLS+1)+i,px,ground(px,pz)+.035,pz);
      }
      at.needsUpdate=true;
    },
    hide(actor: Actor) {
      const one=all.get(actor);
      if (!one) return;
      scene.remove(one.mesh);
      one.mesh.geometry.dispose(); one.mesh.material.map!.dispose(); one.mesh.material.dispose();
      all.delete(actor);
    },
  };
}
