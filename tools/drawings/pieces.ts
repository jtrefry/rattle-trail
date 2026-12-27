// SPDX-License-Identifier: MIT

// One small drawing for each piece of a story, made from what a player finds
// there. src/client/book/story-pictures.ts puts them together, one after the
// other, as somebody gets to know the story.
import * as THREE from "three";
import { bed, chest, notice, rattle } from "../../src/client/worlds/valley/mittens.ts";
import { cosy } from "../../src/client/worlds/valley/knitter.ts";
import type { Setting } from "../../src/client/worlds/valley/setting.ts";
import { ball, mitten, RED, yarn } from "../../src/client/worlds/valley/wool.ts";
import type { Now, Stage } from "../../src/client/worlds/painter.ts";
import { limb, matte, put, rock } from "../../src/client/worlds/props.ts";
import { knot, stake } from "../../src/client/worlds/vesper/knot.ts";
import { deckchair, rules, whistle } from "../../src/client/worlds/vesper/referee.ts";
import { scoreboard } from "../../src/client/worlds/vesper/score.ts";
import { dent, FINE, seats } from "../../src/client/worlds/vesper/seats.ts";
import { asleep, noses } from "./snakes.ts";
import type { Sitter } from "./sitters.ts";

const V=THREE.Vector3, from=(x: number,y: number,z: number)=>new V(x,y,z).normalize();

/** Without the soft shadow that a thing has on the ground. Paper has no ground. */
function bare(object: THREE.Object3D) {
  const shades: THREE.Object3D[]=[];
  object.traverse(part=>{ if (part instanceof THREE.Mesh && part.material instanceof THREE.MeshBasicMaterial && !part.material.depthWrite) shades.push(part); });
  for (const shade of shades) shade.removeFromParent();
  return object;
}
/** A thing of the valley, where nothing is going on. */
const standing=(build: typeof chest)=>{ const {object}=build(Object.assign(new V(),{turn:0}),null as unknown as Setting); return bare(object) as THREE.Group; };

const PIECES: Record<string, () => Sitter | Promise<Sitter>>={
  // ---- The Mitten Problem ----
  "valley-notice"() {
    const object=standing(notice), left=object.children.find(part=>part instanceof THREE.Group)!;
    put(object,new THREE.BoxGeometry(.13,.86,.17),matte(0xa87c55),-.06,1.1,0);
    // It hangs by its cuff, and shows whoever looks how much of a pair it is.
    left.position.set(-.17,.87,.02);
    left.quaternion.setFromRotationMatrix(new THREE.Matrix4().makeBasis(new V(0,0,1),new V(-1,0,0),new V(0,-1,0)));
    left.scale.setScalar(1.5);
    return {object,eye:from(-1,.12,.42),inner:.8};
  },
  "valley-drawer"() {
    const object=standing(chest), top=object.children.find(({position})=>position.y>.7)!;
    top.position.z=.2;
    // Dark wood is all ink on paper.
    object.traverse(part=>{ if (part instanceof THREE.Mesh) for (const look of [part.material].flat()) if (look.color?.getHex()===0x7d5b3b) look.color.set(0xc79a6c); });
    return {object,eye:from(.45,.62,1)};
  },
  "valley-thread"() {
    const object=new THREE.Group(), bark=matte(0x7d5b3b,{roughness:1}), pale=matte(0xc79f6d), dark=matte(0x1a100a);
    const log=put(object,new THREE.CylinderGeometry(.2,.23,1.15,26,1,true).rotateZ(Math.PI/2),bark,.42,.2,0);
    log.rotation.y=.35;
    const end=new THREE.Group();
    put(end,new THREE.RingGeometry(.145,.232,30),pale);
    put(end,new THREE.CircleGeometry(.146,30),dark,0,0,-.004);
    end.position.set(.42-.578*Math.cos(.35),.2,.578*Math.sin(.35));
    end.rotation.y=-Math.PI/2+.35;
    object.add(end);
    for (const [x,y,z,turn] of [[.7,.42,.02,.4],[.25,.4,.06,-.6]] as const) put(object,limb([[x,y,z],[x+.04,y+.1,z],[x+.1*turn,y+.2,z+.02]],.028,.014,7),bark);
    object.add(yarn([[-.95,.012,.62],[-.72,.012,.38],[-.45,.012,.55],[-.6,.012,.78],[-.78,.012,.66],[-.5,.012,.42],[-.3,.03,.33],[-.16,.12,.23],[-.02,.17,.14]].map(([x,y,z])=>new V(x,y,z)),RED,.014));
    const tuft=ball(RED,.085);
    tuft.position.set(-.98,.07,.66);
    object.add(tuft);
    return {object,eye:from(-.75,.5,1)};
  },
  "valley-nest"() {
    const object=bed();
    // Not the leaves that fell outside.
    for (const part of object.children) if (part instanceof THREE.InstancedMesh) part.count=240;
    return {object,eye:from(-.2,1.05,1),inner:.4};
  },
  "valley-knitter"() {
    const object=new THREE.Group(), steel=matte(0xd5d8dc,{roughness:.3}), long=cosy();
    object.add(long);
    for (const side of [-1,1]) {
      const needle=put(object,new THREE.CylinderGeometry(.011,.011,.5,8),steel,side*.09,.74,.26), tip=put(object,new THREE.SphereGeometry(.03,12,8),matte(RED),side*.2,.95,.2);
      needle.quaternion.setFromUnitVectors(new V(0,1,0),from(side*.11,.21,-.06));
      tip.position.copy(needle.position).addScaledVector(from(side*.11,.21,-.06),.25);
    }
    for (const [color,x,z] of [[RED,.42,.72],[0x33597f,.6,.46]] as const) { const wound=ball(color,.13); wound.position.set(x,.13,z); object.add(wound); }
    return {object,eye:from(.5,.55,1),inner:.6};
  },
  "valley-gift"() {
    const object=new THREE.Group();
    for (const side of [-1,1]) { const one=mitten(RED,{left:side<0}); one.position.set(side*.062,.02,.01*side); one.rotation.y=Math.PI+side*.16; object.add(one); }
    return {object,eye:from(0,1,.5)};
  },
  "valley-ending"() {
    const object=new THREE.Group(), one=mitten(RED,{left:true}), paid=bare(rattle());
    one.rotation.y=-Math.PI/2-.2;
    paid.position.set(-.105,.02,.035);
    paid.rotation.y=Math.PI/2-.55;
    paid.scale.setScalar(1.25);
    object.add(one,paid);
    return {object,eye:from(-.15,1,.75)};
  },

  // ---- The Bet ----
  "vesper-seats"() {
    const object=seats(), {west,east,north,south}=FINE, x=(west+east)/2, z=(north+south)/2, wide=5.2, deep=4.6;
    const ground=new THREE.PlaneGeometry(wide,deep,130,116).rotateX(-Math.PI/2), at=ground.attributes.position!, shades=new Float32Array(3*at.count), shade=new THREE.Color();
    // The front rows, where somebody has saved a place, and only as much of them as goes on a page.
    const near=object.children.at(-1)!.position, cx=Math.max(west-x+wide/2,near.x+wide*.18), cz=near.z;
    for (let i=0;i<at.count;i++) { const px=at.getX(i)+cx, pz=at.getZ(i)+cz; const low=dent(px+x,pz+z); at.setXYZ(i,px,low*1.6,pz); shade.set(0xd8c0a2).multiplyScalar(1+3.2*Math.min(.06,low)).toArray(shades,3*i); }
    ground.setAttribute("color",new THREE.BufferAttribute(shades,3));
    // Its edge goes in and out, as if somebody had stopped drawing there.
    const faces=ground.index!, within=(i: number)=>{ const a=(at.getX(i)-cx)/wide*2, b=(at.getZ(i)-cz)/deep*2, turn=Math.atan2(b,a); return Math.hypot(a,b)<.9+.05*Math.sin(turn*5)+.03*Math.sin(turn*11+1); };
    ground.setIndex([...faces.array].filter((_,i,all)=>[0,1,2].every(k=>within(all[i-i%3+k]!))));
    ground.computeVertexNormals();
    const all=new THREE.Group();
    put(all,ground,matte(0xffffff,{vertexColors:true,side:THREE.DoubleSide}));
    const pebble=object.children.at(-1)!;
    pebble.scale.multiplyScalar(1.6);
    all.add(pebble);
    return {object:all,eye:from(1,.8,.25)};
  },
  "vesper-tied"() {
    const group=new THREE.Group(), stone=stake();
    const move=knot({group,height:()=>0,close() {},sound:null} as unknown as Stage), hung=group.children[0]!;
    move({focus:hung.position.clone(),time:0,dt:.016,still:true,you:{},view:{hikers:[],snakes:[]},there:{scenes:[],known:[]}} as unknown as Now);
    // In the game they hang apart until somebody pulls. Here somebody has.
    hung.position.set(0,hung.position.y,hung.position.z-Math.round(hung.position.z));
    // One stone, pale enough for a pen.
    stone.children.splice(1,1);
    (stone.children[0] as THREE.Mesh).material=matte(0x9a97a8,{flatShading:true});
    group.add(stone);
    return {object:group,eye:from(.25,.12,1)};
  },
  "vesper-scoreboard"() {
    const object=new THREE.Group(), board=scoreboard();
    put(object,rock(1,5,{color:0xb5714c,top:0xc98a62,cut:.7,detail:3}).scale(2.3,2,.3),matte(0xb5714c,{flatShading:true}),.42,1.78,-.42);
    object.add(board);
    return {object,eye:from(-.25,.05,1)};
  },
  "vesper-sleepers":()=>asleep(),
  /** With what is under it in front of it, and the whistle as large as it sounds. */
  "vesper-deckchair"() {
    const object=new THREE.Group().add(deckchair()), book=rules(), pea=whistle();
    book.position.set(.35,0,.95);
    book.rotation.y=.25;
    pea.position.set(1.05,.13,.62);
    pea.rotation.set(0,1.15,-.12);
    pea.scale.setScalar(4);
    object.add(book,pea);
    return {object,eye:from(.45,.62,1)};
  },
  "vesper-sunrise":()=>noses(),
};

export const piece=(id: string): Sitter | Promise<Sitter> | null=>PIECES[id]?.() ?? null;
