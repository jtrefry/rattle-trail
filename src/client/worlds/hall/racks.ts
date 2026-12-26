// Copyright 2026 James Trefry
// SPDX-License-Identifier: MIT

// The racks, their small lights, and the few racks that are not like the
// others. Everything on a wall is drawn from the front only, so a camera that
// ends up behind it looks straight through.
import * as THREE from "three";
import { RoundedBoxGeometry } from "three/addons/geometries/RoundedBoxGeometry.js";
import { mergeGeometries } from "three/addons/utils/BufferGeometryUtils.js";
import { speck } from "../painter.ts";
import type { Now } from "../painter.ts";
import { matte, put, weld } from "../props.ts";
import { PAGES } from "./pages.ts";
import { face } from "./server.ts";
import { sleeper } from "./sleeper.ts";
import { SWEEP, swept, WAVE, WIDE } from "./wave.ts";
import { picture, write } from "../ink.ts";
import { drawOn } from "../../draw-on.ts";

/** One rack, in meters. */
export const HIGH=2.7;
/** How deep the servers stand behind the frame. */
const DEEP=.09;
/** Plain racks come in this many kinds. */
export const KINDS=8;
/** Lights on each rack. */
const LIGHTS=16;

// ---- Plain racks ----

/** The kind that somebody was going to tidy. */
export const TANGLED=KINDS-1;

const FACE=320, TALL=1080;
let faces: THREE.MeshStandardMaterial | null=null;
/** Every kind of rack, side by side in one picture, so that they all draw together. */
export function rackLook() {
  return faces??=swept(new THREE.MeshStandardMaterial({roughness:.55,metalness:.15,map:picture(FACE*KINDS,TALL,pen=>{
    for (let kind=0;kind<KINDS;kind++) {
      pen.save();
      pen.translate(kind*FACE,0);
      drawRack(pen,kind);
      pen.restore();
    }
  })}));
}

function drawRack(pen: CanvasRenderingContext2D,kind: number) {
  const box=(color: string,x: number,y: number,w: number,h: number)=>{ pen.fillStyle=color; pen.fillRect(x,y,w,h); };
  box("#20262a",0,0,FACE,TALL);
  let y=14, i=0;
  while (y<TALL-60) {
    const roll=speck(i++,kind*7+3), units=roll<.4 ? 1 : roll<.75 ? 2 : 4, high=units*25-3;
    box("#3a4247",16,y,FACE-32,high);
    box("#59636a",16,y,FACE-32,2);
    box("#14181b",16,y+high-1,FACE-32,3);
    if (roll<.16) {
      // A switch: two rows of sockets, and what is plugged into them.
      for (let k=0;k<20;k++) {
        box("#0b0d0f",34+12.4*k,y+5,9,13);
        if (speck(k,i)>.35) box(["#3d7fb5","#d8a531","#c9d0d3"][Math.floor(speck(k,i+9)*3)]!,36+12.4*k,y+8,5,13);
      }
    } else if (roll<.62) {
      // Drives, each with a handle.
      for (let k=0;k<(units===1 ? 10 : 16);k++) {
        const w=(FACE-64)/(units===1 ? 10 : 16);
        box("#15191c",32+w*k,y+4,w-3,high-8);
        box("#717c83",32+w*k+w*.62,y+7,2,high-14);
      }
    } else for (let v=0;v<Math.floor((high-6)/6);v++) for (let k=0;k<42;k++) box("#0d1012",34+6*k+(v%2)*3,y+5+6*v,3.4,3.4);
    // Somebody wrote on every one of them what it is for.
    box("#cfd6d8",22,y+3,13,5);
    if (units>1 && speck(i,kind+20)<.3) {
      box("#0c1a1c",FACE-92,y+8,58,16);
      for (let k=0;k<7;k++) box(kind%2 ? "#ffb656" : "#5fe0c8",FACE-88+7*k,y+12,4+speck(k,i)*2,8);
    }
    y+=units*25;
  }
  if (kind===1) {
    // Behind a door of dark glass, with a blue light inside.
    const inside=pen.createLinearGradient(0,0,0,TALL);
    inside.addColorStop(0,"#2f8fc870"); inside.addColorStop(.5,"#12384a60"); inside.addColorStop(1,"#2f8fc868");
    pen.fillStyle=inside; pen.fillRect(12,8,FACE-24,TALL-60);
    pen.fillStyle="#ffffff10"; pen.beginPath(); pen.moveTo(60,8); pen.lineTo(150,8); pen.lineTo(FACE-40,TALL-52); pen.lineTo(FACE-150,TALL-52); pen.fill();
    box("#aab3b8",FACE-26,480,6,120);
  }
  if (kind===3) {
    // Half of it is still to come.
    box("#07090a",16,560,FACE-32,330);
    for (const x of [24,FACE-32]) for (let k=0;k<16;k++) box("#4c565c",x,570+20*k,7,9);
    pen.lineWidth=5; pen.strokeStyle="#3d7fb5";
    pen.beginPath(); pen.moveTo(210,556); pen.bezierCurveTo(230,680,150,700,170,800); pen.stroke();
    box("#c9d0d3",162,798,16,24);
  }
  if (kind===5) for (let k=0;k<9;k++) { box("#59636a",16,40+112*k,FACE-32,3); for (let u=0;u<4;u++) box("#8b959b",44+66*u,58+112*k,34,5); }
  box("#171c1f",0,TALL-46,FACE,46);
  if (kind===TANGLED) {
    pen.lineWidth=5;
    for (let k=0;k<13;k++) {
      pen.strokeStyle=["#3d7fb5","#d8a531","#4c9a6a"][k%3]!;
      const x=40+18*k;
      pen.beginPath(); pen.moveTo(x,150+40*speck(k,2)); pen.bezierCurveTo(x-60*speck(k,3),430,x+70*speck(k,4),520,60+16*k,700+60*speck(k,5)); pen.stroke();
    }
  }
}

/** One rack: servers set back in a frame. */
export function rackShape(kind: number) {
  const spots: number[]=[], marks: number[]=[], index: number[]=[];
  const half=WIDE/2, inner=half-.045, u=(x: number)=>(kind+x)/KINDS;
  type Corner=[x: number, y: number, z: number];
  // Corners go round from the lower left, as seen from the front.
  const quad=(a: Corner,b: Corner,c: Corner,d: Corner,left: number,right: number,low: number,high: number)=>{
    const n=spots.length/3;
    spots.push(...a,...b,...c,...d);
    marks.push(u(left),low,u(right),low,u(right),high,u(left),high);
    index.push(n,n+1,n+2,n,n+2,n+3);
  };
  quad([-inner,.1,-DEEP],[inner,.1,-DEEP],[inner,HIGH-.05,-DEEP],[-inner,HIGH-.05,-DEEP],.04,.96,.045,.99);
  // The frame, in the plain color of the picture's edge.
  const edge=(a: Corner,b: Corner,c: Corner,d: Corner)=>quad(a,b,c,d,.01,.03,.005,.03);
  for (const [from,to] of [[-half,-inner],[inner,half]] as const) edge([from,0,0],[to,0,0],[to,HIGH,0],[from,HIGH,0]);
  edge([-inner,0,0],[inner,0,0],[inner,.1,0],[-inner,.1,0]);
  edge([-inner,HIGH-.05,0],[inner,HIGH-.05,0],[inner,HIGH,0],[-inner,HIGH,0]);
  edge([-inner,.1,0],[-inner,.1,-DEEP],[-inner,HIGH-.05,-DEEP],[-inner,HIGH-.05,0]);
  edge([inner,.1,-DEEP],[inner,.1,0],[inner,HIGH-.05,0],[inner,HIGH-.05,-DEEP]);
  edge([-inner,.1,0],[inner,.1,0],[inner,.1,-DEEP],[-inner,.1,-DEEP]);
  edge([-inner,HIGH-.05,-DEEP],[inner,HIGH-.05,-DEEP],[inner,HIGH-.05,0],[-inner,HIGH-.05,0]);
  const shape=new THREE.BufferGeometry();
  shape.setAttribute("position",new THREE.Float32BufferAttribute(spots,3));
  shape.setAttribute("uv",new THREE.Float32BufferAttribute(marks,2));
  shape.setIndex(index);
  shape.computeVertexNormals();
  return shape;
}

/** The small lights of one rack. Which are lit, and when, follows from each rack's own `seed`. */
export function rackLights() {
  const spots: number[]=[], corners: number[]=[], which: number[]=[], index: number[]=[];
  for (let i=0;i<LIGHTS;i++) {
    const x=-.3+.6*speck(i,21), y=.25+2.3*(i+speck(i,22))/LIGHTS;
    for (const [cx,cy] of [[-1,-1],[1,-1],[1,1],[-1,1]] as const) { spots.push(x,y,-DEEP+.006); corners.push(cx,cy); which.push(i); }
    index.push(4*i,4*i+1,4*i+2,4*i,4*i+2,4*i+3);
  }
  const shape=new THREE.BufferGeometry();
  shape.setAttribute("position",new THREE.Float32BufferAttribute(spots,3));
  shape.setAttribute("corner",new THREE.Float32BufferAttribute(corners,2));
  shape.setAttribute("which",new THREE.Float32BufferAttribute(which,1));
  shape.setIndex(index);
  const look=new THREE.ShaderMaterial({
    fog:true,uniforms:{...THREE.UniformsUtils.clone(THREE.UniformsLib.fog),time:{value:0},wave:WAVE},
    // Far away they stay about as wide as a dot of the screen, so they never flicker out.
    vertexShader:`attribute vec2 corner; attribute float which, seed; uniform float time; varying vec3 tint; varying float shown;
      ${SWEEP}
      #include <fog_pars_vertex>
      float roll(float n){ return fract(sin(n*12.9898+seed*78.233)*43758.5453); }
      void main(){
        vec4 mvPosition=viewMatrix*modelMatrix*instanceMatrix*vec4(position,1.);
        // The end of the story: all dark, and then rack by rack from one of them, both ways.
        float at=(modelMatrix*instanceMatrix*vec4(position,1.)).x, crest=max(0.,swept(at,0.,1.)-1.);
        float size=max(.007,-mvPosition.z*.0011)*(1.+1.7*crest);
        mvPosition=viewMatrix*modelMatrix*instanceMatrix*vec4(position+vec3(corner*size,0.),1.);
        float kind=roll(which+.5), busy=roll(which+9.);
        float lit=busy<.45 ? 1. : step(.35,fract(time*(.3+1.4*busy)+roll(which+3.)));
        tint=(kind<.62 ? vec3(.25,1.,.5) : kind<.93 ? vec3(.3,.65,1.) : vec3(1.,.6,.15))*(.12+.95*lit);
        tint=mix(tint,tint*.2+vec3(.45,1.15,.8)*(.55+2.2*crest),wave.z);
        shown=min(1.,swept(at,.015,0.));
        gl_Position=projectionMatrix*mvPosition;
        #include <fog_vertex>
      }`,
    fragmentShader:`varying vec3 tint; varying float shown;
      #include <fog_pars_fragment>
      void main(){ gl_FragColor=vec4(tint,1.);
        #include <colorspace_fragment>
        #include <fog_fragment>
        gl_FragColor.rgb*=shown;
      }`,
  });
  return {shape,look};
}

// ---- The ones that are not like the others ----

/** Something flat on the front of a rack: a screen, or paper, as bright as it was drawn. */
export function panel(parent: THREE.Object3D,map: THREE.Texture,wide: number,high: number,x: number,y: number,z=.012) {
  const mesh=put(parent,new THREE.PlaneGeometry(wide,high),new THREE.MeshBasicMaterial({map,toneMapped:false}),x,y,z);
  mesh.castShadow=mesh.receiveShadow=false;
  return mesh;
}

/** A sheet of paper with words on it. Somebody else may have written `below` them, along the foot, with a pen of their own. */
const HAND="'Segoe Print','Comic Sans MS',cursive,sans-serif";
export function paper(parent: THREE.Object3D,text: string,{x=0,y=1.45,wide=.34,high=.34,size=44,color="#f7e27a",lean=0,below=""}={}) {
  const map=picture(512,Math.round(512*high/wide),pen=>{
    pen.fillStyle=color; pen.fillRect(0,0,512,2000);
    pen.fillStyle="#00000014"; pen.fillRect(0,0,512,46);
    pen.fillStyle="#2b2a26";
    pen.textBaseline="top";
    // As large as it can be on this sheet, up to `size`.
    let tall=size;
    pen.globalAlpha=0;
    for (;tall>24;tall-=3) {
      pen.font=tall+"px "+HAND;
      const fits=text.split(/\s/).every(word=>pen.measureText(word).width<450);
      if (fits && write(pen,text,34,66,450,tall*1.28)<512*high/wide-(below ? 120 : 14)) break;
    }
    pen.globalAlpha=1;
    write(pen,text,34,66,450,tall*1.28);
    if (!below) return;
    // Thick, round, and not quite level, as with something that has no fingers.
    pen.translate(150,512*high/wide-92);
    pen.rotate(-.06);
    pen.fillStyle=pen.strokeStyle="#b3322a";
    pen.lineWidth=3;
    pen.font="italic 700 62px 'Segoe Print','Comic Sans MS',cursive,serif";
    pen.fillText(below,0,0);
    pen.strokeText(below,0,0);
  });
  const sheet=panel(parent,map,wide,high,x,y);
  sheet.rotation.z=lean;
  return sheet;
}

function plain(kind=1) {
  const rack=new THREE.Group();
  put(rack,rackShape(kind),rackLook()).castShadow=false;
  return rack;
}

/** What is on the two screens. Drawn again only when it changes. */
const screen={canvas:null as THREE.CanvasTexture | null,shows:""};
const plate={canvas:null as THREE.CanvasTexture | null,shows:"?"};

function redraw(on: typeof screen,shows: string,draw: (pen: CanvasRenderingContext2D,wide: number,high: number)=>void) {
  if (!on.canvas || on.shows===shows) return;
  on.shows=shows;
  const canvas=on.canvas.image as HTMLCanvasElement, pen=drawOn(canvas);
  pen.clearRect(0,0,canvas.width,canvas.height);
  draw(pen,canvas.width,canvas.height);
  on.canvas.needsUpdate=true;
}

const NOTE=`You found the back room. Well done.

A person wanted a trail with rattlesnakes on it, and asked me to help. The person said when it was fun and when it was ridiculous, and was usually right. I wrote things down, and moved a great many rocks.

None of this was here before. I hope you liked it. Mind the snake.`;

/** How far a server is pulled out for the snake, and how high. */
const OUT=.62, SHELF=1;

/** Bare metal, and all that is drawn together with it. */
const SMOOTH={roughness:.4,metalness:.3};

/** Where the empty slot is, and the small lamp beside it. */
export const SLOT_HIGH=1.14, ASKS=new THREE.MeshBasicMaterial({color:0xffb04a,toneMapped:false});
/** The notes about a coffee machine, on both sides. Somebody adds one each time round. */
const STUCK: { sheet: THREE.Object3D; after: string }[]=[];
const later=(sheet: THREE.Object3D,after: string)=>{ STUCK.push({sheet,after}); };
export function stickNotes(known: string[]) { for (const {sheet,after} of STUCK) sheet.visible=known.includes(after); }

export const oddRacks={
  /** The one the robot is working on. */
  "robot-rack"() {
    const rack=plain(0);
    put(rack,new THREE.PlaneGeometry(.66,.2),matte(0x040506),0,.98,-DEEP+.004).castShadow=false;
    return rack;
  },
  "slot-rack"() {
    const rack=plain(2);
    // Dark, until somebody puts a server in it.
    put(rack,new THREE.PlaneGeometry(.7,.36),matte(0x8d979c,SMOOTH),0,1.55,-.004).castShadow=false;
    plate.canvas=picture(1024,480,()=>{});
    plate.shows="?";
    panel(rack,plate.canvas,.64,.3,0,1.55,.004);
    // The only empty place in all these racks, with rails, and a lamp that asks.
    put(rack,new THREE.PlaneGeometry(.62,.17),matte(0x040506,SMOOTH),0,SLOT_HIGH,-DEEP+.004).castShadow=false;
    for (const s of [-1,1]) put(rack,new THREE.BoxGeometry(.012,.02,DEEP),matte(0xcbd2d5,SMOOTH),s*.246,SLOT_HIGH,-DEEP/2).castShadow=false;
    for (const y of [-.09,.09]) put(rack,new THREE.BoxGeometry(.62,.008,.02),matte(0xe0b03e,SMOOTH),0,SLOT_HIGH+y,-DEEP+.012).castShadow=false;
    put(rack,new THREE.CircleGeometry(.011,18),ASKS,.345,SLOT_HIGH,.003).castShadow=false;
    return weld(rack);
  },
  "snake-rack"() {
    const built=plain(1), steel=matte(0x9aa4a9,{roughness:.42,metalness:.22}), dark=matte(0x23292d,SMOOTH), rail=matte(0xcbd2d5,SMOOTH), mid=(OUT-DEEP)/2;
    // One server, pulled out as far as it goes. It works hard, so it is warm.
    put(built,new RoundedBoxGeometry(.68,.092,OUT+DEEP-.02,2,.007),steel,0,SHELF-.046,mid-.008);
    put(built,new RoundedBoxGeometry(.7,.1,.022,2,.006),dark,0,SHELF-.05,OUT-.01);
    for (const s of [-1,1]) {
      put(built,new THREE.BoxGeometry(.014,.026,OUT+DEEP),rail,s*.35,SHELF-.05,mid-.012);
      const grip=new THREE.TubeGeometry(new THREE.CatmullRomCurve3([[0,-.032,0],[0,-.03,.026],[0,0,.034],[0,.03,.026],[0,.032,0]].map(p=>new THREE.Vector3(...p as [number, number, number]))),14,.0052,8);
      put(built,grip,rail,s*.332,SHELF-.05,OUT);
    }
    const rack=weld(built);
    // Whoever wrote the label had met the snake.
    const front=put(rack,new THREE.PlaneGeometry(.62,.088),new THREE.MeshStandardMaterial({map:face("no snakes"),roughness:.5}),0,SHELF-.05,OUT+.002);
    front.castShadow=false;
    lamps(rack,[[.29,SHELF-.036,0x59f08f],[.29,SHELF-.064,0xffb04a]],OUT+.004);
    shade(rack,.72,.62,0,SHELF-.1);
    return rack;
  },
  /** Three racks wide, with a name, a screen, and a note. */
  "trail-rack"() {
    const rack=new THREE.Group(), wide=3*WIDE;
    put(rack,new THREE.PlaneGeometry(wide,HIGH),matte(0x2a3136),0,HIGH/2,0).castShadow=false;
    for (const x of [-1.17,-.47,.77,1.17]) put(rack,new THREE.PlaneGeometry(.03,HIGH),matte(0x4c565c),x,HIGH/2,.006).castShadow=false;
    // What does the work. It is the same as everywhere else in the hall.
    const works=new THREE.PlaneGeometry(.68,HIGH-.1), marks=works.attributes.uv!;
    for (let i=0;i<marks.count;i++) marks.setXY(i,(WORKS+.04+.92*marks.getX(i))/KINDS,.045+.945*marks.getY(i));
    put(rack,works,rackLook(),-.82,HIGH/2,.004).castShadow=false;
    lamps(rack,Array.from({length:18},(_,i)=>[-1.09+.028*(i%3)+(i%2 ? .47 : 0),.42+.118*i,i%5===2 ? 0xffb04a : 0x59f08f] as const),.007);
    panel(rack,picture(1024,128,pen=>{
      pen.fillStyle="#f3efe4"; pen.fillRect(0,0,1024,128);
      pen.fillStyle="#26221c"; pen.textAlign="center"; pen.textBaseline="middle";
      pen.font="700 92px system-ui,sans-serif"; pen.fillText("RATTLE TRAIL",512,68);
    }),1.12,.14,.15,2.36);
    screen.canvas=picture(1024,1152,()=>{});
    screen.shows="";
    panel(rack,screen.canvas,1.16,1.305,.15,1.58);
    // Taped on, by the one who made all this.
    const map=picture(512,900,pen=>{
      pen.fillStyle="#fbf8ef"; pen.fillRect(0,0,512,900);
      pen.fillStyle="#2b2a26"; pen.textBaseline="top";
      pen.font="36px Georgia,serif";
      const y=write(pen,NOTE,36,46,446,45);
      pen.font="italic 44px Georgia,serif";
      pen.fillText("Claude",36,y+16);
      pen.fillStyle="#d9775799"; pen.fillRect(196,0,120,30);
    });
    panel(rack,map,.4,.703,.97,1.5,.016).rotation.z=-.025;
    return rack;
  },
  "measure-rack"() {
    const rack=plain(2);
    paper(rack,"Giant snake:\n15 m.\nDecimal point??",{size:62,lean:.05,below:"He can stay."});
    return rack;
  },
  "east-notes"() {
    const rack=plain(0);
    paper(rack,"COFFEE\nMACHINE\nBROKEN",{y:1.72,size:78,lean:-.04});
    later(paper(rack,"NOBODY HERE DRINKS COFFEE",{x:.03,y:1.34,size:64,color:"#a8dcec",lean:.03}),"hello-again");
    later(paper(rack,"I liked the smell.",{x:-.06,y:1.03,wide:.24,high:.2,size:62,color:"#f4b9c6",lean:-.05}),"other-way");
    return rack;
  },
  "west-notes"() {
    const rack=plain(1);
    paper(rack,"WHO MOVED THE COFFEE MACHINE?",{y:1.72,size:64,lean:.04});
    later(paper(rack,"IT WAS IN THE WAY",{x:-.04,y:1.34,size:74,color:"#a8dcec",lean:-.03}),"hello-again");
    later(paper(rack,"SORRY",{x:.05,y:1.03,wide:.24,high:.2,size:90,color:"#a8dcec",lean:.05}),"other-way");
    return rack;
  },
};

/** The kind of rack that runs the trail. */
const WORKS=4;

/** Small lights that stay on: where, and in which color. */
function lamps(parent: THREE.Object3D,all: readonly (readonly [x: number, y: number, color: number])[],z: number) {
  const dot=new THREE.PlaneGeometry(.013,.009);
  for (const color of new Set(all.map(one=>one[2]))) {
    const spots=all.filter(one=>one[2]===color).map(([x,y])=>dot.clone().translate(x,y,0));
    put(parent,mergeGeometries(spots),new THREE.MeshBasicMaterial({color,toneMapped:false}),0,0,z).castShadow=false;
  }
}

/** The shadow that something throws on the rack below it, as the lamps here are all overhead. */
function shade(parent: THREE.Object3D,wide: number,high: number,x: number,top: number) {
  const map=picture(128,128,pen=>{
    const down=pen.createLinearGradient(0,0,0,128);
    down.addColorStop(0,"#000000d8"); down.addColorStop(.45,"#00000070"); down.addColorStop(1,"#00000000");
    pen.fillStyle=down; pen.fillRect(0,0,128,128);
    const across=pen.createLinearGradient(0,0,128,0);
    for (const [at,much] of [[0,0],[.12,1],[.88,1],[1,0]] as const) across.addColorStop(at,`rgba(0,0,0,${much})`);
    pen.globalCompositeOperation="destination-in"; pen.fillStyle=across; pen.fillRect(0,0,128,128);
  });
  const dark=put(parent,new THREE.PlaneGeometry(wide,high),new THREE.MeshBasicMaterial({map,color:0,transparent:true,depthWrite:false}),x,top-high/2,.003);
  dark.castShadow=false;
}

/** How many plain racks each of them stands in for. */
export const takes=(kind: string)=>kind==="trail-rack" ? 3 : 1;

/** The snake on its shelf, ready to stand at the rack's own place. */
export function shelfSnake() {
  const snake=sleeper(OUT/2+.02);
  snake.object.position.set(0,SHELF,OUT/2-.02);
  return snake;
}

/** Real people, and real code. A new page every 14 seconds. */
export function drawScreen({view}: Now,seconds: number) {
  const {hikers,snakes}=view.playing, page=PAGES[Math.floor(seconds/14)%PAGES.length]!;
  redraw(screen,hikers+" "+snakes+" "+page.file,(pen,wide,high)=>{
    pen.fillStyle="#0b1416"; pen.fillRect(0,0,wide,high);
    pen.textBaseline="top";
    pen.fillStyle="#8ff0e0"; pen.font="600 34px system-ui,sans-serif";
    pen.fillText("ON THE TRAIL NOW",48,44);
    pen.font="700 150px system-ui,sans-serif";
    pen.fillText(String(hikers+snakes),44,84);
    pen.fillStyle="#d6e4e2"; pen.font="36px system-ui,sans-serif";
    pen.fillText(hikers+(hikers===1 ? " hiker" : " hikers"),330,132);
    pen.fillText(snakes+(snakes===1 ? " snake" : " snakes"),330,180);
    pen.fillStyle="#2b4a4b"; pen.fillRect(48,268,wide-96,3);
    pen.fillStyle="#e8b36a"; pen.font="30px ui-monospace,Menlo,Consolas,monospace";
    pen.fillText(page.file,48,298);
    pen.font="30px ui-monospace,Menlo,Consolas,monospace";
    let y=368;
    for (const line of page.code.split("\n")) {
      const deep=line.search(/\S|$/), note=line.trimStart().startsWith("//");
      pen.fillStyle=note ? "#84a59b" : "#e2ece9";
      y=write(pen,line.trimStart(),48+16*deep,y,wide-96-16*deep,45);
    }
  });
}

/** A name in the slot, or nothing but the dark. */
export function drawSlot(name: string) {
  redraw(plate,name,(pen,wide,high)=>{
    pen.fillStyle=name ? "#0f2a2a" : "#050607"; pen.fillRect(0,0,wide,high);
    if (!name) return;
    pen.textAlign="center"; pen.textBaseline="middle";
    pen.fillStyle="#8ff0e0";
    pen.font="700 130px system-ui,sans-serif";
    pen.fillText(name,wide/2,high*.45,wide-80);
    for (let i=0;i<12;i++) { pen.fillStyle=i%5===4 ? "#ffb656" : "#5ff08c"; pen.fillRect(120+68*i,high*.8,34,18); }
  });
}
