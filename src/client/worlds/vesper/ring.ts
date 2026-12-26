// Copyright 2026 James Trefry
// SPDX-License-Identifier: MIT

// The second ring, the one to Thaw. The eleven stones at its foot, where people
// go through, are as large as in every world. But behind them, beyond the last
// place where there is air, stands what they were made from: a ring of stone so
// large that the clouds go through it. Nobody knows, because it is always dark
// there. It is only a strip of sky that has no stars in it. On the one morning
// that there is, the light finds the top of it first, and runs down both sides.
//
// It is a kilometer away, and nothing is ever drawn that far off. So it stands
// in the sky, nearer and smaller by the same share, and looks just the same.
import * as THREE from "three";
import { drawOn } from "../../draw-on.ts";
import { AIR, HEAVEN } from "../haze.ts";
import { phone, rise, speck } from "../painter.ts";
import type { Now, Stage } from "../painter.ts";
import { cues, playing } from "../scene.ts";
import { SHEER } from "../vista.ts";
import { fallsOn } from "./light.ts";
import { litFor, weather } from "./sunrise.ts";

const X=6000, EAST=760;
/** Its middle, in meters, and its size. A fifth of it is in the ground. */
export const RING={x:X+EAST,y:120,z:60,outer:180,inner:144,deep:34};
/** What is farther than this is drawn at this distance. */
const REACH=140;
/** So long before the day comes to its foot, the first light is on its top. Whatever is high has the sun first. */
const FIRST=6.5;



/** Where its plate is, in radians up from the south side, how far from the middle, and how wide, in meters. */
const PLATE={turn:.62,out:162,wide:8};
/** A plate like the one under a certain ordinary stone in the valley. */
function plate() {
  const canvas=document.createElement("canvas"), pen=drawOn(canvas);
  canvas.width=1024; canvas.height=512;
  const shine=pen.createLinearGradient(0,0,1024,512);
  shine.addColorStop(0,"#b9b6a6"); shine.addColorStop(.45,"#efece0"); shine.addColorStop(1,"#9d9a8c");
  pen.fillStyle=shine; pen.fillRect(0,0,1024,512);
  // A thousand winters, and nobody to clean it.
  for (let i=0;i<900;i++) { pen.fillStyle=`rgba(${speck(i,1)<.5 ? "86,72,52" : "214,226,240"},${.05+.16*speck(i,2)})`; pen.beginPath(); pen.arc(1024*speck(i,3),512*speck(i,4)**.6,3+26*speck(i,5)**3,0,7); pen.fill(); }
  pen.strokeStyle="#4d4a42"; pen.lineWidth=9; pen.strokeRect(24,24,976,464);
  pen.fillStyle="#23221f"; pen.font="bold 62px ui-monospace,monospace"; pen.fillText("RING, STANDING, LARGE",80,126,860);
  pen.font="bold 112px ui-monospace,monospace"; pen.fillText("No. 0417-000002",80,268,864);
  for (let i=0,x=80;x<930;i++) { const w=4+Math.floor(9*speck(i,8)); pen.fillRect(x,322,w,96); x+=w+6+Math.floor(9*speck(i,9)); }
  for (const [x,y] of [[52,52],[972,52],[52,460],[972,460]] as const) { pen.beginPath(); pen.arc(x,y,11,0,7); pen.fill(); }
  const map=new THREE.CanvasTexture(canvas);
  map.colorSpace=THREE.SRGBColorSpace;
  map.anisotropy=8;
  const one=new THREE.Mesh(new THREE.PlaneGeometry(PLATE.wide,PLATE.wide/2),new THREE.MeshBasicMaterial({map,...SHEER}));
  one.rotation.y=-Math.PI/2;
  one.position.set(-RING.deep/2-.12,PLATE.out*Math.sin(PLATE.turn),PLATE.out*Math.cos(PLATE.turn));
  return one;
}

export function secondRing({sky,close,sound}: Stage) {
  const around=phone ? 110 : 198, {outer,inner,deep}=RING, spots: number[]=[], ways: number[]=[], faces: number[]=[];
  // Four sides, each flat, with an edge that many winters have made round. The far side is never seen.
  const side=(from: [number, number],to: [number, number],way: [out: number, ahead: number])=>{
    const first=spots.length/3;
    for (let i=0;i<=around;i++) {
      const turn=2*Math.PI*i/around, up=Math.sin(turn), south=Math.cos(turn);
      for (const [out,ahead] of [from,to]) { spots.push(ahead,out*up,out*south); ways.push(way[1],way[0]*up,way[0]*south); }
      if (i) { const a=first+2*i; faces.push(a-2,a-1,a, a,a-1,a+1); }
    }
  };
  const front=-deep/2, edge=2.8;
  side([inner,-front],[inner,front+edge],[-1,0]);
  side([outer,front+edge],[outer,-front],[1,0]);
  side([inner,front+edge],[inner+edge,front],[-.7,-.7]);
  side([outer-edge,front],[outer,front+edge],[.7,-.7]);
  side([inner+edge,front],[outer-edge,front],[0,-1]);
  const shape=new THREE.BufferGeometry().setAttribute("position",new THREE.Float32BufferAttribute(spots,3)).setAttribute("normal",new THREE.Float32BufferAttribute(ways,3)).setIndex(faces);
  const uniforms={...AIR,sun:{value:new THREE.Color()},shade:{value:new THREE.Color()},high:{value:0},line:{value:1e3},thin:{value:0},dark:{value:0}};
  const mesh=new THREE.Mesh(shape,new THREE.ShaderMaterial({
    ...SHEER,side:THREE.DoubleSide,uniforms,
    vertexShader:"varying vec3 on,facing,way;void main(){on=position;facing=normal;vec4 w=modelMatrix*vec4(position,1.);way=w.xyz-cameraPosition;gl_Position=projectionMatrix*viewMatrix*w;}",
    fragmentShader:`uniform vec3 sun,shade;uniform float high,line,thin,dark;varying vec3 on,facing,way;${HEAVEN}
      float hash(vec2 p){return fract(sin(dot(p,vec2(12.99,78.23)))*4375.5);}
      float soft(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(hash(i),hash(i+vec2(1,0)),f.x),mix(hash(i+vec2(0,1)),hash(i+1.),f.x),f.y);}
      /** How deep it is cut there: the joints of its eleven stones, and in each a row of scales. */
      float cut(vec2 at){
        float out_=length(at),turn=atan(at.y,at.x)/6.28318*11.,stone=fract(turn),across=(out_-${inner.toFixed(1)})/${(outer-inner).toFixed(1)};
        float joint=1.-smoothstep(.0,.012,min(stone,1.-stone));
        vec2 scale=vec2((fract(stone*5.)-.5)*1.,(across-.5)*1.5);
        float diamond=abs(scale.x)*1.15+abs(scale.y),mark=smoothstep(.40,.43,diamond)*(1.-smoothstep(.47,.50,diamond))+.7*(1.-smoothstep(.15,.19,diamond));
        float rims=1.-smoothstep(.0,.012,abs(abs(across-.5)-.40));
        return max(joint,max(mark*step(.09,stone)*step(stone,.91),rims));
      }
      void main(){
        vec3 look=normalize(way),toSun=normalize(airSun);
        toSun=normalize(vec3(toSun.xz*(cos(high)/max(.001,length(toSun.xz))),sin(high)).xzy);
        vec2 at=vec2(on.z,on.y);
        float ahead=step(facing.x,-.5)*step(length(at),${(outer-.1).toFixed(1)}),deep=ahead*cut(at),lean=ahead*(cut(at+vec2(.35,-.5))-deep)*(1.-smoothstep(.4,1.5,max(fwidth(at.x),fwidth(at.y))));
        // From far away nobody sees the small things, and there is nothing that flickers.
        float dot_=max(fwidth(at.x),fwidth(at.y)),fine=1.-smoothstep(.12,.6,dot_),mild=1.-smoothstep(.8,3.,dot_);
        float worn=mix(.35,soft(at*.075),.9)*.6+mix(.5,soft(at*.45),mild)*.3+mix(.5,soft(at*1.7),fine)*.25,streak=mix(.5,soft(vec2(at.x*.5,at.y*.05)),mild);
        float turn=atan(at.y,at.x)/6.28318*11.,joint=1.-smoothstep(.0,max(.012,dot_*.05),min(fract(turn),1.-fract(turn)));
        // Each of its stones came from another place in the same rock.
        vec3 stone=mix(vec3(.34,.27,.20),vec3(.56,.49,.38),worn)*(.8+.3*streak)*(.84+.3*hash(vec2(floor(turn),3.)))*(1.-.62*mix(.25*ahead,deep,mild))*(1.-.6*joint);
        // Whatever the snow of all that time has left on it.
        stone=mix(stone,vec3(.72,.80,.92),smoothstep(.35,.9,facing.y)*.85+.5*smoothstep(.75,1.05,worn+.4*(at.y+50.)/-160.));
        // The light comes down it as the sun comes up.
        float lit=smoothstep(line-9.,line+9.,on.y+6.*(worn-.5)),first=exp(-pow((on.y-line)/26.,2.))*step(line,280.);
        vec3 color=stone*(shade*lit*(.75+.25*facing.y)+lit*sun*max(0.,dot(facing,toSun)+.9*lean)*1.25);
        color+=stone*lit*first*vec3(3.2,1.7,.6);
        vec3 far=heaven(look);
        color=mix(color,far,thin);
        gl_FragColor=vec4(mix(far,color,lit),max(dark,lit));
        #include <tonemapping_fragment>
        #include <colorspace_fragment>
      }`,
  }));
  mesh.frustumCulled=false;
  sky.add(mesh);
  const number=plate(), away=new THREE.Vector3(), eye=new THREE.Vector3(), at=new THREE.Vector3(RING.x,RING.y,RING.z).add(number.position), from=at.clone().add(new THREE.Vector3(-8.2,-2.4,-3)), cue=cues();
  number.frustumCulled=false;
  mesh.add(number);
  return (now: Now)=>{
    // With somebody on every step of the stair, all of them go and read it. For everybody else, the ring just stands there.
    const read=playing(now,"serial");
    cue(read?.mine ? read : null,"goes",()=>{ sound.rustle(2.6,.12,700); sound.tone(1320,1.6,.04,"sine",1760,.2); });
    const goes=!read?.mine ? 0 : now.still ? Number(read.since("goes")>.3 && read.since("back")<0) : read.through("goes",2.6)*(1-read.through("back",2.2));
    if (goes) close(at,from,goes);
    const {camera}=now, lit=litFor(now,EAST), here=weather(now,EAST);
    away.set(RING.x,RING.y,RING.z).sub(eye.copy(camera.position).lerp(from,goes));
    const far=away.length(), share=Math.min(1,REACH/far);
    mesh.position.copy(away).multiplyScalar(share).add(camera.position).sub(sky.position);
    mesh.scale.setScalar(share);
    // Whoever is right in front of it sees it where it is, with the land before and behind it.
    for (const {material} of [mesh,number]) material.depthTest=material.depthWrite=share===1;
    uniforms.high.value=fallsOn(here,now.still,uniforms.sun.value,uniforms.shade.value);
    // While its top is lit, its foot is not yet: so it takes its light from later on.
    if (lit<4 && lit>-FIRST) { uniforms.sun.value.setRGB(1.35,.86,.45); uniforms.shade.value.setRGB(.3,.27,.36); uniforms.high.value=.25; }
    uniforms.line.value=320-420*rise(-FIRST,0,lit)+(lit<8 ? 0 : 420*(1-rise(-140,-20,here.meters)));
    uniforms.thin.value=.4*rise(150,1500,far);
    // In the dark it hides the stars, and is as black as what is between them.
    const morning=lit>-FIRST;
    uniforms.dark.value=morning ? 0 : 1-rise(-190,-60,now.there.dials[0]!-(now.focus.x-X));
    mesh.renderOrder=morning ? -16 : -18.9;
    number.renderOrder=-15.9;
    number.visible=morning && uniforms.line.value<number.position.y-12;
    number.material.color.copy(uniforms.sun.value).multiplyScalar(.45).add(uniforms.shade.value);
    mesh.visible=morning || uniforms.dark.value>0;
  };
}
