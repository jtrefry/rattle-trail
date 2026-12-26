// Copyright 2026 James Trefry
// SPDX-License-Identifier: MIT

// The rock where the Pacers sleep. Somebody carved it before anybody can have
// been here: bells, Pacers, and very many rattlesnakes, on their way through a
// ring. There is frost in the lines, so nobody sees them until a Pacer lies in
// front of it with a whole evening of light in its belly. Then they walk.
import * as THREE from "three";
import { stony } from "../clad.ts";
import { AIR } from "../haze.ts";
import { hills, noise, rise, speck } from "../painter.ts";
import type { Now, Stage } from "../painter.ts";
import { cues, playing } from "../scene.ts";
import { drawOn } from "../../draw-on.ts";

/** How wide, how high, and how thick the rock is, in meters. Its face is to the north. */
const WIDE=7.6, HIGH=4.4, THICK=2.5;
/** The part of its face that is carved, and how high above the ground that begins. */
const FACE=6.6, TALL=3.1, FOOT=.55;
/** One picture of the walk, in dots. It repeats, so that it has no end. */
const LONG=2048, DEEP=448;

type Pen=CanvasRenderingContext2D;
const line=(pen: Pen,...spots: [number, number][])=>{ pen.beginPath(); spots.forEach(([x,y],i)=>i ? pen.lineTo(x,y) : pen.moveTo(x,y)); pen.stroke(); };
const round=(pen: Pen,x: number,y: number,r: number)=>{ pen.beginPath(); pen.arc(x,y,r,0,2*Math.PI); pen.stroke(); };

/** A rattlesnake that goes to the right, `long` dots of it, with its rattle up. The last one looks back. */
function snake(pen: Pen,x: number,y: number,long: number,kind: number,back=false) {
  const high=long*.075, waves=2+kind%2, spots: [number, number][]=[];
  for (let i=0;i<=40;i++) { const t=i/40; spots.push([x+long*t,y+high*Math.sin(2*Math.PI*waves*t+kind)*(1-.75*t**3)-long*.16*rise(.8,1,t)]); }
  pen.lineWidth=long*.05;
  line(pen,...spots);
  // The rattle: a stack of beads on the end of the tail, held up.
  const [tx,ty]=spots[0]!;
  pen.lineWidth=4;
  for (let k=0;k<5;k++) round(pen,tx-3-2.5*k,ty-7-8.5*k,5.4-.6*k);
  const [hx,hy]=spots[40]!, way=back ? -1 : 1, size=long*.055;
  pen.beginPath();
  pen.moveTo(hx-way*size*.5,hy-size*.8); pen.lineTo(hx+way*size*1.5,hy-size*.25); pen.lineTo(hx+way*size*1.5,hy+size*.25); pen.lineTo(hx-way*size*.5,hy+size*.8); pen.closePath(); pen.fill();
  pen.lineWidth=2.5;
  line(pen,[hx+way*size*1.5,hy],[hx+way*size*2.3,hy]);
  // Each has a pattern of its own.
  pen.lineWidth=3;
  if (kind%3===0) for (let i=6;i<34;i+=4) { const [a,b]=spots[i]!; line(pen,[a,b-high*.9-6],[a+6,b-high*.9-12],[a+12,b-high*.9-6]); }
}
function pacer(pen: Pen,x: number,y: number,s: number) {
  pen.lineWidth=6;
  // The roof with its three masts, the hem, and six legs.
  line(pen,[x-90*s,y-120*s],[x-62*s,y-168*s],[x-32*s,y-138*s],[x,y-182*s],[x+32*s,y-138*s],[x+62*s,y-170*s],[x+92*s,y-120*s]);
  for (let i=0;i<8;i++) { pen.beginPath(); pen.arc(x-79*s+22.6*s*i,y-120*s,11.3*s,0,Math.PI); pen.stroke(); }
  for (let i=0;i<6;i++) { const leg=x-72*s+29*s*i, bend=(i%2 ? 9 : -7)*s; line(pen,[leg,y-108*s],[leg+bend,y-58*s],[leg+bend*.3,y],[leg+bend*.3+9*s,y]); }
  for (const [mx,my] of [[-62,-168],[0,-182],[62,-170]] as const) line(pen,[x+mx*s,y+my*s],[x+mx*s,y+(my-24)*s],[x+(mx-20)*s,y+(my-17)*s],[x+mx*s,y+(my-10)*s]);
  // The neck, and a small head with two poles on it.
  pen.lineWidth=8;
  pen.beginPath(); pen.moveTo(x+90*s,y-120*s); pen.quadraticCurveTo(x+128*s,y-130*s,x+128*s,y-200*s); pen.stroke();
  pen.beginPath(); pen.ellipse(x+142*s,y-206*s,22*s,11*s,.25,0,2*Math.PI); pen.fill();
  pen.lineWidth=4;
  for (const by of [-4,6]) { line(pen,[x+(134+by)*s,y-214*s],[x+(130+by)*s,y-232*s]); round(pen,x+(130+by)*s,y-235*s,3); }
}
function bell(pen: Pen,x: number,y: number,r: number) {
  pen.lineWidth=5;
  round(pen,x,y-r*1.5,r);
  pen.lineWidth=3;
  for (const w of [.35,.75]) { pen.beginPath(); pen.ellipse(x,y-r*1.5,r*w,r,0,0,2*Math.PI); pen.stroke(); }
  line(pen,[x,y-r*.5],[x,y]);
  for (const side of [-1,1]) line(pen,[x,y],[x+side*r*.8,y-r*.45],[x+side*r*.9,y-r*.2]);
}

/** All of them in a row, in the order in which they go. */
function procession() {
  const canvas=document.createElement("canvas");
  canvas.width=LONG; canvas.height=DEEP;
  const pen=drawOn(canvas), floor=DEEP-34;
  pen.strokeStyle=pen.fillStyle="#fff";
  pen.lineCap=pen.lineJoin="round";
  pacer(pen,420,floor,1.42); pacer(pen,1420,floor-6,1.18);
  for (const [x,r] of [[90,34],[172,24],[720,38],[1130,28],[1200,38],[1735,32]] as const) bell(pen,x,floor,r);
  // Under the Pacers, over them, before them, and behind them.
  const row: [x: number, y: number, long: number][]=[[250,8,190],[330,52,120],[770,2,230],[860,-46,170],[800,-104,210],[1000,-150,190],[1020,-6,110],[1280,10,180],[1370,58,130],[1560,-120,220],[1590,-40,160],[1790,-2,190],[1810,-90,170],[640,-250,200],[90,-170,210],[60,-262,160],[1130,-262,200]];
  row.forEach(([x,y,long],i)=>snake(pen,x,floor+y-14-(y>0 ? y*1.3 : 0),long,i));
  snake(pen,1900,floor-190,128,3,true);
  // The ground that they walk on.
  pen.lineWidth=4;
  line(pen,...Array.from({length:65},(_,i)=>[i*LONG/64,floor+10+5*Math.sin(i*Math.PI/8)] as [number, number]));
  const picture=new THREE.CanvasTexture(canvas);
  picture.wrapS=THREE.RepeatWrapping;
  picture.anisotropy=8;
  return picture;
}

function stone() {
  const shape=new THREE.BoxGeometry(WIDE,HIGH,THICK,38,22,12), at=shape.attributes.position!, shades=new Float32Array(3*at.count);
  for (let i=0;i<at.count;i++) {
    let x=at.getX(i), y=at.getY(i), z=at.getZ(i);
    const [a,b,c]=[Math.abs(x)/(WIDE/2),Math.abs(y)/(HIGH/2),Math.abs(z)/(THICK/2)], up=rise(-.5,1,y/(HIGH/2)), front=z<-THICK/2+.01;
    const worn=.13*hills(y*1.1+x*.4,z*1.3+x*.8,2)+.05*noise(y*5,z*5+x*4);
    // Its top is broken off in a slope, and its sides lean in.
    y+=up*(.42*Math.sin(x*.55+.6)+.3*noise(x*.9,z*.8))-(y>0 ? .5*rise(.62,1,a)**2 : 0);
    x*=1-.07*up; x+=worn*(a>.98 ? 2 : .4);
    const edge=rise(.8,1,a)*rise(.72,1,Math.max(b,c));
    z*=1-.22*edge;
    // The face was made flat, all but the rim of it.
    if (front) z+=.16*rise(.84,.97,Math.max(a,b))*(.6+noise(x*2,y*2))+.02*noise(x*2.3,y*2.3); else z+=worn;
    at.setXYZ(i,x,y,z);
    const shade=(.62+.5*rise(-.95,-.45,y/(HIGH/2)))*(front && Math.max(a,b)<.86 ? .82 : 1)*(1+.12*noise(x*3,y*3+z*3));
    shades.set([shade*1.02,shade*.94,shade*.92],3*i);
  }
  shape.setAttribute("color",new THREE.BufferAttribute(shades,3));
  shape.computeVertexNormals();
  return shape;
}

export function carvings(stage: Stage) {
  const at=stage.realm.things.find(one=>one.kind==="carvings")?.at[0];
  if (!at) return ()=>{};
  const [x,z]=at, {group,height,sound,glance}=stage, floor=height(x,z), all=new THREE.Group();
  all.position.set(x,floor,z);
  const rock=new THREE.Mesh(stone(),stony("vesper-rock",{size:2.6,deep:1.3,black:.3}));
  rock.position.y=HIGH/2-.3;
  rock.castShadow=rock.receiveShadow=true;
  rock.name="carvings";
  all.add(rock);
  const look=new THREE.ShaderMaterial({
    transparent:true,depthWrite:false,polygonOffset:true,polygonOffsetFactor:-2,polygonOffsetUnits:-2,
    uniforms:{...AIR,walk:{value:procession()},gone:{value:0},shines:{value:0},steps:{value:0},known:{value:0},beat:{value:0}},
    vertexShader:"varying vec2 on;varying float away;void main(){on=uv;vec4 p=modelViewMatrix*vec4(position,1.);away=-p.z;gl_Position=projectionMatrix*p;}",
    fragmentShader:`uniform sampler2D walk;uniform float gone,shines,steps,known,beat;varying vec2 on;varying float away;
      float chip(vec2 p){return fract(sin(dot(floor(p),vec2(127.1,311.7)))*43758.5453);}
      float soft(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(chip(i),chip(i+vec2(1.,0.)),f.x),mix(chip(i+vec2(0.,1.)),chip(i+1.),f.x),f.y);}
      const vec2 SIZE=vec2(${FACE.toFixed(2)},${TALL.toFixed(2)});
      const float LONG=${(LONG/DEEP*TALL*.9).toFixed(3)};
      void main(){
        vec2 at=on*SIZE,ring=vec2(5.05,1.22);
        float r=length((at-ring)*vec2(1.15,1.)),inside=smoothstep(1.02,.98,r);
        // They go to the right, and into the ring, and each of them bobs as it walks.
        float along=at.x/LONG-gone,bob=.012*steps*sin(along*60.+beat*4.);
        vec2 w=vec2(along,(at.y-.1)/(TALL_)+bob);
        float figures=w.y>0.&&w.y<1. ? texture2D(walk,w).r : 0.;
        figures*=at.x<ring.x ? 1. : 0.;
        // A ring of cut stones, and what is on the other side of it.
        float turn=atan(at.y-ring.y,at.x-ring.x)*5.0930,stones=smoothstep(.035,.012,abs(r-1.05))+smoothstep(.035,.012,abs(r-1.3));
        stones=max(stones,smoothstep(1.05,1.08,r)*smoothstep(1.3,1.27,r)*smoothstep(.06,.02,abs(fract(turn)-.5)));
        float rays=0.;
        if (r>1.42) { float a=fract(turn*.5)-.5;rays=smoothstep(.07,.03,abs(a))*smoothstep(1.45,1.5,r)*smoothstep(1.95,1.8,r)*step(ring.x-.2,at.x); }
        float cut=max(max(figures*(1.-.75*inside),stones),rays);
        // It was all done with a stone on a stone, and that was long ago.
        cut*=smoothstep(.12,.34,soft(on*vec2(90.,44.))*.6+soft(on*vec2(260.,120.))*.4);
        float comes=smoothstep(-.12,.04,shines*1.2-on.x),flicker=.85+.15*sin(beat*2.3+on.x*9.);
        vec3 color=mix(vec3(.035,.02,.025),vec3(1.9,1.02,.42)*flicker,comes);
        color=mix(color,vec3(.12,.55,.75)*(.5+.4*sin(r*16.-beat*3.)),inside*(1.-stones));
        float a=cut*max(comes,.62*known);
        a=max(a,inside*comes*(.25+.5*steps));
        // Where the light falls, the stone itself is a little lit.
        a=max(a,comes*.09*smoothstep(0.,.35,on.x)*smoothstep(1.,.7,on.x)*smoothstep(0.,.4,on.y)*smoothstep(1.,.6,on.y));
        gl_FragColor=vec4(color,a*smoothstep(60.,30.,away)*smoothstep(0.,.06,on.x)*smoothstep(1.,.94,on.x)*smoothstep(0.,.05,on.y)*smoothstep(1.,.93,on.y));
        #include <tonemapping_fragment>
        #include <colorspace_fragment>
      }`.replace("TALL_",(TALL*.9).toFixed(3)),
  });
  const face=new THREE.Mesh(new THREE.PlaneGeometry(FACE,TALL),look);
  face.rotation.y=Math.PI;
  face.position.set(0,FOOT+TALL/2-.1,-THICK/2-.035);
  face.raycast=()=>{};
  all.add(face);
  group.add(all);
  stage.solid.push(rock);
  const cue=cues(), {uniforms}=look;
  return (now: Now)=>{
    const scene=playing(now,"carvings"), near=Math.hypot(now.focus.x-x,now.focus.z-z)<70;
    all.visible=near;
    if (!near) return;
    const ends=scene ? scene.ending(5) : 0;
    uniforms.known!.value=now.there.known.includes("carvings") ? 1 : 0;
    uniforms.shines!.value=scene ? scene.through("shines",5)*ends : 0;
    uniforms.steps!.value=scene ? scene.through("walks",2)*ends : 0;
    // They only ever go forward, also for whoever asked for less motion: then they stand.
    uniforms.gone!.value=scene && !now.still ? .045*Math.max(0,scene.since("walks")) : 0;
    uniforms.beat!.value=now.time;
    cue(scene,"shines",()=>{
      if (scene?.mine) glance(Math.atan2(now.focus.x-x,now.focus.z-z),.12);
      [196,220,262,294,330,392].forEach((hz,i)=>sound.tone(hz,2.6,.035,"sine",hz,.75*i));
    },.2);
    cue(scene,"walks",()=>{ for (let i=0;i<9;i++) { sound.shake(.05+.02*speck(i,2),.8*(speck(i,3)-.5),1.1); sound.rustle(.3,.03,500+90*i,.5+.7*i); } },.4);
  };
}
