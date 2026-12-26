// Copyright 2026 James Trefry
// SPDX-License-Identifier: MIT

// The Frost Orchard. Fog comes out of the dark on the wind, and freezes to
// whatever is in its way, on the side it comes from. So an ice tree grows into
// the wind, a feather at a time. Whenever the light passes over, the feathers
// run off as water, and what grows after that is never quite the same tree.
import * as THREE from "three";
import { mergeGeometries } from "three/addons/utils/BufferGeometryUtils.js";
import { trailTime } from "../../clock.ts";
import { rework } from "../../rework.ts";
import { AIR, HEAVEN } from "../haze.ts";
import { faceWest, noise, phone, rise, speck } from "../painter.ts";
import type { Model, Now, Stage } from "../painter.ts";
import { limb, matte, put } from "../props.ts";
import { cues, playing } from "../scene.ts";

/** How far the light swings, and which swing this is: so each has its own trees. */
const REACH=240;
const swing={value:new THREE.Vector4(0,0,0,0)};
/** Seconds, and how much all of them pour at once, from 0 to 1. */
const runs={value:new THREE.Vector2()};
/** How big the box is that a tree is measured in, in meters. */
const BOX=12;

/** How much of a tree there is, by how far east it stands, from 0 when the light has just run it down to 1. `phase` is how far the light has swung. */
const GROWN=`
  uniform vec4 swing;
  /** x: how much of it there is. y: how wet it is. z: which growth this is. */
  vec3 grownAt(float east){
    float turn=swing.x,first=east>=${REACH}.?.25:asin(max(east,0.)/${REACH}.)/6.28318;
    if(east>=${REACH}.)return vec3(1.,0.,swing.y);
    // The light comes over it at \`first\`, and leaves it again as long before the middle of the swing.
    float lit=turn-first,left=fract(turn-(.5-first)),sunny=step(0.,lit)*step(turn,.5-first);
    float grown=mix(.52+.48*smoothstep(0.,.30,left),1.-.48*smoothstep(0.,.045,lit),sunny);
    return vec3(grown,sunny*(1.-smoothstep(.03,.12,lit)*.7),swing.y-step(turn,.5-first));
  }`;

/**
 * Clear ice. Whatever stands behind it shows through, and it bends the sky that stands behind it, as a lens does, and is white where one
 * looks along it. Toward the sun it is full of light. With `feathers`, each
 * one is as long as this swing has made it.
 */
function clear(feathers: boolean) {
  const look=new THREE.MeshStandardMaterial({color:0x0b1218,roughness:.09,vertexColors:feathers,side:feathers ? THREE.DoubleSide : THREE.FrontSide,emissive:0xffffff,transparent:feathers});
  return rework(look,"clear"+feathers,shader=>{
    shader.uniforms.swing=swing;
    shader.uniforms.runs=runs;
    shader.vertexShader=`${GROWN}\nuniform vec2 runs;varying vec3 iceAt;varying vec2 iceHow;varying float iceWet;\n`+shader.vertexShader.replace("#include <begin_vertex>",`#include <begin_vertex>
      iceHow=vec2(.5);iceWet=0.;
      ${feathers ? `{
        vec3 stands=vec3(0.);
        #ifdef USE_INSTANCING
          stands=instanceMatrix[3].xyz;
        #endif
        vec3 grown=grownAt(stands.x-6000.);
        // Where this feather leaves its rib went along as a color.
        vec3 root=(color.rgb-vec3(.5,0.,.5))*${BOX}.;
        float own=fract(uv.x*7.31+grown.z*.61803+stands.z*.137),reach=grown.x*mix(.42,1.38,own);
        transformed=mix(root,transformed,uv.x>1.5?1.:max(.08,reach));
        // A rib gets thin, and never goes.
        if(uv.x>1.5)transformed=mix(root,transformed,.45+.55*grown.x);
        iceHow=vec2(uv.y,own);iceWet=max(grown.y,runs.y);
      }` : ""}
      vec4 iceWorld=vec4(transformed,1.);
      #ifdef USE_INSTANCING
        iceWorld=instanceMatrix*iceWorld;
      #endif
      iceAt=(modelMatrix*iceWorld).xyz;`);
    shader.fragmentShader="uniform vec2 runs;varying vec3 iceAt;varying vec2 iceHow;varying float iceWet;float clearness=1.;\n"+shader.fragmentShader
      .replace("#include <color_fragment>","")
      .replace("#include <emissivemap_fragment>",`{
        vec3 look=normalize(iceAt-cameraPosition),out_=inverseTransformDirection(normal,viewMatrix);
        float along=1.-abs(dot(look,out_));
        // A little rough inside, so that no two pieces bend the same sky.
        vec3 bent=normalize(refract(look,normalize(out_+.10*sin(iceAt*vec3(9.1,7.3,8.7))),.76)+vec3(0.,.04,0.));
        vec3 behind=heaven(vec3(bent.x,abs(bent.y),bent.z))*mix(.42,1.,smoothstep(-.12,.1,bent.y));
        vec3 sky_=.6*airTop+.4*horizon(vec3(look.x,0.,look.z));
        float toward=max(0.,dot(look,normalize(airSun)));
        vec3 light=airGlow*(.35*pow(toward,3.)+1.5*pow(toward,18.))*(1.-.5*along);
        // Fine white lines, as it froze, white edges, and a glint here and there that goes as one walks by.
        float lines=.5+.5*sin(iceHow.x*21.+iceHow.y*60.+3.*sin(iceAt.y*2.3)),rim=pow(along,1.6),tip=smoothstep(.45,1.,iceHow.x);
        vec3 cell=floor(iceAt*17.),lit_=sky_+.35*airGlow+vec3(.030,.044,.060);
        float spark=fract(sin(dot(cell,vec3(12.99,78.23,37.72)))*43758.5),glint=step(.965,spark)*pow(.5+.5*sin(spark*900.+dot(look,vec3(41.,67.,53.))),12.);
        vec3 ice=behind*vec3(.80,.94,1.)*.55+light+lit_*(1.5*rim+.18*lines*(1.-iceWet)+.9*tip+5.*glint);
        clearness=clamp(.30+.62*rim+.30*tip+glint+.25*iceWet*lines,0.,1.);
        // Water runs down it in long beads, faster on the outside of a rib.
        float lane=sin(iceAt.x*31.+iceAt.z*37.+2.*sin(iceAt.y*1.7)),bead=iceWet*(.25+.75*runs.y)*smoothstep(.35,.95,lane)*pow(.5+.5*sin(iceAt.y*11.+runs.x*(8.+2.*sin(iceHow.y*40.))+5.*lane+3.*sin(iceAt.x*2.1)),14.);
        ice+=bead*(.9*sky_+.8*airGlow+vec3(.10,.12,.14));
        clearness=min(1.,clearness+.6*bead);
        totalEmissiveRadiance=ice*(1.+.35*iceWet*lines);
      }`)
      .replace("#include <opaque_fragment>","diffuseColor.a*=clearness;\n#include <opaque_fragment>");
  });
}
function own<T>(make: () => T) { let made: T | undefined; return ()=>made??=make(); }
/** Ice that stays as it is, for whatever else is made of it. */
export const glass=own(()=>clear(false));
const feathery=own(()=>clear(true));

/** Say of a shape which rib it belongs to, how far out on its feather each corner is, and where it began. */
function grownFrom(shape: THREE.BufferGeometry,which: number,out: (i: number) => number,root: (i: number) => THREE.Vector3) {
  const count=shape.attributes.position!.count, uv=new Float32Array(2*count), from=new Float32Array(3*count);
  for (let i=0;i<count;i++) {
    const at=root(i);
    uv.set([which,out(i)],2*i);
    from.set([at.x/BOX+.5,at.y/BOX,at.z/BOX+.5],3*i);
  }
  shape.setAttribute("uv",new THREE.BufferAttribute(uv,2));
  shape.setAttribute("color",new THREE.BufferAttribute(from,3));
  return shape;
}
/** One feather: thin, pointed, and four-sided, from `root` along `way`. */
function feather(root: THREE.Vector3,way: THREE.Vector3,long: number,wide: number,which: number) {
  const side=new THREE.Vector3().crossVectors(way,new THREE.Vector3(0,1,0)).normalize(), high=new THREE.Vector3().crossVectors(side,way).normalize(), middle=root.clone().addScaledVector(way,long*.36), tip=root.clone().addScaledVector(way,long);
  const ring=[side.clone().multiplyScalar(wide*.22),high.clone().multiplyScalar(wide),side.clone().multiplyScalar(-wide*.22),high.clone().multiplyScalar(-wide)].map(one=>one.add(middle));
  const spots: number[]=[], outs: number[]=[];
  for (let k=0;k<4;k++) {
    const a=ring[k]!, b=ring[(k+1)%4]!;
    for (const [at,far] of [[root,0],[b,.36],[a,.36],[a,.36],[b,.36],[tip,1]] as const) { spots.push(at.x,at.y,at.z); outs.push(far); }
  }
  const shape=new THREE.BufferGeometry();
  shape.setAttribute("position",new THREE.Float32BufferAttribute(spots,3));
  shape.computeVertexNormals();
  shape.setIndex(Array.from({length:outs.length},(_,i)=>i));
  return grownFrom(shape,which,i=>outs[i]!,()=>root);
}

/** A fan of ribs that lean into the wind, each with feathers along both edges. It is about five meters tall. */
export const iceTree=(seed: number): Model=>()=>{
  const tree=new THREE.Group(), far=new THREE.Group(), ribs=6;
  for (const [to,fine] of [[tree,true],[far,false]] as const) {
    const parts: THREE.BufferGeometry[]=[];
    for (let r=0;r<ribs;r++) {
      const fan=(r-(ribs-1)/2)/((ribs-1)/2), tall=(5.2-1.7*fan*fan)*(.8+.35*speck(r,seed)), leans=.42+.25*speck(r,seed+1), aside=fan*(1.5+.5*speck(r,seed+2));
      const point=(t: number)=>new THREE.Vector3(leans*tall*t**1.7,tall*(t-.10*t*t)*1.1-.15,aside*t**1.15+.12*Math.sin(t*5+r));
      const line=[0,.2,.45,.7,1].map(t=>{ const {x,y,z}=point(t); return [x,y,z] as [number, number, number]; }), steps=fine ? 9 : 4, around=fine ? 5 : 3;
      const rib=limb(line,.13,.018,around,steps);
      parts.push(grownFrom(rib,2+r,i=>Math.floor(i/(around+1))/steps*.5,i=>point(Math.floor(i/(around+1))/steps)));
      const many=fine ? 20 : 6;
      for (let k=1;k<=many;k++) for (const edge of [-1,1]) {
        const t=.10+.88*(k-.5*speck(k,seed+r))/many, long=(fine ? .95 : 1.25)*(.45+.9*Math.sin(Math.PI*Math.min(1,t*.92+.10)))*(.7+.5*speck(k,seed+r+9)), n=r*64+k*2+(edge+1)/2;
        const way=new THREE.Vector3(.85,.75+.4*speck(n,seed),edge*(.60+.3*speck(n,seed+4))+.35*fan).normalize();
        parts.push(feather(point(t),way,long,(fine ? .085 : .16)*(1-.4*t),.05+.9*speck(n,seed+6)));
      }
    }
    put(to,mergeGeometries(parts),feathery());
  }
  Object.assign(tree.userData,{far},phone && {plainFrom:22});
  return faceWest(tree);
};

// ---- The coat ----

/** The blue coat that `gear/things.ts` puts on whoever finds it, with its arms a little out, as if somebody were still in it. */
function coat() {
  const one=new THREE.Group(), cloth=matte(0x4a90c4,{roughness:1,side:THREE.DoubleSide,emissive:0x0c2740}), dark=matte(0x24588a,{roughness:1}), wool=matte(0xf2f6f8,{roughness:1}), brass=matte(0xdfeaf0,{roughness:.4});
  const body=new THREE.LatheGeometry([[.33,0],[.31,.25],[.25,.55],[.235,.78],[.26,1.0],[.24,1.14],[.12,1.24]].map(([r,y])=>new THREE.Vector2(r,y)),18);
  put(one,body,cloth).scale.z=.62;
  for (const side of [-1,1]) {
    put(one,limb([[side*.19,1.14,0],[side*.40,.98,.02],[side*.60,.70,.10]],.105,.085,9),cloth);
    put(one,new THREE.TorusGeometry(.076,.024,6,12),wool,side*.61,.685,.10).rotation.set(1.3,side*.75,0);
    put(one,new THREE.BoxGeometry(.13,.10,.02),dark,side*.14,.42,.19);
  }
  put(one,new THREE.TorusGeometry(.135,.05,8,18),wool,0,1.24,.01).rotation.x=Math.PI/2;
  for (let i=0;i<4;i++) put(one,new THREE.SphereGeometry(.018,8,6),brass,.03,.35+.20*i,.165);
  return one;
}
/** The tree that has it: thicker than the others, for it grew round somebody's coat on a line. */
export const coatTree: Model=()=>{
  const one=new THREE.Group(), tree=iceTree(5)();
  tree.position.x=.35;
  one.add(tree);
  return faceWest(one);
};

// ---- What happens when the light comes ----

/** Notes of the trees, small ones high: they fit one another, whichever sound together. */
const NOTES=[523.3,587.3,659.3,784,880,1046.5,1174.7,1318.5,1568,1760];
const STREAMS=phone ? 900 : 2600;

export function orchard(stage: Stage,middle: number,at: { x: number; z: number }) {
  const {group,height,realm,sound}=stage, cue=cues();
  const trees=realm.things.filter(one=>one.kind==="ice-tree" || one.kind==="coat-tree").flatMap(one=>one.at).filter(([x,z])=>Math.hypot(x-at.x,z-at.z)<60).map(([x,z,,size],i)=>({x,z,size,i,rang:false,was:0}));
  if (!trees.length) return ()=>{};

  // The coat stands in a block of clear ice, with the feathers growing out of it.
  const own=new THREE.Group(), garment=coat();
  own.position.set(at.x,height(at.x,at.z),at.z);
  garment.position.y=.42;
  // It looks at whoever comes along the trail.
  garment.rotation.y=.75;
  own.add(garment);
  const shell=new THREE.IcosahedronGeometry(1,3), spots=shell.attributes.position!;
  for (let i=0;i<spots.count;i++) {
    const x=spots.getX(i), y=spots.getY(i), z=spots.getZ(i), rough=1+.10*noise(x*2.3+5,y*2.1+z*1.7)+.05*noise(z*5,x*5+y*3);
    spots.setXYZ(i,x*.86*rough,(y*1.18*rough)+1.05,z*.66*rough);
  }
  shell.computeVertexNormals();
  const melting={value:0};
  // Drawn after the coat, and thin in the middle, so that the coat is plain to see from every side.
  const block=new THREE.Mesh(shell,rework(new THREE.MeshStandardMaterial({color:0x9fc8e6,transparent:true,opacity:1,roughness:.06,depthWrite:false}),"block",shader=>{
    shader.uniforms.melting=melting;
    shader.vertexShader="varying vec3 blockAt;\n"+shader.vertexShader.replace("#include <begin_vertex>","#include <begin_vertex>\nblockAt=position;");
    shader.fragmentShader="uniform float melting;varying vec3 blockAt;\n"+shader.fragmentShader.replace("#include <opaque_fragment>",`{
      float along=1.-abs(dot(normal,normalize(vViewPosition)));
      outgoingLight+=(.5*airTop+.5*airLow+.4*airGlow)*(.10+1.3*pow(along,2.2));
      // It goes from the top, unevenly, and is bright where it goes.
      float left_=2.45+.30*sin(blockAt.x*7.+blockAt.y*3.)*sin(blockAt.z*8.+2.)-melting*3.0-blockAt.y,edge=smoothstep(.16,.0,left_);
      if(left_<0.)discard;
      outgoingLight+=edge*(.6*airLow+.5*airGlow+.12);
      diffuseColor.a=min(1.,.10+.80*pow(along,1.9)+.6*edge*step(.001,melting));
    }
    #include <opaque_fragment>`);
  }));
  block.renderOrder=2;
  own.add(block);
  group.add(own);

  const stood={value:0};
  // ---- Water ----
  // From where the feathers are, down to the ground: fast drops, threads that hang from one place, and a ring where each of them lands.
  const root=new Float32Array(4*STREAMS), begins=new Float32Array(4*STREAMS);
  for (let i=0;i<STREAMS;i++) {
    const tree=trees[i%Math.max(1,trees.length)], size=tree?.size ?? 1, up=.12+.88*speck(i,4), fan=2*speck(i,3)-1, x=(tree?.x ?? 0)+size*(2.3*up**1.7+.15+.75*speck(i,2)), z=(tree?.z ?? 0)+size*fan*(.25+1.9*up);
    root.set([x,height(x,z),z,size*4.3*up*(1-.28*fan*fan)],4*i);
    begins.set([speck(i,5),tree?.x ?? 0,speck(i,6),speck(i,7)],4*i);
  }
  const time={value:0}, pours={value:new THREE.Vector2()}, POURS=`uniform float time;uniform vec2 pours;
      // How much water runs here: where the light has just come, or everywhere while all of them pour.
      float pouring(float tree){float since=pours.x-tree;return max(.45*smoothstep(-1.,2.,since)*(1.-smoothstep(9.,26.,since)),pours.y);}
      float falls(float high,float own){return fract(time*1.1/sqrt(max(.3,high)*.204*2.)*.5+own);}`;
  /** What water shows of the sky around it: some from behind, and a little from everywhere. */
  const SHOWS="vec3 shows(vec3 look){vec3 flat_=normalize(vec3(look.x,.06,look.z));return .75*horizon(flat_)+.6*airTop+1.1*airGlow*pow(max(0.,dot(flat_,normalize(airSun))),4.)+vec3(.045,.055,.065);}";
  const watery=(spots: number[],vertex: string,fragment: string)=>{
    const shape=new THREE.InstancedBufferGeometry();
    shape.setAttribute("position",new THREE.Float32BufferAttribute(spots,3));
    shape.setIndex([0,1,2,1,3,2]);
    shape.setAttribute("root",new THREE.InstancedBufferAttribute(root,4));
    shape.setAttribute("begins",new THREE.InstancedBufferAttribute(begins,4));
    shape.instanceCount=trees.length ? STREAMS : 0;
    const one=new THREE.Mesh(shape,new THREE.ShaderMaterial({
      transparent:true,depthWrite:false,side:THREE.DoubleSide,uniforms:{...AIR,time,pours},
      vertexShader:`attribute vec4 root,begins;${POURS}varying float seen,kind;varying vec2 v;varying vec3 at;void main(){v=position.xy;kind=0.;${vertex}gl_Position=projectionMatrix*viewMatrix*vec4(at,1.);}`,
      fragmentShader:`${HEAVEN}${SHOWS}varying float seen,kind;varying vec2 v;varying vec3 at;uniform float time;void main(){float much=0.,bright=1.;${fragment}
        if(much<.01)discard;
        gl_FragColor=vec4(shows(normalize(at-cameraPosition))*bright,much);
        #include <tonemapping_fragment>
        #include <colorspace_fragment>
      }`,
    }));
    one.frustumCulled=false;
    one.raycast=()=>{};
    one.renderOrder=3;
    group.add(one);
    return one;
  };
  const strings=watery([-1,0,0, 1,0,0, -1,1,0, 1,1,0],`
        float here=pouring(begins.y),t=falls(root.w,begins.x),fall=root.w*(1.-t*t),tail=.05+.30*t;
        // One in five is a thread from top to bottom, and it only runs while there is much of it.
        kind=step(begins.z,.2);
        at=root.xyz+vec3(0.,mix(min(fall+position.y*tail,root.w),position.y*root.w,kind),0.);
        float away=distance(cameraPosition,at),wide=max(.007+.005*begins.w,.0011*away);
        at+=normalize(cross(vec3(0.,1.,0.),cameraPosition-at))*position.x*wide*mix(1.,.7+.5*position.y,kind);
        v.y=mix(position.y,position.y*root.w+begins.x*9.,kind);
        seen=step(begins.w,here)*mix(1.,smoothstep(.45,.9,here),kind)*clamp(.0095/(.0011*away),.35,1.);`,`
        float across=1.-v.x*v.x;
        much=seen*across*mix(1.-.8*v.y,.22+.6*pow(.5+.5*sin(v.y*7.+time*17.+sin(v.y*2.3)*2.),4.),kind);bright=2.1;`);
  const rings=watery([-1,0,-1, 1,0,-1, -1,0,1, 1,0,1],`
        float here=pouring(begins.y),t=falls(root.w,begins.x);
        kind=t;at=root.xyz+vec3(position.x,.035,position.z)*vec3(.24,1.,.24);v=position.xz;
        seen=step(begins.w,here)*step(t,.62);`,`
        float d=length(v),reach=.10+1.35*kind,rim=smoothstep(.13,.0,abs(d-reach))+.8*smoothstep(.10,.0,abs(d-reach*.55));
        much=seen*(rim*(1.-kind/.62)*.6+smoothstep(.16,.0,d)*smoothstep(.12,.0,kind));bright=1.7;`);

  // What has run off lies at the foot of each tree for a while, and has the sky in it.
  const pools=mergeGeometries(trees.map(tree=>{
    const wide=2.7*tree.size, shape=new THREE.CircleGeometry(1,phone ? 14 : 22).toNonIndexed(), spots=shape.attributes.position!, whose=new Float32Array(3*spots.count);
    for (let i=0;i<spots.count;i++) {
      const a=spots.getX(i), b=spots.getY(i), x=tree.x+.9*tree.size+a*wide, z=tree.z+b*wide*.9;
      whose.set([a,b,tree.x],3*i);
      spots.setXYZ(i,x,height(x,z)+.03,z);
    }
    shape.deleteAttribute("uv"); shape.deleteAttribute("normal");
    return shape.setAttribute("whose",new THREE.BufferAttribute(whose,3));
  }));
  const pool=new THREE.Mesh(pools,new THREE.ShaderMaterial({
    transparent:true,depthWrite:false,side:THREE.DoubleSide,polygonOffset:true,polygonOffsetFactor:-2,polygonOffsetUnits:-2,uniforms:{...AIR,time,pours,stood},
    vertexShader:`attribute vec3 whose;uniform vec2 pours;uniform float stood;varying vec3 at;varying vec3 from;void main(){
      float since=pours.x-whose.z;at=position;from=vec3(whose.xy,max(smoothstep(0.,6.,since)*(1.-smoothstep(14.,34.,since)),stood));gl_Position=projectionMatrix*viewMatrix*vec4(position,1.);}`,
    fragmentShader:`${HEAVEN}uniform float time;uniform vec2 pours;varying vec3 at,from;
      float hash(vec2 p){p=fract(p*vec2(123.34,456.21));p+=dot(p,p+45.32);return fract(p.x*p.y);}
      float soft(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(hash(i),hash(i+vec2(1,0)),f.x),mix(hash(i+vec2(0,1)),hash(i+1.),f.x),f.y);}
      void main(){
        float low=.62*soft(at.xz*1.1)+.28*soft(at.xz*3.3)+.10*soft(at.xz*9.)+.55*length(from.xy),full=from.z*.86-low;
        if(full<=0.)discard;
        vec3 look=normalize(at-cameraPosition);
        // Drops keep it from ever being still.
        vec2 lean=vec2(0.);
        for(int i=0;i<2;i++){vec2 p=at.xz*(1.7+.9*float(i)),c=floor(p),f=fract(p)-.5;float own=hash(c+7.*float(i)),t=fract(time*(.7+.5*own)+own*9.),d=length(f)+1e-3;lean+=f/d*sin((d-t*.6)*48.)*smoothstep(.16,.0,abs(d-t*.6))*(1.-t);}
        vec3 up=normalize(vec3(lean.x*.10*(.3+pours.y),1.,lean.y*.10*(.3+pours.y))),way=reflect(look,up);way.y=abs(way.y);
        float glance=.26+.74*pow(1.-clamp(dot(-look,up),0.,1.),3.);
        gl_FragColor=vec4(mix(vec3(.006,.010,.016),heaven(way)*1.25+vec3(.02,.025,.03),glance),smoothstep(0.,.05,full)*(.70+.30*glance));
        #include <tonemapping_fragment>
        #include <colorspace_fragment>
      }`,
  }));
  pool.frustumCulled=false;
  pool.raycast=()=>{};
  pool.renderOrder=1;
  group.add(pool);

  let quiet=0, clock=0;
  return (now: Now)=>{
    const {there,focus}=now, line=there.dials[0] ?? 0, away=Math.hypot(focus.x-at.x,focus.z-at.z), scene=playing(now,"thaw-coat");
    clock+=now.dt;
    // Which swing it is comes from the server's own clock, so that everybody sees the same trees.
    swing.value.set(there.phase,Math.round(trailTime()/realm.year-there.phase)%997,0,0);
    if (away>150) { strings.visible=rings.visible=pool.visible=false; return; }
    const all=scene ? rise(0,1.2,scene.age)*(1-rise(10,13.5,scene.age)) : 0;
    time.value=now.still ? .35 : clock;
    pours.value.set(line+middle,all);
    runs.value.set(time.value,all);
    // It takes a little to gather, and it is still there when the last of it has run off.
    stood.value=scene ? rise(1.5,9,scene.age)*(1-rise(scene.lasts-1.6,scene.lasts,scene.age)) : 0;
    strings.visible=rings.visible=all>0 || (away<90 && trees.some(tree=>{ const since=line+middle-tree.x; return since>-2 && since<27; }));
    pool.visible=stood.value>0 || (away<120 && trees.some(tree=>{ const since=line+middle-tree.x; return since>0 && since<34; }));

    // Every tree rings as the light reaches it.
    for (const tree of trees) {
      const side=line+middle-tree.x;
      if (tree.was && Math.sign(side)!==Math.sign(tree.was) && Math.abs(side)<3) {
        const near=1-rise(6,46,Math.hypot(focus.x-tree.x,focus.z-tree.z)), hz=NOTES[Math.min(NOTES.length-1,Math.floor(NOTES.length*rise(1.7,.6,tree.size)))]!;
        if (near>0) { sound.tone(hz,2.4,.055*near,"sine",hz*.999); sound.tone(hz*2.76,1.1,.016*near,"sine",hz*2.75); }
      }
      tree.was=side || .001;
    }
    // Ice creaks in the cold, and water runs in the light.
    if (clock>quiet && away<60) {
      quiet=clock+(all ? .5 : 3+6*speck(Math.floor(clock),12));
      const lit=line+middle-focus.x>0;
      if (lit) sound.rustle(1.2,.018,2600);
      else sound.tone(NOTES[Math.floor(10*speck(Math.floor(clock),13))]!*2,.5,.006,"sine");
    }
    if (scene) {
      cue(scene,"chime",()=>{ if (scene.mine && away>3) stage.glance(Math.atan2(now.focus.x-at.x,now.focus.z-at.z),.02,.32); sound.hush(13); for (let i=0;i<26;i++) { const hz=NOTES[Math.floor(NOTES.length*speck(i,14))]!; sound.tone(hz,2.8,.030,"sine",hz*.999,.36*i+.3*speck(i,15)); sound.tone(hz*2.76,1.2,.009,"sine",hz*2.75,.36*i+.3*speck(i,15)); } });
      cue(scene,"pour",()=>{ sound.rustle(9,.10,1900); sound.rustle(8,.05,3600,.6); });
      cue(scene,"coat",()=>{ sound.rustle(.7,.16,700); sound.tone(196,.9,.10,"sine",98); });
      // From close by, however far off they are, it slides out of what is left of the ice.
      const share=scene.mine ? rise(5.2,7,scene.age)*(1-rise(11,12.8,scene.age)) : 0;
      if (share>0) stage.close(new THREE.Vector3(at.x-.1,own.position.y+1,at.z),new THREE.Vector3(at.x+1.9,own.position.y+1.35,at.z+3.7),share);
    } else cue(null,"",()=>{});

    // Until somebody has it, it hangs there for them. The others see their own.
    const since=scene?.mine ? scene.since("coat") : -9, gone=!scene?.mine && there.known.includes("thaw-coat");
    garment.visible=!gone && since<1.6;
    garment.position.y=.42-(since>0 ? .5*Math.min(1,since)**2 : 0);
    garment.rotation.x=since>0 ? .5*rise(0,1,since) : 0;
    melting.value=scene ? rise(.5,10.5,scene.age) : gone ? .62 : 0;
  };
}
