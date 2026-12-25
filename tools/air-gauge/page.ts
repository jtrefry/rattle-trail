// Copyright 2026 James Trefry
// SPDX-License-Identifier: MIT

// The air gauge test, to play by hand. Gray boxes on purpose: if racing your
// air home is not exciting like this, art will not save it.
import * as THREE from "three";
import {BELLS,CAMP,COLD,FORDS,HOT,RING,RIVER,TANK,TANKS,TRAILS,WORLD,YEAR,advice,bellFull,bellNear,cup,lightLine,setOut,step,wayHome} from "./rules.ts";
import type {Point} from "./rules.ts";

const $=(id: string)=>document.getElementById(id)!;
const canvas=$("view") as HTMLCanvasElement;
const renderer=new THREE.WebGLRenderer({canvas,antialias:true});
const scene=new THREE.Scene();
scene.background=new THREE.Color(0x565c61);
scene.fog=new THREE.Fog(0x565c61,60,230);
const camera=new THREE.PerspectiveCamera(65,1,.1,400);
scene.add(new THREE.HemisphereLight(0xffffff,0x6b6b6b,2.4));

function block(geometry: THREE.BufferGeometry,color: number,x: number,y: number,z: number) {
  const mesh=new THREE.Mesh(geometry,new THREE.MeshLambertMaterial({color}));
  mesh.position.set(x,y,z);
  scene.add(mesh);
  return mesh;
}

// The ground, lit on one side of the light line.
const length=WORLD.east-WORLD.west, depth=WORLD.south-WORLD.north;
const line={value:0};
const ground=block(new THREE.PlaneGeometry(length,depth),0x777b7e,0,0,0);
ground.rotation.x=-Math.PI/2;
ground.material.onBeforeCompile=shader=>{
  shader.uniforms.uLine=line;
  shader.vertexShader="varying float vX;\n"+shader.vertexShader.replace("#include <begin_vertex>","#include <begin_vertex>\nvX=position.x;");
  shader.fragmentShader="varying float vX; uniform float uLine;\n"+shader.fragmentShader.replace("#include <color_fragment>",
    "#include <color_fragment>\ndiffuseColor.rgb*=mix(vec3(1.5,1.3,1.05),vec3(.42,.46,.6),smoothstep(-6.,6.,vX-uLine));");
};
for (const trail of TRAILS) for (let i=1;i<trail.length;i++) {
  const a=trail[i-1]!, b=trail[i]!, path=block(new THREE.PlaneGeometry(Math.hypot(b.x-a.x,b.z-a.z)+4,6),0xb9b3a5,(a.x+b.x)/2,.02+i*.001,(a.z+b.z)/2);
  path.rotation.set(-Math.PI/2,0,-Math.atan2(b.z-a.z,b.x-a.x));
}
block(new THREE.BoxGeometry(RIVER.half*2,.1,depth),0x3e5f78,RIVER.x,0,0);
for (const z of FORDS) block(new THREE.BoxGeometry(RIVER.half*2+2,.16,10),0xb9b3a5,RIVER.x,0,z);
for (const [x,color] of [[HOT,0xc77f5d],[COLD,0x88a6c9]] as const) block(new THREE.BoxGeometry(.6,.3,depth),color,x,.1,0);
// Posts, so that there is something to walk past.
const posts=new THREE.InstancedMesh(new THREE.BoxGeometry(.5,3,.5),new THREE.MeshLambertMaterial({color:0x8d9296}),600);
for (let i=0;i<posts.count;i++) posts.setMatrixAt(i,new THREE.Matrix4().makeTranslation(WORLD.west+(i*617.03)%length,1.5,WORLD.north+(i*97.7)%depth));
scene.add(posts);
const ring=block(new THREE.TorusGeometry(3,.35,10,40),0xe8b64c,RING.x,3,RING.z);
const camp=block(new THREE.RingGeometry(CAMP-.4,CAMP,48),0xe8b64c,0,.05,0);
camp.rotation.x=-Math.PI/2;
const bells=BELLS.map(({x,z})=>block(new THREE.SphereGeometry(.7,16,12),0x8fd0c4,x,.7,z));
const hiker=block(new THREE.CapsuleGeometry(.35,1.1,4,10),0xf2efe6,0,.9,0);

// ---- Controls ----

const keys=new Set<string>();
let yaw=-Math.PI/2, pitch=.32, dragging: number | null=null, thumb=false;
addEventListener("keydown",event=>{
  if (event.code==="KeyF") breathe();
  if (event.code.startsWith("Arrow")) event.preventDefault();
  keys.add(event.code);
});
addEventListener("keyup",event=>keys.delete(event.code));
addEventListener("blur",()=>keys.clear());
canvas.addEventListener("pointerdown",event=>{
  canvas.setPointerCapture(event.pointerId);
  if (event.pointerType!=="mouse" && event.clientY>innerHeight/2) thumb=true;
  dragging=event.pointerId;
});
canvas.addEventListener("pointermove",event=>{
  if (dragging!==event.pointerId) return;
  yaw-=event.movementX*.005;
  pitch=Math.max(.05,Math.min(1.2,pitch+event.movementY*.004));
});
for (const end of ["pointerup","pointercancel"]) canvas.addEventListener(end,()=>{ dragging=null; thumb=false; });

/** The way the keys point, seen from behind the hiker. */
function heading(): Point {
  const held=(...codes: string[])=>codes.some(code=>keys.has(code)) ? 1 : 0;
  const ahead=(held("KeyW","ArrowUp") || +thumb)-held("KeyS","ArrowDown"), aside=held("KeyD","ArrowRight")-held("KeyA","ArrowLeft");
  const size=Math.hypot(ahead,aside) || 1;
  return {x:(-Math.sin(yaw)*ahead+Math.cos(yaw)*aside)/size,z:(-Math.cos(yaw)*ahead-Math.sin(yaw)*aside)/size};
}

// ---- Breathing ----

let sound: {context: AudioContext; volume: GainNode; tone: BiquadFilterNode} | null=null;
$("sound").onclick=event=>{
  const button=event.currentTarget as HTMLButtonElement;
  if (sound) { void sound.context.close(); sound=null; }
  else {
    const context=new AudioContext(), volume=new GainNode(context,{gain:0}), tone=new BiquadFilterNode(context,{type:"bandpass",Q:.8});
    const noise=context.createBuffer(1,context.sampleRate*2,context.sampleRate), data=noise.getChannelData(0);
    for (let i=0;i<data.length;i++) data[i]=Math.random()*2-1;
    const source=new AudioBufferSourceNode(context,{buffer:noise,loop:true});
    source.connect(tone).connect(volume).connect(context.destination);
    source.start();
    sound={context,volume,tone};
  }
  button.setAttribute("aria-pressed",String(!!sound));
  button.blur();
};
/** Slow and quiet with air to spare, quick and loud without. */
function breath(now: number,worry: number) {
  if (!sound) return;
  const phase=Math.sin(now*(1.6+3.4*worry));
  sound.volume.gain.setTargetAtTime(Math.max(0,Math.abs(phase)-.25)*(.03+.16*worry),sound.context.currentTime,.03);
  sound.tone.frequency.setTargetAtTime(phase>0 ? 900 : 480,sound.context.currentTime,.05);
}

// ---- The trip ----

let trip=setOut(YEAR*.93), said="";
function breathe() { if (cup(trip)) say("A soft chime. A quarter of a tank."); }
$("bell").onclick=breathe;
let quiet=0;
function say(text: string) {
  $("note").textContent=text;
  $("note").hidden=false;
  clearTimeout(quiet);
  quiet=window.setTimeout(()=>$("note").hidden=true,2600);
}
function wake() {
  const note=$("note"), again=document.createElement("button");
  clearTimeout(quiet);
  note.replaceChildren(`Out of air, ${Math.round(Math.hypot(trip.at.x,trip.at.z))} m from the ring. You wake up beside it, on your back. `,again);
  again.type="button";
  again.textContent="Set out again";
  again.onclick=()=>{ trip=setOut(trip.t); note.hidden=true; };
  note.hidden=false;
  again.focus();
}

function draw() {
  const {at,air,t}=trip, home=wayHome(at), full=TANK*TANKS, spare=air-home;
  const worry=home ? Math.max(0,Math.min(1,1-spare/90)) : 0;
  $("air").style.width=100*air/full+"%";
  $("mark").style.left=Math.min(100,100*home/full)+"%";
  $("gauge").className="panel"+(home && spare<0 ? " short" : home && spare<20 ? " near" : "");
  const words=advice(air,home);
  if (words!==said) $("advice").textContent=said=words;
  $("numbers").textContent=`${Math.round(air)} s of air, ${Math.round(home)} s home`;
  $("bar").setAttribute("aria-valuenow",String(Math.round(100*air/full)));
  $("bar").setAttribute("aria-valuetext",`${Math.round(air)} seconds of air. ${Math.round(home)} seconds to walk home.`);
  $("bell").hidden=bellNear(trip)<0;
  line.value=lightLine(t);
  bells.forEach((bell,i)=>{
    const ready=bellFull(BELLS[i]!,trip.bells[i]!,t);
    bell.scale.setScalar(ready ? 1 : .45);
    bell.material.emissive.setHex(ready ? 0x3f8f82 : 0);
  });
  ring.rotation.y=Math.PI/2;
  hiker.position.set(at.x,.9,at.z);
  camera.position.set(at.x+Math.sin(yaw)*Math.cos(pitch)*8,1.2+Math.sin(pitch)*8,at.z+Math.cos(yaw)*Math.cos(pitch)*8);
  camera.lookAt(at.x,1.4,at.z);
  breath(performance.now()/1000,worry);
  if (canvas.width!==innerWidth*renderer.getPixelRatio() || canvas.height!==innerHeight*renderer.getPixelRatio()) {
    renderer.setSize(innerWidth,innerHeight,false);
    camera.aspect=innerWidth/innerHeight;
    camera.updateProjectionMatrix();
  }
  renderer.render(scene,camera);
}

let last=performance.now(), away=false;
function frame(now: number) {
  const dt=Math.min(.1,(now-last)/1000), over=trip.over;
  last=now;
  // The notes fold away once the hiker is past the free air.
  if (!away && wayHome(trip.at)) { away=true; ($("help") as HTMLDetailsElement).open=false; }
  step(trip,heading(),keys.has("ShiftLeft") || keys.has("ShiftRight"),dt);
  if (trip.over && !over) wake();
  draw();
  requestAnimationFrame(frame);
}
requestAnimationFrame(frame);
