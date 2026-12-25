// Copyright 2026 James Trefry
// SPDX-License-Identifier: MIT

// Drawings for the journal, in pen and watercolor. Each is made once, from the
// model that the game itself uses, so none is ever stale. Whoever is only seen
// is a pencil sketch. Whoever is watched gets ink and hatching. Whoever is
// understood is painted.
import * as THREE from "three";
import { studio } from "../studio.ts";
import type { Sitter } from "./models.ts";

/** 1 for pencil, 2 for ink, 3 for watercolor. */
export type Hand=1 | 2 | 3;

const vertexShader="varying vec2 at;void main(){at=uv;gl_Position=vec4(position.xy,0.,1.);}";

/** Finds the lines in a picture and its depth, and draws them as a hand would. */
const fragmentShader=`
  uniform sampler2D picture,depths;
  uniform vec2 size;
  uniform float hand,pen;
  varying vec2 at;
  float speck(vec2 p){return fract(sin(dot(p,vec2(41.3,289.1)))*43758.5453);}
  float soft(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);
    return mix(mix(speck(i),speck(i+vec2(1.,0.)),f.x),mix(speck(i+vec2(0.,1.)),speck(i+vec2(1.,1.)),f.x),f.y);}
  float cloud(vec2 p){return soft(p)*.55+soft(p*2.1+7.)*.3+soft(p*4.3+3.)*.15;}
  vec4 seen(vec2 p){return texture2D(picture,p);}
  float depth(vec2 p){return texture2D(depths,p).x;}
  float light(vec4 c){return c.a>.01 ? dot(c.rgb/c.a,vec3(.3,.59,.11)) : 1.;}
  // A hand is never quite steady, and it presses harder here than there.
  vec2 waver(vec2 p,float seed){return p+(vec2(soft(p*8.+seed),soft(p*8.+seed+31.))-.5)*.0085+(vec2(soft(p*31.+seed),soft(p*31.+seed+17.))-.5)*.0032;}
  float lines(vec2 p,float wide,float marks){
    vec2 x=vec2(wide/size.x,0.),y=vec2(0.,wide/size.y);
    float here=depth(p),a=depth(p-x),b=depth(p+x),c=depth(p-y),d=depth(p+y);
    float fold=max(abs(a+b-2.*here),abs(c+d-2.*here));
    float solid=seen(p).a,rim=max(abs(seen(p-x).a-seen(p+x).a),abs(seen(p-y).a-seen(p+y).a));
    float change=max(abs(light(seen(p-x))-light(seen(p+x))),abs(light(seen(p-y))-light(seen(p+y))));
    return max(max(smoothstep(.25,.75,rim),smoothstep(.006,.02,fold)*.95),marks*smoothstep(.12,.34,change)*step(.5,solid));
  }
  float hatch(vec2 p,vec2 way,float every,float thick){
    float along=dot(p*size,vec2(-way.y,way.x))/pen,across=dot(p*size,way)/pen;
    float line=abs(fract(across/every+.35*cloud(p*5.))-.5)*every;
    // Strokes end, and the next begins a little to the side.
    float breaks=smoothstep(.16,.3,soft(vec2(along*.021+floor(across/every)*7.3,floor(across/every))));
    return smoothstep(thick,thick*.35,line)*breaks;
  }
  void main(){
    vec2 p=waver(at,3.);
    float press=.65+.7*cloud(at*4.),mark=lines(p,pen*press,hand>1.5 ? .75 : .25);
    vec4 here=seen(at);
    float tone=light(here),solid=smoothstep(.2,.7,here.a),grain=cloud(at*size/2.2);
    vec3 ink=vec3(.125,.09,.055);
    float line=mark;
    if (hand<1.5) {
      // Two tries at the same line, in soft pencil.
      line=max(mark*.8,.55*lines(waver(at,57.)+.0032,pen*.8,.0))*smoothstep(.2,.62,grain+.25);
      line=max(line,solid*.3*hatch(at,normalize(vec2(1.,1.35)),11.,1.5)*smoothstep(.42,.2,tone)*smoothstep(.3,.6,grain+.1));
      ink=vec3(.27,.25,.24);
    } else {
      float shade=hatch(at,normalize(vec2(1.,1.25)),9.,1.15)*smoothstep(.46,.24,tone);
      shade=max(shade,hatch(at,normalize(vec2(1.,-.8)),9.,1.05)*smoothstep(.2,.07,tone));
      line=max(line,solid*shade*(hand>2.5 ? .36 : .85));
      line*=.86+.14*grain;
    }
    vec4 wash=vec4(0.);
    if (hand>2.5) {
      // The brush does not keep to the lines, and pools where it stops.
      vec4 wet=vec4(0.);
      for (int i=0;i<8;i++) { float turn=float(i)*.785; wet+=seen(at+vec2(.003,-.004)+vec2(cos(turn),sin(turn))*(.004+.007*cloud(at*9.))); }
      wet/=8.;
      float body=smoothstep(.25,.62,wet.a+.35*(cloud(at*13.)-.5));
      vec3 paint=wet.a>.01 ? wet.rgb/wet.a : vec3(1.);
      float gray=dot(paint,vec3(.3,.59,.11));
      paint=clamp(mix(vec3(gray),paint,1.35),0.,1.);
      // Paint on paper is never as dark as the thing itself.
      paint=mix(pow(paint,vec3(.78)),vec3(1.),.2)+.12*(cloud(at*6.)-.5);
      float pool=smoothstep(.95,.55,wet.a)*.28;
      float cover=body*(.6+.24*(1.-gray)+pool+.16*(grain-.5))*smoothstep(-.35,.1,cloud(at*3.+11.)-.12+.6*body);
      wash=vec4(paint*(1.-pool*.7),clamp(cover,0.,.94));
    }
    float a=line+wash.a*(1.-line);
    gl_FragColor=vec4((ink*line+wash.rgb*wash.a*(1.-line)),a);
  }`;

interface Desk {
  scene: THREE.Scene;
  camera: THREE.OrthographicCamera;
  sheet: THREE.Mesh<THREE.PlaneGeometry, THREE.ShaderMaterial>;
  page: THREE.Scene;
}
let desk: Desk | null=null;
function atDesk(): Desk {
  if (desk) return desk;
  const scene=new THREE.Scene(), page=new THREE.Scene(), sun=new THREE.DirectionalLight(0xfff4e0,3.4);
  sun.position.set(-1.4,2.2,1.7);
  scene.add(sun,new THREE.HemisphereLight(0xf4f6ff,0x9a8a78,1.7));
  const sheet=new THREE.Mesh(new THREE.PlaneGeometry(2,2),new THREE.ShaderMaterial({
    vertexShader,fragmentShader,depthTest:false,depthWrite:false,transparent:true,premultipliedAlpha:true,blending:THREE.NoBlending,
    uniforms:{picture:{value:null},depths:{value:null},size:{value:new THREE.Vector2()},hand:{value:3},pen:{value:1}},
  }));
  sheet.frustumCulled=false;
  page.add(sheet);
  return desk={scene,page,sheet,camera:new THREE.OrthographicCamera(-1,1,1,-1,.1,10)};
}

/** Where the drawing is seen from: a little above, and a little to the side. */
const EYE=new THREE.Vector3(.8,.38,.9).normalize();

/** A ball that holds the whole model. The bones of a snake move on the graphics card, so it says where its spine is. */
function ball({object,spine}: Sitter): THREE.Sphere {
  const box=new THREE.Box3();
  if (spine) box.setFromPoints(spine);
  else {
    object.updateMatrixWorld(true);
    box.setFromObject(object);
  }
  const all=box.getBoundingSphere(new THREE.Sphere());
  all.radius=Math.max(.01,all.radius*(spine ? 1.3 : 1.02));
  return all;
}

const GLANCE=96, glanced=new Uint8Array(4*GLANCE*GLANCE);
/** The part of the picture that anything is in, from -1 to 1, by a first small look at it. */
function filled(room: THREE.WebGLRenderer,scene: THREE.Scene,camera: THREE.Camera) {
  const small=new THREE.WebGLRenderTarget(GLANCE,GLANCE);
  room.setRenderTarget(small);
  room.clear();
  room.render(scene,camera);
  room.readRenderTargetPixels(small,0,0,GLANCE,GLANCE,glanced);
  small.dispose();
  let left=GLANCE, right=-1, low=GLANCE, top=-1;
  for (let i=0;i<GLANCE*GLANCE;i++) {
    if (glanced[4*i+3]!<24) continue;
    const x=i%GLANCE, y=Math.floor(i/GLANCE);
    left=Math.min(left,x); right=Math.max(right,x); low=Math.min(low,y); top=Math.max(top,y);
  }
  const at=(edge: number)=>2*edge/GLANCE-1;
  return right<0 ? {left:-1,right:1,low:-1,top:1} : {left:at(left),right:at(right+1),low:at(low),top:at(top+1)};
}

function draw(who: Sitter,hand: Hand,into: HTMLCanvasElement,look: Look) {
  // A small one is drawn large and then made smaller, or a thread would fall between two dots.
  const fine=Math.min(into.width,into.height)<200 ? 2.5 : 1, wide=into.width*fine, high=into.height*fine;
  const {scene,page,sheet,camera}=atDesk(), room=studio(wide,high);
  scene.add(who.object);
  const {center,radius}=ball(who);
  camera.position.copy(center).addScaledVector(who.eye ?? EYE,radius*3);
  camera.lookAt(center);
  camera.near=radius*1.9; camera.far=radius*4.1;
  camera.left=camera.bottom=-radius; camera.right=camera.top=radius;
  camera.updateProjectionMatrix();
  room.setClearColor(0,0);
  const {left,right,low,top}=filled(room,scene,camera), x=radius*(left+right)/2, y=radius*(low+top)/2;
  const half=radius*Math.max(top-low,(right-left)*high/wide)/2*(look.room ?? 1.16);
  camera.left=x-half*wide/high; camera.right=x+half*wide/high;
  camera.bottom=y-half; camera.top=y+half;
  camera.updateProjectionMatrix();
  const target=new THREE.WebGLRenderTarget(wide*2,high*2,{depthTexture:new THREE.DepthTexture(wide*2,high*2,THREE.FloatType)});
  room.setRenderTarget(target);
  room.clear();
  room.render(scene,camera);
  scene.remove(who.object);
  const {uniforms}=sheet.material;
  uniforms.picture!.value=target.texture;
  uniforms.depths!.value=target.depthTexture;
  uniforms.size!.value.set(wide,high);
  uniforms.hand!.value=hand;
  uniforms.pen!.value=Math.max(.85*fine,Math.min(wide,high)/340);
  room.setRenderTarget(null);
  room.clear();
  room.render(page,camera);
  into.getContext("2d")!.drawImage(room.domElement,0,0,into.width,into.height);
  target.depthTexture?.dispose();
  target.dispose();
}

// ---- One at a time ----

export interface Look {
  /** 1 fills the sheet. More leaves room. */
  room?: number;
  /** It takes a while to sit down, so it waits in a line of its own. */
  slow?: boolean;
  /** Pen strokes on a square of 32, to stand there until the drawing is done. */
  until?: string[];
}
interface Job { key: string; canvas: HTMLCanvasElement; sit(): Promise<Sitter | null>; hand: Hand; look: Look }

/** Finished drawings. The oldest go first when there are too many. */
const kept=new Map<string, HTMLCanvasElement>();
const MOST_KEPT=140, MOST_PIXELS=16e6;

function finish({key,canvas}: Job,done: HTMLCanvasElement) {
  const pen=canvas.getContext("2d")!;
  pen.setTransform(1,0,0,1,0,0);
  pen.clearRect(0,0,canvas.width,canvas.height);
  pen.drawImage(done,0,0);
  canvas.classList.add("drawn");
  kept.delete(key);
  kept.set(key,done);
}

/** A line of those who wait to be drawn. */
function line() {
  const jobs: Job[]=[];
  let busy=false;
  return async (job: Job)=>{
    jobs.push(job);
    if (busy) return;
    busy=true;
    // Somebody has to put it on the page first. After that, the page breathes between one drawing and the next.
    for (await rest();jobs.length;await rest()) {
      // The one that fills a page goes before all the small ones.
      const [next]=jobs.splice(jobs.reduce((best,{canvas},i)=>canvas.width>jobs[best]!.canvas.width ? i : best,0),1) as [Job];
      // The page was turned before its turn came.
      if (!next.canvas.isConnected) continue;
      const had=kept.get(next.key);
      if (had) { finish(next,had); continue; }
      try {
        const who=await next.sit();
        if (who) {
          const done=document.createElement("canvas");
          done.width=next.canvas.width; done.height=next.canvas.height;
          const now=()=>draw(who,next.hand,done,next.look);
          if (who.during) who.during(now); else now();
          who.done?.();
          finish(next,done);
          tidy();
        }
      } catch (error) { console.error("No drawing of",next.key,error); }
    }
    busy=false;
  };
}
const rest=()=>new Promise(done=>setTimeout(done));
const quick=line(), slow=line();

/** Nobody is drawn before somebody could see them: a long list draws what is in sight, and the rest as it scrolls. */
const waiting=new WeakMap<Element, Job>();
const sight=new IntersectionObserver(seen=>{
  for (const {target,isIntersecting} of seen) {
    const job=waiting.get(target);
    if (!isIntersecting || !job) continue;
    sight.unobserve(target);
    waiting.delete(target);
    (job.look.slow ? slow : quick)(job);
  }
});

function tidy() {
  let pixels=0;
  for (const one of kept.values()) pixels+=one.width*one.height;
  for (const [old,one] of kept) {
    if (kept.size<=MOST_KEPT && pixels<=MOST_PIXELS) break;
    kept.delete(old);
    pixels-=one.width*one.height;
  }
}

/** A drawing that fills itself in when its turn comes. `name` says what it is, the same for the same drawing. */
export function sketch(name: string,wide: number,high: number,hand: Hand,sit: Job["sit"],look: Look={}): HTMLCanvasElement {
  const canvas=document.createElement("canvas"), key=[name,wide,high,hand].join(" "), had=kept.get(key);
  canvas.width=wide; canvas.height=high;
  canvas.className="sketch";
  canvas.setAttribute("aria-hidden","true");
  const job={key,canvas,sit,hand,look};
  if (had) finish(job,had);
  else {
    const pen=canvas.getContext("2d")!, size=Math.min(wide,high)*.5/32;
    pen.setTransform(size,0,0,size,wide/2-16*size,high/2-16*size);
    pen.strokeStyle="#5d4e36"; pen.lineWidth=.9; pen.lineCap="round";
    for (const path of look.until ?? []) pen.stroke(new Path2D(path));
    waiting.set(canvas,job);
    sight.observe(canvas);
  }
  return canvas;
}
