// Copyright 2026 James Trefry
// SPDX-License-Identifier: MIT

// Somebody was in both mines before anybody else, and left a few things. Two of
// them can only be seen with the torch out.
import * as THREE from "three";
import { DecalGeometry } from "three/addons/geometries/DecalGeometry.js";
import { carpentry } from "../../cellar.ts";
import { sawnPine } from "../../timber.ts";
import { dot } from "../dots.ts";
import { picture } from "../ink.ts";
import { cord, loft } from "../loft.ts";
import type { Ring } from "../loft.ts";
import { rise, speck } from "../painter.ts";
import { crystal, matte, put, weld } from "../props.ts";
import { playing } from "../scene.ts";
import { rest, toHands } from "./setting.ts";
import type { Build, Forest, Now, Spot } from "./setting.ts";

const ray=new THREE.Raycaster();

/** Where the rock is, from `at` along `turn`. Null while its mine is not built. It takes long: ask once. */
function rockFrom({pickTarget}: Forest,at: Spot,high: number) {
  ray.set(new THREE.Vector3(at.x,at.y+high,at.z),new THREE.Vector3(Math.sin(at.turn),0,Math.cos(at.turn)));
  ray.far=9;
  const hit=ray.intersectObject(pickTarget,true).find(one=>one.object instanceof THREE.Mesh);
  return hit && {at:hit.point,mesh:hit.object as THREE.Mesh};
}
/** Paint on the rock, over every bump in it. */
function paint(forest: Forest,at: Spot,high: number,size: [number, number],look: THREE.Material) {
  const rock=rockFrom(forest,at,high);
  if (!rock) return null;
  const facing=new THREE.Euler(0,at.turn+Math.PI,0), shape=new DecalGeometry(rock.mesh,rock.at,facing,new THREE.Vector3(...size,1.4));
  const mark=new THREE.Mesh(shape,look);
  mark.renderOrder=2;
  return {mark,at:rock.at};
}
/** A mark that is made as soon as there is a wall to make it on. It stays where the world is, not where its thing is. */
function marked(object: THREE.Object3D,forest: Forest,at: Spot,high: number,size: [number, number],look: THREE.Material) {
  let done: ReturnType<typeof paint>=null;
  return ()=>{
    if (done) return done;
    done=paint(forest,at,high,size,look);
    if (done) {
      // Its corners are where the rock is. The thing it belongs to stands somewhere, and may face another way.
      const world=new THREE.Group();
      world.rotation.y=-object.rotation.y;
      world.position.copy(object.position).negate().applyAxisAngle(object.up,world.rotation.y);
      world.add(done.mark);
      object.add(world);
    }
    return done;
  };
}
const OVER={transparent:true,depthWrite:false,polygonOffset:true,polygonOffsetFactor:-4,polygonOffsetUnits:-4} as const;

// ---- The Old mine ----

/** On a nail in the Flooded stope. Once a player has taken it, there is the nail, and the words under it. */
export const canteen: Build=(at,{forest})=>{
  const object=new THREE.Group(), hung=new THREE.Group(), iron=matte(0x4a423a,{metalness:.7,roughness:.45});
  const felt=matte(0x6b6a4a,{roughness:1}), steel=matte(0xb8b6ac,{metalness:.85,roughness:.32}), strap=matte(0x5a3a24,{roughness:.8});
  put(object,new THREE.CylinderGeometry(.006,.005,.13,8),iron,0,0,.05).rotation.x=Math.PI/2;
  put(object,new THREE.SphereGeometry(.011,8,6),iron,0,0,-.015);
  object.add(hung);
  put(hung,loft([[-.052,.05],[-.048,.108],[-.03,.134],[0,.142],[.03,.134],[.048,.108],[.052,.05]].map(([z,wide]): Ring=>({at:[0,-.36,z!],wide:wide!,high:wide!})),{around:32}),felt);
  put(hung,new THREE.TorusGeometry(.142,.006,8,40),steel,0,-.36,0);
  put(hung,loft([[0,.03],[.025,.024],[.05,.023]].map(([y,wide]): Ring=>({at:[0,-.222+y!,0],wide:wide!,high:wide!})),{up:[0,0,1]}),steel);
  put(hung,loft([[0,.029],[.004,.031],[.03,.031],[.034,.028]].map(([y,wide]): Ring=>({at:[0,-.175+y!,0],wide:wide!,high:wide!})),{up:[0,0,1]}),matte(0x2b2925,{roughness:.6}));
  put(hung,cord([[-.136,-.33,0],[-.11,-.2,.004],[-.05,-.07,.008],[0,.004,.01],[.05,-.07,.008],[.11,-.2,.004],[.136,-.33,0]].map(p=>new THREE.Vector3(...p as [number, number, number])),.0085,{steps:40}),strap).scale.z=1.6;
  for (const x of [-1,1]) put(hung,new THREE.TorusGeometry(.016,.004,6,16),steel,x*.137,-.33,0);
  const words=marked(object,forest,{...at,z:at.z-.12},1.02,[.74,.4],new THREE.MeshStandardMaterial({...OVER,roughness:1,map:picture(1024,460,pen=>{
    pen.textAlign="center"; pen.lineJoin="round"; pen.lineCap="round";
    const lines=["THIRSTY WORK.","TAKE IT.","BRING IT BACK."];
    lines.forEach((line,i)=>[...line].forEach((letter,k)=>{
      pen.save();
      pen.translate(512+(k-(line.length-1)/2)*66,112+128*i+10*speck(i,k));
      pen.rotate((speck(k,i+4)-.5)*.16);
      pen.font="bold 96px ui-monospace,monospace";
      // A scratch has a dark side and a bright one.
      pen.strokeStyle="rgba(20,12,8,.85)"; pen.lineWidth=7; pen.strokeText(letter,3,3);
      pen.strokeStyle="rgba(238,224,203,.95)"; pen.lineWidth=3.4; pen.strokeText(letter,0,0);
      pen.restore();
    }));
  })}));
  let placed=false;
  return {object,move(now) {
    const scene=playing(now,"canteen"), taken=now.known("canteen");
    if (!placed) {
      const rock=rockFrom(forest,at,1.8);
      if (rock) { placed=true; object.position.copy(rock.at).addScaledVector(new THREE.Vector3(Math.sin(at.turn),0,Math.cos(at.turn)),-.1); object.rotation.y=at.turn+Math.PI; }
    }
    if (placed) words();
    const lift=scene ? scene.through("take",.9) : 0;
    hung.visible=scene ? scene.age<1.5 : !taken;
    // Off its nail, out toward whoever takes it, and gone into their hands.
    hung.position.set(0,.12*Math.sin(lift*Math.PI*.6),.55*rise(.3,1,lift));
    hung.scale.setScalar(scene ? 1-.6*rise(1.05,1.45,scene.age) : 1);
    hung.rotation.z=.035*Math.sin(now.time*1.2)*(1-lift);
  }};
};

/** BACK IN FIVE MINUTES, on a chain between two nails. */
export const backSoon: Build=(at,{forest})=>{
  const object=new THREE.Group(), hung=new THREE.Group(), iron=matte(0x8d867a,{metalness:.35,roughness:.5});
  const board=carpentry(hung,sawnPine(0x8d6a48));
  board.box(board.wood,0,-.36,0,.74,.4,.035);
  for (const x of [-1,1]) board.box(board.iron,x*.3,-.18,.0,.03,.05,.045);
  board.finish();
  const face=new THREE.Mesh(new THREE.PlaneGeometry(.68,.345),new THREE.MeshStandardMaterial({roughness:.95,map:picture(800,400,pen=>{
    pen.fillStyle="#d8caa4"; pen.fillRect(0,0,800,400);
    pen.fillStyle="#7a2f22"; pen.textAlign="center"; pen.font="bold 116px Georgia,serif";
    pen.fillText("BACK IN",400,160,720); pen.font="bold 96px Georgia,serif"; pen.fillText("FIVE MINUTES",400,296,720);
    // The paint is very old: it has lifted in flakes, and dust has run down it.
    for (let i=0;i<460;i++) { const s=3+22*speck(i,3)**3; pen.fillStyle=speck(i,4)<.75 ? `rgba(118,91,60,${.35+.5*speck(i,5)})` : "rgba(216,202,164,.8)"; pen.beginPath(); pen.ellipse(800*speck(i,1),400*speck(i,2),s,s*.6,speck(i,6)*3,0,7); pen.fill(); }
    const dust=pen.createLinearGradient(0,0,0,400); dust.addColorStop(0,"rgba(60,42,28,.5)"); dust.addColorStop(.35,"rgba(60,42,28,0)"); pen.fillStyle=dust; pen.fillRect(0,0,800,400);
  })}));
  face.position.set(0,-.36,.0185);
  hung.add(face);
  // Two chains, a link at a time.
  const link=new THREE.TorusGeometry(.021,.006,6,14).scale(.7,1,1), chain=new THREE.InstancedMesh(link,iron,18), place=new THREE.Object3D();
  for (let i=0;i<18;i++) {
    const side=i<9 ? -1 : 1, t=(i%9+.5)/9;
    place.position.set(side*.3*(1-t),-.17+.2*t,0);
    place.rotation.set(0,i%2 ? Math.PI/2 : 0,side*Math.atan2(.3,.2));
    place.updateMatrix();
    chain.setMatrixAt(i,place.matrix);
  }
  hung.add(chain);
  put(object,new THREE.CylinderGeometry(.007,.006,.16,8),iron,0,.035,-.04).rotation.x=Math.PI/2;
  object.add(hung);
  let placed=false;
  return {object,move({time}) {
    if (!placed) {
      const wall=rockFrom(forest,at,1.75);
      if (wall) { placed=true; object.position.copy(wall.at).addScaledVector(new THREE.Vector3(Math.sin(at.turn),0,Math.cos(at.turn)),-.13); object.rotation.y=at.turn+Math.PI; }
    }
    // There is always a little air moving behind this wall.
    hung.rotation.z=.028*Math.sin(time*.9);
    hung.rotation.x=.014*Math.sin(time*1.35);
  }};
};

// ---- Juniper mine ----

/** Somebody's lamp, on their box. It has waited, and still works. */
export const lamp: Build=(at,{sound})=>{
  const object=new THREE.Group(), stand=carpentry(object,sawnPine(0x8a6a49)), {box,iron,wood}=stand;
  for (let i=0;i<4;i++) for (const s of [-1,1]) { box(wood,0,.055+.105*i,s*.21,.56,.095,.022); box(wood,s*.27,.055+.105*i,0,.022,.095,.4); }
  for (let i=-2;i<=2;i++) box(wood,i*.113,.43,0,.108,.022,.46);
  for (const x of [-.27,.27]) for (const z of [-.2,.2]) box(iron,x,.21,z,.03,.43,.03);
  stand.finish();
  rest(object,.9,.75);
  const one=new THREE.Group(), brass=new THREE.MeshStandardMaterial({color:0xc08f3d,metalness:.82,roughness:.3}), dark=matte(0x33302b,{metalness:.6,roughness:.5});
  one.position.y=.441;
  object.add(one);
  const turned=(rows: number[][],look: THREE.Material)=>put(one,new THREE.LatheGeometry(rows.map(([wide,y])=>new THREE.Vector2(wide,y)),32),look);
  turned([[0,0],[.075,0],[.08,.008],[.08,.05],[.072,.058],[.058,.064],[.058,.072],[0,.072]],brass);
  turned([[.05,.19],[.056,.192],[.056,.2],[.046,.208],[.044,.3],[.05,.304],[.05,.312],[.03,.322],[.012,.33],[0,.331]],brass);
  // The gauze that keeps the flame from the air of the mine.
  put(one,new THREE.CylinderGeometry(.0415,.0415,.09,24,1,true),matte(0x4c4a44,{metalness:.5,roughness:.5}),0,.252,0);
  for (let i=0;i<5;i++) { const t=i/5*2*Math.PI; put(one,new THREE.CylinderGeometry(.0035,.0035,.135,6),dark,.05*Math.sin(t),.131,.05*Math.cos(t)); }
  const glass=put(one,new THREE.CylinderGeometry(.042,.042,.12,28,1,true),new THREE.MeshPhysicalMaterial({color:0xfff6e4,roughness:.06,transparent:true,opacity:.22,side:THREE.DoubleSide,depthWrite:false}),0,.131,0);
  glass.castShadow=false;
  put(one,new THREE.CylinderGeometry(.008,.01,.02,10),dark,0,.08,0);
  put(one,cord([[-.045,.3,0],[-.05,.36,0],[0,.415,0],[.05,.36,0],[.045,.3,0]].map(p=>new THREE.Vector3(...p as [number, number, number])),.004,{steps:24}),dark);
  const flame=put(one,loft([[0,.003],[.008,.0085],[.02,.0105],[.035,.007],[.052,.001]].map(([y,wide]): Ring=>({at:[0,.09+y!,0],wide:wide!,high:wide!})),{up:[0,0,1],around:12}),new THREE.MeshBasicMaterial({color:0xffc869,toneMapped:false}));
  flame.castShadow=false;
  let shaken=0;
  return {object,move(now) {
    const scene=playing(now,"lamp"), lit=scene ? rise(0,.5,scene.since("light")) : 0, take=scene ? scene.through("take",1.2) : 0;
    one.visible=scene ? take<1 : !now.known("lamp");
    const shake=scene ? Math.max(0,1-Math.abs(scene.since("shake")-.65)/.65) : 0, swing=now.still ? 0 : Math.sin((scene?.age ?? 0)*26)*shake;
    const [x,y,z]=toHands(at,now,scene,take);
    one.position.set(x+.03*swing,.441+.16*Math.min(1,shake*1.4)*(1-take)+y,z);
    one.rotation.z=.5*swing;
    one.scale.setScalar(1-.45*take);
    flame.visible=lit>0;
    flame.scale.set(1,lit*(1+(now.still ? 0 : .12*Math.sin(now.time*13)+.07*Math.sin(now.time*29))),1);
    if (lit>0) now.lamp(at.x+one.position.x,at.y+one.position.y+.25,at.z+one.position.z+.12,0xffbf66,7*lit*(1-take));
    if (shake>0 && (shaken-=now.dt)<0) { shaken=.12; sound.rustle(.07,.05,2900); sound.tone(1450,.05,.012,"square",1200); }
  }};
};

/** An arrow of old glowing paint. It says which way the next one is. */
const arrows=new Map<string, THREE.MeshBasicMaterial>();
function glowing(left: boolean,which: number) {
  const key=left+" "+which%3;
  let one=arrows.get(key);
  if (!one) arrows.set(key,one=new THREE.MeshBasicMaterial({...OVER,color:0xffffff,blending:THREE.AdditiveBlending,opacity:0,map:picture(1024,512,pen=>{
    pen.scale(2,2);
    if (left) { pen.translate(512,0); pen.scale(-1,1); }
    pen.lineCap="round";
    // A finger, dipped once and drawn along the wall three times.
    const stroke=(points: number[][],wide: number,seed: number)=>{
      for (let k=0;k<64;k++) {
        const t=k/63*(points.length-1), i=Math.min(points.length-2,Math.floor(t)), u=t-i, [ax,ay]=points[i]!, [bx,by]=points[i+1]!;
        const x=ax!+(bx!-ax!)*u, y=ay!+(by!-ay!)*u+5*Math.sin(t*4+seed), dry=1-.55*(k/63), r=wide*(.8+.35*speck(k,seed+which%3));
        const glow=pen.createRadialGradient(x,y,1,x,y,r);
        glow.addColorStop(0,`rgba(120,255,196,${.4*dry})`); glow.addColorStop(.45,`rgba(64,214,160,${.26*dry})`); glow.addColorStop(1,"rgba(20,110,90,0)");
        pen.fillStyle=glow; pen.fillRect(x-r,y-r,2*r,2*r);
      }
    };
    stroke([[56,140],[180,126],[300,133],[430,128]],30,1);
    stroke([[430,128],[372,92],[318,54]],27,2);
    stroke([[430,128],[378,172],[330,208]],27,3);
  })}));
  return one;
}
/** Only the dark shows them. The eyes take a moment. */
let dark=0;
export function getUsedToTheDark({you,dt}: Pick<Now, "you" | "dt">) {
  dark=THREE.MathUtils.clamp(dark+(you.lit ? -dt/.25 : dt/2.4),0,1);
  for (const one of arrows.values()) one.opacity=.92*dark*dark;
}

let chalk: THREE.MeshStandardMaterial | null=null;
/** What the torch shows in the same place, in every passage of the loop: whoever drew the arrows has been here before, and so has everybody. */
const chalked=()=>chalk??=new THREE.MeshStandardMaterial({...OVER,roughness:1,emissive:0xffffff,emissiveIntensity:.05,map:picture(1024,512,pen=>{
  pen.fillStyle=pen.strokeStyle="#e4e2da"; pen.lineCap="round"; pen.textAlign="center"; pen.textBaseline="top";
  pen.font="700 150px 'Segoe Print','Comic Sans MS',cursive"; pen.fillText("HERE BEFORE",512,60,960);
  // They have counted, too, and then lost count.
  pen.lineWidth=15; for (let i=0;i<4;i++) { pen.beginPath(); pen.moveTo(330+58*i,300); pen.lineTo(318+58*i,440); pen.stroke(); }
  pen.beginPath(); pen.moveTo(280,410); pen.lineTo(560,330); pen.stroke(); pen.font="700 170px 'Segoe Print','Comic Sans MS',cursive"; pen.fillText("?",690,282);
  pen.globalCompositeOperation="destination-out";
  for (let i=0;i<1500;i++) { pen.globalAlpha=.3+.6*speck(i,3); pen.beginPath(); pen.arc(1024*speck(i,1),512*speck(i,2),1+4*speck(i,4)**2,0,7); pen.fill(); }
})});
/** A candle lantern that has burned down. There is one below each mark, and they all lie on the same side. */
function lanternOut() {
  const one=new THREE.Group(), iron=matte(0x3b342d,{metalness:.5,roughness:.6}), wax=matte(0xd8cdb2,{roughness:.8});
  for (const y of [0,.2]) put(one,new THREE.CylinderGeometry(.075,.075,.012,18),iron,0,y,0);
  for (let i=0;i<4;i++) { const a=i*Math.PI/2+.4; put(one,new THREE.CylinderGeometry(.005,.005,.2,6),iron,.066*Math.cos(a),.1,.066*Math.sin(a)); }
  put(one,new THREE.ConeGeometry(.08,.07,18),iron,0,.24,0); put(one,new THREE.TorusGeometry(.03,.005,6,16),iron,0,.3,0); put(one,new THREE.CylinderGeometry(.024,.03,.02,12),wax,0,.016,0);
  one.rotation.set(0,0,Math.PI/2-.12);
  one.position.y=.085;
  return weld(one);
}

/** `at.turn` looks at the wall, and the next arrow in the server's list is where this one points. */
export const arrow: Build=(at,{home,forest,ground})=>{
  const object=new THREE.Group(), lantern=lanternOut(), all=home.things.find(({kind})=>kind==="arrow")!.at;
  const which=Math.max(0,all.findIndex(([x,z])=>Math.abs(x!-at.x)+Math.abs(z!-at.z)<.1)), [x,z]=all[(which+1)%all.length]!;
  // To somebody who looks at the wall, their right hand is this way.
  const right=(x!-at.x)*-Math.cos(at.turn)+(z!-at.z)*Math.sin(at.turn)>0;
  const mark=marked(object,forest,at,1.5,[1.5,.75],glowing(!right,which)), words=marked(object,forest,at,1.02,[.86,.43],chalked());
  let laid=false;
  return {object,reach:26,move() {
    const wall=mark();
    words();
    if (!wall) return;
    wall.mark.visible=dark>.01;
    if (laid) return;
    laid=true;
    // An arm's length from the wall, and always to the left of the words.
    const out=.62, side=-.5, x=wall.at.x-Math.sin(at.turn)*out-Math.cos(at.turn)*side, z=wall.at.z-Math.cos(at.turn)*out+Math.sin(at.turn)*side, stands=new THREE.Group();
    stands.rotation.y=-object.rotation.y;
    stands.position.copy(object.position).negate().applyAxisAngle(object.up,stands.rotation.y);
    lantern.position.add(new THREE.Vector3(x,ground(x,z),z));
    lantern.rotation.y=at.turn+.5;
    stands.add(lantern);
    object.add(stands);
  }};
};

/** The words of the shift, on two planks. */
export const bellBoard: Build=(at,{forest})=>{
  const object=new THREE.Group(), hung=new THREE.Group(), wood=sawnPine(0x9a7a54), stand=carpentry(hung,wood);
  for (const [y,wide] of [[.2,1.02],[-.02,.98],[-.24,1.04]] as const) stand.box(stand.wood,0,y,0,wide,.21,.03);
  for (const x of [-.38,.38]) stand.box(stand.wood,x,0,-.024,.07,.68,.02);
  stand.finish();
  const face=new THREE.Mesh(new THREE.PlaneGeometry(.96,.64),new THREE.MeshStandardMaterial({transparent:true,depthWrite:false,roughness:.9,map:picture(960,640,pen=>{
    pen.clearRect(0,0,960,640); pen.fillStyle="#f1ead8"; pen.textAlign="center"; pen.textBaseline="top";
    pen.font="700 104px Georgia,serif"; pen.fillText("SHIFT BELL",480,44);
    pen.font="600 50px Georgia,serif"; pen.fillText("Upper level, east end.",480,196); pen.fillText("Follow the white bells.",480,262);
    pen.font="700 56px Georgia,serif"; pen.fillText("ONCE, AT MIDNIGHT",480,372);
    pen.fillStyle="#2c2620"; pen.font="italic 44px 'Segoe Print','Comic Sans MS',cursive"; pen.fillText("then keep quiet. it is worth it",480,500);
  })}));
  face.position.z=.018;
  hung.add(face);
  object.add(hung);
  let placed=false;
  return {object,move() {
    if (placed) return;
    const wall=rockFrom(forest,at,1.5);
    if (wall) { placed=true; object.position.copy(wall.at).addScaledVector(new THREE.Vector3(Math.sin(at.turn),0,Math.cos(at.turn)),-.16); object.rotation.y=at.turn+Math.PI; }
  }};
};

const lime=new Map<boolean, THREE.MeshStandardMaterial>();
/** A bell and an arrow in old white paint, for whoever comes with a torch. */
function limed(left: boolean) {
  let one=lime.get(left);
  if (!one) lime.set(left,one=new THREE.MeshStandardMaterial({...OVER,roughness:.95,emissive:0xffffff,emissiveIntensity:.1,map:picture(1024,512,pen=>{
    pen.strokeStyle=pen.fillStyle="#efe9da"; pen.lineCap=pen.lineJoin="round"; pen.lineWidth=30;
    const flip=(x: number)=>left ? 1024-x : x;
    // The bell.
    pen.beginPath(); pen.moveTo(flip(110),350); pen.bezierCurveTo(flip(170),300,flip(130),130,flip(250),120); pen.bezierCurveTo(flip(370),130,flip(330),300,flip(390),350); pen.closePath(); pen.stroke();
    pen.beginPath(); pen.arc(flip(250),398,24,0,7); pen.fill(); pen.beginPath(); pen.moveTo(flip(250),112); pen.lineTo(flip(250),78); pen.stroke();
    // And where it is.
    pen.beginPath(); pen.moveTo(flip(500),262); pen.lineTo(flip(910),246); pen.moveTo(flip(800),150); pen.lineTo(flip(914),246); pen.lineTo(flip(806),352); pen.stroke();
    // It has been there for a hundred years.
    pen.globalCompositeOperation="destination-out";
    for (let i=0;i<900;i++) { pen.globalAlpha=.25+.6*speck(i,3); pen.beginPath(); pen.arc(1024*speck(i,1),512*speck(i,2),1+5*speck(i,4)**3,0,7); pen.fill(); }
  })}));
  return one;
}
export const whiteBell: Build=(at,{home,forest})=>{
  const object=new THREE.Group(), spots=(kind: string)=>home.things.find(one=>one.kind===kind)?.at ?? [], all=spots("white-bell"), goal=spots("bell")[0]!;
  const which=all.findIndex(([x,z])=>Math.abs(x!-at.x)+Math.abs(z!-at.z)<.1), [x,z]=all[which+1] ?? goal;
  const right=(x!-at.x)*-Math.cos(at.turn)+(z!-at.z)*Math.sin(at.turn)>0;
  const mark=marked(object,forest,at,1.5,[1.3,.65],limed(!right));
  return {object,reach:26,move() { mark(); }};
};

/** A hairline in the rock, perfectly straight, and white light behind it. Nobody would mine a thing like that. */
export const seam: Build=(at,{forest,sound})=>{
  const object=new THREE.Group(), shine=new THREE.MeshBasicMaterial({...OVER,blending:THREE.AdditiveBlending,toneMapped:false,map:picture(256,512,pen=>{
    const wide=pen.createLinearGradient(0,0,256,0);
    for (const [t,a] of [[0,0],[.3,.05],[.46,.24],[.492,.55],[.496,1],[.504,1],[.508,.55],[.54,.24],[.7,.05],[1,0]]) wide.addColorStop(t!,`rgba(196,226,255,${a})`);
    pen.fillStyle=wide; pen.fillRect(0,0,256,512);
    pen.globalCompositeOperation="destination-in";
    const ends=pen.createLinearGradient(0,0,0,512); ends.addColorStop(0,"rgba(0,0,0,0)"); ends.addColorStop(.12,"#000"); ends.addColorStop(.96,"#000"); ends.addColorStop(1,"rgba(0,0,0,0)");
    pen.fillStyle=ends; pen.fillRect(0,0,256,512);
  })});
  const mark=marked(object,forest,at,1.35,[1.3,2.7],shine);
  const blink=new THREE.Mesh(new THREE.CircleGeometry(.011,12),new THREE.MeshBasicMaterial({color:0x6dff9c,toneMapped:false,transparent:true}));
  const motes=48, spots=new Float32Array(3*motes), dust=new THREE.BufferGeometry();
  dust.setAttribute("position",new THREE.BufferAttribute(spots,3));
  const air=new THREE.Points(dust,new THREE.PointsMaterial({map:dot(),color:0xdcecff,size:.017,transparent:true,opacity:.6,depthWrite:false,blending:THREE.AdditiveBlending}));
  air.frustumCulled=false;
  const world=new THREE.Group();
  world.add(blink,air);
  object.add(world);
  let next=0;
  return {object,reach:40,move(now) {
    const wall=mark();
    if (!wall) return;
    const out=[-Math.sin(at.turn),-Math.cos(at.turn)] as const, side=[Math.cos(at.turn),-Math.sin(at.turn)] as const, dim=now.you.lit ? .7 : 1;
    const x=wall.at.x-at.x, z=wall.at.z-at.z;
    world.rotation.y=-object.rotation.y;
    // Two short, one long: the same small light as on every rack.
    const beat=now.still ? 1 : [1,0,1,0,0,1,1,1,0,0,0,0][Math.floor(now.time*4)%12]!;
    blink.position.set(x+out[0]*.09,1.52,z+out[1]*.09);
    blink.rotation.y=at.turn+Math.PI;
    (blink.material as THREE.MeshBasicMaterial).opacity=.15+.85*beat;
    shine.opacity=dim*(.9+.05*Math.sin(now.time*2));
    now.lamp(at.x+x+out[0]*1.5,at.y+1.5,at.z+z+out[1]*1.5,0xcfe4ff,1.9*dim);
    for (let i=0;i<motes;i++) {
      // Cool air comes out low, falls, and spreads over the floor.
      const t=((now.time*.09*(.6+.8*speck(i,1))+speck(i,2))%1), far=2.6*t, spread=(speck(i,3)-.5)*(.1+1.7*t);
      spots[3*i]=x+out[0]*far+side[0]*spread;
      spots[3*i+1]=.15+(2.2*speck(i,4))*(1-t)**1.3+.05*Math.sin(now.time+i);
      spots[3*i+2]=z+out[1]*far+side[1]*spread;
    }
    dust.attributes.position!.needsUpdate=true;
    if ((next-=now.dt)<0) {
      next=1.6;
      const loud=.02*Math.max(0,1-now.away/13)**2;
      if (loud>.0004) { sound.tone(110,2.4,loud,"triangle",110); sound.tone(220.5,2.4,loud*.35,"sine",220.5); sound.rustle(1.8,loud*.3,620); }
    }
  }};
};

/** They all shine. One of them hums. */
export const hummingCrystal: Build=(at,{sound})=>{
  const object=new THREE.Group(), clear=new THREE.MeshPhysicalMaterial({vertexColors:true,roughness:.12,clearcoat:1,emissive:0x1f5f86,emissiveIntensity:.3,transparent:true,opacity:.94});
  const own=clear.clone(), shards=Array.from({length:13},(_,i)=>{
    const turn=i*2.39996, out=i ? .09+.028*Math.sqrt(i)*3 : 0, tall=i ? .2+.34*speck(i,1)*(1-out*.8) : .5;
    const shard=put(object,crystal(.028+.03*speck(i,2),tall,0x1d4460,0x9ccfe8),i ? clear : own,out*Math.sin(turn),-.02,out*Math.cos(turn));
    shard.rotation.set(out*1.5*Math.cos(turn),turn,-out*1.5*Math.sin(turn));
    return shard;
  });
  rest(object,1);
  const one=shards[0]!, wave=[0,1,2].map(()=>{
    const ring=new THREE.Mesh(new THREE.RingGeometry(.96,1,48),new THREE.MeshBasicMaterial({color:0x9fdcff,transparent:true,depthWrite:false,blending:THREE.AdditiveBlending,side:THREE.DoubleSide}));
    object.add(ring);
    return ring;
  });
  let next=0;
  return {object,move(now) {
    const scene=playing(now,"crystal"), loud=scene ? rise(0,1.2,scene.age)*scene.ending(1) : 0, up=scene ? rise(2,3.2,scene.age) : 0;
    const shiver=now.still ? 0 : Math.sin(now.time*61)*(.0012+.003*loud);
    const [x,y,z]=toHands(at,now,scene,up,.55);
    one.position.set(x+shiver,y-.02,z);
    one.scale.setScalar(scene ? 1-.75*rise(3.4,4.4,scene.age) : 1);
    own.emissiveIntensity=.7+.3*Math.sin(now.time*5)+1.9*loud;
    now.lamp(at.x+x+.3,at.y+.95+.8*y,at.z+z+.5,0x8fd4ff,.8+2.4*loud);
    // The hum, as rings that go out from it.
    wave.forEach((ring,i)=>{
      const t=(now.time*.45+i/3)%1;
      ring.position.set(x,.3+y,z);
      ring.quaternion.copy(now.camera.quaternion);
      ring.scale.setScalar(.06+(.2+.75*loud)*t);
      (ring.material as THREE.MeshBasicMaterial).opacity=(1-t)*(.12+.5*loud);
    });
    if ((next-=now.dt)<0) {
      next=.8;
      const near=Math.max(0,1-now.away/9)**2;
      if (near>.02) { sound.tone(698.5,1.2,.008*near*(1+3*loud),"sine",698.5); sound.tone(701,1.2,.006*near*(1+3*loud),"sine",701); }
    }
  }};
};
