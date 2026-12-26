// Copyright 2026 James Trefry
// SPDX-License-Identifier: MIT

// The Long Dark. The sun has never been here, so everything alive brought its
// own light, as in the deep sea, and for the same reasons. The moss flashes
// where it is stepped on, so that whoever would eat it is seen by whatever
// would eat them. The lanterns bend toward anything that moves. Crumbs of light
// fall from the wind high above, and feed them all.
import * as THREE from "three";
import { mergeGeometries } from "three/addons/utils/BufferGeometryUtils.js";
import { rework } from "../../rework.ts";
import { noise, rise, speck, toLine } from "../painter.ts";
import { HALF } from "./light.ts";
import type { Model, Now, Stage } from "../painter.ts";
import { limb, matte, put, rock } from "../props.ts";
import { stony } from "../clad.ts";
import { WIND, WINDY } from "../wind.ts";

/** How many steps can still be seen on the moss at once. */
const STEPS=24;
const steps={value:Array.from({length:STEPS},()=>new THREE.Vector4(0,0,99,0))};
/** Whoever the lanterns look at: x, z, and how sure they are of it. Four at most. */
const WATCHED=4;
const passers={value:Array.from({length:WATCHED},()=>new THREE.Vector3(0,0,0))};

/** How far into the dark a place is, from 0 where the last of the evening is to 1. */
export const deepDark=(east: number)=>rise(318,430,east);

// ---- Lanterns ----

const TALL=9;
/** Where the light hangs: this far to the side, and under this height. */
const HOOK=1.4, TOP=8.6;
/** A stalk, and what hangs from it. It leans to whoever is near, and what hangs there is lit for them. */
const LEANS=`
  uniform vec3 passers[${WATCHED}];varying float lit;varying vec3 seed;
  /** Which way it leans at its foot, in meters at its top, and how bright it is. */
  vec3 looks(vec2 root){
    vec2 lean=vec2(0.);float bright=0.;
    for(int i=0;i<${WATCHED};i++){
      vec2 to=passers[i].xy-root;float away=length(to),near=passers[i].z*(1.-smoothstep(7.,24.,away));
      lean+=near*to/max(1.,away)*min(3.4,away*.6);bright=max(bright,near);
    }
    return vec3(lean,bright);
  }
`;
/** `jelly` is for what light comes through: it is brightest along its edges, where there is most of it to look through. */
function leaning(look: THREE.Material,jelly=false) {
  return rework(look,jelly ? "looks-jelly" : "looks",shader=>{
    Object.assign(shader.uniforms,WIND,{passers});
    shader.vertexShader=WINDY+LEANS+shader.vertexShader.replace("#include <begin_vertex>",`#include <begin_vertex>
      #ifdef USE_INSTANCING
      {
        vec2 root=instanceMatrix[3].xz;vec3 to=looks(root);float up=clamp(position.y/${TALL}.,0.,1.),bend=up*up*(1.6-.6*up);
        seed=vec3(fract(root.x*.713),fract(root.y*.417),up);
        lit=.55+1.15*to.z;
        vec2 aside=(to.xy+.5*push(root))*bend;
        transformed+=vec3(aside.x,-.16*dot(aside,aside)/${TALL}.*3.,aside.y)*mat3(instanceMatrix)/max(1e-4,dot(instanceMatrix[1].xyz,instanceMatrix[1].xyz));
      }
      #else
        lit=1.;seed=vec3(.5);
      #endif`);
    shader.fragmentShader="varying float lit;varying vec3 seed;\n"+shader.fragmentShader.replace("#include <emissivemap_fragment>",`#include <emissivemap_fragment>
      // Some are green and some are blue, and all of them breathe.
      totalEmissiveRadiance*=lit*mix(vec3(.55,1.,.85),vec3(.75,.85,1.25),seed.x);
      ${jelly ? `{
        float edge=1.-abs(dot(normalize(vNormal),normalize(vViewPosition))),vein=.5+.5*sin(seed.z*150.+2.*sin(seed.z*37.));
        totalEmissiveRadiance*=.16+1.7*edge*edge+.22*vein*(1.-edge)+.8*smoothstep(.55,1.,seed.z);
      }` : ""}`);
  });
}
/** Materials of their own, and not from `matte`, which `weld` would make again without what is done to them here. All lanterns share them. */
function own<T>(make: () => T) { let made: T | undefined; return ()=>made??=make(); }
const lit=(color: number,emissive: number,much: number,rough: number,jelly=false)=>own(()=>leaning(new THREE.MeshStandardMaterial({color,emissive,emissiveIntensity:much,roughness:rough,side:jelly ? THREE.DoubleSide : THREE.FrontSide}),jelly));
const STALK=lit(0x3a4e58,0x14646a,.95,.5,true), SKIN=lit(0x1c4a52,0x25b8ab,.9,.35,true), GLOW=lit(0x0c2a2c,0x5cf4dc,1.9,.3);
export const lantern=(kind: number): Model=>()=>{
  const one=new THREE.Group(), far=new THREE.Group(), stalk=STALK(), glow=GLOW(), skin=SKIN();
  const hook=HOOK, top=TOP;
  const line: [number, number, number][]=[[0,-.3,0],[.12*kind,TALL*.3,.1],[-.1,TALL*.62,-.12],[.05,top,0],[hook*.55,top+.42,.05],[hook,top-.05,.05]];
  for (const [to,round,fine] of [[one,7,true],[far,4,false]] as const) {
    put(to,limb(line,.17,.035,round,fine ? 22 : 10),stalk);
    // It grew a new joint each time there was enough to eat, and each still shines a little.
    if (fine) for (let i=1;i<7;i++) put(to,new THREE.TorusGeometry(.15-.013*i,.022,5,10),glow,.12*kind*Math.min(1,i/2)*(1-i/8),TALL*.13*i,.02).rotation.x=Math.PI/2;
    const bell=put(to,new THREE.SphereGeometry(.40,fine ? 14 : 7,fine ? 8 : 5,0,2*Math.PI,0,1.9),skin,hook,top-.72,.05);
    bell.scale.set(1,1.35,1);
    put(to,new THREE.SphereGeometry(.23,fine ? 12 : 6,fine ? 9 : 4),glow,hook,top-.80,.05).scale.y=1.25;
    if (fine) for (let i=0;i<7;i++) {
      const turn=i*2*Math.PI/7, x=hook+.27*Math.sin(turn), z=.05+.27*Math.cos(turn), long=.7+.8*speck(i,kind);
      put(to,limb([[x,top-.85,z],[x+.06*Math.sin(turn),top-.85-long*.5,z+.06*Math.cos(turn)],[x,top-.85-long,z]],.02,.006,3,4),glow).castShadow=false;
    }
  }
  one.userData.far=far;
  return one;
};
/** Young ones, knee high, in a cluster. */
export const sprouts=(seed: number): Model=>()=>{
  const one=new THREE.Group(), glow=matte(0x0c2a2c,{emissive:0x4fe6c8,emissiveIntensity:1.2,roughness:.3}), stem=matte(0x2c4048,{emissive:0x0b3a3e,emissiveIntensity:.6});
  for (let i=0;i<6;i++) {
    const turn=i*2.4+seed, out=.08+.07*i, tall=.35+.55*speck(i,seed), x=out*Math.sin(turn), z=out*Math.cos(turn);
    put(one,limb([[x,-.05,z],[x*1.2,tall*.6,z*1.2],[x*1.6,tall,z*1.6]],.022,.012,4,4),stem);
    put(one,new THREE.SphereGeometry(.035+.03*speck(i,seed+3),7,5),glow,x*1.6,tall+.02,z*1.6);
  }
  return one;
};

// ---- The ring of stones ----

export const STANDING=12, ROUND=9.5;
/** One standing stone. Its line is drawn by `longDark`, because each is lit by itself. */
export const standing=(seed: number): Model=>()=>{
  const one=new THREE.Group();
  put(one,rock(1,seed*7+3,{color:0xb8bcc8,top:0xf0f4ff,cut:.7,detail:3}).scale(.62,2.05+.35*speck(seed,4),.34).translate(0,1.55,0),stony("vesper-rock",{size:1.9,deep:1.1,color:0x9aa4bc,black:1.3}));
  put(one,rock(.42,seed+81,{color:0x9aa0b0,top:0xe8eeff,detail:1}),stony("vesper-rock",{size:1.4,color:0x9aa4bc,black:1.3}),.62,.02,.3).scale.y=.55;
  return one;
};

/** What is cut into a stone: a line that comes up out of the ground, turns, and goes to the next one. */
function carving(seed: number) {
  const parts: [number, number, number][]=[[-.10,.35,0],[.12,.9,0],[-.14,1.4,0],[.05,1.9,0],[.20,2.3,0],[0,2.62,0],[-.18,2.32,0],[-.02,2.12,0]];
  const line=limb(parts.map(([x,y])=>[x*(1+.6*speck(seed,Math.round(y*9)))*(seed%2 ? 1 : -1),y,0]),.032,.022,5,34);
  const dots_=Array.from({length:1+seed%4},(_,i)=>new THREE.SphereGeometry(.045,6,5).translate(-.2+.13*i,.16,0));
  return [line,...dots_];
}

export function longDark(stage: Stage,middle: number,ring: { x: number; z: number },glassy: (x: number,z: number) => number) {
  const {group,height,phone,sound,realm}=stage;
  const place=(x: number,z: number,y=0)=>new THREE.Vector3(x,height(x,z)+y,z);

  // ---- Moss ----
  // Every dot is one cushion. They lie in a square round the player, and one that falls behind comes in again ahead.
  const many=phone ? 3400 : 7600, box=phone ? 40 : 54, spots=new Float32Array(3*many), kinds=new Float32Array(2*many), starts=new Float32Array(2*many);
  for (let i=0;i<many;i++) { starts.set([speck(i,21)*box,speck(i,22)*box],2*i); spots.set([1e6,0,0],3*i); }
  const field=new THREE.BufferGeometry(), at=new THREE.BufferAttribute(spots,3), kind=new THREE.BufferAttribute(kinds,2);
  field.setAttribute("position",at);
  field.setAttribute("kind",kind);
  const time={value:0}, pixel={value:1}, focus={value:new THREE.Vector3()};
  const moss=new THREE.Points(field,new THREE.ShaderMaterial({
    transparent:true,depthWrite:false,blending:THREE.AdditiveBlending,uniforms:{steps,time,pixel,focus},
    vertexShader:`attribute vec2 kind;uniform vec4 steps[${STEPS}];uniform vec3 focus;uniform float time,pixel;varying vec3 tint;
      void main(){
        float bright=.20+.13*sin(time*.7+kind.y*50.),young=0.;
        for(int i=0;i<${STEPS};i++){
          vec4 s=steps[i];if(s.w<=0.)continue;
          float d=distance(position.xz,s.xy),front=s.z*2.7,wide=.22+.34*s.z;
          // It jumps from one cushion to the next, and dies away on its way out.
          float ring=exp(-pow((d-front)/wide,2.))*exp(-1.15*s.z),foot=exp(-d*d*3.2)*exp(-.75*s.z);
          bright+=s.w*(1.5*ring+2.1*foot);young+=s.w*(foot+.4*ring);
        }
        float edge=1.-smoothstep(.36,.5,max(abs(position.x-focus.x),abs(position.z-focus.z))/${box}.);
        tint=mix(vec3(.05,.30,.62),mix(vec3(.10,.85,.80),vec3(.55,1.,.80),clamp(young,0.,1.)),clamp(bright*.9,0.,1.))*bright*kind.x*edge;
        vec4 w=viewMatrix*vec4(position,1.);
        gl_PointSize=clamp((.034+.030*kind.y)*(1.+.5*min(1.,bright))*pixel/max(.3,-w.z),1.2,26.);
        gl_Position=projectionMatrix*w;
      }`,
    fragmentShader:`varying vec3 tint;void main(){float r=length(gl_PointCoord*2.-1.);float a=exp(-r*r*3.2)*(1.-smoothstep(.8,1.,r));gl_FragColor=vec4(tint*a,1.);
      #include <colorspace_fragment>
    }`,
  }));
  moss.frustumCulled=false;
  moss.raycast=()=>{};
  moss.onBeforeRender=(renderer,_scene,camera)=>{ pixel.value=renderer.domElement.height*(camera as THREE.PerspectiveCamera).projectionMatrix.elements[5]!*.5; };
  group.add(moss);
  /** How thick it grows at a point: in patches, not on the ice, and not where feet have been for a thousand years. */
  const grows=(x: number,z: number)=>deepDark(x-middle)*rise(-.35,.3,noise(x/5.5,z/5.5)+.5*noise(x/1.7,z/1.7))*(1-rise(.05,.4,glassy(x,z)))*rise(.5,1.5,Math.min(...realm.trails.map(one=>toLine(x,z,one))));
  let next=0;
  function lay(x: number,z: number,share: number) {
    const count=Math.ceil(many*share);
    for (let k=0;k<count;k++) {
      const i=next; next=(next+1)%many;
      const wrap=(from: number,to: number)=>from+box*Math.round((to-from)/box), a=wrap(starts[2*i]!,x), b=wrap(starts[2*i+1]!,z);
      if (Math.abs(a-spots[3*i]!)<.01 && Math.abs(b-spots[3*i+2]!)<.01) continue;
      const much=grows(a,b);
      spots.set([a,height(a,b)+.045+.03*speck(i,23),b],3*i);
      kinds.set([much>speck(i,24)*.8 ? .5+.7*speck(i,25) : 0,speck(i,26)],2*i);
      at.needsUpdate=kind.needsUpdate=true;
    }
  }

  // Under every step the ground itself is lit for a moment.
  const pools=new THREE.InstancedMesh(new THREE.PlaneGeometry(1,1).rotateX(-Math.PI/2),new THREE.ShaderMaterial({
    transparent:true,depthWrite:false,blending:THREE.AdditiveBlending,polygonOffset:true,polygonOffsetFactor:-2,polygonOffsetUnits:-4,
    vertexShader:"attribute float much;varying vec2 v;varying float m;void main(){v=uv*2.-1.;m=much;gl_Position=projectionMatrix*viewMatrix*instanceMatrix*vec4(position,1.);}",
    fragmentShader:`varying vec2 v;varying float m;void main(){float r=length(v);gl_FragColor=vec4(vec3(.02,.22,.19)*m*pow(max(0.,1.-r),2.),1.);
      #include <colorspace_fragment>
    }`,
  }),STEPS);
  const muches=new THREE.InstancedBufferAttribute(new Float32Array(STEPS),1);
  pools.geometry.setAttribute("much",muches);
  pools.frustumCulled=false;
  pools.renderOrder=1;
  pools.raycast=()=>{};
  group.add(pools);

  // ---- What falls ----
  const crumbs=phone ? 90 : 190, drop=new THREE.BufferGeometry(), begin=new Float32Array(3*crumbs), way=new Float32Array(crumbs);
  for (let i=0;i<crumbs;i++) { begin.set([speck(i,31),speck(i,32),speck(i,33)],3*i); way[i]=speck(i,34); }
  drop.setAttribute("position",new THREE.BufferAttribute(begin,3));
  drop.setAttribute("way",new THREE.BufferAttribute(way,1));
  const share={value:0};
  const falling=new THREE.Points(drop,new THREE.ShaderMaterial({
    transparent:true,depthWrite:false,blending:THREE.AdditiveBlending,uniforms:{time,pixel,focus,share},
    vertexShader:`attribute float way;uniform vec3 focus;uniform float time,pixel,share;varying float seen;varying float warm;
      void main(){
        vec3 box=vec3(38.,15.,38.),p=position*box;
        p.y-=time*(.10+.12*way);p.x-=time*(.16+.1*way);p.x+=.5*sin(time*.4+way*40.);p.z+=.6*sin(time*.33+way*70.);
        vec3 near=vec3(mod(p.x-focus.x,box.x)-.5*box.x,mod(p.y,box.y),mod(p.z-focus.z,box.z)-.5*box.z);
        vec4 w=viewMatrix*vec4(focus.x+near.x,focus.y-1.2+near.y,focus.z+near.z,1.);
        warm=way;
        seen=share*smoothstep(.5,.36,max(abs(near.x),abs(near.z))/box.x)*smoothstep(0.,.8,near.y)*smoothstep(box.y,box.y-4.,near.y)*(.45+.55*sin(time*(.8+way)+way*90.))*smoothstep(.8,2.6,-w.z);
        gl_PointSize=clamp((.030+.035*way*way)*pixel/max(.3,-w.z),1.2,18.);gl_Position=projectionMatrix*w;
      }`,
    fragmentShader:`varying float seen,warm;void main(){float r=length(gl_PointCoord*2.-1.);gl_FragColor=vec4(mix(vec3(.45,.75,1.),vec3(1.,.82,.5),step(.8,warm))*max(0.,seen)*exp(-r*r*4.)*(1.-smoothstep(.8,1.,r))*.8,1.);
      #include <colorspace_fragment>
    }`,
  }));
  falling.frustumCulled=false;
  falling.raycast=()=>{};
  group.add(falling);

  // ---- What the lanterns light ----
  const lamps=realm.things.filter(one=>one.kind==="lantern").flatMap(one=>one.at), halo=new THREE.BufferGeometry(), root=new Float32Array(4*lamps.length), hang=new Float32Array(3*lamps.length);
  const under_=new THREE.InstancedMesh(new THREE.PlaneGeometry(1,1).rotateX(-Math.PI/2),new THREE.ShaderMaterial({
    transparent:true,depthWrite:false,blending:THREE.AdditiveBlending,polygonOffset:true,polygonOffsetFactor:-2,polygonOffsetUnits:-4,uniforms:{passers,...WIND},
    vertexShader:`${WINDY}${LEANS}attribute vec2 foot;varying vec2 v;varying vec3 tint;
      void main(){v=uv*2.-1.;vec3 to=looks(foot);lit=.5+1.1*to.z;seed=vec3(fract(foot.x*.713));tint=lit*mix(vec3(.02,.30,.24),vec3(.04,.24,.38),seed.x);
        vec4 w=instanceMatrix*vec4(position,1.);w.xz+=to.xy;gl_Position=projectionMatrix*viewMatrix*w;}`,
    fragmentShader:`varying vec2 v;varying vec3 tint;void main(){float r=length(v);gl_FragColor=vec4(tint*pow(max(0.,1.-r),2.)*.40,1.);
      #include <colorspace_fragment>
    }`,
  }),Math.max(1,lamps.length));
  under_.count=lamps.length;
  const feet=new THREE.InstancedBufferAttribute(new Float32Array(2*Math.max(1,lamps.length)),2), lay_=new THREE.Matrix4();
  lamps.forEach(([x,z,,size,turn],i)=>{
    const hook=HOOK*size, a=x+hook*Math.cos(turn), b=z-hook*Math.sin(turn);
    hang.set([a,height(x,z)+(TOP-.8)*size,b],3*i);
    root.set([x,z,size,speck(i,41)],4*i);
    feet.setXY(i,x,z);
    const slope=new THREE.Vector3(height(a-1,b)-height(a+1,b),2,height(a,b-1)-height(a,b+1)).normalize();
    under_.setMatrixAt(i,lay_.compose(new THREE.Vector3(a,height(a,b)+.10,b),new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0,1,0),slope),new THREE.Vector3().setScalar(7.5*size)));
  });
  under_.geometry.setAttribute("foot",feet);
  under_.raycast=()=>{};
  under_.renderOrder=1;
  halo.setAttribute("position",new THREE.BufferAttribute(hang,3));
  halo.setAttribute("root",new THREE.BufferAttribute(root,4));
  const halos=new THREE.Points(halo,new THREE.ShaderMaterial({
    transparent:true,depthWrite:false,blending:THREE.AdditiveBlending,uniforms:{passers,pixel,...WIND},
    vertexShader:`${WINDY}${LEANS}attribute vec4 root;uniform float pixel;varying vec3 tint;
      void main(){
        vec3 to=looks(root.xy);vec2 aside=to.xy+.5*push(root.xy);vec3 p=position;
        p+=vec3(aside.x,-.16*dot(aside,aside)/${TALL}.*3.,aside.y);
        lit=.55+1.15*to.z;seed=vec3(fract(root.x*.713));
        vec4 w=viewMatrix*vec4(p,1.);
        // Far off it is a small light, and close by a wide and faint one.
        tint=lit*mix(vec3(.10,.95,.78),vec3(.22,.72,1.15),seed.x)*mix(.26,.62,smoothstep(8.,60.,-w.z))*(1.-smoothstep(105.,150.,-w.z));
        gl_PointSize=clamp(2.9*root.z*pixel/max(.5,-w.z),5.,420.);gl_Position=projectionMatrix*w;
      }`,
    fragmentShader:`varying vec3 tint;void main(){float r=length(gl_PointCoord*2.-1.);gl_FragColor=vec4(tint*(.55*exp(-r*r*7.)+.45*exp(-r*r*38.))*(1.-smoothstep(.7,1.,r)),1.);
      #include <colorspace_fragment>
    }`,
  }));
  halos.frustumCulled=false;
  halos.raycast=()=>{};
  group.add(under_,halos);

  // ---- The stones ----
  const carved=Array.from({length:STANDING},(_,i)=>{
    const turn=2*Math.PI*(i+.5)/STANDING, x=ring.x+ROUND*Math.sin(turn), z=ring.z+ROUND*Math.cos(turn), at=place(x-.36*Math.sin(turn),z-.36*Math.cos(turn));
    // On the side that looks in, just proud of the stone.
    const line=mergeGeometries(carving(i)).rotateY(turn+Math.PI).translate(at.x,at.y,at.z);
    return {x,z,line,lit:0,since:-99};
  });
  // They are one thing to draw. Each has points of its own, and those have its color.
  const lines=mergeGeometries(carved.map(one=>one.line)), light=new THREE.BufferAttribute(new Float32Array(3*lines.attributes.position!.count),3), glow=new THREE.Color();
  lines.setAttribute("color",light);
  group.add(new THREE.Mesh(lines,new THREE.MeshBasicMaterial({vertexColors:true,fog:false})));
  const COLD=new THREE.Color(.012,.045,.055), BRIGHT=new THREE.Color(.30,1.25,1.05), NOTES=[130.8,146.8,164.8,196,220,261.6,293.7,329.6,392,440,523.3,587.3];
  let clock=0, whole=-99;

  // ---- Who moves ----
  const walkers=new Map<string, { x: number; z: number; seen: number }>();
  let free=0;
  function step(x: number,z: number,much: number) {
    steps.value[free]!.set(x,z,0,much);
    free=(free+1)%STEPS;
  }
  const matrix=new THREE.Matrix4(), up=new THREE.Vector3(0,1,0), lean=new THREE.Quaternion(), slope=new THREE.Vector3(), size=new THREE.Vector3();

  return (now: Now)=>{
    clock+=now.dt;
    time.value=now.time;
    focus.value.copy(now.focus);
    const east=now.focus.x-middle, here=rise(290,360,east);
    moss.visible=falling.visible=pools.visible=here>0;
    halos.visible=under_.visible=east>330;
    share.value=here;
    for (const one of steps.value) if (one.w>0) { one.z+=now.dt; if (one.z>4.5) one.w=0; }
    if (!here) return;
    lay(now.focus.x,now.focus.z,Math.hypot(spots[0]!-now.focus.x,spots[2]!-now.focus.z)>box ? 1 : .14);

    // Everybody who walks, creeps or crawls here leaves a trail of light, and nobody can help it.
    const bodies: { id: string; x: number; z: number; big: number }[]=[{id:"you",x:now.focus.x,z:now.focus.z,big:now.you.role==="snake" ? .7 : now.you.stance==="crouch" ? .5 : 1}];
    for (const one of now.view.hikers) if (one.id!==now.you.id) bodies.push({id:one.id,x:one.x,z:one.z,big:one.stance==="crouch" ? .5 : 1});
    for (const one of now.view.snakes) if (one.id!==now.you.id) bodies.push({id:one.id,x:one.x,z:one.z,big:.75});
    for (const one of bodies) {
      const was=walkers.get(one.id);
      if (!was) { walkers.set(one.id,{x:one.x,z:one.z,seen:clock}); continue; }
      was.seen=clock;
      const gone=Math.hypot(one.x-was.x,one.z-was.z);
      if (gone<.72) continue;
      // No moss grows on the bare rise at the end of the world.
      const much=deepDark(one.x-middle)*rise(8,40,HALF-(one.x-middle));
      if (gone<6 && much>.1) step(one.x,one.z,one.big*much);
      was.x=one.x; was.z=one.z;
    }
    for (const [id,one] of walkers) if (clock-one.seen>5) walkers.delete(id);
    steps.value.forEach((one,i)=>{
      const much=one.w*Math.exp(-1.5*one.z)*rise(0,.08,one.z)*(1-rise(.05,.4,glassy(one.x,one.y)));
      muches.setX(i,much);
      if (much<=0) return;
      slope.set(height(one.x-.6,one.y)-height(one.x+.6,one.y),1.2,height(one.x,one.y-.6)-height(one.x,one.y+.6)).normalize();
      matrix.compose(place(one.x,one.y,.05),lean.setFromUnitVectors(up,slope),size.setScalar(2.6+1.2*one.z));
      pools.setMatrixAt(i,matrix);
    });
    muches.needsUpdate=pools.instanceMatrix.needsUpdate=true;

    // The lanterns look at the nearest four, and take their time to turn.
    const near=bodies.sort((a,b)=>Math.hypot(a.x-now.focus.x,a.z-now.focus.z)-Math.hypot(b.x-now.focus.x,b.z-now.focus.z)).slice(0,WATCHED);
    passers.value.forEach((one,i)=>{
      const to=near[i], quick=Math.min(1,now.dt*1.1);
      if (!to) { one.z+=(0-one.z)*quick; return; }
      if (one.z<.02 || Math.hypot(to.x-one.x,to.z-one.y)>30) { one.x=to.x; one.y=to.z; }
      one.x+=(to.x-one.x)*quick; one.y+=(to.z-one.y)*quick; one.z+=(1-one.z)*quick*.6;
    });

    // Each stone is lit by whoever comes by, and stays lit for as long as it takes to walk round them all.
    const from=Math.hypot(now.focus.x-ring.x,now.focus.z-ring.z);
    let first=0;
    if (from<130) carved.forEach((stone,i)=>{
      if (bodies.some(one=>Math.hypot(one.x-stone.x,one.z-stone.z)<2.7)) {
        if (clock-stone.since>24) {
          const loud=.07*(1-rise(10,60,from));
          sound.tone(NOTES[i]!,2.6,loud,"sine",NOTES[i]!*1.002);
          sound.tone(NOTES[i]!*3,1.1,loud*.2,"sine",NOTES[i]!*3);
        }
        stone.since=clock;
      }
      const wanted=clock-stone.since<24 ? 1 : 0;
      stone.lit+=(wanted-stone.lit)*Math.min(1,now.dt*(wanted ? 4 : .8));
      const all=rise(0,1.2,clock-whole)*(1-rise(7,11,clock-whole));
      glow.copy(COLD).lerp(BRIGHT,Math.min(1,stone.lit*.75+all*(.6+.4*Math.sin(clock*2.4-i*.9))));
      const {count}=stone.line.attributes.position!;
      if (light.getX(first)!==Math.fround(glow.r)) { for (let k=first;k<first+count;k++) light.setXYZ(k,glow.r,glow.g,glow.b); light.needsUpdate=true; }
      first+=count;
    });
    if (clock-whole>30 && carved.every(stone=>clock-stone.since<24)) {
      // All of them at once, and they sing it together.
      whole=clock;
      carved.forEach((_,i)=>sound.tone(NOTES[i]!,7,.035,"sine",NOTES[i]!*1.001,.16*i));
      for (let i=0;i<STANDING;i++) step(ring.x+ROUND*Math.sin(i*.5236),ring.z+ROUND*Math.cos(i*.5236),1.2);
    }
  };
}
