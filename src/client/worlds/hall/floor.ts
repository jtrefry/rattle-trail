// Copyright 2026 James Trefry
// SPDX-License-Identifier: MIT

// What stands on the floor of the hallway, and changes a little from one time
// round to the next. The robot tidies up, others have been here, and somebody
// has knitted.
import * as THREE from "three";
import { picture, write } from "../ink.ts";
import { rise, speck } from "../painter.ts";
import type { Sound } from "../painter.ts";
import { limb, matte, put, weld } from "../props.ts";
import type { Shown } from "./globes.ts";
import { panel, paper } from "./racks.ts";

const HAND="'Segoe Print','Comic Sans MS',cursive,sans-serif", PRINT="system-ui,sans-serif";
/** Something flat that lies on the floor. */
function flat(parent: THREE.Object3D,map: THREE.Texture,wide: number,deep: number,x=0,z=0) {
  const mesh=put(parent,new THREE.PlaneGeometry(wide,deep),new THREE.MeshBasicMaterial({map,transparent:true,depthWrite:false,toneMapped:false}),x,.024,z);
  mesh.rotation.x=-Math.PI/2;
  mesh.castShadow=mesh.receiveShadow=false;
  mesh.renderOrder=1;
  return mesh;
}
const still=(object: THREE.Object3D): Shown=>({object:weld(object)});

/** A yellow sign that stands like a tent. `how` is 0 for standing, 1 for lying on its side, and 2 for being right. */
export function wetFloor(how: 0 | 1 | 2): Shown {
  const object=new THREE.Group(), sign=new THREE.Group(), yellow=matte(0xf0c02c,{roughness:.45});
  const face=picture(384,640,pen=>{
    pen.fillStyle="#f0c02c"; pen.fillRect(0,0,384,640);
    pen.textAlign="center"; pen.fillStyle="#1c1a16"; pen.font=`800 58px ${PRINT}`; pen.fillText("CAUTION",192,96);
    pen.beginPath(); pen.moveTo(192,140); pen.lineTo(322,372); pen.lineTo(62,372); pen.closePath(); pen.lineWidth=14; pen.lineJoin="round"; pen.strokeStyle="#1c1a16"; pen.stroke();
    // A snake that has lost its footing, as far as it had any.
    pen.lineWidth=15; pen.lineCap="round"; pen.beginPath(); pen.moveTo(138,340); pen.bezierCurveTo(150,250,205,350,206,276); pen.bezierCurveTo(208,226,170,238,180,206); pen.stroke();
    for (let i=0;i<4;i++) { pen.beginPath(); pen.arc(232+13*i,330-7*i,7,0,7); pen.fill(); }
    pen.font=`800 62px ${PRINT}`; pen.fillText("WET",192,476); pen.fillText("FLOOR",192,546);
  });
  for (const side of [-1,1]) {
    const half=new THREE.Group();
    put(half,new THREE.BoxGeometry(.32,.62,.016),yellow,0,.31,0);
    panel(half,face,.3,.5,0,.33,.0095);
    // The second time it is folded, and lies on its back.
    half.rotation.set(how===1 ? -.03 : -.27,side>0 ? 0 : Math.PI,0,"YXZ");
    half.position.z=side*(how===1 ? .024 : .17);
    sign.add(half);
  }
  put(sign,new THREE.BoxGeometry(.1,.03,.05),yellow,0,.6,0);
  if (how===1) { sign.rotation.set(-Math.PI/2+.03,0,-.9); sign.position.set(.1,.04,.3); }
  object.add(sign);
  if (how===1) flat(object,picture(512,256,pen=>{
    // Somebody went a long way on one foot.
    pen.strokeStyle="#4b555b88"; pen.lineWidth=13; pen.lineCap="round"; pen.beginPath(); pen.moveTo(20,170); pen.bezierCurveTo(170,120,280,190,480,70); pen.stroke();
    pen.lineWidth=5; pen.beginPath(); pen.moveTo(60,196); pen.bezierCurveTo(200,150,300,210,430,120); pen.stroke();
  }),2.2,1.1,-1.3,.2);
  if (how===2) {
    flat(object,picture(512,320,pen=>{
      const pool=pen.createRadialGradient(256,160,30,256,160,240); pool.addColorStop(0,"#5f8ea8bb"); pool.addColorStop(.86,"#6f9db699"); pool.addColorStop(1,"#6f9db600");
      pen.fillStyle=pool; pen.beginPath(); for (let i=0;i<=40;i++) { const a=i/40*2*Math.PI, r=1+.16*Math.sin(3*a+1)+.07*Math.sin(7*a); pen.lineTo(256+200*r*Math.cos(a),160+112*r*Math.sin(a)); } pen.fill();
      pen.strokeStyle="#ffffffaa"; pen.lineWidth=5; pen.beginPath(); pen.ellipse(200,130,70,22,-.2,3.4,5.2); pen.stroke();
    }),2.3,1.45,.9,.3);
    const duck=new THREE.Group(), rubber=matte(0xf6cf35,{roughness:.35}), dark=matte(0x17130f,{roughness:.2});
    put(duck,new THREE.SphereGeometry(.085,24,16).scale(1.28,.8,1),rubber,0,.05,0); put(duck,new THREE.SphereGeometry(.052,20,14),rubber,.06,.142,0);
    put(duck,new THREE.ConeGeometry(.034,.07,10).rotateZ(1.05),rubber,-.115,.085,0); put(duck,new THREE.SphereGeometry(.022,14,8).scale(1.3,.42,1.1),matte(0xe5792b,{roughness:.4}),.117,.135,0);
    for (const s of [-1,1]) put(duck,new THREE.SphereGeometry(.0085,8,6),dark,.096,.158,s*.028);
    duck.position.set(.95,.02,.32);
    object.add(duck);
    return {object,tick({time}) { duck.rotation.set(.05*Math.sin(time*1.3),.5+.4*Math.sin(time*.17),.04*Math.sin(time*1.7)); }};
  }
  return still(object);
}

/** White, thick, and with something written on it. */
function mug(words: string,color=0xe5792b) {
  const one=new THREE.Group(), clay=matte(color,{roughness:.32}), wall=new THREE.LatheGeometry([[0,.004],[.036,.004],[.041,.012],[.043,.098],[.0405,.1],[.038,.094],[.036,.012],[0,.01]].map(([x,y])=>new THREE.Vector2(x,y)),28);
  put(one,wall,clay);
  put(one,new THREE.TorusGeometry(.027,.0065,10,20),clay,-.055,.052,0);
  const label=picture(256,160,pen=>{ pen.fillStyle="#f3f1ea"; pen.fillRect(0,0,256,160); pen.fillStyle="#a63d2c"; pen.textAlign="center"; pen.textBaseline="top"; pen.font=`800 34px ${PRINT}`; write(pen,words,128,18,230,40); });
  const shell=new THREE.CylinderGeometry(.0438,.0425,.066,24,1,true,-.85,1.7);
  put(one,shell,new THREE.MeshStandardMaterial({map:label,roughness:.35}),0,.052,0).castShadow=false;
  return one;
}
/** Coffee was here. 0 is just finished, 1 is washed, and 2 is company. */
export function mugs(how: 0 | 1 | 2): Shown {
  const object=new THREE.Group(), first=mug("WORLD'S MOST ADEQUATE ROBOT");
  if (how===1) { first.rotation.x=Math.PI; first.position.y=.128; const sheet=new THREE.Group(); paper(sheet,"washed it",{y:0,wide:.26,high:.26,size:140,color:"#a8dcec"}); sheet.rotation.set(-Math.PI/2,0,.2); sheet.position.set(0,.014,0); object.add(sheet); }
  object.add(first);
  if (how===2) { const other=mug("GUEST",0x2f7f86); other.position.set(.17,0,.06); other.rotation.y=-.5; first.rotation.y=.35; object.add(other); }
  if (how!==0) { object.scale.setScalar(1.5); object.position.y=0; return still(object); }
  object.scale.setScalar(1.5);
  // Somebody has only just put it down.
  const steam=new THREE.Mesh(new THREE.PlaneGeometry(.1,.26),new THREE.ShaderMaterial({transparent:true,depthWrite:false,uniforms:{t:{value:0}},
    vertexShader:"varying vec2 at; void main(){ at=uv; vec4 mid=modelViewMatrix*vec4(0.,position.y,0.,1.); mid.x+=position.x*1.5; gl_Position=projectionMatrix*mid; }",
    fragmentShader:"uniform float t; varying vec2 at; void main(){ float x=(at.x-.5)*2.+.35*sin(at.y*5.-t*1.6)*at.y, a=exp(-x*x*9.)*(1.-at.y)*smoothstep(0.,.16,at.y); gl_FragColor=vec4(vec3(.62,.68,.7),a*.55); }"}));
  steam.position.y=.23;
  const whole=weld(first); object.remove(first); object.add(whole,steam);
  return {object,tick({time}) { (steam.material as THREE.ShaderMaterial).uniforms.t!.value=time; }};
}

/** Two posts and a rope, for whoever comes first. `waiting` small snakes of wood have come before you. */
export function queue(words: string,waiting: number,turned: boolean): Shown {
  const object=new THREE.Group(), brass=matte(0xc79a3e,{roughness:.28,metalness:.55}), red=matte(0x8e2632,{roughness:.8});
  for (const x of [-.75,.75]) {
    put(object,new THREE.CylinderGeometry(.15,.17,.03,28),brass,x,.015,0);
    put(object,new THREE.CylinderGeometry(.02,.02,.92,14),brass,x,.48,0);
    put(object,new THREE.SphereGeometry(.036,18,12),brass,x,.96,0);
  }
  put(object,limb([[-.75,.88,0],[-.4,.7,0],[0,.62,0],[.4,.7,0],[.75,.88,0]],.022,.022,10,24),red);
  const board=picture(512,320,pen=>{ pen.fillStyle="#1d2428"; pen.fillRect(0,0,512,320); pen.strokeStyle="#c79a3e"; pen.lineWidth=10; pen.strokeRect(12,12,488,296); pen.fillStyle="#f3efe4"; pen.textAlign="center"; pen.textBaseline="top"; pen.font=`600 54px Georgia,serif`; write(pen,words,256,60,430,66); });
  // It can be read from both sides, because nobody knows from which side somebody will come.
  for (const s of [0,1]) { const face=panel(object,board,.4,.25,.75,1.14,s ? -.006 : .006); face.rotation.y=s*Math.PI; }
  for (let i=0;i<waiting;i++) {
    const toy=new THREE.Group(), wood=matte([0xb9854c,0x9c6a3a,0xcb9d62][i%3]!,{roughness:.6}), dark=matte(0x3a2a1c);
    put(toy,limb([[-.16,.018,.02],[-.1,.018,-.035],[-.03,.018,.035],[.04,.02,-.03],[.09,.03,.004],[.11,.085,0],[.125,.13,0]],.011,(along: number)=>.017*(1-.35*along),9,40),wood);
    put(toy,new THREE.SphereGeometry(.024,16,12).scale(1.35,.8,1),wood,.142,.142,0);
    for (const s of [-1,1]) put(toy,new THREE.SphereGeometry(.005,8,6),dark,.158,.15,s*.014);
    for (let k=0;k<3;k++) put(toy,new THREE.CylinderGeometry(.011-.002*k,.012-.002*k,.014,10).rotateZ(1.4),dark,-.172-.015*k,.02,.02);
    toy.scale.setScalar(1.9);
    toy.position.set(-.45-.52*i,0,.5+.05*(i%2)); toy.rotation.y=turned ? Math.PI*.5+.35*(i-1) : -.05*(i%3);
    if (turned) toy.position.x=-.5+.45*i;
    object.add(toy);
  }
  return still(object);
}

/** A pair of lines or of boots that goes along the hall and, at some point, does not. */
export function trace(kind: "tracks" | "boots",long: number): Shown {
  const object=new THREE.Group(), count=kind==="tracks" ? Math.round(long/2) : Math.round(long/.72);
  const map=kind==="tracks" ? picture(256,128,pen=>{ pen.fillStyle="#6a747a66"; for (const y of [18,96]) for (let i=0;i<16;i++) pen.fillRect(16*i+2,y,11,14); })
    : picture(128,64,pen=>{ pen.fillStyle="#6d6256aa"; pen.beginPath(); pen.ellipse(84,32,36,17,0,0,7); pen.fill(); pen.beginPath(); pen.ellipse(24,32,16,13,0,0,7); pen.fill(); pen.globalCompositeOperation="destination-out"; for (let i=0;i<9;i++) pen.fillRect(12+13*i,10,3.4,44); });
  const [wide,deep]=kind==="tracks" ? [2,.62] : [.29,.12], all=new THREE.InstancedMesh(new THREE.PlaneGeometry(wide,deep).rotateX(-Math.PI/2),new THREE.MeshBasicMaterial({map,transparent:true,depthWrite:false,toneMapped:false}),count);
  const at=new THREE.Matrix4(), spin=new THREE.Quaternion(), up=new THREE.Vector3(0,1,0);
  for (let i=0;i<count;i++) {
    const x=-long/2+(i+.5)*long/count, sway=kind==="tracks" ? 0 : .09*Math.sin(x*.4);
    all.setMatrixAt(i,at.compose(new THREE.Vector3(x,.023,kind==="tracks" ? 0 : sway+(i%2 ? .11 : -.11)),spin.setFromAxisAngle(up,kind==="tracks" ? 0 : (i%2 ? -.09 : .09)),new THREE.Vector3(1,1,1)));
  }
  all.frustumCulled=false; all.renderOrder=1;
  object.add(all);
  return {object};
}

/** Knitted, green, and as long as it takes. A ball of it rolls away from whoever comes too near. */
export function wool(long: number,sound: Sound): Shown {
  const object=new THREE.Group(), green=matte(0x4f8a4f,{roughness:.95}), light=matte(0x6fae66,{roughness:.95});
  const knit=picture(128,64,pen=>{ pen.fillStyle="#4f8a4f"; pen.fillRect(0,0,128,64); for (let i=0;i<8;i++) for (let j=0;j<4;j++) { pen.strokeStyle=(j+i)%2 ? "#74b46b" : "#3f7441"; pen.lineWidth=5; pen.lineCap="round"; pen.beginPath(); pen.moveTo(16*i+2,16*j+3); pen.lineTo(16*i+9,16*j+12); pen.lineTo(16*i+15,16*j+3); pen.stroke(); } });
  knit.wrapS=knit.wrapT=THREE.RepeatWrapping;
  const shape=new THREE.PlaneGeometry(long,.24,Math.round(long*2.5),1).rotateX(-Math.PI/2), spots=shape.attributes.position!, uv=shape.attributes.uv!;
  // It goes along the foot of the racks, and not quite straight.
  for (let i=0;i<spots.count;i++) { const x=spots.getX(i); spots.setZ(i,spots.getZ(i)+.16*Math.sin(x*.55)+.07*Math.sin(x*1.7+1)); spots.setY(i,.028+.012*(1+Math.sin(x*4.1))); uv.setXY(i,x*3.2,uv.getY(i)*2); }
  shape.computeVertexNormals();
  const scarf=put(object,shape,new THREE.MeshStandardMaterial({map:knit,roughness:.95,side:THREE.DoubleSide}));
  scarf.castShadow=false;
  const ball=new THREE.Group(), wound=new THREE.Group();
  put(wound,new THREE.SphereGeometry(.13,24,18),green);
  for (let i=0;i<16;i++) { const ring=put(wound,new THREE.TorusGeometry(.129,.006,5,40),i%2 ? light : green); ring.rotation.set(3*speck(i,5),3*speck(i,6),0); ring.castShadow=false; }
  ball.add(weld(wound)); ball.position.set(long/2+.5,.13,.5);
  object.add(ball);
  const thread=new THREE.Mesh(new THREE.BufferGeometry().setAttribute("position",new THREE.BufferAttribute(new Float32Array(3*24),3)),undefined), line=new THREE.Line(thread.geometry,new THREE.LineBasicMaterial({color:0x5b9a58}));
  line.frustumCulled=false; object.add(line);
  const speed=new THREE.Vector3(), axis=new THREE.Vector3(), feet=new THREE.Vector3();
  let kicked=0;
  return {object,tick({you,dt}) {
    // In its own place, whichever way round the hall that is.
    feet.set(you.x,0,you.z); object.worldToLocal(feet);
    const dx=ball.position.x-feet.x, dz=ball.position.z-feet.z, away=Math.hypot(dx,dz);
    if (away<.52 && away>.01 && speed.length()<1.5) {
      speed.set(dx/away,0,dz/away*.6).multiplyScalar(3.4);
      if (kicked<=0) { kicked=.4; sound.rustle(.07,.12,420); sound.tone(120,.09,.05,"sine",80); }
    }
    kicked-=dt;
    ball.position.addScaledVector(speed,dt);
    // The racks are in the way on both sides.
    const edge=object.position.z+ball.position.z;
    if (Math.abs(edge)>3.3) { speed.z=-Math.sign(edge)*Math.abs(speed.z)*.6; ball.position.z=Math.sign(edge)*3.3-object.position.z; }
    const fast=speed.length();
    if (fast>.01) wound.parent!.children[0]!.rotateOnWorldAxis(axis.set(speed.z,0,-speed.x).normalize(),fast*dt/.13);
    speed.multiplyScalar(Math.exp(-dt*.75));
    const spot=line.geometry.attributes.position as THREE.BufferAttribute, from=long/2, z0=.16*Math.sin(from*.55)+.07*Math.sin(from*1.7+1);
    for (let i=0;i<24;i++) { const u=i/23; spot.setXYZ(i,from+(ball.position.x-from)*u,.03+.02*Math.sin(u*Math.PI),z0+(ball.position.z-z0)*u+.22*Math.sin(u*9)*Math.sin(Math.PI*u)); }
    spot.needsUpdate=true;
  }};
}

/** The same scarf, finished, and folded with care. */
export function folded(): Shown {
  const object=new THREE.Group(), a=matte(0x4f8a4f,{roughness:.95}), b=matte(0x6fae66,{roughness:.95});
  for (let i=0;i<9;i++) { const one=put(object,new THREE.CapsuleGeometry(.032,.42,4,10).rotateZ(Math.PI/2).scale(1,.9,3.4),i%2 ? b : a,.012*(speck(i,2)-.5),.034+.054*i,.01*(speck(i,3)-.5)); one.rotation.y=.05*(speck(i,4)-.5); }
  const sheet=new THREE.Group(); paper(sheet,"TOO SHORT",{y:0,wide:.3,high:.2,size:140,color:"#f3efe4"}); sheet.rotation.set(-1.15,0,.06); sheet.position.set(.02,.55,.03); object.add(sheet);
  for (const s of [-1,1]) { const pin=put(object,new THREE.CylinderGeometry(.006,.004,.42,8),matte(0xb9854c,{roughness:.4}),.17+.03*s,.54,-.02); pin.rotation.set(.3,0,Math.PI/2+.25*s); }
  return still(object);
}

/** A ladder. It leans, and there is nothing that it leans on. */
export function ladder(): Shown {
  const object=new THREE.Group(), wood=matte(0xb98a52,{roughness:.7}), steel=matte(0x9aa4a9,{roughness:.4,metalness:.3});
  for (const s of [-1,1]) { put(object,new THREE.BoxGeometry(.045,2.6,.07),wood,s*.21,1.3,0); put(object,new THREE.BoxGeometry(.05,.05,.09),matte(0x24292c),s*.21,.02,0); }
  for (let i=0;i<8;i++) put(object,new THREE.CylinderGeometry(.016,.016,.42,10).rotateZ(Math.PI/2),steel,0,.25+.3*i,0);
  object.rotation.z=-.24; object.rotation.y=.35;
  const whole=new THREE.Group(); whole.add(object);
  const tag=picture(256,128,pen=>{ pen.fillStyle="#f3efe4"; pen.fillRect(0,0,256,128); pen.fillStyle="#26221c"; pen.textAlign="center"; pen.font=`700 40px ${PRINT}`; pen.fillText("PROPERTY OF",128,54); pen.fillText("THE HALL",128,100); });
  panel(object,tag,.18,.09,0,1.27,.02);
  return still(whole);
}

/** Chalk squares that somebody has drawn on the floor. Each has a note. */
export function hopscotch(sound: Sound): Shown {
  const object=new THREE.Group(), notes=[349.23,392,440,466.16,523.25,587.33,659.26,698.46,880], squares: [number, number][]=[[0,0],[1,0],[2,-.5],[2,.5],[3,0],[4,-.5],[4,.5],[5,0],[6,0]], WIDE=.62;
  const chalk=(n: number,lit: boolean)=>picture(192,192,pen=>{
    if (lit) { pen.fillStyle="#ffe39a99"; pen.fillRect(10,10,172,172); }
    pen.strokeStyle=lit ? "#c78a1e" : "#5e7f95"; pen.lineWidth=7; pen.lineJoin="round";
    pen.beginPath(); for (const [x,y] of [[12,14],[96,9],[180,13],[183,98],[178,181],[92,184],[13,179],[9,90],[12,14]] as const) pen.lineTo(x,y); pen.stroke();
    pen.fillStyle=pen.strokeStyle; pen.textAlign="center"; pen.textBaseline="middle"; pen.font=`700 104px ${HAND}`; pen.fillText(n===8 ? "∞" : String(n+1),96,102);
  });
  const tiles=squares.map(([x,z],i)=>{ const maps=[chalk(i,false),chalk(i,true)] as const, mesh=flat(object,maps[0],WIDE*.96,WIDE*.96,(x-3)*WIDE,z*WIDE); mesh.rotation.z=-Math.PI/2; return {mesh,maps,x:(x-3)*WIDE,z:z*WIDE,lit:0}; });
  const feet=new THREE.Vector3();
  let on=-1, high=0;
  return {object,tick({you,dt}) {
    feet.set(you.x,0,you.z); object.worldToLocal(feet);
    const now=(you.up ?? 0)>.1 ? -1 : tiles.findIndex(({x,z})=>Math.abs(feet.x-x)<WIDE/2 && Math.abs(feet.z-z)<WIDE/2);
    if (now>=0 && now!==on) {
      tiles[now]!.lit=1;
      sound.tone(notes[now]!,.7,.09,"triangle"); sound.tone(notes[now]!*2,.4,.025,"sine");
      // From one end to the other without a mistake, it is pleased.
      high=now===0 ? 1 : now===high || now===high+1 ? now+1 : high;
      if (now===8 && high>=8) for (const [i,hz] of [698.46,880,1046.5,1396.9].entries()) sound.tone(hz,1.1,.05,"triangle",hz,.12*i+.15);
    }
    if (now>=0) on=now;
    for (const one of tiles) { const was=one.lit>.02; one.lit=Math.max(0,one.lit-dt*1.4); const is=one.lit>.02, look=one.mesh.material as THREE.MeshBasicMaterial; if (was!==is || look.map!==one.maps[is ? 1 : 0]) { look.map=one.maps[is ? 1 : 0]; } }
  }};
}

/** Boots that have done all of it, and need not go on. */
export function boots(): Shown {
  const object=new THREE.Group(), hide=matte(0x7a5434,{roughness:.8}), sole=matte(0x2b2724,{roughness:.9}), sock=matte(0xa63d2c,{roughness:.95});
  for (const s of [-1,1]) {
    const one=new THREE.Group();
    put(one,new THREE.CapsuleGeometry(.052,.17,6,14).rotateX(Math.PI/2).scale(1,.86,1),hide,0,.062,.03);
    put(one,new THREE.CylinderGeometry(.052,.056,.17,18,1,true),matte(0x7a5434,{roughness:.8,side:THREE.DoubleSide}),0,.155,-.055);
    put(one,new THREE.TorusGeometry(.052,.009,8,20).rotateX(Math.PI/2),matte(0x5c3f27),0,.24,-.055);
    put(one,new THREE.BoxGeometry(.104,.024,.29),sole,0,.012,.018);
    for (let i=0;i<4;i++) put(one,new THREE.CylinderGeometry(.0035,.0035,.07,6).rotateZ(Math.PI/2),matte(0xd9c9a3),0,.112+.022*i,.028-.018*i);
    one.position.x=s*.085; one.rotation.y=s*.12;
    object.add(one);
  }
  // One big toe has been to see how far it was.
  put(object,new THREE.SphereGeometry(.02,12,10),matte(0x15110e),.085,.06,.167);
  put(object,limb([[-.085,.2,-.055],[-.09,.27,-.04],[-.12,.25,.02],[-.14,.16,.04]],.03,.022,10,14).scale(1,1,.8),sock);
  object.scale.setScalar(1.25);
  return still(object);
}

/** It exists. It is out of order. */
export function coffeeMachine(sound: Sound): Shown {
  const object=new THREE.Group(), body=new THREE.Group(), red=matte(0xa63d2c,{roughness:.35}), dark=matte(0x1d2124,{roughness:.4}), steel=matte(0xc3cacd,{roughness:.25,metalness:.5});
  put(body,new THREE.BoxGeometry(.86,1.78,.7),red,0,.93,0); put(body,new THREE.BoxGeometry(.8,.06,.64),dark,0,.03,0);
  put(body,new THREE.BoxGeometry(.4,.5,.06),dark,-.1,.92,.335); put(body,new THREE.BoxGeometry(.42,.03,.13),steel,-.1,.68,.4);
  put(body,new THREE.CylinderGeometry(.018,.012,.07,12),steel,-.14,1.12,.37); put(body,new THREE.CylinderGeometry(.018,.012,.07,12),steel,-.06,1.12,.37);
  for (let i=0;i<5;i++) put(body,new THREE.CylinderGeometry(.02,.02,.02,14).rotateX(Math.PI/2),steel,.27,.82+.085*i,.355);
  put(body,new THREE.BoxGeometry(.1,.035,.02),dark,.27,1.28,.352);
  object.add(weld(body));
  panel(object,picture(1024,420,pen=>{ pen.fillStyle="#f2e6cf"; pen.fillRect(0,0,1024,420); pen.fillStyle="#5b2b1c"; pen.textAlign="center"; pen.font="italic 700 210px Georgia,serif"; pen.fillText("Coffee",512,240); pen.font=`600 58px ${PRINT}`; pen.fillText("fresh, hot, and just for you",512,344); }),.78,.32,0,1.56,.352);
  paper(object,"OUT OF ORDER",{x:-.1,y:.98,wide:.32,high:.26,size:140,lean:-.07}).position.z=.372;
  const lamp=new THREE.Mesh(new THREE.SphereGeometry(.014,12,8),new THREE.MeshBasicMaterial({color:0x59f08f,toneMapped:false})); lamp.position.set(.27,1.35,.352); object.add(lamp);
  const cup=mug("",0xf3f1ea); cup.position.set(-.1,.695,.41); object.add(cup);
  const drop=new THREE.Mesh(new THREE.SphereGeometry(.007,8,8),matte(0x3a1e10,{roughness:.2})); object.add(drop);
  let clock=0, fell=false;
  return {object,tick({dt},away) {
    // For something that is out of order, it is keeping busy.
    clock+=dt;
    const t=clock%3.2, down=rise(0,1,Math.min(1,t/.32)**2);
    drop.visible=t<.32; drop.position.set(-.1,1.08-.34*down,.4);
    lamp.scale.setScalar(clock*.9%1<.6 ? 1 : .55);
    if (t>.32 && !fell) { fell=true; const loud=Math.max(0,1-away/9)**2; if (loud>.02) { sound.tone(820,.05,.05*loud,"sine",1250); if (Math.floor(clock/3.2)%3===0) sound.rustle(.8,.05*loud,2600,.3); } }
    if (t<.3) fell=false;
  }};
}
