// Copyright 2026 James Trefry
// SPDX-License-Identifier: MIT

// What grows at home that a tonic needs: a stone with a hole in it, and a leaf in
// two halves. The honey has a log of its own, in hive.ts. Each is a thing to look at before it is a thing to take.
import * as THREE from "three";
import { mergeVertices } from "three/addons/utils/BufferGeometryUtils.js";
import { standardSurface } from "../../maps.ts";
import { picture } from "../ink.ts";
import { loft } from "../loft.ts";
import type { Ring } from "../loft.ts";
import { rise, speck } from "../painter.ts";
import { put } from "../props.ts";
import { playing } from "../scene.ts";
import { rest } from "./setting.ts";
import type { Build } from "./setting.ts";

/** River stone: smooth, with grains of something else in it, and never quite dry. */
function grain(color=0xffffff) {
  const speckled=picture(256,256,pen=>{
    pen.fillStyle="#e2ded8"; pen.fillRect(0,0,256,256);
    for (let i=0;i<2600;i++) { const dark=speck(i,3); pen.fillStyle=dark>.5 ? `rgba(255,252,244,${.15+.4*speck(i,4)})` : `rgba(48,42,38,${.1+.35*speck(i,4)})`; pen.beginPath(); pen.arc(256*speck(i,1),256*speck(i,2),.6+2.2*speck(i,5)**3,0,7); pen.fill(); }
    pen.strokeStyle="rgba(255,250,240,.55)";
    for (let i=0;i<3;i++) { pen.lineWidth=1.5+3*speck(i,8); pen.beginPath(); pen.moveTo(0,60+80*i); pen.quadraticCurveTo(128,20+90*i+40*speck(i,9),256,60+80*i); pen.stroke(); }
  });
  speckled.wrapS=speckled.wrapT=THREE.RepeatWrapping;
  return new THREE.MeshStandardMaterial({map:speckled,bumpMap:speckled,bumpScale:.35,color,roughness:.42});
}

/** A bar of shingle at the west edge of the river, and one stone in it with a hole. */
export const shingle: Build=(at,{forest,ground})=>{
  const object=new THREE.Group(), count=620, wide=.95, long=1.25;
  // It stands a hand above the water in the middle, and goes under all round.
  const high=(x: number,z: number)=>{ const out=Math.hypot(x/wide,z/long); return -.06+.025*Math.sin(x*7+z*3)-.6*THREE.MathUtils.smoothstep(out,.45,1.15); };
  const level=(x: number,z: number)=>Math.max(high(x,z),ground(at.x+x,at.z+z)-.02)-at.y;
  const rings=new THREE.RingGeometry(.001,1.12,36,10).rotateX(-Math.PI/2), spots=rings.attributes.position!, uvs=rings.attributes.uv!;
  for (let i=0;i<spots.count;i++) { const x=spots.getX(i)*wide, z=spots.getZ(i)*long; spots.setXYZ(i,x,high(x,z)-at.y-.012,z); uvs.setXY(i,x*.8,z*.8); }
  rings.computeVertexNormals();
  put(object,rings,standardSurface(forest.maps.dirt,{color:0xb9b2a6})).castShadow=false;
  // Flat, because the river made them.
  const pebble=new THREE.IcosahedronGeometry(1,1), corners=pebble.attributes.position!;
  for (let i=0;i<corners.count;i++) { const x=corners.getX(i), z=corners.getZ(i), n=1+.09*Math.sin(3*x+z*2)+.05*Math.cos(4*z); corners.setXYZ(i,x*n,corners.getY(i)*.42,z*n*.8); }
  const smooth=mergeVertices(pebble.deleteAttribute("normal").deleteAttribute("uv"),1e-4), skin: number[]=[], body=smooth.attributes.position!;
  for (let i=0;i<body.count;i++) skin.push(.5+body.getX(i)*.42,.5+body.getZ(i)*.42+body.getY(i)*.3);
  smooth.setAttribute("uv",new THREE.Float32BufferAttribute(skin,2));
  smooth.computeVertexNormals();
  const heap=new THREE.InstancedMesh(smooth,grain(),count), place=new THREE.Object3D(), shade=new THREE.Color();
  const lay=(i: number,open: number)=>{
    // Every stone has its own place, but none has a neighbor at the same distance.
    const turn=i*2.39996+1.1*(speck(i,8)-.5)/Math.sqrt(1+i*.03), out=Math.sqrt((i+.5)/count)*(1+.09*(speck(i,9)-.5)), x=out*wide*1.02*Math.sin(turn), z=out*long*1.02*Math.cos(turn), size=.03+.075*speck(i,1)**2.4;
    // The ones in the middle roll away to both sides.
    const mid=Math.max(0,1-out/.36), push=open*mid*.3*(x<0 ? -1 : 1);
    place.position.set(x+push,level(x+push,z)+.012+.05*mid*(1-open)+.012*speck(i,4),z);
    place.rotation.set((speck(i,2)-.5)*.6,turn+push*4,(speck(i,3)-.5)*.6+push*5);
    place.scale.setScalar(size);
    place.updateMatrix();
    heap.setMatrixAt(i,place.matrix);
  };
  for (let i=0;i<count;i++) { lay(i,0); heap.setColorAt(i,shade.setHSL(speck(i,5)>.6 ? .58 : .06+.05*speck(i,5),.03+.2*speck(i,6)**2,.16+.5*speck(i,7)**1.6)); }
  heap.receiveShadow=true;
  object.add(heap);
  // Worn right through, and smooth all the way round.
  const ring=put(object,loft(Array.from({length:41},(_,i): Ring=>{
    const t=i/40*2*Math.PI, fat=.033+.009*Math.sin(t*2+1)+.006*Math.sin(t*3);
    return {at:[.066*Math.cos(t)*(1+.1*Math.sin(t*2)),.054*Math.sin(t),0],wide:fat*.62,high:fat};
  }),{open:true,around:16,up:[0,0,1]}),grain(0xd9c9ab));
  const crest=level(0,0);
  let was=-1;
  return {object,reach:40,move(now) {
    const scene=playing(now,"holed-stone"), open=scene ? scene.through("lift",1.7)*scene.ending(1.4) : 0;
    if (open!==was) {
      was=open;
      for (let i=0;i<count*.14;i++) lay(i,open);
      heap.instanceMatrix.needsUpdate=true;
    }
    const up=scene ? rise(.8,2.2,scene.since("lift"))*scene.ending(1.2) : 0;
    ring.visible=scene!==null;
    ring.position.set(0,crest-.02+.46*up,.02);
    // It turns until the light comes through it, and there it stays.
    const face=Math.atan2(now.camera.position.x-at.x,now.camera.position.z-at.z);
    ring.rotation.y=face+(now.still ? .35 : (1-up)*3+.45*Math.sin(now.time*.9));
    if (up>.6) now.lamp(at.x,at.y+crest+.75,at.z+.35,0xffe3b0,1.1*up);
  }};
};

/** Every leaf on it is two halves, held together by not much. */
export const halving: Build=(at,{sound})=>{
  const object=new THREE.Group(), blade=(sign: number)=>{
    const shape=new THREE.PlaneGeometry(1,1,6,14), spots=shape.attributes.position!, shades=new Float32Array(3*spots.count);
    for (let i=0;i<spots.count;i++) {
      const u=spots.getX(i)+.5, v=spots.getY(i)+.5, wide=.3*Math.sin(Math.PI*v**.72)**.8;
      spots.setXYZ(i,sign*(u*wide+.004),.13*Math.sin(v*2.2)+.1*u*wide*3-.02*Math.abs(Math.sin(v*19))*u,v);
      const vein=Math.abs(Math.sin((v-u*.35)*19))<.16 || u<.05 ? 1.45 : 1;
      shades.set([(sign>0 ? .2 : .13)*vein,(sign>0 ? .4 : .33)*vein,(sign>0 ? .15 : .2)*vein],3*i);
    }
    shape.setAttribute("color",new THREE.BufferAttribute(shades,3));
    if (sign<0) shape.setIndex([...shape.index!.array].reverse());
    shape.computeVertexNormals();
    return shape;
  };
  const halves=[blade(-1),blade(1)], green=new THREE.MeshStandardMaterial({vertexColors:true,roughness:.62,side:THREE.DoubleSide,envMapIntensity:.6}), stalk=new THREE.MeshStandardMaterial({color:0x6c5a3b,roughness:.85});
  rest(object,.9);
  const many=11, bush=halves.map(shape=>{ const half=new THREE.InstancedMesh(shape,green,many); half.castShadow=half.receiveShadow=true; half.frustumCulled=false; object.add(half); return half; }), spot=new THREE.Matrix4();
  const leaves=Array.from({length:many},(_,i)=>{
    const leaf=new THREE.Object3D(), turn=i*2.39996, high=.12+.045*i, long=.3-.012*i;
    leaf.position.set(.05*Math.sin(turn),high,.05*Math.cos(turn));
    leaf.rotation.set(.35-.09*i+.02,turn,0,"YXZ");
    leaf.scale.setScalar(long+.06);
    return {leaf,lean:leaf.rotation.x};
  });
  put(object,loft([[0,.016],[.3,.012],[.62,.006]].map(([y,wide]): Ring=>({at:[.012*Math.sin(y!*9),y!,0],wide:wide!,high:wide!})),{up:[0,0,1],around:8}),stalk);
  // The one that is torn comes up to be looked at, base down, with its face to whoever looks.
  const one=leaves[7]!, held=new THREE.Group(), sides=halves.map(shape=>{ const half=new THREE.Group(); put(half,shape,green).rotation.x=-Math.PI/2; held.add(half); return half; });
  held.visible=false;
  object.add(held);
  const from=one.leaf.position.clone(), to=new THREE.Vector3(), way=new THREE.Vector3();
  let torn=false;
  return {object,move(now) {
    const scene=playing(now,"torn-leaf");
    // It grows another. Nobody has seen it do so.
    one.leaf.scale.setScalar(scene ? .001 : .28);
    leaves.forEach(({leaf,lean},i)=>{
      leaf.rotation.x=lean+.03*Math.sin(now.time*1.1+i);
      leaf.updateMatrix();
      // The seam opens and closes a little, as if it had not made up its mind.
      const gap=.015+.02*Math.max(0,Math.sin(now.time*.7+i*1.9));
      bush.forEach((half,side)=>half.setMatrixAt(i,spot.makeTranslation(side ? gap : -gap,0,0).premultiply(leaf.matrix)));
    });
    for (const half of bush) half.instanceMatrix.needsUpdate=true;
    held.visible=scene!==null;
    if (!scene) { torn=false; return; }
    const up=scene.through("tear",.9), tear=THREE.MathUtils.clamp((scene.since("tear")-.8)/1.2,0,1), gone=Math.max(0,scene.since("halves")), kept=1-scene.ending(1.1);
    way.set(now.camera.position.x-at.x,0,now.camera.position.z-at.z);
    const far=way.length();
    way.normalize();
    to.copy(way).multiplyScalar(Math.min(.75,far*.42)).setY(Math.min(1.12,now.camera.position.y-at.y-.42));
    held.position.lerpVectors(from,to,up*up*(3-2*up));
    held.rotation.y=Math.atan2(way.x,way.z);
    held.scale.setScalar(.28+.12*up);
    // Slowly, from the tip down, and a little unevenly, as leaves tear.
    const open=tear+(tear<1 ? .05*Math.sin(tear*26) : 0);
    sides.forEach((half,i)=>{
      const sign=i ? 1 : -1;
      half.position.set(sign*.12*rise(0,.5,gone),0,0);
      half.rotation.set(0,0,-sign*.5*open);
      half.scale.setScalar(1);
      half.visible=true;
    });
    // One of them goes into a pocket. The other is going somewhere, and has a good start already.
    const mine=sides[0]!, other=sides[1]!, flown=rise(.5,4.6,gone);
    other.position.x+=.5*flown+.25*Math.sin(gone*1.9)*flown;
    other.position.z-=22*flown**1.6;
    other.position.y+=1.1*flown+.3*Math.sin(gone*2.6)*flown;
    other.rotation.y=now.still ? 0 : .7*Math.sin(gone*2.2)*flown;
    mine.position.y-=1.5*kept; mine.position.z+=.8*kept;
    mine.scale.setScalar(1-.6*kept);
    if (scene.since("tear")>.8 && !torn) { torn=true; for (let i=0;i<11;i++) sound.rustle(.05,.06,2600+220*i,i*.11); }
  }};
};
