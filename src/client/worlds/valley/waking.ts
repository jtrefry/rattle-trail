// Copyright 2026 James Trefry
// SPDX-License-Identifier: MIT

// Where somebody wakes who ran out of air on another world: a bench in the
// glade by the ring, with a knitted blanket, a mug of tea, a lantern, and a
// card. Whoever carried them home is always gone already.
import * as THREE from "three";
import { WAKES } from "../../../layout.ts";
import { standardSurface } from "../../maps.ts";
import { picture } from "../ink.ts";
import { cord } from "../loft.ts";
import { rise, speck } from "../painter.ts";
import { matte, put, weld } from "../props.ts";
import { cues, playing } from "../scene.ts";
import { rest, softDot } from "./setting.ts";
import type { Build } from "./setting.ts";
import { CREAM, cloth, mitten, RED, together, YARNS } from "./wool.ts";

const V=THREE.Vector3;
/** Half as long as the bench is, how high one sits, and half as deep. */
const LONG=.86, SEAT=.45, DEEP=.21;
/** Where the mug stands on it. */
const MUG=new V(.2,SEAT,.03);

const card=()=>picture(640,448,pen=>{
  pen.fillStyle="#f3ead4"; pen.fillRect(0,0,640,448);
  pen.strokeStyle="#b0322b"; pen.lineWidth=5; pen.strokeRect(20,20,600,408);
  pen.fillStyle="#2c2620"; pen.textAlign="center"; pen.font="italic 54px Georgia,serif";
  ["Everybody runs","out of air once.","You were no trouble."].forEach((line,i)=>pen.fillText(line,320,132+88*i));
  pen.fillStyle="#b0322b"; pen.font="40px Georgia,serif"; pen.fillText("Drink this.",320,396);
});

const grain=()=>picture(256,256,pen=>{
  pen.fillStyle="#c49a66"; pen.fillRect(0,0,256,256);
  for (let i=0;i<60;i++) {
    pen.strokeStyle=`rgba(98,58,28,${(.08+.22*speck(i,1)).toFixed(2)})`; pen.lineWidth=.8+2*speck(i,2);
    const y=256*speck(i,3), lean=10*(speck(i,4)-.5);
    pen.beginPath(); pen.moveTo(0,y); pen.bezierCurveTo(80,y+lean,170,y-lean,256,y+lean*.4); pen.stroke();
  }
});

/** Half a log on two blocks, with its flat side up. */
function bench(bark: THREE.Material) {
  const object=new THREE.Group(), sawn=matte(0xffffff,{map:grain(),roughness:.85});
  const half=new THREE.CylinderGeometry(DEEP,DEEP,2*LONG,24,6,true,Math.PI/2,Math.PI), spots=half.attributes.position!;
  for (let i=0;i<spots.count;i++) {
    // The outside of a tree is not a pipe.
    const x=spots.getX(i), y=spots.getY(i), z=spots.getZ(i), rough=1+.03*Math.sin(17*Math.atan2(z,x)+y*4);
    spots.setXYZ(i,x*rough,y,z*rough);
  }
  half.computeVertexNormals();
  // Along x, and round side down.
  put(object,half.rotateX(Math.PI/2).rotateY(Math.PI/2),bark,0,SEAT,0);
  put(object,new THREE.PlaneGeometry(2*LONG,2*DEEP).rotateX(-Math.PI/2),sawn,0,SEAT,0);
  for (const s of [-1,1]) {
    put(object,new THREE.CircleGeometry(DEEP,24,Math.PI,Math.PI).rotateY(s*Math.PI/2),sawn,s*LONG,SEAT,0);
    put(object,new THREE.CylinderGeometry(.13,.15,SEAT-DEEP+.12,18),bark,s*(LONG-.3),(SEAT-DEEP+.12)/2-.04,0);
  }
  return weld(object);
}

/** Squares of every yarn that was left over, laid over the bench and down its front. */
function blanket() {
  const object=new THREE.Group(), SIDE=.115, ACROSS=6, DOWN=6, left=-LONG+.1;
  // The way over the bench, from the back edge to the grass.
  const over=(s: number): [y: number, z: number]=>{
    const flat=2*DEEP-.03, bend=.035, turn=THREE.MathUtils.clamp((s-flat)/bend,0,Math.PI/2), hangs=Math.max(0,s-flat-bend*Math.PI/2);
    return [SEAT+.012-bend*(1-Math.cos(turn))-hangs,-DEEP+.03+Math.min(s,flat)+bend*Math.sin(turn)];
  };
  const point=(u: number,s: number)=>{
    const [y,z]=over(s), hangs=THREE.MathUtils.smoothstep(s,2*DEEP,2*DEEP+.25), fold=Math.sin(u*21+.7)*.6+Math.sin(u*37)*.4;
    return new V(left+u+.012*Math.sin(s*9),y+.006*(1-hangs)*(1+fold),z+hangs*(.022+.024*fold)+.006*fold*(1-hangs));
  };
  const square=(u: number,s: number,wide: number,long: number)=>{
    const shape=new THREE.PlaneGeometry(1,1,5,5), spots=shape.attributes.position!, uvs=shape.attributes.uv!;
    for (let i=0;i<spots.count;i++) {
      const a=u+wide*(spots.getX(i)+.5), b=s+long*(.5-spots.getY(i));
      spots.setXYZ(i,...point(a,b).toArray());
      uvs.setXY(i,a,b);
    }
    shape.computeVertexNormals();
    return shape;
  };
  const EDGE=.022;
  for (let i=0;i<ACROSS;i++) for (let j=0;j<DOWN;j++) put(object,square(i*SIDE,j*SIDE,SIDE,SIDE),cloth(YARNS[(i*3+j*5+(i*j)%3)%YARNS.length]!));
  const wide=ACROSS*SIDE, long=DOWN*SIDE;
  for (let i=0;i<ACROSS;i++) put(object,square(i*SIDE,long,SIDE,EDGE),cloth(CREAM));
  for (let j=0;j<DOWN;j++) for (const u of [-EDGE,wide]) put(object,square(u,j*SIDE,EDGE,SIDE),cloth(CREAM));
  return weld(object);
}

/** A tin mug, as white as it still is, in a mitten that keeps it warm. */
function mug() {
  const object=new THREE.Group(), white=matte(0xf1ede2,{roughness:.32,side:THREE.DoubleSide}), blue=matte(0x2f4d73,{roughness:.35});
  const wall=([[.034,.012],[.037,.02],[.038,.105],[.0395,.111]] as const).map(([r,y])=>new THREE.Vector2(r,y));
  put(object,new THREE.LatheGeometry(wall,28),white);
  put(object,new THREE.TorusGeometry(.0395,.0022,8,28).rotateX(Math.PI/2),blue,0,.111,0);
  put(object,new THREE.CircleGeometry(.0365,24).rotateX(-Math.PI/2),matte(0x8a4a1c,{roughness:.12}),0,.096,0);
  const ear=put(object,cord([new V(.034,.092,0),new V(.062,.094,0),new V(.069,.07,0),new V(.058,.047,0),new V(.036,.045,0)],.0052,{steps:18,around:8}),white);
  ear.rotation.y=-.9;
  // It stands in the mitten as a hand would, with its rim out at the wrist.
  const warm=mitten(RED);
  for (const mesh of warm.children as THREE.Mesh[]) {
    const shape=mesh.geometry=mesh.geometry.clone(), spots=shape.attributes.position!;
    for (let i=0;i<spots.count;i++) {
      const x=spots.getX(i), y=spots.getY(i), z=spots.getZ(i);
      // Round where it was flat, wide enough for the mug, and level where it stands.
      spots.setXYZ(i,x*.98,Math.max(.002,.082-z*.86),y*1.95);
    }
    shape.computeVertexNormals();
  }
  object.add(together(warm));
  return object;
}

function lantern() {
  const object=new THREE.Group(), iron=matte(0x2c2f31,{metalness:.5,roughness:.5}), brass=matte(0xb8893e,{metalness:.75,roughness:.35});
  // A shepherd's crook, pushed into the grass.
  put(object,cord([new V(0,-.1,0),new V(.01,.6,0),new V(-.005,1.2,0),new V(-.02,1.42,0),new V(-.09,1.53,0),new V(-.18,1.5,0),new V(-.21,1.41,0),new V(-.19,1.375,0)],.0095,{steps:44,around:9}),iron);
  const lamp=new THREE.Group();
  put(lamp,new THREE.CylinderGeometry(.062,.068,.034,20),brass,0,-.13,0);
  put(lamp,new THREE.CylinderGeometry(.026,.064,.045,20),brass,0,.06,0);
  for (let i=0;i<4;i++) { const a=i*Math.PI/2+.4; put(lamp,new THREE.CylinderGeometry(.003,.003,.16,6),brass,.054*Math.sin(a),-.035,.054*Math.cos(a)); }
  put(lamp,new THREE.TorusGeometry(.03,.004,6,20),iron,0,.108,0);
  lamp.position.set(-.2,1.27,0);
  object.add(lamp);
  return weld(object);
}

export const waking: Build=(at,{forest,sound})=>{
  const object=new THREE.Group(), bark=standardSurface(forest.maps.bark,{bumpScale:.14});
  object.add(bench(bark),blanket());
  rest(object,2.1,.75);
  const tea=mug();
  tea.position.copy(MUG);
  object.add(tea);
  const paper=put(object,new THREE.PlaneGeometry(.2,.14),new THREE.MeshStandardMaterial({map:card(),roughness:.8,side:THREE.DoubleSide}),MUG.x+.21,SEAT+.066,-.02);
  paper.rotation.set(-.3,-.12,0,"YXZ");
  // What the card leans on: a jar of honey, for the tea.
  put(object,new THREE.CylinderGeometry(.03,.03,.085,20),new THREE.MeshStandardMaterial({color:0xd98a1e,roughness:.12,emissive:0x6a3500,emissiveIntensity:.35}),MUG.x+.21,SEAT+.043,-.085);
  put(object,new THREE.CylinderGeometry(.032,.032,.018,20),matte(CREAM),MUG.x+.21,SEAT+.094,-.085);
  const crook=lantern(), glow=new THREE.MeshBasicMaterial({color:0xffd08a,toneMapped:false});
  crook.position.set(LONG+.24,0,-.1);
  const flame=put(crook,new THREE.CylinderGeometry(.044,.044,.125,18),glow,-.2,1.235,0);
  flame.castShadow=false;
  object.add(crook);
  const steam=new THREE.InstancedMesh(new THREE.PlaneGeometry(1,1),new THREE.MeshBasicMaterial({color:0xffffff,transparent:true,opacity:.34,depthWrite:false,map:softDot()}),9), wisp=new THREE.Object3D(), up=new V(0,1,0);
  steam.frustumCulled=false;
  object.add(steam);

  const ahead=new V(Math.sin(at.turn),0,Math.cos(at.turn)), world=(x: number,y: number,z: number)=>new V(x,y,z).applyAxisAngle(up,at.turn).add(new V(at.x,at.y,at.z));
  // Near enough to read the card. The mug comes up from there, as it does for whoever drinks from it.
  const middle=world(MUG.x+.1,SEAT+.1,0), eye=world(MUG.x+.02,SEAT+.46,.86), lips=new V(MUG.x+.03,SEAT+.33,.6), cue=cues(), night=new V(at.x,at.y,at.z).addScaledVector(ahead,.3);
  let seen=-Infinity, woke=-Infinity;
  return {object,reach:44,move(now) {
    // Whoever is suddenly here has just woken up. The first thing that they see is the bench, and the ring behind it.
    if (now.time-seen>2 && Math.hypot(now.you.x-WAKES.x,now.you.z-WAKES.z)<4) woke=now.time;
    seen=now.time;
    if (now.time-woke<1) now.turn(-112.4,49,true);
    const scene=playing(now,"waking"), mine=scene?.mine ? scene : null, much=mine ? rise(0,1,mine.since("up"))*(1-rise(0,1,mine.since("down"))) : 0;
    if (mine) now.close(middle,eye,rise(0,1.1,mine.age)*mine.ending(1.6));
    tea.position.lerpVectors(MUG,lips,much);
    tea.rotation.x=.85*rise(.55,1,much);
    cue(mine,"up",()=>sound.rustle(.2,.06,900));
    cue(mine,"up",()=>{ for (let i=0;i<3;i++) sound.rustle(.12,.05,420+90*i,.34*i); },1.1);
    cue(mine,"down",()=>sound.tone(1450,.05,.03,"triangle",1200),.95);
    for (let i=0;i<9;i++) {
      const t=now.still ? (i+.5)/9 : (now.time*.24+i/9)%1;
      wisp.position.set(tea.position.x+.016*Math.sin(i*2.4+t*5)*(1+2*t),tea.position.y+.12+.3*t,tea.position.z+.016*Math.cos(i*3+t*4));
      wisp.quaternion.copy(object.quaternion).invert().multiply(now.camera.quaternion);
      wisp.scale.setScalar((.03+.09*t)*Math.sin(Math.PI*t)**.6*(1-.8*much));
      wisp.updateMatrix();
      steam.setMatrixAt(i,wisp.matrix);
    }
    steam.instanceMatrix.needsUpdate=true;
    // By day the flame is only there. At night one can see the bench from the trail.
    const flicker=now.still ? 1 : 1+.05*Math.sin(now.time*8)+.03*Math.sin(now.time*21);
    glow.color.setHex(0xffd08a).multiplyScalar(flicker);
    now.lamp(night.x,at.y+1.25,night.z,0xffbf70,2.4*flicker);
  }};
};
