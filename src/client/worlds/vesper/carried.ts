// SPDX-License-Identifier: MIT

// A block of ice, and a stone out of the sun, each on its way to the other
// side of the world in somebody's arms. The ice gets smaller, and drips. The
// stone goes from orange to red to gray. Where they are of use to somebody one
// can see that too: the ice smokes in the heat, and the air over the stone
// shakes. `carried.rt` says how long they last, and for whom.
import * as THREE from "three";
import { mergeGeometries } from "three/addons/utils/BufferGeometryUtils.js";
import { RoundedBoxGeometry } from "three/addons/geometries/RoundedBoxGeometry.js";
import { rework } from "../../rework.ts";
import { stoneLook, stony } from "../clad.ts";
import { dots } from "../dots.ts";
import { hills, noise, phone, rise, speck } from "../painter.ts";
import type { Model, Now, Stage } from "../painter.ts";
import { matte, painted, put, rock } from "../props.ts";
import { clad } from "../surfaces.ts";
import type { Passer } from "./passers.ts";

type Spot=[x: number, y: number, z: number];
/** Half as wide as it is, whole, in meters. */
export const WIDE=.21;

/** Cut with a saw, so its sides are flat, and a little uneven where it has melted since. */
function iceShape(seed: number,at_: Spot=[0,0,0],turn=0) {
  const long=.46, high=.3, deep=.3;
  const shape=new RoundedBoxGeometry(long,high,deep,phone ? 2 : 4,.024), at=shape.attributes.position!, count=at.count, inside=new Float32Array(3*count), flat=new Float32Array(3*count), box=new Float32Array(4*count), white=new Float32Array(2*count);
  for (let i=0;i<count;i++) {
    const x=at.getX(i), y=at.getY(i), z=at.getZ(i), worn=1+.035*hills(x*7+seed,z*7-y*5,2);
    inside.set([x,y,z],3*i);
    flat.set([shape.attributes.normal!.getX(i),shape.attributes.normal!.getY(i),shape.attributes.normal!.getZ(i)],3*i);
    box.set([long/2,high/2,deep/2,seed],4*i);
    at.setXYZ(i,x*worn,y,z*worn);
    // Rough along its edges, where every hand has been, and where frost sits.
    const edge=[Math.abs(x)/(long/2),Math.abs(y)/(high/2),Math.abs(z)/(deep/2)].filter(share=>share>.86).length;
    white.set([rise(1.4,2.6,edge)*.8+.2*speck(i,seed),turn],2*i);
  }
  for (const [name,values,size] of [["inside",inside,3],["flat_",flat,3],["box",box,4],["worn",white,2]] as const) shape.setAttribute(name,new THREE.BufferAttribute(values,size));
  shape.computeVertexNormals();
  return shape.rotateY(turn).translate(...at_);
}
let clearIce: THREE.MeshStandardMaterial | null=null;
/**
 * Clear, and blue where it is deep. A look goes in at one side, meets a cloud
 * of old air, a crack or two, and strings of bubbles, and leaves at another
 * side, bent, or is thrown back there once. So all the far edges of a block can
 * be seen in it, and the sky stands in it upside down.
 */
const frozen=()=>{
  if (clearIce) return clearIce;
  clearIce=rework(new THREE.MeshStandardMaterial({color:0xffffff,roughness:.1}),"carried-ice",shader=>{
  shader.vertexShader="attribute vec3 inside,flat_;attribute vec4 box;attribute vec2 worn;varying vec3 inIce,intoIce,offIce;varying vec4 boxIce;varying float rubbed;varying mat3 ofIce;\n"+shader.vertexShader.replace("#include <begin_vertex>",`#include <begin_vertex>
    inIce=inside;rubbed=worn.x;boxIce=box;offIce=flat_;
    {
      mat4 stands=modelMatrix;
      #ifdef USE_INSTANCING
        stands=modelMatrix*instanceMatrix;
      #endif
      // Each block of a stack lies at a slant of its own.
      float c_=cos(worn.y),s_=sin(worn.y);mat3 slants=mat3(c_,0.,-s_,0.,1.,0.,s_,0.,c_);
      ofIce=mat3(stands)*slants;
      intoIce=(position-(inverse(stands)*vec4(cameraPosition,1.)).xyz)*slants;
    }`);
  shader.fragmentShader=`varying vec3 inIce,intoIce,offIce;varying vec4 boxIce;varying float rubbed;varying mat3 ofIce;float cloudy;
    float grit(vec3 p){p=fract(p*vec3(.1031,.11369,.13787));p+=dot(p,p.yzx+19.19);return fract((p.x+p.y)*p.z);}
    float mist(vec3 p){vec3 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);
      return mix(mix(mix(grit(i),grit(i+vec3(1,0,0)),f.x),mix(grit(i+vec3(0,1,0)),grit(i+vec3(1,1,0)),f.x),f.y),mix(mix(grit(i+vec3(0,0,1)),grit(i+vec3(1,0,1)),f.x),mix(grit(i+vec3(0,1,1)),grit(i+1.),f.x),f.y),f.z);}
    /** From a point in the block to its side along a way. It answers with the side, and how far that is. */
    vec4 leaves(vec3 at,vec3 way){
      vec3 far_=(sign(way)*boxIce.xyz-at)/(way+vec3(1e-5));
      float t=max(0.,min(far_.x,min(far_.y,far_.z)));
      return vec4(far_.x<=t+1e-5 ? vec3(-sign(way.x),0.,0.) : far_.y<=t+1e-5 ? vec3(0.,-sign(way.y),0.) : vec3(0.,0.,-sign(way.z)),t);
    }
    /** How near a point on a side is to an edge of the block, from 0 to 1. */
    float brim(vec3 at){vec3 out_=abs(at)/boxIce.xyz;return smoothstep(.86,.97,out_.x+out_.y+out_.z-max(out_.x,max(out_.y,out_.z))-min(out_.x,min(out_.y,out_.z)));}
  `+shader.fragmentShader.replace("#include <color_fragment>",`#include <color_fragment>
    vec3 comes_=normalize(intoIce),side_=normalize(offIce),goes_=refract(comes_,side_,1./1.31),begins_=clamp(inIce,-boxIce.xyz,boxIce.xyz);
    vec4 first_=leaves(begins_,goes_);
    {
      float all=0.,left=1.,step_=min(first_.w,.42)/${phone ? "4." : "8."};vec3 place=vec3(boxIce.w*1.7,boxIce.w*.31,-boxIce.w*.9);
      for(int i=0;i<${phone ? 4 : 8};i++){
        vec3 at=begins_+goes_*step_*(float(i)+.5)+place;
        // Clear outside, and white in the middle, where the last air was caught.
        vec3 mid=(at-place)/boxIce.xyz;float core=1.-smoothstep(.25,.95,length(mid*vec3(.8,1.05,1.05)));
        float air=smoothstep(.55,.95,mist(at*vec3(11.,7.,11.))+.35*mist(at*37.)-.12)*core,crack=smoothstep(.03,0.,abs(mist(at*5.3+7.)-.5))*.5;
        vec2 cell=fract(at.xz*23.)-.5;float string=smoothstep(.16,.05,length(cell))*step(.7,grit(vec3(floor(at.xz*23.),3.)))*smoothstep(.35,.6,mist(vec3(floor(at.xz*23.),at.y*60.)));
        all+=left*min(1.,air*1.1+crack+string*.8)*(step_*${phone ? "9." : "17."});left*=.86;
      }
      cloudy=clamp(all*.8+rubbed*.5,0.,1.);
      diffuseColor.rgb=vec3(.82,.92,1.)*cloudy;
    }`).replace("#include <roughnessmap_fragment>","#include <roughnessmap_fragment>\nroughnessFactor=mix(.06,.5,rubbed);")
    .replace("#include <emissivemap_fragment>",`#include <emissivemap_fragment>
    {
      vec3 edge_=begins_+goes_*first_.w,out_=refract(goes_,first_.xyz,1.31);float deep_=first_.w,seen_=brim(edge_);
      if(dot(out_,out_)<.01){
        // Too much of a slant, so it is thrown back into the block, and leaves on yet another side.
        vec3 again_=reflect(goes_,first_.xyz);vec4 second_=leaves(edge_+again_*.001,again_);
        vec3 end_=edge_+again_*second_.w;
        out_=refract(again_,second_.xyz,1.31);deep_+=second_.w;seen_=max(seen_,.7*brim(end_));
        if(dot(out_,out_)<.01)out_=again_;
      }
      vec3 way_=normalize(ofIce*out_),ground_=horizon(way_)*vec3(.24,.27,.33),beyond=mix(ground_,heaven(vec3(way_.x,abs(way_.y),way_.z)),smoothstep(-.10,.08,way_.y));
      // Light wanders about in so much ice, and comes out blue.
      vec3 around_=.5*(airTop+horizon(vec3(way_.x,.1,way_.z)));
      beyond=beyond*exp(-deep_*vec3(3.1,.75,.42))+around_*(seen_*vec3(.75,.92,1.)+(1.-exp(-deep_*3.4))*vec3(.26,.46,.58));
      vec3 look_=normalize(vFogWay),face_=normalize(ofIce*side_),back_=reflect(look_,face_);
      float slant=.03+.97*pow(1.-max(0.,dot(-look_,face_)),5.);
      totalEmissiveRadiance+=(1.-cloudy)*(1.-slant)*beyond+slant*heaven(vec3(back_.x,abs(back_.y),back_.z))*(1.-.7*rubbed);
    }`);
});
  // What it knows of itself would be lost if it were made one with other things.
  clearIce.userData.alone=true;
  return clearIce;
};

/** How dark it is where the player is, from 0 to 1. By day nobody sees a dull red glow. */
const night={value:0};

/** As many looks as there are steps from hot to cold. All stones of one step share one. */
const COOLS=16;
const hotLook=(step: number)=>clad("vesper-rock","hot-stone-"+step,map=>rework(stoneLook("vesper-rock",map,{size:.62,color:0x9d8178,roughness:.82,deep:2,loose:true}),"hot-stone",shader=>{
  Object.assign(shader.uniforms,{night,heat:{value:step/COOLS}});
  shader.fragmentShader=`uniform float heat,night;
    float grit(vec3 p){p=fract(p*vec3(.1031,.11369,.13787));p+=dot(p,p.yzx+19.19);return fract((p.x+p.y)*p.z);}
    float mist(vec3 p){vec3 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);
      return mix(mix(mix(grit(i),grit(i+vec3(1,0,0)),f.x),mix(grit(i+vec3(0,1,0)),grit(i+vec3(1,1,0)),f.x),f.y),mix(mix(grit(i+vec3(0,0,1)),grit(i+vec3(1,0,1)),f.x),mix(grit(i+vec3(0,1,1)),grit(i+1.),f.x),f.y),f.z);}
    `+shader.fragmentShader.replace("#include <emissivemap_fragment>",`#include <emissivemap_fragment>
      // A gray skin has come over it, and that is cracked. What is under it is still as hot as it was, and lower down it stays so for longer.
      vec3 lies_=stoneAt+17.;float web=abs(mist(lies_*9.+.7*mist(lies_*21.))-.5),fine=abs(mist(lies_*19.)-.5),open_=mix(.008,.028,heat);
      float crack=max(1.-smoothstep(open_*.4,open_,web),.6*(1.-smoothstep(open_*.3,open_*.8,fine))),round_=1.-smoothstep(0.,.16,web),under_=smoothstep(.06,-.10,stoneAt.y);
      vec3 ember=mix(vec3(.42,.02,.0),vec3(1.6,.36,.05),smoothstep(.25,1.,heat));
      diffuseColor.rgb*=1.-.55*crack;
      totalEmissiveRadiance+=ember*heat*(crack*mix(.5,1.5,night)+(.10*round_+.10*under_)*mix(.25,1.,night));`);
}));
const GRAY=new THREE.Color(.72,.66,.66);
/** A flat stone out of a river that is long gone, worn smooth, that glows as much as `heat` says. */
function hotStone(seed: number) {
  const shape=rock(.24,seed,{color:0xffffff,top:0xffffff,cut:.2,detail:phone ? 3 : 5}), at=shape.attributes.position!, shades=shape.attributes.color!, shade=new THREE.Color();
  // Flat, and a little heavier at one end. Whoever carries it has their hands at the ends.
  for (let i=0;i<at.count;i++) {
    const x=at.getX(i), y=at.getY(i);
    at.setXYZ(i,x*1.02,y*.44*(1+.35*x/.24),at.getZ(i)*.74);
    shade.setScalar(1).lerp(GRAY,.5+.5*noise(x*9+seed,at.getZ(i)*9));
    shades.setXYZ(i,shade.r,shade.g,shade.b);
  }
  shape.computeVertexNormals();
  const mesh=new THREE.Mesh(shape,hotLook(COOLS));
  return {mesh,/** From 1, hot, to 0. */ cool(heat: number) { mesh.material=hotLook(Math.round(COOLS*heat)); }};
}

/** `load` is what the server calls it, such as `ice-3`: which, and how many quarters are left. */
export function carriedThing(load: string) {
  const object=new THREE.Group(), body=new THREE.Group();
  object.add(body);
  const stone=load.startsWith("stone") ? hotStone(4) : null;
  if (stone) body.add(stone.mesh); else put(body,iceShape(2),frozen());
  // Water that runs off the ice, or sparks that the wind takes from the stone.
  const count=phone ? 7 : 14, at=new Float32Array(3*count), shape=new THREE.BufferGeometry(), fall=dots({size:stone ? .022 : .02,color:stone ? 0xff8a3c : 0xd8f0ff,opacity:stone ? .9 : .8});
  shape.setAttribute("position",new THREE.BufferAttribute(at,3));
  const drops=new THREE.Points(shape,fall);
  drops.frustumCulled=false;
  drops.raycast=()=>{};
  object.add(drops);
  let much=1;
  return {object,wide:WIDE,
    /** How much is left of it, from 0 to 1, and the time, in seconds. */
    say(left: number,time: number,dt=1/60) {
      much+=(left-much)*Math.min(1,dt*1.5);
      if (stone) stone.cool(rise(0,.9,much)); else body.scale.set(.5+.5*much,.42+.58*much,.5+.5*much);
      for (let i=0;i<count;i++) {
        const t=(time*(stone ? .5 : .9)*(.8+.4*speck(i,1))+speck(i,2))%1, round=Math.floor(time*(stone ? .5 : .9)*(.8+.4*speck(i,1))+speck(i,2)), x=(speck(i,round%97)-.5)*.38, z=(speck(i+9,round%89)-.5)*.24;
        // Half of them wait their turn.
        const on=speck(i+3,round%83)<(stone ? .5*much : .55);
        at.set(on ? [x+(stone ? .1*Math.sin(t*5+i) : 0),stone ? .08+.55*t : -.1-1.1*t*t,z] : [0,-9,0],3*i);
      }
      shape.attributes.position!.needsUpdate=true;
    },
  };
}
export type Carried=ReturnType<typeof carriedThing>;
/** How much is left, by the server's word for it. */
export const leftOf=(load: string)=>(Number(load.split("-")[1] ?? 4)-.2)/3.8;

// ---- Where they come from ----

const wood=()=>stony("vesper-rock",{size:.7,color:0xd8c0a4,roughness:.8,deep:.5});
/** A board or a pole from here to there, sawn or cut by somebody who was in no hurry. */
function pole(from: Spot,to: Spot,thick: number,flat=1) {
  const way=new THREE.Vector3(...to).sub(new THREE.Vector3(...from)), long=way.length(), shape=new THREE.CylinderGeometry(thick*.92,thick,long,phone ? 5 : 8,1).scale(1,1,flat), at=shape.attributes.position!;
  shape.setAttribute("color",new THREE.BufferAttribute(new Float32Array(3*at.count).fill(1).map((_,i)=>.8+.2*speck(Math.floor(i/3),long*9)),3));
  return shape.applyQuaternion(new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0,1,0),way.normalize())).translate(from[0]+.5*(to[0]-from[0]),from[1]+.5*(to[1]-from[1]),from[2]+.5*(to[2]-from[2]));
}
/** Straw between the layers, so that they do not freeze into one. It sticks out on every side. */
function packing(y: number,wide: number,deep: number,many: number,seed: number) {
  const all: THREE.BufferGeometry[]=[];
  for (let i=0;i<many;i++) {
    const turn=6.283*speck(i,seed), x=(speck(i,seed+1)-.5)*wide, z=(speck(i,seed+2)-.5)*deep, long=.14+.16*speck(i,seed+3), shape=new THREE.PlaneGeometry(long,.011).rotateX(-1.2).rotateZ(.5*(speck(i,seed+4)-.62)).rotateY(turn).translate(x+Math.cos(turn)*.05,y,z-Math.sin(turn)*.05), shade=new THREE.Color(0xf2c884).multiplyScalar(.55+.45*speck(i,seed+5));
    shape.setAttribute("color",new THREE.BufferAttribute(new Float32Array(Array.from({length:4},()=>shade.toArray()).flat()),3));
    all.push(shape);
  }
  return mergeGeometries(all);
}

/** Blocks that somebody has sawn, stacked on a sledge, and not come back for. The saw is still in the last one. */
export const iceStack: Model=()=>{
  const low=.2, blocks=([[-.46,.15,.05,.08],[.03,.15,-.04,-.05],[.52,.15,.05,.14],[-.2,.46,0,.02],[.3,.46,.02,-.12],[.06,.77,.02,.3]] as const).map(([x,y,z,turn],i)=>iceShape(i*3+1,[x,y+low,z],turn));
  const one=new THREE.Group();
  put(one,mergeGeometries(blocks),frozen()).castShadow=true;
  const bars: THREE.BufferGeometry[]=[];
  for (const side of [-.2,.2]) bars.push(pole([-.95,.03,side],[.8,.03,side],.03,.7),pole([.8,.03,side],[1.05,.13,side],.028,.7),pole([1.05,.13,side],[1.16,.36,side*.9],.024,.7));
  bars.push(pole([1.15,.34,-.22],[1.15,.34,.22],.024));
  for (let i=0;i<5;i++) { const x=-.8+.38*i; bars.push(pole([x,.03,-.2],[x,.165,-.2],.02),pole([x,.03,.2],[x,.165,.2],.02),pole([x,.18,-.3-.03*speck(i,2)],[x+.03,.18,.3+.03*speck(i,3)],.032,.55)); }
  // The handle of the saw.
  bars.push(pole([.06,1.62,-.13],[.06,1.62,.17],.02));
  put(one,mergeGeometries(bars.map(shape=>shape.index ? shape.toNonIndexed() : shape)),wood()).castShadow=true;
  put(one,mergeGeometries([packing(low+.01,1.5,.5,phone ? 26 : 60,3),packing(low+.31,1.1,.42,phone ? 20 : 44,9),packing(low+.62,.6,.4,phone ? 12 : 26,17),packing(.03,2.2,1.3,phone ? 16 : 40,23)]),painted({side:THREE.DoubleSide,roughness:.9}));
  // Its blade, with teeth as long as a thumb.
  const teeth=phone ? 7 : 13, blade=new THREE.Shape([new THREE.Vector2(-.05,0),...Array.from({length:teeth*2+1},(_,i)=>new THREE.Vector2(i%2 ? .075 : .045,.78*i/(teeth*2))),new THREE.Vector2(.02,.86),new THREE.Vector2(-.03,.86)]);
  put(one,new THREE.ExtrudeGeometry(blade,{depth:.004,bevelEnabled:false}).rotateY(-1.57).translate(.06,.77,.02),matte(0x9aa4b4,{metalness:.7,roughness:.38})).castShadow=true;
  return one;
};
/** Flat stones, laid out in the sun side by side on a slab, like loaves. */
export const sunStones: Model=()=>{
  const one=new THREE.Group(), slab=(wide: number,seed: number,color: number)=>{ const mesh=put(one,rock(1,seed,{color:0xffffff,top:0xffffff,cut:.92,detail:phone ? 2 : 4}),stony("vesper-rock",{size:1.4,color})); mesh.scale.set(wide,.15,wide*.62); mesh.castShadow=true; return mesh; };
  slab(1.12,31,0xf6cdae).position.y=.34;
  // It lies on two others, so that the wind can get under it.
  for (const side of [-1,1]) { const foot=slab(.34,40+side,0xc98f74); foot.scale.set(.3,.26,.5); foot.position.set(.62*side,.08,0); }
  for (const [i,[x,z,turn,up]] of ([[-.62,.1,.3,0],[-.18,-.17,-.3,0],[.2,.2,.5,0],[.66,-.05,.1,0],[-.02,.02,1.1,.17]] as const).entries()) {
    const {mesh}=hotStone(i*5+2);
    mesh.position.set(x,.55+up,z);
    mesh.rotation.y=turn;
    mesh.castShadow=true;
    one.add(mesh);
  }
  return one;
};

// ---- Those that lie on the ground ----

/** Smoke off the ice where it is hot, and a shaking of the air over a stone where it is cold. */
function wisp(color: number) {
  const mesh=new THREE.Mesh(new THREE.CylinderGeometry(.5,.24,1.5,phone ? 8 : 14,phone ? 4 : 8,true).translate(0,.85,0),new THREE.ShaderMaterial({
    transparent:true,depthWrite:false,side:THREE.DoubleSide,uniforms:{time:{value:0},much:{value:0},tint:{value:new THREE.Color(color)}},
    vertexShader:"uniform float time;varying vec2 at;varying float edge;void main(){at=uv;vec3 p=position;p.x-=.5*uv.y*uv.y;p.xz*=1.+.12*sin(uv.y*9.-time*2.+position.x*6.);vec4 seen=modelViewMatrix*vec4(p,1.);edge=abs(dot(normalize(normalMatrix*normal),normalize(-seen.xyz)));gl_Position=projectionMatrix*seen;}",
    fragmentShader:`uniform float time,much;uniform vec3 tint;varying vec2 at;varying float edge;
      void main(){
        float curl=.5+.5*sin(at.x*25.+3.*sin(at.y*7.-time*1.7))*sin(at.y*11.-time*2.6+at.x*12.);
        gl_FragColor=vec4(tint,much*edge*edge*(.1+.3*curl)*smoothstep(0.,.18,at.y)*(1.-smoothstep(.35,1.,at.y)));
        #include <tonemapping_fragment>
        #include <colorspace_fragment>
      }`,
  }));
  mesh.raycast=()=>{};
  return mesh;
}

export function carriedHere({group,height,sound,realm}: Stage) {
  const known=new Map<string, { one: Carried; smoke: ReturnType<typeof wisp>; seen: number; ice: boolean }>();
  let round=0, next=0;
  // The air over the stones shakes, wherever the light is, and cold smoke comes off the ice.
  const stacks=realm.things.filter(one=>one.kind==="ice-stack" || one.kind==="sun-stones").flatMap(({kind,at})=>at.map(([x,z])=>{
    const smoke=wisp(kind==="ice-stack" ? 0xcfe6ff : 0xffb070);
    smoke.position.set(x,height(x,z)+(kind==="ice-stack" ? .7 : .55),z);
    smoke.scale.set(1.7,kind==="ice-stack" ? .5 : 1,1.1);
    group.add(smoke);
    return {smoke,x,z,much:kind==="ice-stack" ? .3 : .5};
  }));
  /** `air(x)` is above 0 where it is hot, and below where it is cold, up to 1 each way. */
  return (now: Now,passers: readonly Passer[],air: (x: number) => number,dark: (x: number) => number)=>{
    round++;
    night.value=dark(now.focus.x);
    for (const {smoke,x,z,much} of stacks) {
      smoke.visible=Math.hypot(x-now.focus.x,z-now.focus.z)<40;
      smoke.material.uniforms.time!.value=now.time;
      smoke.material.uniforms.much!.value=much;
    }
    for (const {kind,which,x,z,value} of now.there.marks) {
      if (kind!=="ice-block" && kind!=="hot-stone") continue;
      const key=kind+which, ice=kind==="ice-block";
      let it=known.get(key);
      if (!it) {
        const one=carriedThing(ice ? "ice-4" : "stone-4");
        one.object.traverse(node=>{ node.castShadow=(node as THREE.Mesh).isMesh; });
        known.set(key,it={one,smoke:wisp(ice ? 0xffffff : 0xffb070),seen:0,ice});
        one.object.add(it.smoke);
        group.add(one.object);
        // Everybody hears it touch the ground.
        const away=Math.hypot(x-now.focus.x,z-now.focus.z);
        if (away<14 && round>30) { sound.tone(ice ? 210 : 120,.12,.09*(1-away/16),"triangle",ice ? 150 : 70); sound.rustle(.14,.05*(1-away/16),ice ? 3800 : 900); }
      }
      it.seen=round;
      const {object}=it.one, warm=air(x);
      object.position.set(x,height(x,z)+(ice ? .06+.09*value : .1),z);
      object.rotation.y=which*1.7;
      it.one.say(value,now.time,now.dt);
      it.smoke.material.uniforms.time!.value=now.time;
      it.smoke.material.uniforms.much!.value=Math.min(1,.25+.75*value)*(ice ? Math.max(0,warm) : Math.max(0,-warm));
    }
    for (const [key,{one,seen}] of known) if (seen!==round) { group.remove(one.object); known.delete(key); }
    // A drop, now and then, for whoever stands near.
    if ((next-=now.dt)<0) {
      next=.5+.9*speck(round,3);
      const drips=[...known.values()].some(({one,ice})=>ice && Math.hypot(one.object.position.x-now.focus.x,one.object.position.z-now.focus.z)<5) || passers.some(one=>one.load?.startsWith("ice") && Math.hypot(one.x-now.focus.x,one.z-now.focus.z)<5);
      if (drips) sound.tone(1500+700*speck(round,4),.05,.035,"sine",900);
    }
  };
}
