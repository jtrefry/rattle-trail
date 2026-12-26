// Copyright 2026 James Trefry
// SPDX-License-Identifier: MIT

// The Blue Stair: a crack in old ice that somebody has cut steps into. One goes
// down through a thousand winters, with the light coming through the walls, to
// a room at the bottom where the oldest ice is. What fell on the snow in some
// year is still in the wall at the height of that year. In winter it is quiet.
// In summer it drips, and a river falls into it.
//
// The walls are not see-through. Their shader follows each look a few steps
// into the ice, and finds there what is always the same place in the world.
import * as THREE from "three";
import { mergeVertices } from "three/addons/utils/BufferGeometryUtils.js";
import { faceWest, noise, rise, speck } from "../painter.ts";
import type { Model, Now, Stage } from "../painter.ts";
import { limb, lump, matte, painted, put, weld } from "../props.ts";
import { playing } from "../scene.ts";
import { writing } from "../writing.ts";
import { DOWN, FIRST, FOOT, HALF, middle, MOUTH, OLDEST, POOL, ROOM, STEPS } from "./crack.ts";
import { frog } from "./life.ts";
import { lamplit, phone, season, X } from "./seasons.ts";
import { CLOUD } from "./oldair.ts";
import { steam } from "./steam.ts";

/** Its edge, from the mouth down the west side, round the room, and up the east side: where it is, and which way is in. */
function outline() {
  const edge: { x: number; z: number; inx: number; inz: number }[]=[], away=(x: number,z: number)=>Math.hypot(x-ROOM.x,z-ROOM.z)-ROOM.wide;
  const side=(hand: number)=>{ const run=[]; for (let z=MOUTH;z>FOOT-2;z-=.55) { const x=middle(z)+hand*HALF; if (away(x,z)<.1) break; run.push({x,z,inx:-hand,inz:0}); } return run; };
  const west=side(-1), east=side(1), turn=(at: { x: number; z: number })=>Math.atan2(at.x-ROOM.x,at.z-ROOM.z);
  const from=turn(west[west.length-1]!), to=turn(east[east.length-1]!)-2*Math.PI, count=Math.round((from-to)*ROOM.wide/.55);
  edge.push(...west);
  for (let i=1;i<count;i++) { const angle=from+(to-from)*i/count, s=Math.sin(angle), c=Math.cos(angle), out=ROOM.wide+.35*noise((ROOM.x+ROOM.wide*s)/3,(ROOM.z+ROOM.wide*c)/3); edge.push({x:ROOM.x+out*s,z:ROOM.z+out*c,inx:-s,inz:-c}); }
  edge.push(...east.reverse());
  return edge;
}

// ---- Ice that one can see into ----

/** How much fire there is in the oldest ice, and what the summer does to the falls: 0 is frozen. */
const kindled={value:0}, runs={value:0}, LAYER=DOWN/12;
const DEEP=`
  uniform float snow, kindled, time, wet; uniform vec3 heart; varying vec3 world, flatOut;
${CLOUD}
  /** Air that was shut in: in strings, because it tried to get out. */
  float bubble(vec3 p,float size){ p*=size; p.y*=.42; vec3 i=floor(p); float h=hash(i+3.); vec3 at=vec3(.3+.4*hash(i),.5,.3+.4*hash(i+7.)); float r=.04+.3*h*h*h*h; return step(.80,h+.22*(cloud(p*.13+2.)-.5))*(1.-smoothstep(r*.72,r,length(fract(p)-at))); }
  vec3 inside(vec3 from,vec3 look,vec3 out_){
    vec3 ray=refract(look,out_,.76); float slant=max(.32,-dot(ray,out_)); vec3 found=vec3(0.); float left=1.;
    for (int i=0;i<${phone ? 2 : 4};i++) {
      float deep=${phone ? ".16+.75*float(i)" : ".09+.2*float(i)+.17*float(i*i)"}; vec3 p=from+ray*deep/slant;
      float haze=cloud(p*vec3(.8,1.9,.8)), bent=1.4*cloud(p*.33+5.);
      // Where it has cracked and healed: a few flat sheets, seen from the side as lines.
      vec2 sheet=abs(fract(vec2(dot(p,vec3(.80,.18,.57))+bent,dot(p,vec3(-.46,.31,.83))+bent*.7)/vec2(2.9,3.7))-.5)*vec2(2.9,3.7);
      float split=(1.-smoothstep(0.,.018+.02*float(i),sheet.x))*smoothstep(.42,.62,cloud(p*.7+11.))+(1.-smoothstep(0.,.016+.02*float(i),sheet.y))*smoothstep(.45,.66,cloud(p*.6+23.));
      split+=.3*(1.-smoothstep(0.,.02+.02*float(i),abs(cloud(p*vec3(.62,.38,.62)+4.)-.5)));
      // Each autumn left its dust.
      float year=fract(-p.y/${LAYER.toFixed(4)}+.12*(haze-.5)), dust=1.-smoothstep(.0,.05,year)+.5*smoothstep(.93,1.,year);
      found+=left*(vec3(.75,.93,1.)*(.8*bubble(p,${phone ? "5." : "3.2+2.6*float(i)"})+.62*split*(.4+haze)+.16*smoothstep(.45,.9,haze))-vec3(.20,.15,.09)*dust);
      left*=.62;
    }
    return found;
  }\n`;
/** A material for old ice. `floor` is for the ice in the floor of the room, with the oldest tracks in it. */
function oldIce(floor: boolean,clear=false) {
  const look=new THREE.MeshStandardMaterial({color:0x2c4a5e,roughness:.17,side:floor || clear ? THREE.FrontSide : THREE.DoubleSide,transparent:clear,depthWrite:!clear}), wet={value:0};
  look.userData.wet=wet;
  look.onBeforeCompile=shader=>{
    Object.assign(shader.uniforms,{kindled,wet,time:season.time,snow:season.snow,heart:{value:new THREE.Vector3(OLDEST.x-X,-DOWN+.55,OLDEST.z)}});
    // From the middle of Thaw, because so far from the middle of everything a small number has no room for its last digits.
    shader.vertexShader="varying vec3 world, flatOut;\n"+shader.vertexShader.replace("#include <begin_vertex>","#include <begin_vertex>\nworld=position; flatOut=normal;");
    shader.fragmentShader=DEEP+shader.fragmentShader.replace("#include <color_fragment>",`#include <color_fragment>
      ${floor ? `// Snow has blown in over the first step, and it is as bright or as dark as the snow in front of it.
      float drift=snow*smoothstep(${(FIRST-1.15).toFixed(2)},${(FIRST-.35).toFixed(2)},world.z+.7*(cloud(world*2.3)-.5)+.25*(cloud(world*9.)-.5));
      diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.88,.92,.965),drift);` : ""}`).replace("#include <emissivemap_fragment>",`#include <emissivemap_fragment>
      vec3 out_=normalize(flatOut), look=normalize(world-(cameraPosition-vec3(${X}.,0.,0.))); if (dot(look,out_)>0.) out_=-out_;
      vec3 rough_=vec3(cloud(world*3.1),cloud(world*3.1+9.),cloud(world*3.1+17.))-.5; out_=normalize(out_+${floor ? ".1" : ".34"}*rough_);
      float age=clamp(-world.y/${DOWN.toFixed(1)},0.,1.), year=floor(-world.y/${LAYER.toFixed(4)});
      // Daylight gets a long way into ice, and only the blue comes back.
      vec3 blue=mix(vec3(.50,.83,.95),mix(vec3(.10,.46,.80),vec3(.012,.13,.42),smoothstep(.35,1.,age)),smoothstep(-.12,.5,age));
      blue*=.86+.22*hash(vec3(year,1.,2.)); blue*=.72+.75*pow(1.-abs(dot(look,out_)),1.5);
      vec3 deep=blue+(.55+.35*(1.-age))*inside(world,look,out_);
      ${floor ? `
      // Under the floor, as far down as an arm is long: two straight tracks, side by side, and one wheel has a nick in it.
      if (out_.y>.6 && world.y<-7.5) {
        vec3 ray=refract(look,vec3(0.,1.,0.),.76), p=world+ray*(.42/max(.2,-ray.y)); float side=p.z-(${(ROOM.z).toFixed(2)}), wheel=abs(abs(side)-.35);
        float nick=side>0. ? (1.-smoothstep(.05,.09,abs(fract(p.x/1.9)-.5)*1.9))*(1.-smoothstep(.13,.17,abs(side-.45))) : 0.;
        float cut=max(1.-smoothstep(.06,.085,wheel),nick)*(.8+.2*cloud(p*vec3(9.,1.,9.)));
        deep=mix(deep,vec3(.004,.03,.10),.9*cut); deep+=vec3(.35,.62,.8)*(1.-smoothstep(.095,.12,wheel))*(1.-cut)*.45;
      }
      // Where people walk it is white with small scratches.
      float worn=smoothstep(.6,.9,out_.y)*(1.-smoothstep(.55,1.,age)*.86)*(.45+.4*cloud(world*vec3(1.3,1.,1.3))+.3*cloud(world*vec3(11.,2.,7.)));
      deep=mix(deep,vec3(.74,.90,.97)*(1.-.45*age),clamp(worn,0.,.9));` : ""}
      // Firelight does not make blue ice pink. It takes the blue out of it.
      float near=length(world-heart), glow=(.5+.5*kindled)*exp(-near*near/mix(2.2,7.5,kindled));
      deep=mix(deep,(.12+dot(deep,vec3(.35,.45,.2)))*vec3(1.75,.80,.24),.88*glow);
      float shade=mix(1.,.5,age*age);
      totalEmissiveRadiance+=max(vec3(0.),deep)*shade*.86${floor ? "*(1.-drift)" : ""};
      ${clear ? `// One sees right through the middle of it, but not through its cracks, nor along its edge.
      float rim_=pow(1.-abs(dot(look,out_)),2.2); diffuseColor.a=clamp(.24+.72*rim_+1.1*dot(inside(world,look,out_),vec3(.3)),0.,.94);` : ""}`)
      .replace("#include <roughnessmap_fragment>",`float roughnessFactor=mix(roughness,.05,wet*(.5+.5*cloud(world*vec3(2.,.5,2.))));${floor ? " roughnessFactor=mix(roughnessFactor,.82,drift);" : ""}`);
  };
  look.customProgramCacheKey=()=>"ice"+floor+clear;
  return look;
}

// ---- What is in the wall ----

const clear=(opacity: number)=>matte(0xbfe6f7,{roughness:.3,transparent:true,opacity,depthWrite:false,emissive:0x2f7fb0,emissiveIntensity:.25});
/** Things that lay on the snow, the newest first. Somebody is still looking for the glasses. */
function kept(): { object: THREE.Object3D; wide: number }[] {
  const petal=new THREE.Group(), glasses=new THREE.Group(), boot=new THREE.Group(), paper=new THREE.Group(), rattle=new THREE.Group(), word=frog();
  for (let i=0;i<6;i++) put(petal,lump(.15,i+2,.05,2).scale(.62,1.25,.12),matte(0xe8508c),.17*Math.sin(i*1.047),.17*Math.cos(i*1.047),0).rotation.z=-i*1.047;
  put(petal,new THREE.SphereGeometry(.07,12,8),matte(0xf6c945),0,0,.04);
  // As wide as the head of a Hauler.
  for (const x of [-.24,.24]) { put(glasses,new THREE.TorusGeometry(.19,.03,8,26),matte(0xb8782e),x,0,0); put(glasses,new THREE.CircleGeometry(.18,24),matte(0xe6f6ff,{roughness:.02,transparent:true,opacity:.45}),x,0,.004); put(glasses,limb([[x*1.75,.04,0],[x*1.95,.06,-.1],[x*1.98,.02,-.24]],.022,.018,6,4),matte(0xb8782e)); }
  put(glasses,limb([[-.07,.03,0],[0,.075,.02],[.07,.03,0]],.024,.024,6,4),matte(0xb8782e));
  put(boot,limb([[0,.2,0],[0,.02,0],[.02,-.12,.02],[.17,-.16,.04]],.1,.075,10,8),matte(0xb0623a)); put(boot,new THREE.BoxGeometry(.32,.035,.17),matte(0x5a3a26),.08,-.235,.03); put(boot,new THREE.TorusGeometry(.1,.025,6,16).rotateX(Math.PI/2),matte(0xe9dcc0),0,.21,0);
  put(paper,new THREE.ConeGeometry(.2,.5,3,1).scale(1,1,.16),matte(0xf6f0df),0,0,0).rotation.z=-1.2;
  for (let i=0;i<8;i++) put(rattle,new THREE.SphereGeometry(.13-.011*i,14,9).scale(1,.52,.72),matte(i%2 ? 0xa07a48 : 0xdcc08a,{roughness:.5}),.1*i-.35,.04*Math.sin(i*.7),0).rotation.z=Math.PI/2;
  word.freeze(1); word.speak(.8); word.glow(.5); word.group.scale.setScalar(1.25); word.group.position.y=-.22;
  const held=new THREE.Group().add(word.group);
  // Daylight comes to them through the wall.
  const seen=(one: THREE.Object3D,wide: number)=>({object:lamplit(one,.5),wide});
  return [{object:held,wide:.42},seen(petal,.44),seen(paper,.4),seen(boot,.42),seen(glasses,.62),seen(rattle,.6)];
}

// ---- The oldest ice, and the log ----

/** A block as tall as a hiker, and in the middle of it a fire that somebody has just gone away from. */
export const oldestIce: Model=()=>{
  const one=new THREE.Group(), fire=new THREE.Group(), wood=matte(0x4a3222), size=1.25;
  for (let i=0;i<5;i++) put(fire,limb([[.3*Math.sin(i*1.26),.02,.3*Math.cos(i*1.26)],[.03*Math.sin(i),.2,.03*Math.cos(i)]],.035,.028,6,3),i%2 ? wood : matte(0x2a1c16));
  for (let i=0;i<8;i++) put(fire,lump(.075,i+11,.25,1),matte(0x59616b),.36*Math.sin(i*.785),.03,.36*Math.cos(i*.785));
  // A long fork, and a slice of toast that is done on one side.
  put(fire,limb([[.52,.02,.26],[.3,.3,.2],[.12,.5,.16]],.014,.011,5,6),wood);
  for (const x of [-.03,.03]) put(fire,limb([[.12,.5,.16],[.09+x,.56,.15],[.05+x,.62,.14]],.009,.007,5,4),wood);
  const toast=put(fire,new THREE.BoxGeometry(.24,.22,.05),matte(0xc98a3e),.05,.68,.14), crust=put(fire,new THREE.BoxGeometry(.27,.25,.035),matte(0x6e3d16),.05,.68,.14);
  toast.rotation.z=crust.rotation.z=.5;
  for (const x of [-.07,.07]) { const top=put(fire,new THREE.CylinderGeometry(.075,.075,.05,12).rotateX(Math.PI/2),matte(0xc98a3e),.05+x*.88-.055,.68+x*.48+.1,.14); top.scale.setScalar(.98); }
  put(fire,limb([[-.62,.08,.1],[-.5,.1,-.2],[-.42,.08,-.45]],.1,.09,8,4),matte(0x5e4430));
  // Its own light has not left it yet.
  const all=lamplit(fire,.42);
  all.scale.setScalar(size);
  all.position.y=.12;
  one.add(all);
  return faceWest(one);
};

/** The ice round it, from the middle of Thaw. It broke off something larger, so it has sides. */
function block() {
  const shape=new THREE.IcosahedronGeometry(1,phone ? 7 : 14), at=shape.attributes.position!, way=new THREE.Vector3();
  const sides=Array.from({length:15},(_,i)=>{ const up=1-2*(i+.5)/15, turn=i*2.4+.5*speck(i,2), out=Math.sqrt(1-up*up); return {way:new THREE.Vector3(out*Math.sin(turn),up,out*Math.cos(turn)),far:.86+.2*speck(i,5)}; });
  for (let i=0;i<at.count;i++) {
    way.fromBufferAttribute(at,i).normalize();
    let far=1.25;
    for (const side of sides) { const facing=way.dot(side.way); if (facing>.05) far=Math.min(far,side.far/facing); }
    far+=.03*noise(way.x*3+way.y*2,way.z*3);
    at.setXYZ(i,OLDEST.x-X+1.18*way.x*far,Math.max(-.2,.8+1.08*way.y*far)-DOWN,OLDEST.z+way.z*far);
  }
  const one=mergeVertices(shape.deleteAttribute("normal").deleteAttribute("uv"));
  one.computeVertexNormals();
  return one;
}

/** Two words in the wall. After them are two small holes, side by side, where somebody signed. */
const entry=(line: string,seed: number,wide: number)=>writing([line+"   "],{wide,high:.42,ink:"#f4fbff",seed,crooked:1.9,lit:.75,also(pen,scale) {
  pen.fillStyle="#f4fbff";
  for (const x of [-.05,.05]) { pen.beginPath(); pen.ellipse((wide-.13+x)*scale,.21*scale,.018*scale,.034*scale,.2,0,7); pen.fill(); }
}});
// ---- All of it ----

export function blueStair({group: world,height,sound,solid}: Stage) {
  const group=new THREE.Group(), edge=outline(), wall=oldIce(false), ground=oldIce(true);
  world.add(group);
  // Walls. Each row of them is one height: up the inside, over the top, and down to the snow outside.
  const UP=phone ? 9 : 16, OVER=5, rows=UP+OVER, spots: number[]=[], faces: number[]=[];
  edge.forEach(({x,z,inx,inz},i)=>{
    const low=height(x+inx*.4,z+inz*.4)-.3, high=height(x-inx*.3,z-inz*.3);
    for (let row=0;row<=rows;row++) {
      if (row<=UP) {
        const t=row/UP, y=low+(high-low)*t, bulge=.42*noise((x+z)*.42,y*.5+7)+.16*noise(x*1.6+z*1.4,y*1.7);
        // It leans back, and it has melted in under each lip.
        const out=.1+.42*t*t+bulge*rise(0,.2,t)*(1-.6*rise(.8,1,t));
        spots.push(x-X-inx*Math.max(-.12,out),y,z-inz*Math.max(-.12,out));
      } else {
        const out=[1.15,1.7,2.4,3.2,4.1][row-UP-1]!, px=x-inx*out, pz=z-inz*out;
        spots.push(px-X,height(px,pz)+(row===rows ? -.5 : pz>MOUTH-2.5 ? -.06 : out<1.8 ? .05 : -.02),pz);
      }
      if (i && row) { const b=i*(rows+1)+row, a=b-1, d=b-rows-1, c=d-1; faces.push(c,a,d, a,b,d); }
    }
  });
  const shape=new THREE.BufferGeometry();
  shape.setAttribute("position",new THREE.Float32BufferAttribute(spots,3));
  shape.setIndex(faces);
  shape.computeVertexNormals();
  const walls=put(group,shape,wall,X);
  walls.castShadow=!phone;
  // The camera stays between them. They lean back, and the ground over them does not, so for the camera they are straight.
  const straight=new THREE.BufferGeometry(), hung: number[]=[], cloth: number[]=[];
  edge.forEach(({x,z,inx,inz},i)=>{
    hung.push(x-X+.05*inx,height(x+inx*.4,z+inz*.4)-.3,z+.05*inz, x-X+.05*inx,height(x-inx*.3,z-inz*.3)+.45,z+.05*inz);
    if (i) cloth.push(2*i-2,2*i,2*i-1, 2*i-1,2*i,2*i+1);
  });
  straight.setAttribute("position",new THREE.Float32BufferAttribute(hung,3));
  straight.setIndex(cloth);
  const stop=put(group,straight,new THREE.MeshBasicMaterial(),X);
  stop.visible=false;
  solid.push(walls,stop);
  // The steps, from the grass down, and the floor of the room.
  const across=phone ? 8 : 12, floor: number[]=[], tiles: number[]=[], lines: number[]=[];
  for (let z=MOUTH+.2;z>FIRST;z-=.5) lines.push(z);
  for (let z=FIRST;z>FOOT-.01;z-=(FIRST-FOOT)/STEPS/(phone ? 4 : 8)) lines.push(z);
  // The ice comes out from under the snow somewhere else at each place, and later at both sides.
  const comes=(x: number)=>FIRST+.12+.3*noise(x*1.1,3)+.12*noise(x*3.7,5)-.5*rise(1.4,3,Math.abs(x-middle(MOUTH)));
  for (let z=FOOT-.7;z>ROOM.z-ROOM.wide-1;z-=.7) lines.push(z);
  lines.forEach((z,i)=>{
    const round=ROOM.wide**2-(z-ROOM.z)**2, wide=Math.max(z<FOOT-2 ? 0 : HALF,round>0 ? Math.sqrt(round) : 0)+.7, mid=round>HALF*HALF ? ROOM.x : middle(Math.min(MOUTH,z));
    for (let k=0;k<=across;k++) {
      const x=mid+wide*(2*k/across-1), px=THREE.MathUtils.clamp(x,mid-wide+.9,mid+wide-.9);
      floor.push(x-X,height(px,z)-.14*rise(-.12,.12,z-comes(x)),z);
      if (i && k) { const b=i*(across+1)+k, a=b-1, d=b-across-1, c=d-1; tiles.push(c,d,a, a,d,b); }
    }
  });
  const steps=new THREE.BufferGeometry();
  steps.setAttribute("position",new THREE.Float32BufferAttribute(floor,3));
  steps.setIndex(tiles);
  steps.computeVertexNormals();
  put(group,steps,ground,X).castShadow=false;

  // Two words for each winter, cut where a snake holds its head.
  const inward=(x: number,z: number,hand: number)=>{
    // Where the wall is here, a little in front of it.
    const hit=new THREE.Raycaster(new THREE.Vector3(x,0,z),new THREE.Vector3(hand,0,0),0,6);
    return (y: number)=>{ hit.ray.origin.y=y; return hit.intersectObject(walls)[0] ?? null; };
  };
  walls.updateMatrixWorld();
  const facing=(object: THREE.Object3D,z: number,y: number,hand: number,off: number)=>{
    const found=inward(middle(z),z,hand)(y);
    if (!found) return false;
    const normal=found.face!.normal.clone();
    if (normal.x*hand>0) normal.negate();
    object.position.copy(found.point).addScaledVector(normal,off);
    object.lookAt(object.position.clone().add(normal));
    group.add(object);
    return true;
  };
  for (let i=0;i<9;i++) {
    const z=MOUTH-3.4-i*1.42, word=entry(i===6 ? "ALL IN  (LATE)" : "ALL IN",i+5,i===6 ? 1.9 : 1.3);
    (word.material as THREE.MeshStandardMaterial).polygonOffsetFactor=-4;
    facing(word,z,height(middle(z),z)+1.22+.16*(speck(i,3)-.5),-1,.07);
  }
  // The last of them is long, and the wall bends there. So every part of it is laid on the wall by itself.
  const end={z:-42.45,wide:2.6,high:.48}, last=entry("ALL IN, BUT ONE",77,end.wide), bent=new THREE.PlaneGeometry(end.wide,end.high,26,3), at=bent.attributes.position!;
  for (let i=0;i<at.count;i++) {
    const z=end.z-end.wide/2-at.getX(i), y=height(middle(end.z),end.z)+1.05+at.getY(i), found=inward(middle(z),z,-1)(y);
    at.setXYZ(i,(found ? found.point.x : middle(z)-HALF)-X+.06,y,z);
  }
  bent.computeVertexNormals();
  last.geometry=bent;
  last.position.x=X;
  group.add(last);
  // On the other side, what fell on the snow in some of them, each behind a window that is a little proud of the wall.
  kept().forEach(({object,wide},i)=>{
    const z=MOUTH-5.2-i*2.5, pane=new THREE.Group(), glass=put(pane,new THREE.SphereGeometry(1,22,14).scale(wide*1.12,wide*1.02,.26),clear(.3),0,0,-.02);
    glass.castShadow=false;
    glass.renderOrder=5;
    object.rotation.z+=.3*(speck(i,2)-.5);
    pane.add(object);
    facing(pane,z,height(middle(z),z)+1.32+.2*(speck(i,5)-.5),1,.02);
  });

  // Somebody has thought of those who do not know which way it goes.
  const sign=new THREE.Group(), spot={x:middle(MOUTH)+HALF+.55,z:MOUTH+.9};
  put(sign,limb([[0,-.4,0],[.03,.8,0],[0,1.75,.01]],.06,.045,7,4),matte(0x6b4e38));
  [["LONG AGO  \u2193",1.42],["NOW  \u2191",1.05]].forEach(([line,y],i)=>{ const board=writing([line as string],{wide:1.25-.3*i,high:.32,paper:"#d8bd90",seed:60+i,lit:.15}); board.position.set(.02,y as number,.07); board.rotation.z=.05-.09*i; sign.add(board); });
  sign.position.set(spot.x,height(spot.x,spot.z),spot.z);
  group.add(sign);

  // Water comes over the edge in summer, and stands there all winter as a curtain.
  const lip={x:ROOM.x-ROOM.wide-.2,z:POOL.z}, curtain=waterfall(lip.x-X,height(lip.x-.5,lip.z)+.12,lip.z,-DOWN-.25);
  group.add(...curtain.parts);
  const water=matte(0x1f8fc0,{roughness:.06,transparent:true,opacity:.8,emissive:0x2a86b8,emissiveIntensity:.35}), pool=put(group,new THREE.CircleGeometry(2.45,30).rotateX(-Math.PI/2),water,POOL.x,-DOWN-.09,POOL.z);
  pool.castShadow=false;
  const spray=points(phone ? 60 : 150), drips=points(phone ? 24 : 60);
  group.add(spray.cloud,drips.cloud);
  // Small ice in the light that falls in.
  const beams=Array.from({length:3},(_,i)=>{
    const beam=new THREE.Mesh(new THREE.CylinderGeometry(.7+.3*i,1.6+.4*i,DOWN+3,24,1,true),shaft());
    group.add(beam);
    beam.position.set(ROOM.x+2.2*(i-1),-DOWN/2+1,ROOM.z+1.7*Math.sin(i*2.2));
    beam.rotation.set(.12,0,-.26);
    beam.renderOrder=7;
    return beam;
  });

  // The fire in the oldest ice, and what comes out when somebody warms it.
  const shell=put(group,block(),oldIce(false,true),X);
  shell.castShadow=false;
  shell.renderOrder=5;
  const flames=fire(group);
  const smokes=phone ? 30 : 60, smoke=steam(group,smokes,0xe6dacb);
  const fizz=new THREE.InstancedMesh(new THREE.SphereGeometry(1,7,5),new THREE.MeshBasicMaterial({color:0xffe9cc,transparent:true,opacity:.85}),phone ? 24 : 48), bubble=new THREE.Matrix4();
  fizz.frustumCulled=false;
  group.add(fizz);

  let next=0, crackles=0;
  return (now: Now)=>{
    const {focus,time}=now, away=Math.hypot(focus.x-ROOM.x,focus.z-(ROOM.z+8)), near=1-rise(6,34,away);
    group.visible=away<130;
    if (!group.visible) return;
    const warm=1-season.ice.value, melts=runs.value=season.snow.value<.7 ? (1-rise(.3,.7,season.snow.value))*rise(0,.06,warm) : 0;
    wall.userData.wet.value=ground.userData.wet.value=melts;
    curtain.follow(time,melts);
    water.color.setHex(melts>.05 ? 0x1f8fc0 : 0xb5e2f4);
    pool.position.y=-DOWN-.09+.012*Math.sin(time*2.3)*melts;
    spray.cloud.visible=drips.cloud.visible=melts>.05;
    if (melts>.05) {
      spray.each((i,set)=>{ const t=(speck(i,1)+time*(.9+.5*speck(i,2)))%1, turn=i*2.4, out=.2+1.5*t*speck(i,3); set(lip.x+1.1+out*Math.sin(turn),-DOWN+.05+(1.1+1.1*speck(i,4))*4*t*(1-t)*.55,lip.z+out*Math.cos(turn)); });
      // Everything drips.
      drips.each((i,set)=>{ const spot=edge[Math.floor(speck(i,8)*edge.length)]!, top=.6+speck(i,6), t=(speck(i,1)+time*(.35+.2*speck(i,2)))%1; set(spot.x+spot.inx*(.05+.5*speck(i,9)),top-(top+DOWN)*t*t,spot.z+spot.inz*(.05+.5*speck(i,9))); });
    }
    beams.forEach((beam,i)=>{ beam.material.uniforms.much!.value=(.17+.05*Math.sin(time*.3+i*2))*(1-rise(12,30,away)); });

    const scene=playing(now,"campfire"), lit=scene ? scene.through("fizz",3)*scene.ending(5) : 0, breath=scene ? scene.since("breath") : -1;
    kindled.value=lit*(.8+.13*Math.sin(time*9)+.07*Math.sin(time*23));
    // The fire has not moved for ten thousand years. For a moment it does.
    flames.burn(lit,Math.atan2(now.camera.position.x-OLDEST.x,now.camera.position.z-OLDEST.z));
    fizz.visible=lit>0;
    if (lit>0) {
      for (let i=0;i<fizz.count;i++) { const t=(speck(i,4)+time*(.35+.3*speck(i,5)))%1, turn=i*2.4+.4*Math.sin(time+i), out=.95*Math.sqrt(speck(i,6))*(1-.35*t), size=(.012+.022*speck(i,1))*lit; fizz.setMatrixAt(i,bubble.makeScale(size,size,size).setPosition(OLDEST.x+out*Math.sin(turn),-DOWN+.2+1.75*t,OLDEST.z+out*Math.cos(turn))); }
      fizz.instanceMatrix.needsUpdate=true;
      const tick=Math.floor(time*(5+9*lit));
      if (tick!==crackles) { crackles=tick; if (speck(tick,2)<.6) sound.tone(1500+2200*speck(tick,3),.03,.05*lit*near,"triangle",2600); if (breath>0 && speck(tick,4)<.35) sound.rustle(.05,.09*near,1700+900*speck(tick,5)); }
    }
    // One very long old breath. It comes out over the toast, goes round the block and whoever is there, and then up into the daylight.
    smoke.cloud.visible=breath>0;
    if (scene && smoke.cloud.visible) {
      const toward=Math.atan2(now.camera.position.x-OLDEST.x,now.camera.position.z-OLDEST.z);
      smoke.each((i,set)=>{
        const t=(breath-9*i/smokes)/6.5;
        if (t<=0 || t>=1) return;
        const turn=toward-.9+4.6*t+.3*Math.sin(i*1.9), out=(.12+1.5*rise(.06,.5,t))*(1+.12*Math.sin(i*2.4)), curl=.05+.22*t;
        set(OLDEST.x+out*Math.sin(turn)+curl*Math.sin(i*2.4+t*5),-DOWN+1+.85*rise(0,.2,t)+3.1*t*t+curl*Math.cos(i*1.7+t*3),OLDEST.z+out*Math.cos(turn)+curl*Math.cos(i*2.4+t*5),.34+1.1*t,.24*rise(0,.1,t)*(1-rise(.4,1,t))*scene.ending(3));
      });
    }
    // Water in summer, and in winter a drop that has thought it over.
    next-=now.dt;
    if (next<0 && near>0) {
      next=melts>.05 ? .32 : 3+6*speck(Math.round(time*3),1);
      if (melts>.05) sound.rustle(.6,.055*near*melts,850+300*speck(Math.round(time*9),2)); else { sound.tone(1250+500*speck(Math.round(time*7),2),.09,.035*near,"sine",1900); sound.tone(620,1.1,.008*near,"sine",610,.12); }
    }
  };
}

/** A fire that was frozen in the middle of a flicker. `lit` lets it go on with it. */
function fire(group: THREE.Group) {
  const uniforms={went:{value:3},lit:{value:0}};
  const look=new THREE.ShaderMaterial({uniforms,transparent:true,depthWrite:false,side:THREE.DoubleSide,
    vertexShader:"varying vec2 over; void main(){ over=uv; gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.); }",
    fragmentShader:`uniform float went, lit; varying vec2 over;
      float hash(vec2 p){ return fract(sin(dot(p,vec2(127.1,311.7)))*43758.5453); }
      float soft(vec2 p){ vec2 i=floor(p), f=fract(p); f=f*f*(3.-2.*f); return mix(mix(hash(i),hash(i+vec2(1,0)),f.x),mix(hash(i+vec2(0,1)),hash(i+vec2(1,1)),f.x),f.y); }
      void main(){
        float y=over.y, x=(over.x-.5)*2.;
        // Tongues that bend more the higher they get.
        x+=y*(.75*(soft(vec2(y*2.6-went*1.9,went*.5))-.5)+.3*(soft(vec2(y*6.-went*3.4,7.))-.5));
        float tongues=.62+.38*soft(vec2(x*3.4+4.,y*1.6-went*1.5))+.16*(soft(vec2(x*9.,y*5.-went*4.))-.5), tall=tongues*(.86+.14*lit);
        float wide=.78*sqrt(max(0.,y*5.))*step(y,.2)+.78*step(.2,y)*pow(max(0.,1.-(y-.2)/.8),.8);
        float body=(1.-smoothstep(.55,1.,abs(x)/max(.001,wide)))*(1.-smoothstep(tall-.22,tall,y));
        float heat=body*(1.15-.85*y)*(1.-.45*abs(x));
        vec3 color=mix(vec3(.95,.20,.02),vec3(1.,.58,.10),smoothstep(.12,.5,heat));
        color=mix(color,vec3(1.,.93,.62),smoothstep(.5,.92,heat));
        gl_FragColor=vec4(color,smoothstep(.04,.3,body));
      }`});
  const object=put(group,new THREE.PlaneGeometry(.78,1.05).translate(0,.5,0),look,OLDEST.x,-DOWN+.2,OLDEST.z+.03);
  object.castShadow=object.receiveShadow=false;
  object.renderOrder=3;
  let was=season.time.value;
  return {burn(lit: number,toward: number) {
    // It goes on from where it stopped.
    uniforms.went.value+=lit*Math.min(.1,Math.max(0,season.time.value-was)); was=season.time.value;
    uniforms.lit.value=lit;
    object.rotation.y=toward;
  }};
}

/** Light that falls into the room. It has no edges: one sees most of it where one looks through its middle. */
const shaft=()=>new THREE.ShaderMaterial({uniforms:{much:{value:0}},transparent:true,depthWrite:false,side:THREE.FrontSide,blending:THREE.AdditiveBlending,
  vertexShader:"varying vec3 out_, look; varying float high; void main(){ vec4 at=modelViewMatrix*vec4(position,1.); out_=normalMatrix*normal; look=-at.xyz; high=uv.y; gl_Position=projectionMatrix*at; }",
  fragmentShader:"uniform float much; varying vec3 out_, look; varying float high; void main(){ float through=abs(dot(normalize(out_.xz),normalize(look.xz))); gl_FragColor=vec4(vec3(.55,.82,1.)*much*pow(through,3.)*smoothstep(0.,.35,high)*(.35+.65*high)*(1.-smoothstep(.8,1.,high)),1.); }"});

/** Falling water, or the ice it turns into: a sheet that hangs over the edge, with folds in it. */
function waterfall(x: number,top: number,z: number,bottom: number) {
  const winter=new THREE.Group();
  for (let i=0;i<(phone ? 20 : 34);i++) {
    // The thick ones reach the floor, and have a foot of their own there.
    const side=1.55*(2*speck(i,1)-1), thick=i<9, long=(top-bottom)*(thick ? 1 : .3+.6*speck(i,2)), wide=thick ? .16+.13*speck(i,3) : .07+.09*speck(i,3), out=.62+.55*speck(i,4)*(1-.25*side*side);
    const points: [number, number, number][]=[[-1,.05,side*.8],[-.1,.02,side*.92],[out*.8,-.35,side]];
    for (let k=1;k<=4;k++) points.push([out+.05*noise(i*3,k*2),-long*k/4+(thick ? 0 : .1),side+.07*noise(i*5,k*3)]);
    const rod=limb(points,wide,thick ? wide*.8 : .012,phone ? 7 : 10,phone ? 16 : 34), at=rod.attributes.position!, shades=new Float32Array(3*at.count), shade=new THREE.Color();
    for (let n=0;n<at.count;n++) {
      const y=at.getY(n), z=at.getZ(n), round=Math.atan2(z-side,at.getX(n)-out), fat=1+.2*noise(y*1.3+i*4,i)+.09*noise(y*5,i*2)+.16*noise(1.5*Math.cos(round)+i*5,1.5*Math.sin(round)+y*.5)+(thick ? 1.3*(1-rise(0,1.1,y+long)) : 0);
      at.setXYZ(n,out+(at.getX(n)-out)*(y<-.5 ? fat : 1),y,side+(z-side)*(y<-.5 ? fat : 1));
      shade.set(0x2f8fcb).lerp(new THREE.Color(0xeafaff),.62+.34*noise(2*Math.cos(round)+i*3,2*Math.sin(round)+y*.35+i)-.3*rise(1,8,-y)); shades.set([shade.r,shade.g,shade.b],3*n);
    }
    rod.setAttribute("color",new THREE.BufferAttribute(shades,3));
    rod.computeVertexNormals();
    put(winter,rod,painted({roughness:.1}));
  }
  const ice=lamplit(winter,.38);
  for (const one of ice.children as THREE.Mesh[]) { (one.material as THREE.MeshStandardMaterial).roughness=.12; one.castShadow=false; }
  ice.position.set(X+x,top,z);
  const across=22, down=20, spots: number[]=[], over: number[]=[], faces: number[]=[];
  for (let j=0;j<=down;j++) for (let i=0;i<=across;i++) {
    const u=i/across*2-1, v=j/down, wide=1.35+.35*v, fold=.2*Math.sin(u*11)+.12*Math.sin(u*23+2)+.1*noise(u*3,v*5);
    // It leaves the edge flat, and then it falls.
    const out=v<.16 ? -1.1+1.9*v/.16 : .8+.5*Math.sqrt(v-.16), y=v<.16 ? top-.1*(v/.16)**2*2 : top-.2+(bottom-top+.2)*((v-.16)/.84)**1.25;
    spots.push(x+out+fold*rise(.1,.3,v)*(1-.3*u*u),y,z+u*wide);
    over.push(u,v);
    if (i && j) { const b=j*(across+1)+i, a=b-1, d=b-across-1, c=d-1; faces.push(c,a,d, a,b,d); }
  }
  const shape=new THREE.BufferGeometry();
  shape.setAttribute("position",new THREE.Float32BufferAttribute(spots,3));
  shape.setAttribute("uv",new THREE.Float32BufferAttribute(over,2));
  shape.setIndex(faces);
  shape.computeVertexNormals();
  const uniforms={runs:{value:0},flows:{value:0}}, look=new THREE.MeshStandardMaterial({color:0xffffff,roughness:.12,transparent:true,side:THREE.DoubleSide,depthWrite:false,});
  look.defines={USE_UV:""};
  look.onBeforeCompile=shader=>{
    Object.assign(shader.uniforms,uniforms);
    shader.fragmentShader=`uniform float runs, flows;
      float hush(vec2 p){ return fract(sin(dot(p,vec2(127.1,311.7)))*43758.5453); }
      float soft(vec2 p){ vec2 i=floor(p), f=fract(p); f=f*f*(3.-2.*f); return mix(mix(hush(i),hush(i+vec2(1,0)),f.x),mix(hush(i+vec2(0,1)),hush(i+vec2(1,1)),f.x),f.y); }\n`+shader.fragmentShader.replace("#include <color_fragment>",`#include <color_fragment>
      float rush=soft(vec2(vUv.x*16.,vUv.y*5.-flows*3.2))*.6+soft(vec2(vUv.x*38.,vUv.y*11.-flows*6.))*.4;
      float pipes=.5+.5*sin(vUv.x*34.+3.*soft(vec2(vUv.x*4.,vUv.y*3.))), edge=1.-smoothstep(.8,1.,abs(vUv.x)+.12*soft(vec2(vUv.y*9.,vUv.x*3.)));
      vec3 frozen=mix(vec3(.36,.72,.92),vec3(.95,.99,1.),pipes*.8), water=mix(vec3(.45,.78,.92),vec3(1.),smoothstep(.35,.75,rush));
      diffuseColor.rgb=mix(frozen,water,runs); diffuseColor.a=edge*mix(.86,.35+.6*smoothstep(.3,.7,rush),runs);`).replace("#include <emissivemap_fragment>","#include <emissivemap_fragment>\ntotalEmissiveRadiance+=diffuseColor.rgb*.62;");
  };
  const object=put(new THREE.Group(),shape,look,X);
  object.castShadow=false;
  object.renderOrder=4;
  return {parts:[object,ice],follow(time: number,wet: number) {
    uniforms.runs.value=rise(.3,1,wet); uniforms.flows.value=time;
    object.visible=wet>.02;
    // They let go one after the other, but from down here it looks as if they all shrink.
    ice.visible=wet<1; ice.scale.set(1,1-.75*wet,1);
  }};
}

function points(count: number) {
  const shape=new THREE.BufferGeometry(), spots=new Float32Array(count*3), at=new THREE.BufferAttribute(spots,3);
  shape.setAttribute("position",at);
  const cloud=new THREE.Points(shape,new THREE.PointsMaterial({size:.05,color:0xf4fcff,transparent:true,opacity:.85,depthWrite:false}));
  cloud.frustumCulled=false;
  cloud.position.x=X;
  return {cloud,each(place: (i: number,set: (x: number,y: number,z: number) => void) => void) {
    for (let i=0;i<count;i++) place(i,(x,y,z)=>at.setXYZ(i,x-X,y,z));
    at.needsUpdate=true;
  }};
}

/** Two straight lines in this year's snow. They begin nowhere, and stop at the edge. One wheel has a nick in it. */
export function snowTracks({group,height}: Stage) {
  const parts=new THREE.Group(), press=matte(0x8ba2bd), long=46, from=ROOM.x+ROOM.wide+1.7;
  for (const side of [-.35,.35]) {
    const count=long*2, spots: number[]=[], faces: number[]=[];
    for (let i=0;i<=count;i++) {
      const x=from+i/2;
      for (const wide of [-.075,.075]) spots.push(x-X,height(x,ROOM.z+side+wide)+.045,ROOM.z+side+wide);
      if (i) { const b=2*i; faces.push(b-2,b-1,b, b-1,b+1,b); }
    }
    const line=new THREE.BufferGeometry();
    line.setAttribute("position",new THREE.Float32BufferAttribute(spots,3));
    line.setIndex(faces);
    line.computeVertexNormals();
    put(parts,line,press,X).castShadow=false;
    if (side>0) for (let i=0;i<long/1.9-1;i++) { const x=from+.95+1.9*i, z=ROOM.z+side+.1; put(parts,new THREE.PlaneGeometry(.1,.09).rotateX(-Math.PI/2),press,x,height(x,z)+.046,z).castShadow=false; }
  }
  const one=weld(parts);
  group.add(one);
  return one;
}

/** Broken ice along the edge, so that nobody falls in: slabs that were pushed up, and stand as they fell. */
export const rubble: Model[]=[1,2,3].map(seed=>()=>{
  const parts=new THREE.Group(), shine=painted({roughness:.22,emissive:0x1d6fa4,emissiveIntensity:.3}), low=new THREE.Color(0x3f9fd0), top=new THREE.Color(0xe4f5fb), shade=new THREE.Color();
  for (let i=0;i<3;i++) {
    const tall=(i ? .9 : 1.9)*(.7+.7*speck(i,seed)), wide=.42+.35*speck(seed,i+4), turned=new THREE.BoxGeometry(wide,tall,wide*(.45+.4*speck(i,seed+6)),phone ? 1 : 2,phone ? 2 : 4,phone ? 1 : 2), shape=turned.toNonIndexed(), at=shape.attributes.position!, shades=new Float32Array(3*at.count);
    for (let n=0;n<at.count;n++) {
      const x=at.getX(n), y=at.getY(n), z=at.getZ(n), up=y/tall+.5, thin=1-.42*up*speck(i+3,seed);
      const px=x*thin+.12*noise(y*1.6+seed*5,z*2+i*4)+.2*up*wide*(speck(seed,i)-.5), pz=z*thin+.12*noise(y*1.5+i*7,x*2+seed*3);
      at.setXYZ(n,px,y+.42*tall+.55*(up>.9 ? x*(speck(i,seed+2)-.3)*2 : 0),pz);
      shade.copy(low).lerp(top,rise(.1,1,up+.25*noise(x*3+i,y*2+seed))); shades.set([shade.r,shade.g,shade.b],3*n);
    }
    shape.setAttribute("color",new THREE.BufferAttribute(shades,3));
    shape.computeVertexNormals();
    // On a phone the wall of ice behind it is dark enough.
    const piece=put(parts,shape,shine,(i ? .55 : 0)*Math.sin(i*2.6+seed),0,(i ? .5 : 0)*Math.cos(i*2.6+seed));
    piece.castShadow=!phone;
    piece.rotation.set(.5*(speck(i,seed)-.5),i*1.3+seed,.55*(speck(i,seed+3)-.5));
  }
  return weld(parts);
});
