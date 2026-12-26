// Copyright 2026 James Trefry
// SPDX-License-Identifier: MIT

// Things in the valley that are not quite as they should be: a leaflet from
// next week, a river stone with a number, and the back of the last sign.
import * as THREE from "three";
import { waterSurface } from "../../../layout.ts";
import { standardSurface } from "../../maps.ts";
import { signFace } from "../../waymarks.ts";
import { oneSided, picture, write } from "../ink.ts";
import { loft } from "../loft.ts";
import type { Ring } from "../loft.ts";
import { rise, speck } from "../painter.ts";
import { matte, put } from "../props.ts";
import { playing, playingHere } from "../scene.ts";
import { beginner, rest } from "./setting.ts";
import type { Build } from "./setting.ts";

/** Next Tuesday, whenever that is. Never today. */
function nextTuesday() {
  const day=new Date();
  day.setDate(day.getDate()+((9-day.getDay())%7 || 7));
  return day.toLocaleDateString("en",{weekday:"long",month:"long",day:"numeric"});
}

const leaflet=(name: string)=>picture(640,860,pen=>{
  pen.fillStyle="#f0e4c4"; pen.fillRect(0,0,640,860);
  pen.fillStyle="#1d5a57"; pen.fillRect(0,0,640,150); pen.fillRect(0,806,640,54);
  pen.textAlign="center"; pen.fillStyle="#f6ead0";
  pen.font="bold 74px Georgia,serif"; pen.fillText("The Outfitter",320,72);
  pen.font="italic 32px Georgia,serif"; pen.fillText("by the ring, if you can see it",320,122);
  pen.fillStyle="#a83226"; pen.font="bold 46px Georgia,serif"; pen.fillText("ONE DAY ONLY",320,222);
  pen.fillStyle="#26231f"; pen.font="bold 118px Georgia,serif"; pen.fillText("½ price",320,350);
  pen.font="bold 50px Georgia,serif"; pen.fillText("on every tank",320,414);
  pen.strokeStyle="#a83226"; pen.lineWidth=5; pen.strokeRect(54,452,532,96);
  pen.fillStyle="#a83226"; pen.font="bold 44px Georgia,serif"; pen.fillText(nextTuesday(),320,516,500);
  pen.fillStyle="#26231f"; pen.textAlign="left"; pen.font="38px Georgia,serif";
  write(pen,`Dear ${name},\nWe have put one aside for you. You were very pleased with it.`,60,620,530,50);
  pen.textAlign="center"; pen.fillStyle="#f6ead0"; pen.font="28px Georgia,serif"; pen.fillText("Please do not tell the others when it is.",320,842);
});

/** By the cabin on the East Bank. Whoever opens it gets their own leaflet, close enough to read. */
export const mailbox: Build=(at,{forest,scene})=>{
  const object=new THREE.Group(), tin=new THREE.MeshStandardMaterial({color:0x9aa5a8,metalness:.62,roughness:.42}), old=standardSurface(forest.maps.bark,{color:0xb9a58a,bumpScale:.2});
  const post=put(object,loft([[0,.062],[.5,.056],[1.02,.054]].map(([y,wide]): Ring=>({at:[0,y!,0],wide:wide!,high:wide!,square:2.4})),{up:[0,0,1]}),old);
  post.rotation.z=.03;
  put(object,new THREE.BoxGeometry(.2,.03,.44),old,0,1.03,0);
  // A loaf of tin: flat below, round above. It lies along z and opens toward +z.
  const loaf=(z: number,grow: number): THREE.Vector3[]=>Array.from({length:21},(_,i)=>{
    const t=i/20*Math.PI;
    return new THREE.Vector3(Math.cos(t)*.118*grow,.115+Math.sin(t)*.112*grow,z);
  });
  const shell=(rings: THREE.Vector3[][])=>{
    const shape=new THREE.BufferGeometry(), spots: number[]=[], faces: number[]=[], many=rings[0]!.length+2;
    rings.forEach((ring,i)=>{
      const [first,last]=[ring[0]!,ring.at(-1)!];
      for (const p of [new THREE.Vector3(first.x,0,first.z),...ring,new THREE.Vector3(last.x,0,last.z)]) spots.push(p.x,p.y,p.z);
      if (i) for (let j=0;j<many;j++) { const a=(i-1)*many+j, b=(i-1)*many+(j+1)%many; faces.push(a,b,a+many,b,b+many,a+many); }
    });
    shape.setAttribute("position",new THREE.Float32BufferAttribute(spots,3));
    shape.setIndex(faces);
    shape.computeVertexNormals();
    return shape;
  };
  const box=new THREE.Group();
  box.position.y=1.045;
  object.add(box);
  const inside=matte(0x2b2d2c,{side:THREE.BackSide}), body=shell([loaf(-.24,.2),loaf(-.24,.97),loaf(-.225,1),loaf(.225,1),loaf(.228,1.035),loaf(.24,1.035)]);
  put(box,body,tin);
  put(box,body,inside).castShadow=false;
  const flap=new THREE.Group();
  flap.position.set(0,.004,.243);
  put(flap,shell([loaf(0,1.02),loaf(.012,1.02),loaf(.018,.96),loaf(.018,.05)]),tin);
  put(flap,shell([loaf(0,1.02),loaf(.001,.05)]),inside).castShadow=false;
  put(flap,new THREE.TorusGeometry(.016,.004,6,14),tin,0,.215,.02).rotation.y=Math.PI/2;
  box.add(flap);
  const flag=new THREE.Group(), red=matte(0xa8362a,{roughness:.6});
  flag.position.set(.124,.1,-.02);
  put(flag,new THREE.BoxGeometry(.006,.15,.02),red,0,.07,0);
  put(flag,new THREE.BoxGeometry(.006,.055,.085),red,0,.125,.035);
  box.add(flag);
  rest(object,.42);

  const paper=new THREE.Mesh(new THREE.PlaneGeometry(.298,.4,1,12),oneSided(new THREE.MeshStandardMaterial({roughness:.9,emissive:0x2a2418})));
  const flat=(paper.geometry as THREE.BufferGeometry).attributes.position!, high=Array.from({length:flat.count},(_,i)=>flat.getY(i));
  paper.visible=false;
  scene.add(paper);
  const letter=new THREE.Vector3(), near=new THREE.Vector3(), way=new THREE.Quaternion(), start=new THREE.Quaternion(), look=new THREE.Vector3();
  let addressed="";
  return {object,reach:45,move(now) {
    const scene=playing(now,"mailbox"), done=now.known("mailbox");
    const swing=scene ? scene.through("open",.7)*(1+.12*Math.sin(Math.min(1,scene.since("open")/1.4)*9)*Math.exp(-scene.since("open")*2.4)) : 0;
    flap.rotation.x=scene ? 1.75*swing*scene.ending(.8) : done ? .12 : .02;
    // The flag is up while something waits inside.
    const waits=scene ? 1-scene.through("open",.5) : done ? 0 : 1;
    flag.rotation.x=-1.45*(1-waits);
    paper.visible=scene!==null && scene.since("out")>0;
    if (!scene || !paper.visible) return;
    if (addressed!==scene.by) {
      addressed=scene.by;
      const face=paper.material as THREE.MeshStandardMaterial;
      face.map?.dispose();
      face.map=leaflet(scene.by || "you");
      face.needsUpdate=true;
    }
    // Out of the box, and then up to whoever opened it. Everybody else sees it hang there.
    const out=scene.through("out",.8), come=rise(.6,2,scene.since("out")), back=1-scene.ending(1.1);
    box.localToWorld(letter.set(0,.12,.12+.42*out));
    object.getWorldQuaternion(start).multiply(way.setFromAxisAngle(look.set(1,0,0),-Math.PI/2*(1-.35*out)));
    paper.position.copy(letter);
    paper.quaternion.copy(start);
    if (scene.mine) {
      const camera=now.camera, tall=2*Math.tan(camera.fov*Math.PI/360), wide=tall*camera.aspect, size=Math.min(.62*tall/.4,.8*wide/.298);
      // As large as it can be read, on the side where nothing else is written.
      near.set(wide>tall ? .2*wide : 0,.04,-1).multiplyScalar(1/size).applyQuaternion(camera.quaternion).add(camera.position);
      const there=come*(1-back);
      paper.position.lerp(near,there);
      paper.quaternion.slerp(way.copy(camera.quaternion),there);
    } else {
      paper.position.y+=.35*come*(1-back);
      paper.lookAt(now.camera.position);
    }
    const stir=now.still ? 0 : .012;
    for (let i=0;i<flat.count;i++) flat.setZ(i,stir*Math.sin(high[i]!*14+now.time*3)+.05*(1-come)*(high[i]!*2.5)**2);
    flat.needsUpdate=true;
    paper.geometry.computeVertexNormals();
  }};
};

/** An ordinary river stone at the North Ford. It lies on the bed of the river, beside the rock that people step on. */
export const numberedStone: Build=(at,{forest,sound})=>{
  const object=new THREE.Group(), stone=new THREE.Group(), wide=.3, V=THREE.Vector3, water=(waterSurface(at.x,at.z) ?? at.y)-at.y;
  object.add(stone);
  const shape=new THREE.SphereGeometry(1,40,24), points=shape.attributes.position!;
  for (let i=0;i<points.count;i++) {
    const x=points.getX(i), y=points.getY(i), z=points.getZ(i), n=1+.06*Math.sin(3*x+2*z)+.04*Math.cos(5*z-2*x);
    points.setXYZ(i,x*n*wide,Math.max(-.05,y*.17*n+.1),z*n*wide*.74);
  }
  shape.computeVertexNormals();
  put(stone,shape,standardSurface(forest.maps.rock,{color:0xa39c8c,bumpScale:.06,roughness:.42}));
  const plate=new THREE.Mesh(new THREE.PlaneGeometry(.21,.105),new THREE.MeshStandardMaterial({metalness:.3,roughness:.4,emissive:0xffffff,emissiveIntensity:.12,map:picture(512,256,pen=>{
    const shine=pen.createLinearGradient(0,0,512,256);
    shine.addColorStop(0,"#cfd2cd"); shine.addColorStop(.5,"#f3f4ef"); shine.addColorStop(1,"#b9bdb8");
    pen.fillStyle=shine; pen.fillRect(0,0,512,256);
    pen.strokeStyle="#5c615e"; pen.lineWidth=4; pen.strokeRect(12,12,488,232);
    pen.fillStyle="#23292a"; pen.font="bold 30px ui-monospace,monospace"; pen.fillText("STONE, RIVER, ORDINARY",40,62);
    pen.font="bold 54px ui-monospace,monospace"; pen.fillText("No. 0417-0009"+(11+Math.round(at.z/22)),40,134,432);
    for (let i=0,x=40;x<470;i++) { const w=2+Math.floor(4*speck(i,8)); pen.fillRect(x,162,w,50); x+=w+3+Math.floor(4*speck(i,9)); }
    for (const [x,y] of [[26,26],[486,26],[26,230],[486,230]]) { pen.beginPath(); pen.arc(x!,y!,5,0,7); pen.fill(); }
  })}));
  plate.rotation.x=Math.PI/2;
  plate.position.y=-.0515;
  stone.add(plate);
  rest(object,wide*2.5,wide*2);
  // Water runs off it, and a whirligig beetle that lived there goes round and round.
  const drops=new THREE.InstancedMesh(new THREE.SphereGeometry(.0052,8,6),new THREE.MeshStandardMaterial({color:0xcfeef2,roughness:.05,transparent:true,opacity:.6}),26), drop=new THREE.Object3D();
  drops.frustumCulled=false;
  object.add(drops);
  const rings=Array.from({length:3},()=>put(object,new THREE.RingGeometry(.93,1,48).rotateX(-Math.PI/2),new THREE.MeshBasicMaterial({color:0xe9fbff,transparent:true,opacity:0,depthWrite:false}),0,water+.012,0));
  const beetle=new THREE.Group(), shell=new THREE.MeshStandardMaterial({color:0x1d2622,roughness:.22,metalness:.3});
  put(beetle,new THREE.SphereGeometry(.02,14,10),shell).scale.set(.75,.55,1.25);
  put(beetle,new THREE.SphereGeometry(.0105,10,8),shell,0,0,.026);
  object.add(beetle);
  for (const one of [...rings,drops,beetle]) one.castShadow=false;
  const lying=new THREE.Quaternion(), shown=new THREE.Quaternion(), basis=new THREE.Matrix4(), to=new V(-.7,.3,-.7), up=new V(), across=new V();
  let heard="";
  return {object,move(now) {
    const scene=playingHere(now,"serial",at), high=scene ? scene.through("lift",1.5)*(1-scene.through("down",.9)) : 0, t=scene ? scene.since("lift") : -1, back=scene ? scene.since("down") : -1;
    if (scene) {
      // Whoever lifts it sees what is underneath.
      const who=beginner(now,scene);
      if (who) to.set(who.x-at.x,0,who.z-at.z).normalize().setY(.42).normalize();
      up.set(0,1,0).addScaledVector(to,-to.y).normalize();
      across.crossVectors(up,to);
      basis.makeBasis(across,to.clone().negate(),up);
      shown.setFromRotationMatrix(basis);
    }
    const turn=rise(.35,1,high);
    stone.quaternion.slerpQuaternions(lying,shown,turn);
    stone.position.set(-.06*to.x*turn,(water+.13)*high+.012*Math.sin(now.time*2.1)*turn*(now.still ? 0 : 1),-.06*to.z*turn);
    // Drops, for as long as it is wet.
    drops.visible=t>.7 && t<6;
    if (drops.visible) {
      for (let i=0;i<drops.count;i++) {
        const every=.55+.1*speck(i,2), begins=.8+speck(i,3)*(1+.16*i), age=(t-begins)%every, y=stone.position.y-.1-4.9*age*age;
        const there=t>begins && t-begins<2.6 && y>water && high>.8;
        drop.position.set(stone.position.x+(speck(i,4)-.5)*wide*1.3,y,stone.position.z+(speck(i,5)-.5)*wide*1.3);
        drop.scale.setScalar(there ? .6+.8*speck(i,6) : 0);
        drop.updateMatrix();
        drops.setMatrixAt(i,drop.matrix);
      }
      drops.instanceMatrix.needsUpdate=true;
    }
    // It comes out of the water with a ring, and goes in again with a bigger one.
    rings.forEach((ring,i)=>{
      const since=(back>=0 ? back-.45 : t-.55)-.22*i, big=THREE.MathUtils.clamp(since/1.8,0,1);
      ring.visible=since>0 && big<1;
      ring.scale.setScalar(.2+(back>=0 ? 1.3 : .8)*big);
      (ring.material as THREE.MeshBasicMaterial).opacity=.5*(1-big)*(1-.25*i);
    });
    beetle.visible=t>.9 && t<8.5;
    if (beetle.visible) {
      const round=(now.still ? 1.2 : 5.5)*(t-.9), far=.16+.05*(t-.9), way=Math.atan2(to.x,to.z);
      beetle.position.set(-.12*to.x+far*Math.sin(round)+.09*(t-.9)*Math.cos(way),water+.012,-.12*to.z+far*Math.cos(round)-.09*(t-.9)*Math.sin(way));
      beetle.rotation.y=round+Math.PI/2;
      beetle.scale.setScalar(1-rise(7.6,8.4,t));
    }
    const part=!scene ? "" : back>.45 ? "in" : t>.55 ? "out" : "";
    if (part!==heard && part) { sound.rustle(.3,part==="in" ? .2 : .12,part==="in" ? 700 : 1500); if (part==="in") sound.tone(150,.14,.16,"sine",70); }
    heard=part;
  }};
};

/** The other side of the board before the East gates, for whoever goes round it. */
export const finishSign: Build=()=>{
  const object=new THREE.Group(), face=signFace("Finished? Are you sure?",1.75);
  // The post is in front of it from the west, and the board is as thick as the post.
  face.position.set(.12,1.76,0);
  face.rotation.y=Math.PI/2;
  object.add(face);
  return {object,reach:70};
};
