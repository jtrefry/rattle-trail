// Copyright 2026 James Trefry
// SPDX-License-Identifier: MIT

// Wild bees in the hollow log near Echo cave. The log is one of the forest's
// own: here it only gets a hole that somebody can reach into, and a room.
import * as THREE from "three";
import { mergeGeometries } from "three/addons/utils/BufferGeometryUtils.js";
import { standardSurface } from "../../maps.ts";
import { picture } from "../ink.ts";
import { loft } from "../loft.ts";
import type { Ring } from "../loft.ts";
import { rise, speck } from "../painter.ts";
import { put } from "../props.ts";
import { playing } from "../scene.ts";
import type { Build } from "./setting.ts";

/** Half of the hole along the log, and around it as an angle. It opens to the south, above the middle. */
const LONG=.46, ROUND=.5, LEAN=.92;
/** From the middle of the log to its bark, and to the room inside. */
const BARK=.375, ROOM=.318;

/** Cells of wax. Some are full, and some are capped. */
function waxLook() {
  const side=512, step=side/10;
  const cells=picture(side,side,pen=>{
    pen.fillStyle="#7c4a10"; pen.fillRect(0,0,side,side);
    for (let j=-1;j<=12;j++) for (let i=-1;i<=11;i++) {
      const x=(i+(j%2 ? .5 : 0))*step, y=j*step*.87, much=speck((i+10)%10+3*((j+12)%12),7), full=much>.3;
      const glow=pen.createRadialGradient(x-4,y-7,1,x,y,step*.55);
      glow.addColorStop(0,much>.78 ? "#f3cf8a" : full ? "#ffc247" : "#5b3008");
      glow.addColorStop(1,much>.78 ? "#d9a65a" : full ? "#c9760f" : "#2d1703");
      pen.fillStyle=glow; pen.strokeStyle="#e2a445"; pen.lineWidth=4.5;
      pen.beginPath();
      for (let k=0;k<6;k++) pen.lineTo(x+step*.53*Math.sin(k*Math.PI/3),y+step*.53*Math.cos(k*Math.PI/3));
      pen.closePath(); pen.fill(); pen.stroke();
    }
  });
  cells.wrapS=cells.wrapT=THREE.RepeatWrapping;
  return new THREE.MeshPhysicalMaterial({map:cells,bumpMap:cells,bumpScale:1.6,roughness:.34,color:0xffe6bd,emissive:0x5a2c03,emissiveMap:cells,emissiveIntensity:.22,clearcoat:.4,vertexColors:true,side:THREE.DoubleSide});
}

/** A sheet of comb that hangs from y = 0, `wide` to each side, with a round lower edge. */
function sheet(wide: number,deep: number,seed: number) {
  const shape=new THREE.SphereGeometry(1,26,18), at=shape.attributes.position!, uv=shape.attributes.uv!, shades: number[]=[];
  for (let i=0;i<at.count;i++) {
    const a=at.getX(i), b=at.getY(i), edge=1+.07*Math.sin(5*a+seed)+.05*Math.sin(9*b+seed*2);
    // Flat on both sides, thick in the middle, and cut off where it is held.
    const x=a*wide*edge, y=Math.min(0,(b-.62)*deep/1.62*edge), z=Math.sign(at.getZ(i))*Math.abs(at.getZ(i))**.55*(.017+.006*b)+.014*Math.sin(x*16+seed)*(.4-y*3);
    at.setXYZ(i,x,y,z);
    uv.setXY(i,x*4.6+seed*.31,y*4.6);
    // It is darkest where it is held, and where the next one hangs before it.
    const day=(.3+.7*THREE.MathUtils.smoothstep(-y,.015,.17))*(.62+.38*THREE.MathUtils.smoothstep(a,-1,.35));
    shades.push(day,day*day**.25,day*day**.5);
  }
  shape.setAttribute("color",new THREE.Float32BufferAttribute(shades,3));
  shape.computeVertexNormals();
  return shape;
}

/** Three parts, six legs' worth of fur, and stripes that say so. */
function beeShape() {
  const parts: [z: number,wide: number,color: number][]=[
    [-.0125,.0004,0x140c05],[-.0118,.0016,0x1b1007],[-.0104,.0028,0x1b1007],[-.0103,.0029,0xe09a2b],[-.0088,.0038,0xe8a636],[-.0087,.0038,0x22140a],[-.0072,.0043,0x22140a],
    [-.0071,.0043,0xe8a636],[-.0056,.0042,0xe8a636],[-.0055,.0042,0x22140a],[-.0042,.0034,0x22140a],[-.0034,.0016,0x22140a],[-.0028,.0016,0x7a4b1a],[-.0014,.0036,0x9a6426],
    [.0014,.0041,0xb87a2f],[.0036,.0031,0x8f5a22],[.0044,.0014,0x3a220f],[.0052,.0024,0x1f130a],[.0072,.0026,0x1c1109],[.0088,.0012,0x140c06],[.0091,.0002,0x140c06],
  ];
  const around=10, body=loft(parts.map(([z,wide]): Ring=>({at:[0,0,z],wide,high:wide*.92})),{around}), color=new THREE.Color(), shades: number[]=[], at=body.attributes.position!;
  for (let i=0;i<at.count;i++) {
    let near=0;
    parts.forEach(([z],k)=>{ if (Math.abs(z-at.getZ(i))<Math.abs(parts[near]![0]-at.getZ(i))) near=k; });
    color.set(parts[near]![2]);
    shades.push(color.r,color.g,color.b);
  }
  body.setAttribute("color",new THREE.Float32BufferAttribute(shades,3));
  return body;
}

export const hive: Build=(at,{sound,forest,ground})=>{
  const object=new THREE.Group(), log=forest.surface.children.find(one=>one.name==="log" && Math.hypot(one.position.x-at.x,one.position.z-at.z)<.2);
  // Everything here is measured from the middle of the log, which lies as the ground does.
  const hub=new THREE.Group();
  hub.position.y=.31;
  hub.rotation.z=Math.atan((ground(at.x+1.3,at.z)-ground(at.x-1.3,at.z))/2.6);
  object.add(hub);
  // Bark that is not there any more, on the log and on its dark inside.
  for (const mesh of [log,...log?.children ?? []] as THREE.Mesh<THREE.BufferGeometry, THREE.MeshStandardMaterial>[]) {
    if (!mesh?.isMesh || mesh.geometry.type==="RingGeometry") continue;
    const look=mesh.material=mesh.material.clone();
    look.onBeforeCompile=shader=>{
      shader.vertexShader="varying vec3 vLog;\n"+shader.vertexShader.replace("#include <begin_vertex>","#include <begin_vertex>\nvLog=position;");
      shader.fragmentShader="varying vec3 vLog;\n"+shader.fragmentShader.replace("#include <clipping_planes_fragment>",`#include <clipping_planes_fragment>
        {
          vec2 q=vec2(vLog.x/${LONG.toFixed(3)},(atan(vLog.z,vLog.y)-${LEAN.toFixed(3)})/${ROUND.toFixed(3)});
          if (length(q)<1.+.09*sin(atan(q.y,q.x)*5.)) discard;
        }`);
    };
    look.customProgramCacheKey=()=>"hive";
  }
  const spot=(x: number,angle: number,out: number)=>new THREE.Vector3(x,out*Math.cos(angle),out*Math.sin(angle));
  // The room: dark wood that has been rained on, lit only through the hole.
  const room=new THREE.CylinderGeometry(ROOM,ROOM,1.5,30,16,true).rotateZ(Math.PI/2), inside=room.attributes.position!, dim: number[]=[];
  for (let i=0;i<inside.count;i++) {
    const x=inside.getX(i), day=Math.exp(-((x/.42)**2))*(.34+.5*Math.max(0,-inside.getY(i)/ROOM));
    dim.push(day,day*.86,day*.7);
  }
  room.setAttribute("color",new THREE.Float32BufferAttribute(dim,3));
  put(hub,room,standardSurface(forest.maps.bark,{color:0xb98a5c,vertexColors:true,side:THREE.BackSide,bumpScale:.3,envMapIntensity:.25})).castShadow=false;
  // The edge of the hole has healed over, as a tree does it.
  const edge=Array.from({length:49},(_,i): Ring=>{
    const t=i/48*2*Math.PI, much=1+.09*Math.sin(5*t), one=spot(LONG*much*Math.cos(t),LEAN+ROUND*much*Math.sin(t),(BARK+ROOM)/2+.014);
    return {at:one.toArray(),wide:.031+.006*Math.sin(t*7+1),high:.062+.008*Math.sin(t*4)};
  });
  put(hub,loft(edge,{around:12,open:true,up:spot(0,LEAN,1).toArray()}),standardSurface(forest.maps.bark,{color:0xc99a6b,bumpScale:.2}));

  const wax=waxLook();
  const combs=Array.from({length:6},(_,i)=>{
    const x=-.35+.14*i, far=.5-.5*Math.cos((i+.5)/6*2*Math.PI);
    const one=put(hub,sheet(.1+.045*far,.2+.12*far,i*1.7),wax,x,.27,.015+.03*Math.sin(i*2.1));
    one.rotation.set(-.08+.1*speck(i,2),.62+.3*(speck(i,4)-.5),.05*(speck(i,5)-.5));
    return one;
  });
  // What comes away: a piece of the lower edge, and it is full.
  const piece=new THREE.Group(), broken=combs[3]!, gold=new THREE.MeshPhysicalMaterial({color:0xf5a81e,roughness:.06,clearcoat:1,emissive:0x7a3b00,transparent:true,opacity:.9});
  put(piece,sheet(.095,.15,2.4),wax,0,.07,0);
  const drip=put(piece,loft([[0,.005],[.04,.0045],[.08,.0055],[.105,.011],[.12,.012],[.131,.007],[.135,.001]].map(([y,wide]): Ring=>({at:[0,-y!,0],wide:wide!,high:wide!})),{up:[1,0,0],around:12}),gold,.01,-.07,0);
  hub.add(piece);

  const count=26, bees=new THREE.InstancedMesh(beeShape(),new THREE.MeshStandardMaterial({vertexColors:true,roughness:.8}),count);
  const pair=mergeGeometries([-1,1].flatMap(s=>[[.0058,.0072,.0006,.35],[.0042,.0055,-.0024,.8]].map(([size,x,z,turn])=>new THREE.CircleGeometry(size,9).scale(1.15,.5,1).rotateX(-Math.PI/2).rotateY(-s*turn!).translate(s*x!,.0036,z!))));
  const wings=new THREE.InstancedMesh(pair,new THREE.MeshBasicMaterial({color:0xe9f1f5,transparent:true,opacity:.42,side:THREE.DoubleSide,depthWrite:false}),count);
  bees.frustumCulled=wings.frustumCulled=false;
  hub.add(bees,wings);
  const place=new THREE.Object3D(), next=new THREE.Vector3(), start=broken.position.clone().add(new THREE.Vector3(0,-.24,.05)), held=new THREE.Vector3(.14,.46,.56);
  const fly=(i: number,t: number,calm: number,out: THREE.Vector3)=>{
    const a=speck(i,1)*7, pace=.6+.7*speck(i,2);
    // A third of them walk on the edge of the hole, where the traffic is.
    if (i%3===0) { const turn=a+t*.09*(i%2 ? 1 : -1)*pace; return out.copy(spot(LONG*.99*Math.cos(turn),LEAN+ROUND*Math.sin(turn),BARK+.022)); }
    const wide=(.3+.6*speck(i,3))*calm;
    return out.set(wide*Math.sin(t*pace+a),.48+.3*speck(i,4)+.13*Math.sin(t*1.7*pace+a),.36+wide*.6*Math.cos(t*pace*.83+a));
  };
  let hum=0;
  return {object,reach:26,move(now) {
    const scene=playing(now,"honey"), out=scene ? scene.through("comb",1.5) : 0, gone=scene ? rise(0,1,1-scene.ending(1.1)) : 0;
    // It lets go, it comes out slowly, and then it is in a pocket.
    piece.visible=scene!==null && gone<.99;
    piece.position.lerpVectors(start,held,out*out*(3-2*out));
    piece.position.y+=.1*Math.sin(Math.PI*out)-.42*gone;
    piece.position.z+=.3*gone;
    piece.rotation.set(-.2*out,.62+.5*out,.22*out);
    piece.scale.setScalar(.8*(1-.7*gone));
    const run=now.still ? .6 : .25+.75*((now.time*.31)%1);
    drip.scale.set(1,run,1);
    // They watch you. They stay calm if you do.
    const calm=now.you.stance==="crouch" ? .55 : 1;
    for (let i=0;i<count;i++) {
      fly(i,now.time,calm,place.position); fly(i,now.time+.05,calm,next);
      place.rotation.set(0,now.still ? i : Math.atan2(next.x-place.position.x,next.z-place.position.z),0);
      if (i%3===0) place.rotation.x=.5;
      place.scale.setScalar(1.35);
      place.updateMatrix();
      bees.setMatrixAt(i,place.matrix);
      if (!now.still && i%3) place.scale.x*=.55+.6*Math.abs(Math.sin(now.time*70+i));
      place.updateMatrix();
      wings.setMatrixAt(i,place.matrix);
    }
    bees.instanceMatrix.needsUpdate=wings.instanceMatrix.needsUpdate=true;
    if (now.away<6 && (hum-=now.dt)<0) {
      hum=.42;
      sound.tone(212+14*speck(Math.floor(now.time*9),1),.5,.016*(1-now.away/6),"sawtooth",205);
    }
  }};
};
