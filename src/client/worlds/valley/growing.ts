// Copyright 2026 James Trefry
// SPDX-License-Identifier: MIT

// What grows at home that a tonic needs: honey, a stone with a hole in it, and
// a leaf in two halves. Each is a thing to look at before it is a thing to take.
import * as THREE from "three";
import { mergeGeometries } from "three/addons/utils/BufferGeometryUtils.js";
import { standardSurface } from "../../maps.ts";
import { picture } from "../ink.ts";
import { loft } from "../loft.ts";
import type { Ring } from "../loft.ts";
import { rise, speck } from "../painter.ts";
import { put } from "../props.ts";
import { playing } from "../scene.ts";
import { rest } from "./setting.ts";
import type { Build } from "./setting.ts";

/** Wild bees in the hollow log near Echo cave. The log lies along x. */
export const hive: Build=(_,{sound,forest})=>{
  const object=new THREE.Group(), side=512;
  const cells=picture(side,side,pen=>{
    pen.fillStyle="#8d5a14"; pen.fillRect(0,0,side,side);
    const step=side/8;
    for (let i=-1;i<=9;i++) for (let j=-1;j<=10;j++) {
      const x=(i+(j%2 ? .5 : 0))*step, y=j*step*.87, full=speck((i+8)%8,(j+16)%8), glow=pen.createRadialGradient(x,y-6,2,x,y,step*.52);
      glow.addColorStop(0,full>.4 ? "#ffcf5c" : "#6d3e0a"); glow.addColorStop(1,full>.4 ? "#d98f1c" : "#3d2005");
      pen.fillStyle=glow; pen.beginPath();
      for (let k=0;k<6;k++) pen.lineTo(x+step*.52*Math.sin(k*Math.PI/3),y+step*.52*Math.cos(k*Math.PI/3));
      pen.closePath(); pen.fill(); pen.strokeStyle="#f0b545"; pen.lineWidth=5; pen.stroke();
    }
  });
  cells.wrapS=cells.wrapT=THREE.RepeatWrapping;
  cells.repeat.setScalar(9);
  const wax=new THREE.MeshPhysicalMaterial({map:cells,bumpMap:cells,bumpScale:1.4,roughness:.3,color:0xffe0a8,emissive:0x3a1d02,clearcoat:.5});
  // The log has a split along its top on this side, and the combs hang in it.
  const split=put(object,loft([[-.62,.05,.02],[-.42,.17,.05],[0,.21,.06],[.38,.16,.05],[.58,.04,.02]].map(([x,wide,high]): Ring=>({at:[x!,0,0],wide:wide!,high:high!})),{around:18}),new THREE.MeshStandardMaterial({color:0x140c06,roughness:1}),0,.55,.2);
  split.rotation.x=.95;
  split.castShadow=false;
  const lip=put(object,loft(Array.from({length:25},(_,i): Ring=>{
    const t=i/24*2*Math.PI, r=1+.09*Math.sin(5*t);
    return {at:[.63*Math.cos(t)*r,.2*Math.sin(t)*r,.03],wide:.035+.014*speck(i%24,2),high:.03};
  }),{around:8,open:true,up:[0,0,1]}),standardSurface(forest.maps.bark,{color:0xd8b48a,bumpScale:.2}),0,.55,.2);
  lip.rotation.x=.95-Math.PI/2;
  const combs=Array.from({length:6},(_,i)=>{
    const deep=.1+.07*Math.sin((i+.7)/6.4*Math.PI), comb=put(object,loft([[0,.02,.013],[.012,deep*.72,.017],[.05,deep,.019],[.1,deep*.9,.018],[.145,deep*.55,.014],[.16,.02,.006]].map(([y,wide,high]): Ring=>({at:[0,-y!*(1+deep*3),0],wide:wide!,high:high!})),{up:[1,0,0],around:22}),wax,-.41+.165*i,.655,.27);
    comb.rotation.y=.16*(speck(i,4)-.5);
    comb.rotation.x=-.5;
    return comb;
  });
  const gold=new THREE.MeshPhysicalMaterial({color:0xf3a51c,roughness:.08,transmission:0,clearcoat:1,emissive:0x6b3200,transparent:true,opacity:.88});
  const drip=put(object,loft([[0,.004],[.05,.0055],[.1,.007],[.128,.013],[.142,.009],[.148,.001]].map(([y,wide]): Ring=>({at:[0,-y!,0],wide:wide!,high:wide!})),{up:[1,0,0],around:12}),gold,0,.44,.35);
  // Bees: a striped body, and two wings that are only a blur.
  const body=loft([[-.0105,.001],[-.008,.0034],[-.003,.0045],[.002,.0036],[.004,.0025],[.007,.0036],[.0095,.0024],[.0115,.0005]].map(([z,wide]): Ring=>({at:[0,0,z!],wide:wide!,high:wide!})),{around:9});
  const shades=new Float32Array(3*body.attributes.position!.count), spots=body.attributes.position!;
  for (let i=0;i<spots.count;i++) { const z=spots.getZ(i), dark=z>.004 ? .35 : Math.sin(z*1500)>.1 ? .08 : 1; shades.set([.95*dark,.6*dark,.12*dark],3*i); }
  body.setAttribute("color",new THREE.BufferAttribute(shades,3));
  const count=34, bees=new THREE.InstancedMesh(body,new THREE.MeshStandardMaterial({vertexColors:true,roughness:.7}),count);
  const pair=mergeGeometries([-1,1].map(s=>new THREE.CircleGeometry(.0065,8).scale(1,.55,1).rotateX(-Math.PI/2).translate(s*.0075,.004,.001)));
  const wings=new THREE.InstancedMesh(pair,new THREE.MeshBasicMaterial({color:0xe9f1f5,transparent:true,opacity:.4,side:THREE.DoubleSide,depthWrite:false}),count);
  bees.frustumCulled=wings.frustumCulled=false;
  object.add(bees,wings);
  const place=new THREE.Object3D(), next=new THREE.Vector3();
  const fly=(i: number,t: number,calm: number,out: THREE.Vector3)=>{
    const a=speck(i,1)*7, pace=.6+.7*speck(i,2);
    if (i%3===0) return out.set(-.42+.84*speck(i,5)+.05*Math.sin(t*.3*pace+a),.56+.05*Math.sin(t*.4*pace+a*2),.33+.02*Math.sin(a));
    const wide=(.35+.75*speck(i,3))*calm;
    return out.set(wide*Math.sin(t*pace+a),.75+.3*speck(i,4)+.16*Math.sin(t*1.7*pace+a),.35+wide*.7*Math.cos(t*pace*.83+a));
  };
  let next1=0;
  return {object,move(now) {
    const scene=playing(now,"honey"), out=scene ? scene.through("comb",1.4) : 0, back=scene ? rise(.3,1,1-scene.ending(1.6)) : 0;
    const taken=combs[3]!, up=out*(1-back);
    taken.position.set(.085+.05*up,.655+.24*up,.27+.38*up);
    taken.rotation.set(-.5+.25*up,.3*up,.35*up);
    drip.position.set(taken.position.x,taken.position.y-.215,taken.position.z+.05*(1-up));
    const run=now.still ? .6 : .35+.65*((now.time*.23)%1);
    drip.scale.set(1,run*(1+up),1);
    // They watch you. They stay calm if you do.
    const calm=now.you.stance==="crouch" ? .55 : 1;
    for (let i=0;i<count;i++) {
      fly(i,now.time,calm,place.position); fly(i,now.time+.05,calm,next);
      place.rotation.set(0,now.still ? i : Math.atan2(next.x-place.position.x,next.z-place.position.z),0);
      place.scale.setScalar(1.9);
      place.updateMatrix();
      bees.setMatrixAt(i,place.matrix);
      if (!now.still && i%3) place.scale.x*=.55+.6*Math.abs(Math.sin(now.time*70+i));
      place.updateMatrix();
      wings.setMatrixAt(i,place.matrix);
    }
    bees.instanceMatrix.needsUpdate=wings.instanceMatrix.needsUpdate=true;
    if (now.away<6 && (next1-=now.dt)<0) {
      next1=.42;
      sound.tone(212+14*speck(Math.floor(now.time*9),1),.5,.016*(1-now.away/6),"sawtooth",205);
    }
  }};
};

/** A heap of flat stones by the south of the river. One of them has a hole. */
export const shingle: Build=(at,{forest,ground})=>{
  const object=new THREE.Group(), count=210, pebble=new THREE.SphereGeometry(1,14,9);
  const spots=pebble.attributes.position!;
  for (let i=0;i<spots.count;i++) { const x=spots.getX(i), z=spots.getZ(i), n=1+.09*Math.sin(3*x+z*2)+.05*Math.cos(4*z); spots.setXYZ(i,x*n,spots.getY(i)*.42,z*n*.8); }
  pebble.computeVertexNormals();
  const look=standardSurface(forest.maps.rock,{color:0xffffff,bumpScale:.05,roughness:.62});
  const heap=new THREE.InstancedMesh(pebble,look,count), place=new THREE.Object3D(), shade=new THREE.Color();
  const lay=(i: number,open: number)=>{
    const turn=i*2.39996, out=Math.sqrt((i+.5)/count), x=out*.72*Math.sin(turn), z=out*.55*Math.cos(turn), size=.036+.035*speck(i,1);
    // The ones in the middle roll away to both sides.
    const mid=Math.max(0,1-out/.45), push=open*mid*.32*(x<0 ? -1 : 1);
    place.position.set(x+push,ground(at.x+x,at.z+z)-at.y+.012+.115*Math.max(0,1-out*1.05)*(1-open*mid*.75)+.012*speck(i,4),z);
    place.rotation.set((speck(i,2)-.5)*.7,turn+push*4,(speck(i,3)-.5)*.7+push*5);
    place.scale.setScalar(size);
    place.updateMatrix();
    heap.setMatrixAt(i,place.matrix);
  };
  for (let i=0;i<count;i++) { lay(i,0); heap.setColorAt(i,shade.setHSL(.07+.06*speck(i,5),.05+.14*speck(i,6),.5+.32*speck(i,7))); }
  heap.castShadow=heap.receiveShadow=true;
  object.add(heap);
  rest(object,1.9,1.5,.008);
  // Worn right through, and smooth all the way round.
  const ring=put(object,loft(Array.from({length:33},(_,i): Ring=>{
    const t=i/32*2*Math.PI, fat=.021+.006*Math.sin(t*2+1)+.004*Math.sin(t*3);
    return {at:[.044*Math.cos(t)*(1+.1*Math.sin(t*2)),.036*Math.sin(t),0],wide:fat*.62,high:fat};
  }),{open:true,around:14,up:[0,0,1]}),standardSurface(forest.maps.rock,{color:0xe3d8c4,bumpScale:.03,roughness:.45}));
  let was=-1;
  return {object,move(now) {
    const scene=playing(now,"holed-stone"), open=scene ? scene.through("lift",1.7)*scene.ending(1.4) : 0;
    if (open!==was) {
      was=open;
      for (let i=0;i<count*.3;i++) lay(i,open);
      heap.instanceMatrix.needsUpdate=true;
    }
    const up=scene ? rise(1,2.2,scene.since("lift"))*scene.ending(1.2) : 0;
    ring.visible=scene!==null;
    ring.position.set(0,.05+.34*up,.02);
    // It turns until the light comes through it.
    ring.rotation.y=now.still ? .4 : 2.6*up+Math.sin(now.time*.9)*.35;
    if (up>.6) now.lamp(at.x,at.y+.55,at.z+.35,0xffe3b0,1.1*up);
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
