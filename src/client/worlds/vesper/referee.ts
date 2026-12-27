// SPDX-License-Identifier: MIT

// The Regular, whom everybody has just missed on every other world. Here it is
// at work: the only snake on Vesper that looks at neither the sun nor the dark,
// but at the stars, so that nobody can say it took a side. Under its chair lie
// the whistle, and the book of rules, which is short.
import * as THREE from "three";
import { mergeGeometries } from "three/addons/utils/BufferGeometryUtils.js";
import { cord } from "../loft.ts";
import { phone, rise, speck } from "../painter.ts";
import type { Now, Stage } from "../painter.ts";
import { overland } from "../parade.ts";
import type { Way } from "../parade.ts";
import { matte, painted, put, weld } from "../props.ts";
import { clearest } from "../inview.ts";
import { cues, playing } from "../scene.ts";
import { star } from "../star.ts";
import type { Star } from "../star.ts";
import { REGULAR } from "../thaw/shift.ts";
import { writing } from "../writing.ts";

/** Where the chair stands, as on the server. */
export const CHAIR={x:6006,z:2};
const SIZE=1.9;

// ---- The chair ----

/** The cloth hangs from one bar to the other. The chair looks at +x, and this is how high the cloth is there, in meters. */
const CLOTH=[[-.56,.97],[-.4,.66],[-.22,.45],[-.02,.36],[.18,.37],[.38,.47]] as const, HALF=.29;
function cloth(x: number) {
  let i=0;
  while (i<CLOTH.length-2 && x>CLOTH[i+1]![0]) i++;
  const [a,from]=CLOTH[i]!, [b,to]=CLOTH[i+1]!, share=THREE.MathUtils.clamp((x-a)/(b-a),0,1);
  return from+(to-from)*share;
}
export function deckchair(colors: readonly [number, number]=[0xe9dfc4,0xb5372c]) {
  const chair=new THREE.Group(), wood=matte(0x9a6b42,{roughness:.7}), brass=matte(0xc9a14a,{metalness:.7,roughness:.35});
  const beam=(from: [number, number],to: [number, number],z: number,wide=.042)=>{
    const long=Math.hypot(to[0]-from[0],to[1]-from[1]), one=put(chair,new THREE.BoxGeometry(long,wide,wide*.7),wood,(from[0]+to[0])/2,(from[1]+to[1])/2,z);
    one.rotation.z=Math.atan2(to[1]-from[1],to[0]-from[0]);
  };
  const bar=(x: number,y: number,wide: number,thick=.017)=>{ put(chair,new THREE.CylinderGeometry(thick,thick,wide,phone ? 6 : 10).rotateX(Math.PI/2),wood,x,y,0); };
  for (const side of [-1,1]) {
    // Two frames that cross, and the prop that holds them apart.
    beam([.7,.02],[-.58,1],side*(HALF+.05));
    beam([-.62,.02],[.4,.48],side*(HALF+.09));
    beam([-.36,.83],[-.74,.1],side*(HALF+.125),.034);
    for (const [x,y] of [[.055,.52],[-.36,.83]] as const) put(chair,new THREE.CylinderGeometry(.014,.014,.05,8).rotateX(Math.PI/2),brass,x,y-.01,side*(HALF+.12));
  }
  bar(-.56,.985,.68); bar(.38,.475,.76); bar(.66,.05,.68); bar(-.6,.03,.76); bar(-.72,.12,.8,.013);
  // Seven stripes, each a strip of the cloth, which sags between its two bars.
  const strips=Array.from({length:7},(_,i)=>{
    const wide=2*HALF/7, steps=phone ? 9 : 18, strip=new THREE.PlaneGeometry(1,wide,steps,1), at=strip.attributes.position!, shades=new Float32Array(3*at.count), color=new THREE.Color(colors[i%2===1 ? 0 : 1]);
    const line=new THREE.CatmullRomCurve3(CLOTH.map(([x,y])=>new THREE.Vector3(x,y,0))), spot=new THREE.Vector3();
    for (let k=0;k<at.count;k++) {
      const z=at.getY(k)-HALF+wide*(i+.5);
      line.getPoint(at.getX(k)+.5,spot);
      at.setXYZ(k,spot.x,spot.y+.045*(z/HALF)**2*rise(0,.2,Math.min(at.getX(k)+.5,.5-at.getX(k))+.02),z);
      shades.set([color.r,color.g,color.b],3*k);
    }
    strip.setAttribute("color",new THREE.BufferAttribute(shades,3));
    strip.computeVertexNormals();
    return strip;
  });
  put(chair,mergeGeometries(strips),painted({side:THREE.DoubleSide,roughness:.9}));
  return weld(chair);
}

/** What it stands on: a mat of straw, plaited in one long strip and wound up like a sleeping snake. It stays where it is when the chair goes round. */
export function mat() {
  const one=new THREE.Group(), rounds=14, steps=rounds*(phone ? 18 : 40), points=Array.from({length:steps+1},(_,i)=>{
    const t=i/steps, turn=2*Math.PI*rounds*Math.sqrt(t), out=.02+1.04*Math.sqrt(t);
    return new THREE.Vector3(out*Math.sin(turn),.008-.02*rise(.985,1,t),out*Math.cos(turn));
  });
  const strip=new THREE.TubeGeometry(new THREE.CatmullRomCurve3(points),steps,.043,phone ? 4 : 6), at=strip.attributes.position!, shades=new Float32Array(3*at.count), pale=new THREE.Color(0xc9a468), dark=new THREE.Color(0x7d4a38), tone=new THREE.Color();
  for (let i=0;i<at.count;i++) {
    // Flat, and darker wherever one strand goes under the next.
    at.setY(i,.008+(at.getY(i)-.008)*.4);
    const ring=Math.floor(i/(strip.parameters.radialSegments+1)), out=Math.hypot(at.getX(i),at.getZ(i));
    tone.copy(pale).lerp(dark,Math.max(ring%2 ? .1 : .52,.8*rise(.8,.83,out)*(1-rise(.93,.96,out)))).multiplyScalar(.82+.3*speck(ring,3));
    shades.set([tone.r,tone.g,tone.b],3*i);
  }
  strip.setAttribute("color",new THREE.BufferAttribute(shades,3));
  strip.computeVertexNormals();
  put(one,strip,painted({roughness:1}));
  one.userData.fixed=true;
  return one;
}

/** A whistle with a pea in it, on a red cord. Its mouth is at 0, and it looks at +z. */
export function whistle() {
  const one=new THREE.Group(), steel=matte(0xe4e9ec,{metalness:.25,roughness:.3}), dark=matte(0x14161a);
  put(one,new THREE.CylinderGeometry(.024,.024,.03,phone ? 12 : 22).rotateZ(Math.PI/2),steel,0,-.006,.062);
  put(one,new THREE.BoxGeometry(.028,.017,.062),steel,0,.0095,.03);
  put(one,new THREE.BoxGeometry(.021,.004,.013),dark,0,.0185,.044);
  put(one,new THREE.SphereGeometry(.0085,8,6),matte(0xc98a4a),0,.0165,.052);
  put(one,new THREE.TorusGeometry(.0085,.002,6,12).rotateY(Math.PI/2),steel,0,-.03,.082);
  return one;
}

/** Two pages, of which one has something on it. It lies open, and can be read from the south. */
export function rules() {
  const book=new THREE.Group(), cover=matte(0x7c2f28,{roughness:.6}), leaves=matte(0xe9dcbc), wide=.235, high=.31;
  for (const side of [-1,1]) {
    const half=new THREE.Group();
    half.rotation.z=side*.09;
    put(half,new THREE.BoxGeometry(wide+.012,.008,high+.02),cover,side*(wide/2+.006),.004,0);
    put(half,new THREE.BoxGeometry(wide,.016,high),leaves,side*wide/2,.016,0);
    const page=writing(side<0 ? ["THE","RULES","ALL OF THEM"] : ["1.","NOBODY","MAY LEAVE","FIRST"],{wide,high,paper:"#efe4c8",ink:"#2c211a",crooked:.55,seed:side+5,lit:.16});
    page.rotation.x=-Math.PI/2;
    page.position.set(side*wide/2,.0246,0);
    half.add(page);
    book.add(half);
  }
  return book;
}

// ---- Who sits in it ----

export const LIES=overland(cloth,[[-1.5,.02],[-.1,0,"coil"]],SIZE);
/** Its place in a chair that stands here, turned by this much. */
function seated(into: Way,x: number,y: number,z: number,turn: number) {
  const cos=Math.cos(turn), sin=Math.sin(turn);
  LIES.steps.forEach(([a,b,c,,,,winds],i)=>{ into.steps[i]=[x+a*cos+c*sin,y+b,z+c*cos-a*sin,0,1,0,winds]; });
  return into;
}

/** How near somebody comes before it looks at them, and before it minds that they run, in meters. */
const LOOKS=5.5, MINDS=7;
/** So many seconds it looks, before the stars have it again, and so long until it does either once more. */
const GLANCE=3.4, AGAIN=9, FORGIVES=12;

/** Whom it looks at instead of the stars, and how much it rattles at them. It does not hold with running. */
function manners(sound: Stage["sound"]) {
  let clock=0, since=-99, shook=-99, stayed=false;
  return ({you,view,dt}: Now)=>{
    clock+=dt;
    const people=[...(you.role==="hiker" ? [{x:you.x,z:you.z,runs:Boolean(you.stamina?.running)}] : []),...view.hikers.map(one=>({x:one.x,z:one.z,runs:Boolean(one.sprinting)}))];
    const gap=(one: { x: number; z: number })=>Math.hypot(one.x-CHAIR.x,one.z-CHAIR.z), runner=people.find(one=>one.runs && gap(one)<MINDS);
    const near=runner ?? people.filter(one=>gap(one)<LOOKS).sort((a,b)=>gap(a)-gap(b))[0];
    if (runner && clock-shook>FORGIVES) { shook=since=clock; sound.shake(.09,0,.5); }
    else if (near && !stayed && clock-since>AGAIN) since=clock;
    stayed=Boolean(near);
    const shakes=clock-shook;
    return {at:near && clock-since<GLANCE ? near : null,rattles:shakes<1.1 ? 1-rise(.7,1.1,shakes) : 0};
  };
}

export function referee(stage: Stage) {
  const {group,height,close,sound}=stage, floor=height(CHAIR.x,CHAIR.z), all=new THREE.Group(), chair=deckchair(), second=deckchair([0xe9dfc4,0x2f5f8c]), under=new THREE.Group();
  all.position.set(CHAIR.x,floor,CHAIR.z);
  group.add(all);
  all.add(chair,second,under);
  // The second one is a little larger, for somebody who has legs.
  second.scale.setScalar(1.22);
  second.position.set(.15,height(CHAIR.x+.15,CHAIR.z+1.35)-floor,1.35);
  second.rotation.y=.12;
  const book=rules(), pipe=whistle();
  book.position.set(.02,.012,.12);
  book.rotation.y=-.22;
  pipe.scale.setScalar(1.7);
  pipe.position.set(.33,.045,.2);
  pipe.rotation.set(0,2.2,.0);
  under.add(book,pipe);
  put(under,cord([[.36,.05,.24],[.44,.036,.33],[.36,.034,.44],[.2,.034,.42],[.16,.036,.36],[.27,.042,.31],[.42,.036,.4],[.52,.034,.33],[.47,.036,.2]].map(([x,y,z])=>new THREE.Vector3(x,y,z)),.006,{steps:phone ? 30 : 60,around:5}),matte(0xb5372c,{roughness:.9}));
  const middle=new THREE.Vector3(CHAIR.x,floor+.5,CHAIR.z), looks=new THREE.Vector3(), goal=new THREE.Vector3(), page=new THREE.Vector3(CHAIR.x+(phone ? .19 : .12),floor+.05,CHAIR.z+.18);
  // The page can be read from the south. These are from there, from between somebody's boots and the chair, and past them on either side.
  const around=(all: readonly (readonly [number, number, number])[])=>all.map(([x,y,z])=>new THREE.Vector3(CHAIR.x+x,floor+y,CHAIR.z+z));
  // A phone is narrow, so there one looks from farther off, or the whistle would be out of the picture.
  const eyes=around(([[.42,.62,1.12],[.2,.5,.76],[-.75,.5,.86]] as const).map(([x,y,z])=>phone ? [1.3*x,1.45*y,1.3*z] as const : [x,y,z] as const));
  // It turns to the sunset, which can be seen over its back, and then to you, which can be seen from in front.
  const front=around([[-1.15,1,1],[-1.15,1,-1]]), behind=around([[1.75,1.45,.16],[1.75,1.45,-.16]]), head=new THREE.Vector3(CHAIR.x,floor+.78,CHAIR.z), sunset=new THREE.Vector3(CHAIR.x-3,floor+.85,CHAIR.z), from=new THREE.Vector3(), at=new THREE.Vector3();
  const way: Way={...LIES,steps:LIES.steps.map(step=>[...step])}, cue=cues(), seen=new THREE.Frustum(), view=new THREE.Matrix4(), ball=new THREE.Sphere(middle,1.9);
  const minds=manners(sound);
  let who: Star | null=null, eye: THREE.Vector3 | null=null, aside: THREE.Vector3 | null=null, turn=0, back=true, extra=false;
  /** Nobody ever sees a chair move by itself. Farther away than this, nobody can be sure. */
  const watched=({camera,focus}: Now)=>Math.hypot(focus.x-CHAIR.x,focus.z-CHAIR.z)<24 && seen.setFromProjectionMatrix(view.multiplyMatrices((camera as THREE.PerspectiveCamera).projectionMatrix,camera.matrixWorldInverse)).intersectsSphere(ball);
  return (now: Now,away=false)=>{
    const {focus,time,you}=now, far=Math.hypot(focus.x-CHAIR.x,focus.z-CHAIR.z);
    const turned=playing(now,"second-chair"), reading=playing(now,"deckchair"), peeking=playing(now,"sunglasses");
    all.visible=far<90;
    // Whoever turned it sees it go round. What happens after that, nobody sees.
    if (turned && turned.since("back")<0) { turn=Math.PI*turned.through("turn",3); back=false; }
    else if (!back && !watched(now)) { turn=0; back=true; extra=Boolean(turned); }
    if (turned && back) extra||=!watched(now);
    if (!turned && extra && !watched(now)) extra=false;
    chair.rotation.y=turn;
    second.visible=extra;
    under.visible=!away;
    if (away || far>40) { if (who) who.object.visible=false; return; }
    who??=star(stage,REGULAR,SIZE*1.2);
    who.object.visible=true;
    // The stars, a little north of east, where most of them are. Now and then another one.
    const other=now.still ? 0 : .22*Math.sin(time*.11)+.1*Math.sin(time*.29);
    goal.set(CHAIR.x+20,floor+8+3*other,CHAIR.z-4+16*other);
    const {at: guest,rattles}=minds(now);
    if (turned && !back) {
      const sunset=turned.since("sunset");
      goal.set(CHAIR.x+20*Math.cos(turn),floor+4,CHAIR.z-20*Math.sin(turn));
      if (sunset>0) goal.set(CHAIR.x-20,floor+1.6,CHAIR.z-2);
      if (turned.since("you")>0) turned.mine && aside ? goal.copy(aside) : goal.set(you.x,floor+1.5,you.z);
    } else if (reading && reading.since("read")>2.4) goal.set(you.x,floor+1.4,you.z);
    // It has nothing on its nose, and does not know what anybody means.
    else if (peeking && peeking.since("turns")>.2) goal.set(peeking.x,floor+1,peeking.z);
    else if (guest) goal.set(guest.x,floor+1.4,guest.z);
    // None of them farther away than this, or it would turn from them much more slowly.
    goal.sub(head).clampLength(0,4).add(head);
    if (looks.lengthSq()) looks.lerp(goal,1-Math.exp(-now.dt*3.2)); else looks.copy(goal);
    who.play({way:seated(way,CHAIR.x,floor+.03,CHAIR.z,turn),at:way.rests[0]!,neck:.36,tail:.2,looks,winds:.6,rattles:Math.max(rattles,now.still ? 0 : .5*rise(.985,1,Math.sin(time*.37)))},now);
    if (turned) {
      cue(turned,"turn",()=>{ sound.rustle(1.6,.06,420); sound.tone(92,.7,.05,"triangle",70); });
      cue(turned,"turn",()=>sound.rustle(1.1,.05,360),1.6);
      cue(turned,"you",()=>sound.shake(.05,0,.7),1.4);
    }
    if (!reading) eye=null;
    if (!turned) aside=null;
    if (turned?.mine && turned.since("back")<-.2) {
      aside??=clearest(now,head,front);
      const round=now.still ? Number(turned.since("you")>.4) : turned.through("you",1.8);
      from.lerpVectors(behind[front.indexOf(aside)]!,aside,round);
      // Round it, and not through it.
      from.z+=Math.sign(aside.z-CHAIR.z)*.7*Math.sin(Math.PI*round);
      close(at.lerpVectors(sunset,head,Math.min(1,2*round)),from,turned.through("turn",1.6)*(1-rise(-1.8,-.2,turned.since("back"))));
    }
    if (reading?.mine) close(page,eye??=clearest(now,page,eyes),rise(0,1.1,reading.age)*reading.ending(1.4));
  };
}
