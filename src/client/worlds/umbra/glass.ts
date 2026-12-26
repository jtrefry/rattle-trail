// Copyright 2026 James Trefry
// SPDX-License-Identifier: MIT

// The crystals of the Shard Field. They are clear: what you see in one is the
// sky, the ground and the giant, bent, and the backs of its own faces. And
// they keep a sound. It runs up and down in there as a ring of light, for a
// few seconds, and then it comes out again.
import * as THREE from "three";
import { speck } from "../painter.ts";
import type { Now, Stage } from "../painter.ts";
import { put, rock } from "../props.ts";
import { play } from "./band.ts";
import { cry, echoes, heard, shade, X } from "./waves.ts";
import type { Cry } from "./waves.ts";

// ---- Their shape ----

/** Faces on one crystal at most: six sides, six at the point, and where it stands. */
const FACES=13;
/** Rows of the picture that holds the faces of every crystal: a direction, and how far out. */
const MOST=160;
const cells=new Float32Array(4*FACES*MOST), kinds=new THREE.DataTexture(cells,FACES,MOST,THREE.RGBAFormat,THREE.FloatType);
let made=0;

interface Cut { x?: number; z?: number; wide: number; tall: number; lean?: number; turn?: number; seed: number }

/** One crystal grew six faces, and none of them as fast as the next. */
function facesOf({x=0,z=0,wide,tall,lean=0,turn=0,seed}: Cut): THREE.Plane[] {
  const foot=new THREE.Vector3(x,-.12,z), axis=new THREE.Vector3(Math.sin(lean)*Math.sin(turn),Math.cos(lean),Math.sin(lean)*Math.cos(turn));
  const u=new THREE.Vector3(0,0,1).cross(axis).normalize(), v=new THREE.Vector3().crossVectors(axis,u), faces: THREE.Plane[]=[];
  const add=(way: THREE.Vector3,through: THREE.Vector3)=>faces.push(new THREE.Plane(way,way.dot(through)));
  for (let k=0;k<6;k++) {
    const by=k*Math.PI/3+speck(seed,1)*3+.16*(speck(seed,k+10)-.5), side=u.clone().multiplyScalar(Math.cos(by)).addScaledVector(v,Math.sin(by)), out=wide*(.8+.3*speck(seed,k+20));
    // A little narrower toward the top, as they are.
    const way=side.clone().addScaledVector(axis,.012+.03*speck(seed,k)).normalize();
    add(way,foot.clone().addScaledVector(side,out));
    // Every second face of the point is large, and the others only cut its corners.
    const high=tall*(k%2 ? .8 : .68)+.1*wide*speck(seed,k+30), steep=.62+.1*speck(seed,k+40);
    add(side.clone().multiplyScalar(Math.cos(steep)).addScaledVector(axis,Math.sin(steep)).normalize(),foot.clone().addScaledVector(axis,high).addScaledVector(side,out*.93));
  }
  add(axis.clone().negate(),foot);
  return faces;
}

/** The corners of each face: a wide square, cut by every other face. */
function cut(faces: THREE.Plane[],spots: number[],ways: number[],which: number[],row: number) {
  faces.forEach((face,i)=>{
    const {normal,constant}=face, a=new THREE.Vector3(Math.abs(normal.y)>.8 ? 1 : 0,Math.abs(normal.y)>.8 ? 0 : 1,0).cross(normal).normalize(), b=new THREE.Vector3().crossVectors(normal,a), middle=normal.clone().multiplyScalar(constant);
    let edge=[[-1,-1],[1,-1],[1,1],[-1,1]].map(([p,q])=>middle.clone().addScaledVector(a,9*p!).addScaledVector(b,9*q!));
    faces.forEach((other,j)=>{
      if (i===j) return;
      const kept: THREE.Vector3[]=[];
      edge.forEach((spot,k)=>{
        const next=edge[(k+1)%edge.length]!, here=other.normal.dot(spot)-other.constant, there=other.normal.dot(next)-other.constant;
        if (here<=0) kept.push(spot);
        if (here<0!==there<0) kept.push(spot.clone().lerp(next,here/(here-there)));
      });
      edge=kept;
    });
    for (let k=1;k+1<edge.length;k++) for (const spot of [edge[0]!,edge[k]!,edge[k+1]!]) { spots.push(spot.x,spot.y,spot.z); ways.push(normal.x,normal.y,normal.z); which.push(row); }
  });
}

/** Some crystals in one piece. The shader knows each of them by its row. */
function grown(cuts: readonly Cut[]): THREE.BufferGeometry {
  const spots: number[]=[], ways: number[]=[], which: number[]=[];
  for (const one of cuts) {
    const row=made++%MOST, faces=facesOf(one);
    faces.forEach(({normal,constant},k)=>cells.set([normal.x,normal.y,normal.z,constant],4*(row*FACES+k)));
    cut(faces,spots,ways,which,row);
  }
  kinds.needsUpdate=true;
  const shape=new THREE.BufferGeometry();
  shape.setAttribute("position",new THREE.Float32BufferAttribute(spots,3));
  shape.setAttribute("normal",new THREE.Float32BufferAttribute(ways,3));
  shape.setAttribute("which",new THREE.Float32BufferAttribute(which,1));
  return shape;
}
/** The same shape without its row, for the splinters that cover the ground. */
export function splinter(wide: number,tall: number,seed: number,root: number,tip: number): THREE.BufferGeometry {
  const spots: number[]=[], ways: number[]=[], shades: number[]=[], low=new THREE.Color(root), high=new THREE.Color(tip), shade=new THREE.Color();
  cut(facesOf({wide,tall,seed}),spots,ways,[],0);
  for (let i=0;i<spots.length;i+=3) { shade.copy(low).lerp(high,Math.min(1,Math.max(0,spots[i+1]!/tall))*(.7+.5*speck(Math.floor(i/9),seed))); shades.push(shade.r,shade.g,shade.b); }
  const shape=new THREE.BufferGeometry();
  shape.setAttribute("position",new THREE.Float32BufferAttribute(spots,3));
  shape.setAttribute("normal",new THREE.Float32BufferAttribute(ways,3));
  shape.setAttribute("color",new THREE.Float32BufferAttribute(shades,3));
  return shape;
}

// ---- What is in them ----

/** As many sounds as are kept at once. */
const KEPT=5;
/** A sound gets to a crystal this fast, in meters a second, and never from farther than this. */
const RUNS=13, HEARS=15;
const seen={
  faces:{value:kinds},
  /** The sky, and where the sun is. */
  overhead:{value:new THREE.Color()}, around:{value:new THREE.Color()}, sunAt:{value:new THREE.Vector3(1,.3,0)},
  dark:{value:0}, clockIs:{value:0},
  /** East and south of the field's middle, seconds since it was made, and how loud it was. */
  kept:{value:Array.from({length:KEPT},()=>new THREE.Vector4(0,0,99,0))},
};
const MIDDLE={x:X+101,z:-94};
/** How long this crystal keeps a sound. The shader works out the same. */
export const keeps=(x: number,z: number)=>{ const n=Math.sin((x-MIDDLE.x)*1.37+(z-MIDDLE.z)*.91)*7.3; return 2.1+2.7*(n-Math.floor(n)); };

const VERTEX=`
  attribute float which; flat varying float row; varying vec3 atHere, eyeHere; varying vec4 turned; flat varying vec3 held;
  uniform vec4 kept[${KEPT}];`;
const FRAGMENT=`
  uniform highp sampler2D faces; uniform vec3 sunAt,overhead,around; uniform float dark,clockIs;
  flat varying float row; varying vec3 atHere, eyeHere; varying vec4 turned; flat varying vec3 held;
  uniform float rainy;
  float hashed(vec2 p){ return fract(sin(dot(p,vec2(41.3,289.1)))*4375.5); }
  // What there is to see, any way you look.
  vec3 beyond(vec3 way){
    way=vec3(way.x*turned.x+way.z*turned.y,way.y,way.z*turned.x-way.x*turned.y);
    vec3 sky=mix(around*.92,overhead*.8,smoothstep(.0,.5,way.y)), low=mix(vec3(.17,.15,.25),vec3(.05,.045,.09),smoothstep(-.05,-.8,way.y))*mix(1.,.05,dark);
    // Hills all round, so that something in there is dark.
    sky=mix(sky,vec3(.21,.2,.34)*mix(1.,.05,dark),smoothstep(.16,.1,way.y+.05*sin(atan(way.z,way.x)*7.)));
    vec3 c=mix(low,sky,smoothstep(-.05,.04,way.y));
    // The giant, low in the east, with its stripes.
    float giant=smoothstep(.968,.976,dot(way,vec3(.978,.208,0.)));
    c=mix(c,mix(vec3(.62,.46,.34),vec3(.92,.84,.72),.5+.5*sin(way.y*95.))*mix(1.,.03,dark),giant);
    c+=vec3(1.,.36,.13)*dark*.9*smoothstep(.955,.972,dot(way,vec3(.978,.208,0.)))*(1.-giant);
    c+=(1.-dark)*vec3(1.,.95,.85)*(9.*smoothstep(.985,.999,dot(way,sunAt))+.7*pow(max(0.,dot(way,sunAt)),14.));
    // The galaxy, for whoever looks up through one.
    c+=dark*vec3(.35,.42,.9)*pow(max(0.,dot(way,vec3(.83,.31,-.46))),9.)*.5;
    return c;
  }
  // The light that runs through it, between two points inside.
  vec3 within(vec3 from,vec3 way,float far){
    vec3 foot=texelFetch(faces,ivec2(12,int(row+.5)),0).xyz; float below=texelFetch(faces,ivec2(12,int(row+.5)),0).w, sum=0., soft=0., drops=0.;
    for (int i=0;i<6;i++) {
      vec3 p=from+way*far*(float(i)+.5)/6.;
      float up=dot(p,-foot)+below;
      sum+=exp(-pow((up-held.y)*7.,2.));
      soft+=exp(-up*2.6);
      // Rain, in a stone that has never been wet.
      vec2 q=vec2(p.x*17.+p.z*11.,p.y*2.6+clockIs*1.9); float n=hashed(floor(vec2(q.x,q.y)+vec2(0.,hashed(vec2(floor(q.x),3.))*7.)));
      drops+=rainy*step(.84,n)*smoothstep(.5,.1,abs(fract(q.x)-.5));
    }
    float share=far/6.;
    return share*(vec3(.4,.78,1.)*sum*held.x*3.4+vec3(.24,.34,.9)*soft*(.16+.5*dark)+vec3(.7,.9,1.)*drops*1.6);
  }
  vec3 through(vec3 facing){
    vec3 way=normalize(atHere-eyeHere), at=atHere, light=vec3(0.), left=vec3(1.);
    float slant=1.-max(0.,dot(-way,facing)), mirror=.045+.955*pow(slant,5.);
    vec3 front=beyond(reflect(way,facing))*mirror;
    way=refract(way,facing,.65);
    for (int bounce=0;bounce<3;bounce++) {
      float far=1e6,next=1e6; vec3 wall=facing;
      for (int k=0;k<${FACES};k++) {
        vec4 face=texelFetch(faces,ivec2(k,int(row+.5)),0); float toward=dot(way,face.xyz);
        if (toward<1e-4) continue;
        float d=(face.w-dot(at,face.xyz))/toward;
        if (d<far) { next=far; far=d; wall=face.xyz; } else if (d<next) next=d;
      }
      far=clamp(far,0.,6.);
      light+=left*within(at,way,far);
      // Clear, and not quite: a cloud near the root, and a little color in what is thick.
      left*=exp(-far*vec3(1.05,.72,.22));
      at+=way*far;
      // Two faces meet here, and the edge shows from inside.
      float edge=smoothstep(.055,.0,next-far);
      light+=left*edge*(.05+.28*(around+overhead)*(1.-.8*dark));
      vec3 out_=refract(way,-wall,1.54);
      if (dot(out_,out_)>.01) {
        // The foot stands in stone.
        light+=left*(wall.y<-.8 ? vec3(.10,.085,.13)*(1.-.93*dark) : beyond(out_)*.93);
        left=vec3(0.);
        break;
      }
      way=reflect(way,-wall);
      at+=way*.0005;
    }
    light+=left*mix(around,overhead,.6)*.2;
    return front+(1.-mirror)*light;
  }`;

/** Clear stone. `rain` is for the one that remembers it. */
export function clear(rain=false): THREE.MeshStandardMaterial {
  const stone=new THREE.MeshStandardMaterial({color:0xffffff,roughness:.06}), answers=echoes(.0);
  stone.userData.alone=true;
  stone.onBeforeCompile=shader=>{
    answers(shader);
    Object.assign(shader.uniforms,seen,{rainy:{value:rain ? 1 : 0}});
    shader.vertexShader=VERTEX+"\n"+shader.vertexShader.replace("#include <begin_vertex>",`#include <begin_vertex>
      mat4 placed=modelMatrix;
      #ifdef USE_INSTANCING
        placed=placed*instanceMatrix;
      #endif
      row=which; atHere=position;
      eyeHere=(inverse(placed)*vec4(cameraPosition,1.)).xyz;
      turned=vec4(normalize(vec2(placed[0].x,-placed[0].z)),0.,0.).xyzw;
      // Which sounds are in here now, where they are on their way up and down, and which has just got out.
      vec2 spot=vec2(placed[3].x-${MIDDLE.x.toFixed(1)},placed[3].z-(${MIDDLE.z.toFixed(1)}));
      float wait=2.1+2.7*fract(sin(spot.x*1.37+spot.y*.91)*7.3);
      held=vec3(0.);
      for (int i=0;i<${KEPT};i++) {
        float away=distance(spot,kept[i].xy),t=kept[i].z-away/${RUNS.toFixed(1)},near=kept[i].w*max(0.,1.-away/${HEARS.toFixed(1)});
        if (t<0. || near<=0.) continue;
        float in_=smoothstep(0.,.25,t)*(1.-smoothstep(wait,wait+.35,t))*near,after=t-wait;
        if (in_>held.x) held.xy=vec2(in_,1.7*abs(fract(t*.62)*2.-1.));
        if (after>0.) held.z+=near*exp(-after*2.6);
      }`);
    shader.fragmentShader=FRAGMENT+"\n"+shader.fragmentShader.replace("#include <opaque_fragment>",`
      vec3 facing=normalize(cross(dFdx(atHere),dFdy(atHere)));
      facing*=sign(dot(facing,eyeHere-atHere));
      vec3 clean=through(facing);
      // A sound that passes lights up every edge it has.
      clean+=vec3(.66,.84,1.)*heardNow*(.18+.5*dot(clean,vec3(.33))+.9*pow(1.-abs(dot(normalize(eyeHere-atHere),facing)),2.));
      clean+=vec3(.6,.9,1.)*held.z*(.35+1.4*dot(clean,vec3(.33)));
      outgoingLight=clean+reflectedLight.directSpecular*1.4;
      #include <opaque_fragment>`);
  };
  stone.customProgramCacheKey=()=>"clear"+(rain ? "-rain" : "");
  return stone;
}

/** Ground that broke, and what grew out of it. */
export function shards(stone: THREE.Material,wide: number,seed: number,count=8,tall=1): THREE.Group {
  const one=new THREE.Group(), cuts: Cut[]=[];
  for (let i=0;i<count;i++) {
    const first=i===0, turn=i*2.4+seed, away=first ? 0 : wide*(.62+.8*speck(i,seed));
    cuts.push({x:away*Math.sin(turn),z:away*Math.cos(turn),wide:wide*(first ? .4 : .13+.17*speck(i,seed+3)),tall:tall*(first ? 1.9+.5*speck(seed,2) : .45+1.05*speck(i,seed+61)**1.4),lean:first ? .1 : .22+.5*away*speck(i,seed+9)/wide,turn,seed:seed*31+i});
  }
  put(one,grown(cuts),stone).castShadow=true;
  put(one,rock(wide*1.25,seed+20,{color:0x4a4460,top:0x8a80a4,cut:.8,detail:3}),heard(0xffffff,{vertexColors:true}),0,-.16,0).scale.y=.42;
  return one;
}
/** How a splinter on the ground shines, without looking through it: there are thousands. */
export function glinting(shader: THREE.WebGLProgramParametersWithUniforms) {
  Object.assign(shader.uniforms,{overhead:seen.overhead,around:seen.around,sunAt:seen.sunAt,dark:seen.dark});
  shader.fragmentShader="uniform vec3 overhead,around,sunAt;uniform float dark;\n"+shader.fragmentShader.replace("#include <opaque_fragment>",`
    vec3 to=normalize(vViewPosition),bent=inverseTransformDirection(refract(-to,normal,.65),viewMatrix),back=inverseTransformDirection(reflect(-to,normal),viewMatrix);
    float rim=pow(1.-max(0.,dot(to,normal)),3.);
    vec3 beyond=mix(vec3(.07,.06,.12)*(1.-.93*dark),mix(around*.7,overhead*.7,smoothstep(0.,.5,bent.y)),smoothstep(-.15,.25,bent.y));
    outgoingLight=mix(outgoingLight*.12+beyond*(.25+.7*diffuseColor.rgb),mix(around,overhead,smoothstep(0.,.7,back.y)),.1+.8*rim)+(1.-dark)*3.*pow(max(0.,dot(back,sunAt)),60.)+totalEmissiveRadiance;
    #include <opaque_fragment>`);
}

// ---- What they do with a sound ----

const SCALE=[86,84,81,79,77,74,72,69,67,65,62];
interface Coming { at: number; x: number; z: number; size: number; of: Cry }

/** Catch what is heard, and give it back. Tell `hear` of every sound, and call `tick` for each frame. */
export function keepSounds({realm,air}: Stage) {
  const all=realm.things.flatMap(({kind,at})=>kind==="shard" || kind==="oldest" ? at.map(([x,z,,size])=>({x,z,size:kind==="oldest" ? 2 : size})) : []);
  const coming: Coming[]=[], events: { at: number; one: Cry }[]=[];
  let time=0;
  return {
    hear(one: Cry) {
      if (one.voice==="echo" || one.voice==="vent") return;
      const near=all.map(shard=>({shard,away:Math.hypot(shard.x-one.x,shard.z-one.z)})).filter(({away})=>away<Math.min(HEARS,one.reach+3)).sort((a,b)=>a.away-b.away);
      if (!near.length) return;
      events.unshift({at:time,one});
      if (events.length>KEPT) events.pop();
      // The nearest few are enough to hear.
      for (const {shard,away} of near.slice(0,one.voice==="step" ? 2 : 5)) coming.push({...shard,at:time+away/RUNS+keeps(shard.x,shard.z),of:one});
      if (coming.length>24) coming.splice(0,coming.length-24);
    },
    tick(now: Now,sun: THREE.Vector3) {
      time+=now.dt;
      seen.sunAt.value.copy(sun);
      seen.overhead.value.copy(air.top.value);
      seen.around.value.copy(air.low.value);
      seen.dark.value=shade(now);
      seen.clockIs.value=now.time;
      seen.kept.value.forEach((spot,i)=>{
        const event=events[i];
        if (event) spot.set(event.one.x-MIDDLE.x,event.one.z-MIDDLE.z,time-event.at,Math.min(1,.35+event.one.loud*.7));
        else spot.w=0;
      });
      for (let i=coming.length-1;i>=0;i--) {
        const {at,x,z,size,of}=coming[i]!;
        if (at>time) continue;
        coming.splice(i,1);
        // What comes out is what went in, and the note of the stone it was in.
        const key=SCALE[Math.min(SCALE.length-1,Math.floor(size*4+3*speck(Math.round(x*3),Math.round(z*3))))]!;
        cry(x,z,5+7*Math.min(1,of.loud),.3+.45*of.loud,"echo");
        play("glass",key,2,{x,z},{loud:.05+.05*of.loud,reach:34});
        if (of.voice==="clap") play("clap",1,1.4,{x,z},{loud:.09,reach:34,rate:1.3});
        else if (of.voice==="step") play("knock",60,.2,{x,z},{loud:.05,reach:26,rate:1.2});
        else if (of.voice==="giant") play("rattle",41,1.1,{x,z},{loud:.05,reach:34,rate:1.5});
      }
    },
  };
}
