// Copyright 2026 James Trefry
// SPDX-License-Identifier: MIT

// The room below the door in the shadow. Somebody keeps a lamp lit in it, and
// there are two of everything. Which two, it does not say, but each has hung
// up a picture of what they never see at home. All the light comes from one
// lamp, so it is worked out once, for each corner of each thing.
import * as THREE from "three";
import { makeFlame } from "../../flame.ts";
import { rework } from "../../rework.ts";
import { picture } from "../ink.ts";
import { noise, phone, rise, speck } from "../painter.ts";
import type { Light, Now, Room, Stage } from "../painter.ts";
import { limb, matte, put, rock } from "../props.ts";
import { clad } from "../surfaces.ts";
import { mitten, patterned, RED, YARNS } from "../valley/wool.ts";
import { writing } from "../writing.ts";

/** As `ROOM` in `shadow.rt`. Its walls stand behind what stands along them. */
export const ROOM: Room={id:"shadow-room",name:"",foot:{x:5906.5,z:52},shelf:{x:5903.7,z:52},wide:2.9,high:-3.4,open:false};
const WALL=3.9, HIGH=2.75, GAP=.5, STEPS=10, TREAD=.25, RISE=.185;
/** The flame, from the middle of the floor. */
const LAMP=new THREE.Vector3(-3.05,1.02,0);

/** The light that comes from the lamp, and what the walls make of it. */
function lit(at: THREE.Vector3,faces: THREE.Vector3,corner: number): number {
  const x=LAMP.x-at.x, y=LAMP.y-at.y, z=LAMP.z-at.z, away=Math.hypot(x,y,z), slant=(x*faces.x+y*faces.y+z*faces.z)/Math.max(.05,away);
  return (.13+.07*faces.y+2.3*Math.max(0,.18+.82*slant)/(1+.55*away*away)+.42*Math.max(0,.35+.65*slant)/(1+.12*away*away))*corner;
}
/** Colors for a shape that is in its place already. `tint` may say how a point of it is colored. */
function bake(shape: THREE.BufferGeometry,color: number | ((at: THREE.Vector3,tone: THREE.Color) => void)): THREE.BufferGeometry {
  if (!shape.attributes.normal) shape.computeVertexNormals();
  const {position,normal}=shape.attributes, shades=new Float32Array(3*position!.count), at=new THREE.Vector3(), faces=new THREE.Vector3(), tone=new THREE.Color(), warm=new THREE.Color(1.18,.86,.52);
  for (let i=0;i<position!.count;i++) {
    at.fromBufferAttribute(position!,i);
    faces.fromBufferAttribute(normal!,i);
    if (typeof color==="number") tone.setHex(color); else color(at,tone);
    // Less of it gets into the corner between the floor and the wall.
    const out=Math.hypot(at.x,at.z), corner=1-.42*(1-rise(0,.55,at.y+.12))*rise(WALL-1.1,WALL,out);
    tone.multiplyScalar(lit(at,faces,corner)).multiply(warm).toArray(shades,3*i);
  }
  return shape.setAttribute("color",new THREE.BufferAttribute(shades,3));
}
const flicker={value:1};
const flickers=<T extends THREE.Material>(look: T,name: string,more?: (shader: Parameters<THREE.Material["onBeforeCompile"]>[0]) => void)=>rework(look,"lamp-"+name,shader=>{
  shader.uniforms.flicker=flicker;
  shader.fragmentShader="uniform float flicker;\n"+shader.fragmentShader.replace("#include <color_fragment>","#include <color_fragment>\ndiffuseColor.rgb*=flicker;");
  more?.(shader);
});
/** Rock, with the light of the lamp in it already. */
const cave=()=>clad("vesper-sand","lamplit",map=>flickers(new THREE.MeshBasicMaterial({vertexColors:true,fog:false}),"rock",shader=>{
  shader.uniforms.skin={value:map};
  shader.vertexShader="varying vec3 lies,looks;\n"+shader.vertexShader.replace("#include <begin_vertex>","#include <begin_vertex>\nlies=position*.5;looks=normal;");
  shader.fragmentShader="varying vec3 lies,looks;uniform sampler2D skin;\n"+shader.fragmentShader.replace("#include <color_fragment>",`#include <color_fragment>
    vec3 share=pow(abs(normalize(looks)),vec3(4.));share/=share.x+share.y+share.z;
    diffuseColor.rgb*=2.6*(texture2D(skin,lies.zy).rgb*share.x+texture2D(skin,lies.xz).rgb*share.y+texture2D(skin,lies.xy).rgb*share.z);`);
}));
let plainLook: THREE.MeshBasicMaterial | null=null;
const plain=()=>plainLook ??= flickers(new THREE.MeshBasicMaterial({vertexColors:true,fog:false,side:THREE.DoubleSide}),"plain");

/** The walls bulge a little, everywhere the same for whatever leans on them. */
const bulge=(turn: number,y: number)=>.11*noise(Math.cos(turn)*3.1+y*.7,Math.sin(turn)*3.1)+.045*noise(Math.cos(turn)*8,Math.sin(turn)*8+y*3);

function shell() {
  const parts: THREE.BufferGeometry[]=[];
  // The floor.
  const floor=new THREE.RingGeometry(.001,WALL+.1,phone ? 36 : 56,phone ? 10 : 16).rotateX(-Math.PI/2), at=floor.attributes.position!;
  for (let i=0;i<at.count;i++) at.setY(i,.03*noise(at.getX(i)*1.6,at.getZ(i)*1.6)*rise(2,3.2,Math.hypot(at.getX(i),at.getZ(i)))-.004);
  floor.computeVertexNormals();
  parts.push(bake(floor,(p,tone)=>tone.setHex(0xd8a884).multiplyScalar(.85+.3*noise(p.x*2,p.z*2))));
  /** A piece of the wall, from one height to another, all round or with a gap for the stair. */
  const wall=(low: number,high: number,gap: number,rows: number)=>{
    const from=Math.asin(gap/WALL), across=phone ? 40 : 72, spots: number[]=[], faces: number[]=[];
    for (let j=0;j<=rows;j++) for (let i=0;i<=across;i++) {
      const turn=from+(2*Math.PI-2*from)*i/across, y=low+(high-low)*j/rows, dome=rise(1.55,HIGH+.35,y), out=(WALL+bulge(turn,y))*Math.sqrt(Math.max(0,1-dome**1.7));
      spots.push(out*Math.cos(turn),y,out*Math.sin(turn));
    }
    for (let j=0;j<rows;j++) for (let i=0;i<across;i++) { const a=j*(across+1)+i, b=a+across+1; faces.push(a,a+1,b,a+1,b+1,b); }
    const shape=new THREE.BufferGeometry().setAttribute("position",new THREE.Float32BufferAttribute(spots,3)).setIndex(faces);
    shape.computeVertexNormals();
    return bake(shape,(p,tone)=>{ const layer=.5+.5*Math.sin(p.y*7+1.5*noise(p.x*.7,p.z*.7)); tone.setHex(0xb97a58).lerp(new THREE.Color(0xe2b088),layer).multiplyScalar(.92+.2*noise(p.x*3+p.y*2,p.z*3)); });
  };
  parts.push(wall(0,1.7,GAP,phone ? 9 : 14),wall(1.7,HIGH+.35,0,phone ? 8 : 12));
  // The stair goes up again to where the door is.
  for (let i=0;i<STEPS;i++) {
    const step=new THREE.BoxGeometry(TREAD+.03,RISE*(i+1),2*GAP+.1).translate(WALL-.12+TREAD*(i+.5),RISE*(i+1)/2,0);
    parts.push(bake(step,0xcf9c78));
  }
  const end=WALL-.12+TREAD*STEPS;
  for (const s of [-1,1]) {
    const side=new THREE.PlaneGeometry(TREAD*STEPS+1.1,4,10,14).translate((TREAD*STEPS+1.1)/2+WALL-.3,1.8,0);
    if (s>0) side.rotateY(Math.PI).translate(2*(WALL-.3)+TREAD*STEPS+1.1,0,0);
    side.translate(0,0,s*GAP);
    side.computeVertexNormals();
    parts.push(bake(side,0xb88060));
  }
  const roof=new THREE.PlaneGeometry(Math.hypot(end+1-WALL+.3,2.05),2*GAP+.1,10,2).rotateX(Math.PI/2);
  roof.rotateZ(Math.atan2(2.05,end+1-WALL+.3)).translate((end+1+WALL-.3)/2,1.68+1.02,0);
  parts.push(bake(roof,0x9a6a50));
  return parts;
}

/** Two bowls, two cups, two of whatever else a guest could want. */
function table(room: THREE.Group,look: THREE.Material) {
  const bowl=(x: number,z: number,color: number)=>put(room,bake(new THREE.LatheGeometry([[.001,.012],[.07,.014],[.12,.045],[.15,.1],[.142,.1],[.112,.05],[.06,.026],[.001,.024]].map(([r,y])=>new THREE.Vector2(r!,y!)),20).translate(x,.52,z),color),plain());
  const top=rock(.62,91,{color:0xffffff,cut:.3,detail:phone ? 3 : 4}), at=top.attributes.position!;
  for (let i=0;i<at.count;i++) at.setXYZ(i,at.getX(i)*.62,Math.min(.52,Math.max(-.1,.3+at.getY(i)*.62)),at.getZ(i)*1.42);
  top.translate(-3.12,0,0).computeVertexNormals();
  put(room,bake(top,0xd9a483),look);
  // What is good against too much sun is in one, and what is good against too little in the other.
  bowl(-2.98,.52,0x8c5a3c);
  bowl(-2.98,-.52,0x3c4468);
  for (let i=0;i<5;i++) {
    const turn=i*1.3, r=i<4 ? .066 : 0, y=.555+(i<4 ? 0 : .036);
    put(room,bake(new THREE.CylinderGeometry(.04,.04,.03,16).rotateZ(.2*(speck(i,1)-.5)).translate(-2.98+r*Math.cos(turn*1.2),y,.52+r*Math.sin(turn*1.2)),0xf29a3c),plain());
    put(room,bake(new THREE.CylinderGeometry(.034,.034,.036,16).rotateZ(.2*(speck(i,1)-.5)).translate(-2.98+r*Math.cos(turn*1.2),y,.52+r*Math.sin(turn*1.2)),0xfff0cc),plain());
    // A cloth, rolled up.
    put(room,bake(limb([[-.05,0,0],[0,.004,0],[.05,0,0]],.026,.026,10,4).rotateY(i*1.1).translate(-2.98+r*.8*Math.cos(turn),y+.008,-.52+r*.8*Math.sin(turn)),i%2 ? 0x8a5fc0 : 0xb9447a),plain());
  }
  for (const [z,color] of [[.27,0xe8a05c],[-.27,0x5a68a8]] as const) {
    put(room,bake(new THREE.LatheGeometry([[.001,.004],[.032,.004],[.038,.02],[.036,.075],[.031,.075],[.031,.02],[.001,.016]].map(([r,y])=>new THREE.Vector2(r!,y!)),16).translate(-2.86,.52,z),color),plain());
    put(room,bake(new THREE.CircleGeometry(.031,14).rotateX(-Math.PI/2).translate(-2.86,.58,z),0x5a2c14),plain());
    // Too small for a hand: the handle is on the inside, for a tail.
  }
}

function lampOn(room: THREE.Group) {
  const brass=matte(0xc88a3a,{metalness:.7,roughness:.35,emissive:0x5a2c08,emissiveIntensity:.5}), one=new THREE.Group();
  put(one,new THREE.LatheGeometry([[.001,0],[.085,0],[.095,.02],[.05,.045],[.045,.07],[.1,.11],[.115,.16],[.09,.21],[.04,.225],[.045,.25],[.001,.25]].map(([r,y])=>new THREE.Vector2(r!,y!)),24),brass);
  const glass=put(one,new THREE.LatheGeometry([[.042,.25],[.075,.31],[.08,.37],[.05,.46],[.036,.55]].map(([r,y])=>new THREE.Vector2(r!,y!)),20),new THREE.MeshBasicMaterial({color:0xffb45c,transparent:true,opacity:.16,blending:THREE.AdditiveBlending,depthWrite:false,side:THREE.DoubleSide,fog:false}));
  glass.renderOrder=6;
  const flame=makeFlame({open:true});
  flame.scale.setScalar(.36);
  flame.position.y=.335;
  one.add(flame);
  one.position.set(LAMP.x-.05,.52,0);
  room.add(one);
  // The air round it.
  const halo=new THREE.Mesh(new THREE.PlaneGeometry(2.6,2.6),new THREE.ShaderMaterial({transparent:true,depthWrite:false,blending:THREE.AdditiveBlending,uniforms:{flicker},
    vertexShader:"varying vec2 v;void main(){v=uv*2.-1.;vec4 at=modelViewMatrix*vec4(0.,0.,0.,1.);at.xy+=position.xy;gl_Position=projectionMatrix*at;}",
    fragmentShader:"uniform float flicker;varying vec2 v;void main(){float far=max(0.,1.-length(v));gl_FragColor=vec4(vec3(1.,.5,.16)*.34*far*far*far*flicker,1.);}"}));
  halo.position.copy(LAMP);
  halo.renderOrder=7;
  room.add(halo);
}

/** A cushion with a dent in it, just as large as somebody who is asleep. */
function cushion(x: number,z: number,light: number,dark: number) {
  const shape=new THREE.RingGeometry(.001,.62,40,16).rotateX(-Math.PI/2), at=shape.attributes.position!, uv=shape.attributes.uv!;
  for (let i=0;i<at.count;i++) {
    const px=at.getX(i), pz=at.getZ(i), out=Math.hypot(px,pz)/.62;
    at.setXYZ(i,px,.03+.2*Math.sqrt(Math.max(0,1-out**5))-.1*(1-rise(.25,.68,out))+.008*Math.sin(Math.atan2(pz,px)*13)*rise(.6,.95,out),pz);
    uv.setXY(i,px,pz);
  }
  shape.computeVertexNormals();
  return bake(shape.translate(x,0,z),(p,tone)=>{ const out=Math.hypot(p.x-x,p.z-z)/.62, turn=Math.atan2(p.z-z,p.x-x); tone.setHex(Math.sin(turn*3+out*13)>0 ? light : dark).multiplyScalar(1.5*(.6+.4*rise(.1,.6,out))); });
}

export function shadowRoom(stage: Stage) {
  const {group,height,sound,solid}=stage, room=new THREE.Group(), {x,z}=ROOM.shelf;
  room.position.set(x,height(x,z)+ROOM.high,z);
  room.visible=false;
  group.add(room);
  stage.rooms.push(ROOM);
  let built=false, next=0, hum=0, time=0;
  /** It is only made when somebody first goes down. */
  function build() {
    built=true;
    const rough=cave(), walls=new THREE.Group();
    for (const part of shell()) { const one=put(walls,part,rough); one.castShadow=one.receiveShadow=false; }
    room.add(walls);
    // Whoever looks over their shoulder does it from in here, and not from up the stair.
    const mouth=new THREE.Mesh(new THREE.PlaneGeometry(2*GAP+.4,2.6).rotateY(Math.PI/2).translate(WALL-.15,1.2,0),new THREE.MeshBasicMaterial({side:THREE.DoubleSide}));
    mouth.visible=false;
    walls.add(mouth);
    solid.push(walls);
    table(room,rough);
    lampOn(room);
    // Half of the rug is for one of them, and half for the other. The line between has been knitted very straight.
    const rug=new THREE.RingGeometry(.001,1.55,64,18).rotateX(-Math.PI/2), uv=rug.attributes.uv!, at=rug.attributes.position!;
    for (let i=0;i<at.count;i++) { uv.setXY(i,at.getX(i),at.getZ(i)); at.setY(i,.035+.012*noise(at.getX(i)*3,at.getZ(i)*3)); }
    rug.computeVertexNormals();
    bake(rug,(p,tone)=>{
      const out=Math.hypot(p.x,p.z)/1.55, band=Math.floor(out*9);
      tone.setHex(p.z>0 ? [0xe2843a,0xf0b264,0xc4522c][band%3]! : [0x3a4a90,0x6a5aa8,0x27305e][band%3]!);
      if (Math.abs(p.z)<.07 || band===8) tone.setHex(0xf0e2c4);
      tone.multiplyScalar(1.7);
    });
    const knitted=flickers(new THREE.MeshBasicMaterial({vertexColors:true,map:patterned().map,fog:false,side:THREE.DoubleSide}),"wool");
    put(room,rug,knitted);
    put(room,cushion(-1.35,2.95,0xf2c88a,0xd8925a),knitted);
    put(room,cushion(-1.35,-2.95,0x4a5a9c,0x2c3668),knitted);
    // Each has a picture of what they never see at home.
    const framed=(night: boolean)=>{
      const map=picture(220,180,pen=>{
        pen.fillStyle=night ? "#131a3c" : "#e8853a";
        pen.fillRect(0,0,220,180);
        if (night) for (let i=0;i<70;i++) { pen.fillStyle=`rgba(255,240,205,${.4+.6*speck(i,3)})`; pen.beginPath(); pen.arc(220*speck(i,1),150*speck(i,2),1+3*speck(i,4)**3,0,7); pen.fill(); }
        else { pen.fillStyle="#ffe49a"; pen.beginPath(); pen.arc(110,96,42,0,7); pen.fill(); pen.strokeStyle="#ffd070"; pen.lineWidth=6; for (let i=0;i<14;i++) { const t=i/14*Math.PI*2; pen.beginPath(); pen.moveTo(110+54*Math.cos(t),96+54*Math.sin(t)); pen.lineTo(110+(i%2 ? 70 : 80)*Math.cos(t),96+(i%2 ? 70 : 80)*Math.sin(t)); pen.stroke(); } }
        pen.fillStyle=night ? "#060a1c" : "#7a2f1c";
        pen.beginPath(); pen.moveTo(0,180); for (let i=0;i<=22;i++) pen.lineTo(i*10,150-14*noise(i*.31,night ? 3 : 8)); pen.lineTo(220,180); pen.fill();
      }), frame=new THREE.Group();
      put(frame,new THREE.PlaneGeometry(.62,.5),flickers(new THREE.MeshBasicMaterial({map,color:0xb8a080,fog:false}),"picture"),0,0,.022);
      for (const [px,py,w,h] of [[0,.27,.74,.06],[0,-.27,.74,.06],[-.34,0,.06,.5],[.34,0,.06,.5]] as const) put(frame,new THREE.BoxGeometry(w,h,.05),new THREE.MeshBasicMaterial({color:0x5c3118,fog:false}),px,py,0);
      return frame;
    };
    for (const s of [-1,1]) {
      const frame=framed(s>0), turn=Math.atan2(s*2.95,-1.35), out=WALL-.1;
      frame.position.set(out*Math.cos(turn),1.42,out*Math.sin(turn));
      frame.rotation.y=Math.atan2(-Math.cos(turn),-Math.sin(turn));
      frame.rotateZ(.05*s);
      room.add(frame);
    }
    const note=writing(["TAKE","TWO"],{wide:.36,high:.27,paper:"#f3e4c2",ink:"#40200e",crooked:1.4,seed:4,lit:.55});
    note.position.set(-2.8,.655,0);
    note.rotation.set(0,Math.PI/2,0);
    note.rotateX(-.3);
    room.add(note);
    // A pair of mittens on a string, by the way out. One is a little larger.
    const pair=new THREE.Group();
    for (const s of [-1,1]) { const one=mitten(s>0 ? RED : YARNS[1],{left:s<0}); one.rotation.set(Math.PI/2,0,s*.12); one.position.set(s*.09,-.14-.02*s,.04); one.scale.setScalar(s>0 ? 1 : 1.12); pair.add(one); }
    put(pair,limb([[-.09,-.07,.04],[0,.02,.02],[.09,-.07,.04]],.006,.006,5,8),matte(0xeadfc6));
    put(pair,new THREE.CylinderGeometry(.012,.012,.12,8).rotateX(Math.PI/2),matte(0x5c3118),0,.02,.02);
    const by=.34;
    pair.position.set((WALL-.1)*Math.cos(by),1.3,(WALL-.1)*Math.sin(by));
    pair.rotation.y=Math.atan2(-Math.cos(by),-Math.sin(by));
    room.add(pair);
    // The wood is overhead, and looks in.
    for (let i=0;i<(phone ? 5 : 9);i++) {
      const turn=i*2.4+.5, out=1+2.1*speck(i,8), px=out*Math.cos(turn), pz=out*Math.sin(turn), top=HIGH-.32*(out/3)**2+.1, bend=.3+.4*speck(i,9);
      put(room,bake(limb([[px,top,pz],[px+.1*Math.cos(i),top-.3*bend,pz+.1],[px-.12,top-.75*bend,pz-.08*Math.sin(i)],[px+.05,top-1.1*bend,pz]],.045,.006,6,10),0xb48a6a),plain());
    }
    // The door, from below. There is light behind it, and it is only pulled to.
    const way=new THREE.Shape();
    way.moveTo(-.36,0); way.lineTo(-.36,.92); way.bezierCurveTo(-.36,1.14,-.19,1.28,0,1.28); way.bezierCurveTo(.19,1.28,.36,1.14,.36,.92); way.lineTo(.36,0); way.closePath();
    const outside=new THREE.Mesh(new THREE.ShapeGeometry(way,16),new THREE.ShaderMaterial({side:THREE.DoubleSide,uniforms:{flicker},
      vertexShader:"varying vec2 v;void main(){v=position.xy;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}",
      fragmentShader:`uniform float flicker;varying vec2 v;
        void main(){float top=length(vec2(v.x,max(0.,v.y-.92)));float edge=max(abs(v.x),v.y>.92 ? top*1.02 : abs(v.x)),line=smoothstep(.3,.35,edge)+smoothstep(.02,.0,v.x-.02+.36*step(.0,-v.x))*0.;
          vec3 sky=mix(vec3(1.,.42,.12),vec3(.5,.2,.32),clamp(v.y/1.28,0.,1.));
          gl_FragColor=vec4(mix(vec3(.03,.012,.03)+vec3(1.,.66,.26)*.7*smoothstep(.318,.33,edge)*(1.-smoothstep(.335,.345,edge)),sky*1.5,smoothstep(.35,.356,edge)),1.);
          #include <tonemapping_fragment>
          #include <colorspace_fragment>
        }`}));
    outside.rotation.y=-Math.PI/2;
    outside.position.set(WALL-.12+TREAD*STEPS+.02,RISE*STEPS,0);
    room.add(outside);
    const behind=put(room,new THREE.PlaneGeometry(2.4,4.4).rotateY(-Math.PI/2),new THREE.MeshBasicMaterial({color:0x1a0d08,fog:false}),WALL-.1+TREAD*STEPS+.04,2,0);
    behind.castShadow=false;
    room.traverse(node=>{ node.castShadow=false; });
  }
  return {
    show(now: Now,inside: boolean) {
      ROOM.open=inside;
      room.visible=inside;
      if (!inside) { next=hum=0; return; }
      if (!built) build();
      time+=now.dt;
      flicker.value=now.still ? 1 : 1+.035*Math.sin(time*9.1)+.03*Math.sin(time*13.7+1)+.04*noise(time*2.3,4);
      // It is quiet, except for the lamp, and for somebody who hums two notes and stops when they are heard.
      if (time>next) { next=time+.4+1.6*speck(Math.floor(time*7),2); sound.rustle(.04+.05*speck(Math.floor(time*9),3),.012,2600); }
      if (time>hum) { if (hum) for (const [hz,late] of [[196,0],[246.9,1.3]] as const) { sound.tone(hz,1.1,.012,"triangle",hz*.99,late); sound.tone(hz*1.01,1.1,.008,"sine",hz,late); } hum=time+(hum ? 11 : 5); }
    },
  };
}

const way=new THREE.Vector3();
/** Below there is only the lamp. Nobody has a shadow there: it is upstairs, and holds the door. */
export function lamplight({you}: Now): Light | null {
  if ((you.up ?? 0)>ROOM.high/2 || Math.hypot(you.x-ROOM.shelf.x,you.z-ROOM.shelf.z)>ROOM.wide+3) return null;
  way.set(ROOM.shelf.x+LAMP.x-you.x,LAMP.y-.6,ROOM.shelf.z+LAMP.z-you.z);
  const away=way.length(), much=flicker.value;
  return {
    sun:0xffa050,strength:3.4*much/(.7+.3*away),shadows:0,from:[way.x,way.y+.5,way.z],
    sky:0x4a2c1c,horizon:0x120a06,glow:0x000000,bounce:0x8a5230,fill:1.5*much,fillColor:0xd89a68,haze:[30,60],
  };
}
