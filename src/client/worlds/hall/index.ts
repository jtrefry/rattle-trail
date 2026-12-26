// Copyright 2026 James Trefry
// SPDX-License-Identifier: MIT

// How the hallway looks: white, straight, and full of small lights.
// `server/src/game/worlds/hall.rt` says what is in it.
//
// Only the hundred meters around the player are ever drawn. The room moves
// along with them, one bay at a time, and looks the same after each step.
import * as THREE from "three";
import { LOAD } from "../../burden.ts";
import { nearest } from "../../events/stage.ts";
import { rise, speck } from "../painter.ts";
import type { Now, Painter, Stage } from "../painter.ts";
import { limb, lump, matte, put, swarm, weld } from "../props.ts";
import { ASKS, drawScreen, drawSlot, HIGH, KINDS, oddRacks, paper, rackLights, rackLook, rackShape, shelfSnake, SLOT_HIGH, stickNotes, takes, TANGLED } from "./racks.ts";
import { playing } from "../scene.ts";
import { picture } from "../ink.ts";
import { lookPast } from "../still.ts";
import { makeLaps, roundOf, STANDS, WARMER } from "./laps.ts";
import { hearRobot, LINES, robot } from "./robot.ts";
import { rackServer, SIZE } from "./server.ts";
import { ready, waking, watching } from "./waking.ts";
import { reached, swept, WAVE, WIDE } from "./wave.ts";
import { ACROSS, beat, windowRack } from "./window.ts";

/** Racks stand this far from the middle, and the ceiling this high. */
const WALL=3.6, CEILING=3.3;
/** Six racks make a bay, and the pictures on the floor and ceiling fit one exactly. */
const BAY=6*WIDE;
/** How many racks each way are drawn. The haze hides the rest. */
const REACH=138;
const HAZE: [number, number]=[14,104];
const WHITE=0xe6ecee;

/** What the haze looks like when this much of the light is on. */
const haze=(lit: number)=>new THREE.Color(WHITE).multiplyScalar(.12+.88*lit);

export const hall: Painter={
  height:()=>0,
  trail:0xc9cfd1,
  room:{wide:WALL-.3,high:CEILING-.3},
  light:now=>{
    const lit=lamps(now), gray=haze(lit);
    return {
      sun:0xffffff,strength:1.5*lit,from:[5,30,4],
      sky:gray,horizon:gray,fill:.35+1.75*lit,bounce:0xb9c2c6,
      haze:HAZE,
    };
  },
  music:"mine",
  camp,
  creatures:{robot},
  // Three racks at a time are close enough, because they all have one name.
  around:({x})=>[-WALL,WALL].flatMap(z=>[-5,-4,-3,-2,-1,0,1,2,3,4,5].map(i=>["racks",(Math.round(x/3/WIDE)+i)*3*WIDE,z,HIGH,3*WIDE] as const).filter(([,at])=>!STANDS.some(one=>one[2]===z && Math.abs(one[1]-at)<2.4))),
  sights:STANDS,
  models:{
    ...oddRacks,
    // Drawn as a creature, because it moves. This is only where not to walk.
    robot:()=>new THREE.Group(),
    // Drawn by `build`, because the floor shows it too.
    window:()=>new THREE.Group(),
    trolley() {
      const one=new THREE.Group(), steel=matte(0xaab3b8,{roughness:.4,metalness:.3});
      for (const y of [.22,.62]) put(one,new THREE.BoxGeometry(.6,.03,.5),steel,0,y,0);
      for (const x of [-.29,.29]) for (const z of [-.23,.23]) {
        put(one,new THREE.CylinderGeometry(.013,.013,.95,8),steel,x,.52,z);
        put(one,new THREE.SphereGeometry(.045,10,8),matte(0x1c2226,{roughness:.4,metalness:.3}),x,.045,z);
      }
      // A few more to go.
      const server=rackServer();
      server.say("off",0);
      for (let i=0;i<4;i++) {
        const next=server.object.clone();
        next.position.set(.012*(i%3)-.01,.28+(i>1 ? .4 : 0)+.09*(i%2),.01*(i%2));
        next.rotation.y=Math.PI/2+.03*(i%2 ? 1 : -1);
        one.add(next);
      }
      const whole=weld(one);
      whole.userData.fixed=true;
      return whole;
    },
    box() {
      const one=new THREE.Group(), card=matte(0xb98d5c);
      // Open, and as empty as somebody could get it: there is always a little sand.
      const inside=matte(0x8f6a42);
      for (const side of [-1,1]) { put(one,new THREE.BoxGeometry(.8,.5,.012),card,0,.25,side*.294); put(one,new THREE.BoxGeometry(.012,.5,.6),card,side*.394,.25,0); }
      put(one,new THREE.BoxGeometry(.78,.012,.58),inside,0,.01,0);
      put(one,lump(.2,5,.3,2).scale(1.1,.11,.7),matte(0xd9a566),.09,.02,.06);
      // The flaps are out of the way of the label, and one has come off.
      put(one,new THREE.BoxGeometry(.28,.012,.58),card,.515,.45,0).rotation.z=-.5;
      put(one,new THREE.BoxGeometry(.28,.012,.56),card,-.72,.008,-.1).rotation.y=.3;
      put(one,new THREE.BoxGeometry(.78,.012,.28),card,0,.59,.39).rotation.x=-.75;
      put(one,new THREE.BoxGeometry(.78,.28,.01),inside,0,.35,-.281);
      const label=picture(640,400,pen=>{
        pen.fillStyle="#f6f4ee"; pen.fillRect(0,0,640,400);
        pen.fillStyle="#26221c"; pen.textBaseline="top";
        pen.font="700 44px system-ui,sans-serif"; pen.fillText("FROM: NEW JERSEY",28,26);
        pen.fillRect(28,88,584,5);
        pen.font="600 42px system-ui,sans-serif"; pen.fillText("CONTENTS: ONE DESERT",28,112);
        for (let i=0;i<44;i++) pen.fillRect(28+8*i,190,2+4*speck(i,6),92);
        pen.fillText("THIS WAY UP",28,316);
        // Corrected by hand.
        pen.strokeStyle="#26221c"; pen.lineWidth=12;
        pen.beginPath(); pen.moveTo(520,200); pen.lineTo(520,356); pen.moveTo(480,316); pen.lineTo(520,360); pen.lineTo(560,316); pen.stroke();
        pen.strokeStyle="#c23b2e"; pen.lineWidth=9;
        pen.beginPath(); pen.moveTo(592,350); pen.lineTo(592,196); pen.moveTo(566,224); pen.lineTo(592,192); pen.lineTo(618,224); pen.stroke();
      });
      // It faces the hall.
      put(one,new THREE.PlaneGeometry(.6,.375),new THREE.MeshStandardMaterial({map:label,roughness:.8}),0,.26,-.302).rotation.y=Math.PI;
      one.userData.fixed=true;
      return one;
    },
    "clean-square"() {
      const one=new THREE.Group();
      const clean=put(one,new THREE.PlaneGeometry(.7,.6),matte(0xffffff,{roughness:.2}),0,.024,0);
      clean.rotation.x=-Math.PI/2;
      clean.castShadow=false;
      one.userData.fixed=true;
      return one;
    },
  },
  build,
};

/** How bright the lamps overhead are: out at the click of the last server, and on again as the light runs by. */
function lamps(now: Now) {
  const scene=playing(now,"slot");
  if (!scene) return 1;
  const near=Math.abs(now.focus.x-scene.x);
  return 1-.86*rise(0,.35,scene.age)*(1-rise(near+.6,near+7,reached(scene.since("lights"))));
}

/** Every camp has a fire. This one is behind the racks, in a box, and nobody mentions it. */
function camp() {
  const object=new THREE.Group();
  put(object,new THREE.BoxGeometry(1,2,.8),matte(0x59636a),1.6,1,-3.4).castShadow=false;
  return object;
}

/** A long flat strip that comes along with the player. */
function strip(parent: THREE.Object3D,wide: number,material: THREE.Material,x: number,y: number,z: number,tilt: number) {
  const long=2*REACH*WIDE, shape=new THREE.PlaneGeometry(long,wide), uv=shape.attributes.uv!;
  for (let i=0;i<uv.count;i++) uv.setX(i,uv.getX(i)*long/BAY);
  const mesh=put(parent,shape,material,x,y,z);
  mesh.rotation.x=tilt;
  mesh.castShadow=false;
  mesh.frustumCulled=false;
  return mesh;
}

function build(stage: Stage) {
  const {realm,group,sound,phone}=stage;
  const room=new THREE.Group();
  group.add(room);
  const tiles=picture(768,1152,pen=>{
    // Six tiles along and nine across, each a little different.
    for (let i=0;i<6;i++) for (let j=0;j<9;j++) {
      const shade=214+Math.round(10*speck(i,j));
      pen.fillStyle=`rgb(${shade-4},${shade},${shade+1})`; pen.fillRect(i*128,j*128,128,128);
      pen.fillStyle="#9aa4a8"; pen.fillRect(i*128,j*128,128,2); pen.fillRect(i*128,j*128,2,128);
      // Cool air comes up through some of them.
      if ((i*2+j)%9===4) for (let u=0;u<10;u++) for (let v=0;v<10;v++) { pen.fillStyle="#77838a"; pen.beginPath(); pen.arc(i*128+14+11*u,j*128+14+11*v,3,0,7); pen.fill(); }
    }
  });
  const over=picture(768,1152,pen=>{
    pen.fillStyle="#cdd5d8"; pen.fillRect(0,0,768,1152);
    pen.fillStyle="#b3bdc1";
    for (let i=0;i<6;i++) pen.fillRect(i*128,0,2,1152);
    for (let j=0;j<9;j++) pen.fillRect(0,j*128,768,2);
    // Two lights in each bay.
    for (const i of [1,4]) { pen.fillStyle="#ffffff"; pen.fillRect(i*128+10,3*128,108,3*128); }
  });
  for (const map of [tiles,over]) map.wrapS=THREE.RepeatWrapping;
  strip(room,2*WALL,swept(new THREE.MeshBasicMaterial({map:over,toneMapped:false})),0,CEILING,0,Math.PI/2);
  // What runs along the whole hall is drawn all at once.
  const long=2*REACH*WIDE, pipes=new THREE.Group(), run=(shape: THREE.BufferGeometry,color: number,y: number,z: number)=>{ put(pipes,shape,matte(color,{roughness:.45}),0,y,z).castShadow=false; };
  // Everything goes over into this. It is drawn first, and is larger than the hall.
  const beyond=new THREE.MeshBasicMaterial({toneMapped:false,fog:false});
  for (const side of [-1,1]) {
    const light=put(room,new THREE.PlaneGeometry(8*WALL,8*CEILING).rotateY(-side*Math.PI/2),beyond,side*REACH*WIDE,CEILING/2,0);
    light.renderOrder=-12;
    light.castShadow=false;
    // Where the drawing stops there is only haze, and more hall behind it.
    const end=put(room,new THREE.PlaneGeometry(2*WALL,CEILING),swept(new THREE.MeshBasicMaterial({color:WHITE,toneMapped:false})),side*(REACH*WIDE-1),CEILING/2,0);
    end.rotation.y=-side*Math.PI/2;
    end.castShadow=false;
    const wall=strip(room,CEILING-HIGH,swept(matte(0xf0f3f3,{roughness:.5})),0,(HIGH+CEILING)/2,side*WALL,0);
    if (side>0) wall.rotation.y=Math.PI;
    // The fiber runs along the top, in yellow, as it always does.
    run(new THREE.BoxGeometry(long,.1,.16),0xe3b23a,HIGH+.14,side*(WALL-.2));
    // Cold water goes one way, and comes back warm the other way.
    for (const [away,color] of [[.52,0x4f86a8],[.72,0xb0604a]] as const) run(new THREE.CylinderGeometry(.055,.055,long,10,1,true).rotateZ(Math.PI/2),color,CEILING-.16,side*(WALL-away));
    for (const away of [1.06,1.34]) run(new THREE.BoxGeometry(long,.05,.02),0xaab3b8,CEILING-.3,side*(WALL-away));
  }
  for (const node of [...weld(pipes).children]) {
    (node as THREE.Mesh).material=swept((node as THREE.Mesh).material as THREE.Material);
    node.frustumCulled=false;
    room.add(node);
  }
  // Only as far as the haze lets anybody see them. What repeats in each bay: hangers, the rungs of the cable trays, and the cables on them.
  const steel=matte(0xaab3b8,{roughness:.4,metalness:.3}), fittings=new THREE.Group(), small=new THREE.Group(), bays=phone ? 16 : 28;
  for (const side of [-1,1]) {
    for (let i=0;i<8;i++) put(fittings,new THREE.BoxGeometry(.03,.02,.28),steel,-BAY/2+.6*i,CEILING-.31,side*(WALL-1.2));
    for (const x of [-1.2,1.2]) {
      put(fittings,new THREE.BoxGeometry(.03,.03,1),steel,x,CEILING-.34,side*(WALL-.95));
      for (const away of [.44,1.42]) put(fittings,new THREE.CylinderGeometry(.008,.008,.36,3,1,true),steel,x,CEILING-.17,side*(WALL-away));
    }
    for (let k=0;k<5;k++) {
      // A cable lies in the tray as it was thrown there, and ends each bay where the next one begins.
      const lies=(x: number)=>[x,CEILING-.275+.012*(k%2),side*(WALL-1.1-.05*k-.018*Math.sin(2*Math.PI*x/BAY+k))] as [number, number, number];
      put(fittings,limb([-.5,-.25,0,.25,.5].map(x=>lies(x*BAY)),.014,.014,3,5),matte([0x3d7fb5,0x4c9a6a,0xd8a531,0x2b3338,0xc9d0d3][k]!));
    }
    // One of them goes down into a rack.
    put(fittings,limb([[.9*side,CEILING-.27,side*(WALL-1.12)],[1.2*side,CEILING-.3,side*(WALL-.8)],[1.22*side,HIGH+.16,side*(WALL-.36)],[1.2*side,HIGH-.02,side*(WALL-.04)]],.02,.02,4,7),matte(0x3d7fb5)).castShadow=false;
  }
  for (const node of weld(fittings).children) {
    const {geometry,material}=node as THREE.Mesh, all=swarm(small,geometry,swept(material as THREE.Material),bays);
    for (let i=0;i<bays;i++) all.place(i,(i-bays/2)*BAY,0,0);
  }
  // The floor is polished every night, by something. Below it is everything once more, upside down.
  const under=new THREE.Group();
  under.scale.y=-1;
  group.add(under);
  const image=room.clone();
  under.add(image);
  // On a phone, the floor leaves out what is too small to miss.
  room.add(small);
  if (!phone) image.add(small.clone());
  const polished=new THREE.MeshStandardMaterial({map:tiles,roughness:.32,transparent:true});
  polished.onBeforeCompile=shader=>{
    // The flatter somebody looks at it, the more it shows.
    shader.fragmentShader=shader.fragmentShader.replace("#include <opaque_fragment>","diffuseColor.a=mix(.46,.93,pow(abs(dot(normalize(vViewPosition),normal)),.42));\n#include <opaque_fragment>");
  };
  strip(room,2*WALL,swept(polished),0,.02,0,-Math.PI/2);

  const most=4*REACH+4, lights=rackLights(), seeds=new THREE.InstancedBufferAttribute(new Float32Array(most),1);
  lights.shape.setAttribute("seed",seeds);
  // Every light has two triangles. On a phone, half of the lights are enough for the floor.
  const mirrored=lights.shape.clone();
  mirrored.setAttribute("seed",seeds);
  if (phone) mirrored.setDrawRange(0,6*Math.floor(mirrored.index!.count/12));
  const many=(shape: THREE.BufferGeometry,look: THREE.Material)=>{
    const mesh=new THREE.InstancedMesh(shape,look,most);
    // The floor shows a few more: plain ones, below those that are not.
    const twin=new THREE.InstancedMesh(shape===lights.shape ? mirrored : shape,look,most);
    twin.instanceMatrix=mesh.instanceMatrix;
    mesh.frustumCulled=twin.frustumCulled=false;
    group.add(mesh);
    under.add(twin);
    return {mesh,twin};
  };
  const racks=Array.from({length:KINDS},(_,kind)=>many(rackShape(kind),rackLook())), sparks=many(lights.shape,lights.look);

  // Where a rack that is not like the others stands, there is no plain one.
  const middle=realm.camp.x, around=Math.round((realm.loops ?? 0)/WIDE);
  const round=(i: number)=>((i%around)+around)%around;
  const odd=new Map<string, string>();
  const find=(kind: string)=>realm.things.find(one=>one.kind===kind)!.at[0]!;
  for (const kind of [...Object.keys(oddRacks),"window"]) {
    const [x,z]=find(kind), many=kind==="window" ? ACROSS : takes(kind), first=Math.round((x-middle)/WIDE)-(many-1)/2;
    for (let i=0;i<many;i++) odd.set(round(first+i)+(z<0 ? "north" : "south"),kind);
  }
  const [glassX,glassZ]=find("window");
  for (const parent of [group,under]) {
    const glass=windowRack(glassX,HAZE,WHITE);
    glass.position.set(glassX,0,glassZ);
    parent.add(glass);
  }

  const place=new THREE.Matrix4(), north=new THREE.Matrix4(), south=new THREE.Matrix4().makeRotationY(Math.PI);
  /** Stand every rack near the bay `at`. What each is depends on where it is in the round, so both ends of the hall agree. */
  function stock(at: number) {
    const counts=racks.map(()=>0);
    let n=0;
    for (const plain of [true,false]) {
      for (let i=6*at-REACH;i<=6*at+REACH;i++) for (const side of ["north","south"]) {
        const own=round(i), other=odd.get(own+side);
        if (plain===Boolean(other) || other==="window") continue;
        const seed=speck(own,side==="north" ? 1 : 2), kind=seed<.05 ? TANGLED : Math.floor(speck(own,side==="north" ? 3 : 4)*TANGLED);
        place.copy(side==="north" ? north : south).setPosition(middle+i*WIDE,0,side==="north" ? -WALL : WALL);
        racks[kind]!.mesh.setMatrixAt(counts[kind]!++,place);
        sparks.mesh.setMatrixAt(n,place);
        seeds.setX(n++,seed);
      }
      racks.forEach(({mesh,twin},kind)=>{ (plain ? mesh : twin).count=counts[kind]!; });
      (plain ? sparks.mesh : sparks.twin).count=n;
    }
    for (const {mesh} of [...racks,sparks]) mesh.instanceMatrix.needsUpdate=true;
    seeds.needsUpdate=true;
  }

  const snake=shelfSnake(), [snakeX,snakeZ]=find("snake-rack"), bed=new THREE.Group();
  bed.add(snake.object);
  group.add(bed);
  const away=new THREE.Group();
  paper(away,"back soon",{y:1.42,wide:.3,high:.2,size:74,color:"#efe6cf",lean:.05});
  away.position.set(snakeX,0,snakeZ);
  group.add(away);
  const [boxX,boxZ]=find("box"), laps=makeLaps(stage,WALL);
  /** Somebody who has seen it asleep will not find it there the next time. It moves, as anybody does who knows a warmer place. */
  function settle(known: readonly string[]) {
    const round=known.includes("asleep") && !known.includes("hold-this") ? roundOf(known) : 0;
    // The second time it is far down the hall, and the third time the desert has come to it.
    away.visible=round>0;
    bed.rotation.y=round===2 ? -Math.PI/2 : 0;
    if (round===1) bed.position.set(nearest(middle+WARMER,bedNear),0,-WALL);
    else if (round===2) bed.position.set(boxX+.2,-.6,boxZ);
    else bed.position.set(snakeX,0,snakeZ);
    return round;
  }

  hearRobot(sound);
  // The last one, in the only place there was for it.
  const last=rackServer(), [slotX,slotZ]=find("slot-rack"), into={at:new THREE.Vector3(),turn:new THREE.Quaternion().setFromAxisAngle(new THREE.Vector3(0,1,0),Math.PI),share:0};
  last.object.quaternion.copy(into.turn);
  group.add(last.object);
  const inside=(share: number,at: THREE.Vector3)=>at.set(slotX,SLOT_HIGH,slotZ-SIZE.long+.012+.42*(1-share));

  const look=lookPast(stage,{rack:"trail-rack",maker:"trail-rack",measure:"measure-rack"});
  const heard=waking(sound), seen=watching(stage,{x:slotX,z:slotZ},{x:snakeX,z:snakeZ});
  // Whoever stands there while it speaks to them turns to it, once for each line.
  const robotAt=realm.things.find(one=>one.kind==="robot")!.at[0]!, stood=new THREE.Vector3();
  let turnedFor="", stands=0;
  function turnToRobot({there,you,dt}: Now) {
    stands=Math.hypot(you.x-stood.x,you.z-stood.z)<.02 ? stands+dt : 0;
    stood.set(you.x,0,you.z);
    const line=there.scenes.find(one=>one.mine && LINES.includes(one.id));
    if (!line) { turnedFor=""; return; }
    if (turnedFor===line.id || stands<.25 || line.age>5) return;
    turnedFor=line.id;
    stage.glance(Math.atan2(you.x-robotAt[0],you.z-robotAt[1]),-.06,.42);
  }

  let bay=NaN, bedNear=0, seconds=0, hummed=0, pushed=0;
  return (now: Now)=>{
    beyond.color.copy(haze(lamps(now)));
    const {focus,dt,there,time}=now;
    const next=Math.round((focus.x-middle)/BAY);
    if (next!==bay) {
      bay=next;
      room.position.x=image.position.x=middle+bay*BAY;
      stock(bay);
    }
    seconds+=dt;
    lights.look.uniforms.time!.value=beat.value=time;
    drawScreen(now,seconds);

    stickNotes(there.known);
    turnToRobot(now);
    look(now);
    // While you push, it is still in your hands. It is the rack's from the click on.
    const ending=playing(now,"slot"), done=now.you.chance?.id==="slot" ? now.you.chance.done ?? 0 : 0;
    bedNear=focus.x;
    const moved=settle(there.known);
    laps(now,moved===1);
    snake.tick(now,sound,Math.hypot(focus.x-bed.position.x,focus.z-bed.position.z),ending ? ending.through("eye",.6)*ending.ending(1.5) : 0,there.known.includes("slot"));
    // The server tells of it a few times a second, and nobody pushes in jumps.
    pushed=done>0 ? Math.max(Math.min(pushed,done),pushed+(done-pushed)*(1-Math.exp(-dt*9))) : 0;
    into.share=rise(0,.3,pushed);
    inside(.9*rise(.25,1,pushed),into.at);
    LOAD.into=pushed>0 ? into : null;
    last.object.visible=ending!==null || there.known.includes("slot");
    inside(ending ? (ending.mine ? .9 : 0)+(ending.mine ? .1 : 1)*rise(0,ending.mine ? .09 : .5,ending.age) : 1,last.object.position);
    last.say(ending && ending.since("lights")<0 ? "off" : "on",time);
    ASKS.color.setHex(ending || there.known.includes("slot") ? 0x59f08f : 0xffb04a).multiplyScalar(ending || now.still || time*1.3%1<.55 ? 1 : .15);
    // One light comes on, and then all of them, and then a name.
    const runs=ending ? ending.since("lights") : -1;
    WAVE.value.set(slotX,reached(runs),ending ? Math.max(rise(0,.25,ending.age)*ending.ending(3),0) : 0,0);
    drawSlot(ending ? ending.since("name")>0 ? ending.by : "" : there.signed ?? "");
    // Whoever has it in their arms will need its sounds before long.
    if (now.you.load) ready();
    // Whoever does it looks at what they do, then at who speaks to them, and then at what woke up.
    const doer=ending && !ending.mine ? now.view.hikers.find(({name})=>name===ending.by) : ending || pushed>0 ? now.you : null;
    if (doer) stage.cast.push({id:doer.id,faces:ending && ending.since("eye")>.4 ? {x:snakeX,z:snakeZ} : ending && ending.since("nod")>-.3 ? {x:slotX-1.2,z:slotZ+1.4} : {x:slotX,z:slotZ}});
    heard(now,ending,pushed);
    seen(now,ending,pushed);

    // Four low notes that take turns, each before the last has gone: one even hum.
    if (seconds-hummed>.6 && !(ending && ending.since("name")<0)) {
      hummed=seconds;
      sound.tone([87.3,130.8,87.9,174.6][Math.floor(seconds/.6)%4]!,5,.007,"sine");
    }
  };
}
