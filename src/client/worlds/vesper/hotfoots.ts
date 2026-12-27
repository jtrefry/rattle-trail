// SPDX-License-Identifier: MIT

// Hotfoots, who live in the hot sand. In the Namib there is a lizard that lifts
// two feet at a time, then the other two, because the ground is too hot for
// four. When it is startled it dives, and swims away under the sand. So do
// these. The furrow shows where one goes, and a head shows where it has got to.
//
// The sun stands low, and shade is worth having. Whoever keeps still long
// enough has a shadow with somebody in it, and then somebody behind them. They
// stand in it one after the other, as long as it is, like people in a queue.
import * as THREE from "three";
import { mergeGeometries } from "three/addons/utils/BufferGeometryUtils.js";
import { rework } from "../../rework.ts";
import { loft } from "../loft.ts";
import { noise, phone, rise, speck } from "../painter.ts";
import type { Now, Painter, Stage } from "../painter.ts";
import { grained, limb, lump } from "../props.ts";
import { between, flock, piece, TURNS } from "./flock.ts";
import type { Shades } from "./flock.ts";
import type { Passer } from "./passers.ts";

/** They are drawn this far away, in meters, and there is one in some of the squares this wide. */
const SEEN=30, SQUARE=9.5, MOST=phone ? 7 : 13;
/** The way that a shadow falls, and how far apart they stand in it. */
const SHADE={east:.995,south:.1}, ROOM=.42;
const BODY=0, LEG=1, TAIL=2, HEAD=3, EYE=4, TALL=1.5;

/** More rings between these, on a soft line through all of them. */
const filled=(rings: readonly (readonly number[])[],many: number)=>Array.from({length:many},(_,i)=>{
  const at=i/(many-1)*(rings.length-1), k=Math.min(rings.length-2,Math.floor(at)), t=at-k, ring=(n: number)=>rings[Math.max(0,Math.min(rings.length-1,n))]!;
  return ring(k).map((_one,n)=>{ const [a,b,c,d]=[-1,0,1,2].map(m=>ring(k+m)[n]!) as [number,number,number,number]; return b+.5*t*(c-a+t*(2*a-5*b+4*c-d+t*(3*(b-c)+d-a))); });
});

function hotfoot() {
  const shade=new THREE.Color(), sand=new THREE.Color(0xd99a66), pale=new THREE.Color(0xf6dcb8), rust=new THREE.Color(0x7c3a28), gold=new THREE.Color(0xe8a93a), ink=new THREE.Color(0x160b08), around=phone ? 7 : 14;
  // Pale below, and bars over the back that break up when it lies in the sand.
  const skin: Shades=(x,y,z)=>shade.copy(sand).lerp(pale,rise(.052,.034,y)).lerp(rust,.85*rise(.056,.07,y)*rise(.1,.55,Math.sin(z*92)+.9*noise(x*60+3,z*45))).lerp(pale,.6*rise(.02,.026,Math.abs(x))*rise(.03,.024,Math.abs(x))*rise(.05,.06,y));
  const rings=(all: number[][],many: number)=>loft(filled(all,phone ? all.length : many).map(([z,wide,high,y])=>({at:[0,y!,z!],wide:Math.max(.002,wide!),high:Math.max(.002,high!)})),{around});
  const all=[
    piece(rings([[-.112,.008,.008,.046],[-.085,.023,.019,.047],[-.05,.036,.025,.05],[-.005,.044,.028,.053],[.035,.04,.026,.055],[.062,.029,.021,.058],[.09,.02,.016,.061],[.1,.01,.009,.061]],20),BODY,[0,0,0],skin),
    // A nose like a shovel, and cheeks behind it.
    piece(rings([[.066,.016,.013,.061],[.082,.027,.02,.063],[.102,.032,.022,.066],[.122,.027,.019,.066],[.142,.021,.013,.061],[.16,.016,.006,.054],[.172,.007,.002,.05]],15),HEAD,[0,.06,.08],skin),
    piece(limb([[0,.047,-.08],[0,.043,-.12],[.004,.028,-.2],[.012,.018,-.28],[.02,.022,-.35]],.02,along=>.0022+.019*(1-along)**1.5,phone ? 5 : 8,phone ? 6 : 14),TAIL,[0,.047,-.09],skin),
  ];
  for (const side of [-1,1]) {
    // An eye on each side, on a little hill, so that it can see over the sand.
    all.push(piece(new THREE.SphereGeometry(.0125,phone ? 6 : 9,phone ? 5 : 7).translate(side*.0205,.079,.106),HEAD,[0,.06,.08],skin));
    all.push(piece(new THREE.SphereGeometry(.0088,phone ? 6 : 10,phone ? 5 : 8).translate(side*.0268,.0815,.1085),EYE,[0,.06,.08],(x,y,z)=>shade.copy(Math.hypot(1.7*(z-.1095),.6*(y-.0815))<.0045 || Math.abs(x)<.0275 ? ink : gold)));
    for (const [z,far,pair] of [[.05,.085,side],[-.062,-.03,-side]] as const) {
      // Long toes that point out, and `pair` says which two go up together.
      all.push(piece(limb([[side*.022,.054,z],[side*.05,.064,z*.7+far*.3],[side*.072,.054,(z+far)/2],[side*.088,.014,far],[side*.1,.005,far+.009]],.0135,along=>.013-.0072*along+.003*rise(.55,.4,Math.abs(along-.3)),phone ? 4 : 7,phone ? 5 : 11),LEG,[pair,.055,z],skin));
      for (const toe of phone ? [0] : [-1,-.35,.3,1]) {
        const way=side*(1.05-.5*Math.abs(toe)), ahead=.35+.95*toe, long=.034-.007*Math.abs(toe);
        all.push(piece(limb([[side*.096,.006,far+.006],[side*.096+.55*long*way,.008,far+.006+.55*long*ahead],[side*.096+long*way,.002,far+.006+long*ahead]],.0046,.0014,phone ? 3 : 5,phone ? 2 : 4),LEG,[pair,.055,z],skin));
      }
    }
  }
  return mergeGeometries(all)!.scale(TALL,TALL,TALL);
}

/** `stance` is how high it holds its feet, how fast it runs, how deep it is in the sand, and its own time. `looks` is where its head is turned. */
const skinned=()=>rework(new THREE.MeshLambertMaterial({vertexColors:true}),"hotfoot",shader=>{
  shader.fragmentShader="varying vec3 scaleAt;varying float eyed;\n"+shader.fragmentShader.replace("#include <color_fragment>",`#include <color_fragment>
    // Small round scales in rows, each row half a step on, and each scale a little different.
    vec2 rows_=vec2(scaleAt.y*150.,scaleAt.x*10.5);rows_.y+=.5*mod(floor(rows_.x),2.);
    vec2 cell_=floor(rows_),in_=fract(rows_)-.5;
    float fine_=1.-smoothstep(.35,.9,max(fwidth(rows_.x),fwidth(rows_.y))),each_=fract(sin(dot(cell_,vec2(12.7,78.2)))*437.5);
    diffuseColor.rgb*=mix(1.,mix(1.12,.5,smoothstep(.12,.52,length(in_-vec2(.1,0.))))*(.86+.28*each_),fine_*(1.-eyed));`).replace("#include <emissivemap_fragment>",`#include <emissivemap_fragment>
    vec3 look_=normalize(vViewPosition);
    totalEmissiveRadiance+=eyed*vec3(.8)*smoothstep(.94,.97,dot(normalize(vNormal),normalize(look_+vec3(-.4,.8,.1))));`);
  shader.vertexShader=`attribute vec4 joint,stance;attribute float looks;varying vec3 scaleAt;varying float eyed;${TURNS}
`+shader.vertexShader.replace("#include <beginnormal_vertex>",`#include <beginnormal_vertex>
    mat3 turns=mat3(1.);vec3 hinge=joint.xyz*${TALL.toFixed(1)};
    if(joint.w>2.5)turns=about(looks)*across(-.25*stance.x);
    else if(joint.w>1.5)turns=about(.35*sin(stance.w*3.)+.5*stance.y*sin(stance.w*17.))*across(.45*stance.x);
    objectNormal=turns*objectNormal;`).replace("#include <begin_vertex>",`#include <begin_vertex>
    eyed=step(3.5,joint.w);
    // How far round the body, and how far along it. On a leg, along is out.
    scaleAt=joint.w>.5&&joint.w<1.5?vec3(position.y*30.+position.z*12.,position.x,0.):vec3(1.9*position.x/max(.03,length(position.xy-vec2(0.,.08)))+position.y*14.,position.z,0.);
    if(joint.w>.5&&joint.w<1.5){
      float beat=sin(stance.w*${(Math.PI*.9).toFixed(3)}),up=smoothstep(.0,.5,beat*joint.x),low=1.-smoothstep(.02,.09,position.y);
      transformed.y+=low*.075*stance.x*up*(1.-stance.y);
      float runs=sin(stance.w*26.)*joint.x;
      transformed.y+=low*.03*stance.y*max(0.,runs);
      transformed.z+=low*.06*stance.y*cos(stance.w*26.)*joint.x;
    }else transformed=hinge*vec3(joint.w>1.5?1.:0.)+turns*(transformed-hinge*vec3(joint.w>1.5?1.:0.));
    // On the two feet that are down it stands as high as it can.
    transformed.y+=.028*stance.x;
    // Nose first, and the tail last of all.
    transformed.y-=stance.z*(.16+.5*smoothstep(-.35,.25,transformed.z));`);
});

interface Hotfoot {
  key: string; seed: number;
  home: { x: number; z: number }; x: number; z: number; facing: number;
  /** Where it goes, if anywhere, and whether under the sand. */
  to: { x: number; z: number } | null; under: boolean;
  deep: number; run: number; feet: number; time: number; looks: number; wait: number;
  /** Its place in somebody's shadow. */
  shade: Passer | null;
}

let up: ReturnType<NonNullable<Painter["around"]>>=[];
/** Those that can be seen now, for whoever looks at one. */
export const standing=()=>up;

/** `hot(x, z)` is from 0 to 1, how likely one lives there. */
export function hotfoots({group,height,sound}: Stage,hot: (x: number,z: number) => number) {
  const shape=hotfoot(), stance=new THREE.InstancedBufferAttribute(new Float32Array(4*MOST),4), looks=new THREE.InstancedBufferAttribute(new Float32Array(MOST),1);
  shape.setAttribute("stance",stance);
  shape.setAttribute("looks",looks);
  const all=flock(group,"hotfoots",shape,skinned(),MOST);
  // What the sand does over one that swims, and what it leaves for a moment.
  const RIDGES=phone ? 26 : 54, ridge=lump(.16,5,.2,phone ? 1 : 2).scale(1,.42,1.25), sand=new THREE.MeshLambertMaterial({color:0xc98d62}), furrow=flock(group,"furrow",ridge,rework(sand,"grain",grained),RIDGES);
  const trail=Array.from({length:RIDGES},()=>({x:0,z:0,way:0,age:99,size:1}));
  const known=new Map<string, Hotfoot>();
  let next=0;
  /** Everybody whose home is near. */
  function near(x: number,z: number) {
    const reach=Math.ceil(SEEN/SQUARE), i=Math.floor(x/SQUARE), j=Math.floor(z/SQUARE);
    for (let a=i-reach;a<=i+reach;a++) for (let b=j-reach;b<=j+reach;b++) {
      const key=a+","+b;
      if (known.has(key)) continue;
      const hx=(a+.15+.7*speck(a,b*3+5))*SQUARE, hz=(b+.15+.7*speck(a*5+7,b))*SQUARE;
      if (Math.hypot(hx-x,hz-z)>SEEN || speck(a*3+1,b*7+2)>.62*hot(hx,hz)) continue;
      const seed=1+Math.floor(speck(a,b)*900);
      known.set(key,{key,seed,home:{x:hx,z:hz},x:hx,z:hz,facing:6.28*speck(seed,1),to:null,under:false,deep:0,run:0,feet:0,time:speck(seed,2)*9,looks:0,wait:0,shade:null});
    }
    for (const [key,one] of known) if (Math.hypot(one.x-x,one.z-z)>SEEN+9) known.delete(key);
  }
  function dive(one: Hotfoot,x: number,z: number,away: number) {
    one.to={x,z};
    one.under=true;
    one.shade=null;
    if (away<16) sound.rustle(.32,.05*(1-away/18),2300);
  }
  function live(one: Hotfoot,passers: readonly Passer[],focus: { x: number; z: number },dt: number) {
    const away=Math.hypot(one.x-focus.x,one.z-focus.z);
    one.time+=dt;
    one.wait-=dt;
    let worst: Passer | null=null, gap=Infinity;
    for (const all of passers) {
      const off=Math.hypot(all.x-one.x,all.z-one.z)-(all.snake ? 1.5 : 0);
      if (off<gap) { gap=off; worst=all; }
    }
    const scared=worst && worst!==one.shade && gap<(worst.pace>4.6 ? 7 : worst.pace>.35 ? 4.2 : worst.snake ? 2 : 1), left=one.shade && one.shade.pace>.35;
    if (worst && (scared || left) && !(one.under && one.to)) {
      // Away, and a little to one side, so that nobody can say where it will come up.
      const flee=Math.atan2(one.x-worst.x,one.z-worst.z)+1.5*(speck(one.seed,Math.floor(one.time*3))-.5), far=4+4*speck(one.seed,Math.floor(one.time*5));
      dive(one,one.x+far*Math.sin(flee),one.z+far*Math.cos(flee),away);
      one.wait=5+4*speck(one.seed,Math.floor(one.time));
    }
    // Shade, and nobody in it yet.
    if (!one.to && !one.shade && one.wait<0) {
      const host=passers.find(all=>!all.snake && all.still>7 && Math.hypot(all.x-one.x,all.z-one.z)<17);
      if (host) {
        const place=[...known.values()].filter(other=>other.shade===host).length;
        if (place<6) { one.shade=host; one.wait=1.5; one.to={x:host.x+SHADE.east*(.75+ROOM*place),z:host.z+SHADE.south*(.75+ROOM*place)}; one.under=false; }
      } else if (Math.hypot(one.x-one.home.x,one.z-one.home.z)>10) one.to={...one.home};
      else if (speck(one.seed,Math.floor(one.time*2))<.012) one.to={x:one.home.x+5*(speck(one.seed,Math.floor(one.time)+1)-.5),z:one.home.z+5*(speck(one.seed,Math.floor(one.time)+2)-.5)};
    }
    let goes=0;
    if (one.to) {
      const dx=one.to.x-one.x, dz=one.to.z-one.z, left_=Math.hypot(dx,dz), pace=one.under ? 3.4*rise(.5,.95,one.deep) : 1.7, step=Math.min(left_,pace*dt);
      one.facing+=between(one.facing,Math.atan2(dx,dz))*Math.min(1,dt*10);
      if (left_>.001) { one.x+=dx/left_*step; one.z+=dz/left_*step; }
      goes=step/Math.max(dt,.001);
      if (one.under && goes>1) {
        const last=trail[(next+RIDGES-1)%RIDGES]!;
        if (Math.hypot(last.x-one.x,last.z-one.z)>.15) { trail[next]={x:one.x,z:one.z,way:one.facing,age:0,size:.8+.4*speck(next,one.seed)}; next=(next+1)%RIDGES; }
      }
      if (left_<.04) { one.to=null; one.under=false; }
    } else if (one.shade) one.facing+=between(one.facing,Math.atan2(-SHADE.east,-SHADE.south))*Math.min(1,dt*5);
    // It stays down for a moment after it has got there, and then looks who it was.
    const deep=one.under ? 1 : 0;
    one.deep+=(deep-one.deep)*Math.min(1,dt*(deep ? 9 : 2.6));
    one.run+=((goes>.2 && !one.under ? 1 : 0)-one.run)*Math.min(1,dt*9);
    one.feet+=((one.shade && !one.to ? 0 : 1)-one.feet)*Math.min(1,dt*3);
    const at=worst && gap<14 ? THREE.MathUtils.clamp(between(one.facing,Math.atan2(worst.x-one.x,worst.z-one.z)),-.9,.9) : .5*Math.sin(one.time*.6+one.seed);
    one.looks+=(at-one.looks)*Math.min(1,dt*7);
    return away;
  }
  return ({focus,dt,still}: Now,passers: readonly Passer[])=>{
    const step=Math.min(.1,dt);
    if (hot(focus.x,focus.z)>0 || known.size) near(focus.x,focus.z);
    let n=0;
    up=[];
    for (const one of known.values()) {
      const away=live(one,passers,focus,step);
      if (n>=MOST || one.deep>.985) continue;
      const size=(.8+.45*speck(one.seed,3))*(1-rise(SEEN-5,SEEN,away));
      stance.setXYZW(n,one.feet*(1-one.run),one.run,one.deep,still ? one.seed : one.time+one.seed);
      looks.setX(n,one.looks);
      all.place(n++,one.x,height(one.x,one.z)+.005,one.z,one.facing,size);
      if (one.deep<.3 && away<14) up.push(["hotfoot",one.x,one.z,.2,.3]);
    }
    all.done(n);
    stance.needsUpdate=looks.needsUpdate=true;
    let m=0;
    for (const one of trail) {
      if ((one.age+=step)>5) continue;
      furrow.place(m++,one.x,height(one.x,one.z)-.015-.06*rise(1.2,5,one.age),one.z,one.way,one.size*rise(0,.12,one.age));
    }
    furrow.done(m);
  };
}
