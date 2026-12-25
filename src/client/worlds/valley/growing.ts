// Copyright 2026 James Trefry
// SPDX-License-Identifier: MIT

// What grows at home that a tonic needs: a stone with a hole in it, and a leaf in
// two halves. The honey has a log of its own, in hive.ts. Each is a thing to look at before it is a thing to take.
import * as THREE from "three";
import { mergeVertices } from "three/addons/utils/BufferGeometryUtils.js";
import { standardSurface } from "../../maps.ts";
import { loft } from "../loft.ts";
import type { Ring } from "../loft.ts";
import { rise, speck } from "../painter.ts";
import { put } from "../props.ts";
import { playing } from "../scene.ts";
import { rest } from "./setting.ts";
import type { Build } from "./setting.ts";

/** A bar of shingle at the west edge of the river, and one stone in it with a hole. */
export const shingle: Build=(at,{forest,ground})=>{
  const object=new THREE.Group(), count=430, wide=.95, long=1.25;
  // It stands a hand above the water in the middle, and goes under all round.
  const high=(x: number,z: number)=>{ const out=Math.hypot(x/wide,z/long); return -.06+.025*Math.sin(x*7+z*3)-.6*THREE.MathUtils.smoothstep(out,.45,1.15); };
  const level=(x: number,z: number)=>Math.max(high(x,z),ground(at.x+x,at.z+z)-.02)-at.y;
  const rings=new THREE.RingGeometry(.001,1.12,36,10).rotateX(-Math.PI/2), spots=rings.attributes.position!, uvs=rings.attributes.uv!;
  for (let i=0;i<spots.count;i++) { const x=spots.getX(i)*wide, z=spots.getZ(i)*long; spots.setXYZ(i,x,high(x,z)-at.y-.012,z); uvs.setXY(i,x*.8,z*.8); }
  rings.computeVertexNormals();
  put(object,rings,standardSurface(forest.maps.dirt,{color:0xb9b2a6})).castShadow=false;
  // Flat, because the river made them.
  const pebble=new THREE.IcosahedronGeometry(1,2), corners=pebble.attributes.position!;
  for (let i=0;i<corners.count;i++) { const x=corners.getX(i), z=corners.getZ(i), n=1+.09*Math.sin(3*x+z*2)+.05*Math.cos(4*z); corners.setXYZ(i,x*n,corners.getY(i)*.42,z*n*.8); }
  const smooth=mergeVertices(pebble.deleteAttribute("normal").deleteAttribute("uv"),1e-4), skin: number[]=[], body=smooth.attributes.position!;
  for (let i=0;i<body.count;i++) skin.push(.3+body.getX(i)*.09,.4+body.getZ(i)*.09);
  smooth.setAttribute("uv",new THREE.Float32BufferAttribute(skin,2));
  smooth.computeVertexNormals();
  const heap=new THREE.InstancedMesh(smooth,standardSurface(forest.maps.rock,{color:0xffffff,bumpScale:.05,roughness:.55}),count), place=new THREE.Object3D(), shade=new THREE.Color();
  const lay=(i: number,open: number)=>{
    const turn=i*2.39996, out=Math.sqrt((i+.5)/count), x=out*wide*1.02*Math.sin(turn), z=out*long*1.02*Math.cos(turn), size=(.05+.045*speck(i,1)**2)*(1.15-.2*out);
    // The ones in the middle roll away to both sides.
    const mid=Math.max(0,1-out/.36), push=open*mid*.3*(x<0 ? -1 : 1);
    place.position.set(x+push,level(x+push,z)+.012+.05*mid*(1-open)+.012*speck(i,4),z);
    place.rotation.set((speck(i,2)-.5)*.6,turn+push*4,(speck(i,3)-.5)*.6+push*5);
    place.scale.setScalar(size);
    place.updateMatrix();
    heap.setMatrixAt(i,place.matrix);
  };
  for (let i=0;i<count;i++) { lay(i,0); heap.setColorAt(i,shade.setHSL(.07+.07*speck(i,5),.08+.22*speck(i,6),.5+.4*speck(i,7)).multiplyScalar(1.7)); }
  heap.castShadow=heap.receiveShadow=true;
  heap.frustumCulled=false;
  object.add(heap);
  // Worn right through, and smooth all the way round.
  const ring=put(object,loft(Array.from({length:41},(_,i): Ring=>{
    const t=i/40*2*Math.PI, fat=.033+.009*Math.sin(t*2+1)+.006*Math.sin(t*3);
    return {at:[.066*Math.cos(t)*(1+.1*Math.sin(t*2)),.054*Math.sin(t),0],wide:fat*.62,high:fat};
  }),{open:true,around:16,up:[0,0,1]}),standardSurface(forest.maps.rock,{color:0xe3d8c4,bumpScale:.03,roughness:.45}));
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
export const halving: Build=(_,{sound})=>{
  const object=new THREE.Group(), blade=(sign: number)=>{
    const shape=new THREE.PlaneGeometry(1,1,6,14), at=shape.attributes.position!, shades=new Float32Array(3*at.count);
    for (let i=0;i<at.count;i++) {
      const u=at.getX(i)+.5, v=at.getY(i)+.5, wide=.3*Math.sin(Math.PI*v**.72)**.8;
      at.setXYZ(i,sign*(u*wide+.004),.13*Math.sin(v*2.2)+.1*u*wide*3-.02*Math.abs(Math.sin(v*19))*u,v);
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
  const leaves=Array.from({length:11},(_,i)=>{
    const leaf=new THREE.Group(), pair=halves.map(shape=>put(leaf,shape,green)), turn=i*2.39996, high=.12+.045*i, long=.3-.012*i;
    leaf.position.set(.05*Math.sin(turn),high,.05*Math.cos(turn));
    leaf.rotation.set(.35-.09*i+.02,turn,0,"YXZ");
    leaf.scale.setScalar(long+.06);
    object.add(leaf);
    return {leaf,pair,lean:leaf.rotation.x};
  });
  put(object,loft([[0,.016],[.3,.012],[.62,.006]].map(([y,wide]): Ring=>({at:[.012*Math.sin(y!*9),y!,0],wide:wide!,high:wide!})),{up:[0,0,1],around:8}),stalk);
  const one=leaves[7]!, apart=new THREE.Group();
  object.add(apart);
  let torn=false;
  return {object,move(now) {
    leaves.forEach(({leaf,lean},i)=>{
      leaf.rotation.x=lean+.03*Math.sin(now.time*1.1+i);
      // The seam opens and closes a little, as if it had not made up its mind.
      const gap=.015+.02*Math.max(0,Math.sin(now.time*.7+i*1.9));
      leaves[i]!.pair[0]!.position.x=-gap; leaves[i]!.pair[1]!.position.x=gap;
    });
    const scene=playing(now,"torn-leaf"), tear=scene ? scene.through("tear",1.6) : 0, home=scene ? scene.ending(1.3) : 1;
    if (tear>0) {
      const away=tear*home;
      one.leaf.rotation.x=one.lean-.75*away;
      one.pair.forEach((half,i)=>{
        const sign=i ? 1 : -1, float=scene ? Math.max(0,scene.since("halves")) : 0;
        half.rotation.z=sign*-.5*away;
        half.position.x=sign*(.03+.4*away);
        // One of them is already going somewhere.
        half.position.y=(i ? .55*Math.min(1,float/2.6) : 0)*home;
        half.position.z=(i ? .9*rise(0,3,float) : 0)*home;
      });
    } else one.pair.forEach(half=>{ half.rotation.z=0; half.position.y=half.position.z=0; });
    if (tear>0 && !torn) for (let i=0;i<9;i++) sound.rustle(.05,.05,3000+240*i,i*.13);
    torn=tear>0;
  }};
};
