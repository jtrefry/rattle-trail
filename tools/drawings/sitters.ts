// SPDX-License-Identifier: MIT

// Who sits for the drawings in the journal. Each is the game's own model.
// Somebody who lives on a world is called `WORLD-MODEL`, by the name that
// `Life::model` uses in the server's `book.rt`. The others are `find-ID`,
// `story-WORLD-MOMENT`, `gear-ITEM-LOOK`, `pet-ID`, `vial-TONIC`, `medicine-ID`, `cover-SECTION`,
// and `form-STONE` for the six patterns of the valley.
import * as THREE from "three";
import type { Pose } from "../../src/client/book/ink.ts";
import { eyes, posed, sit } from "../../src/client/book/sit.ts";
import { kerchief } from "../../src/client/companions/kerchief.ts";
import { NOODLE } from "../../src/client/companions/noodle.ts";
import { leadFor } from "../../src/field-guide.ts";
import type { There, View, You } from "../../src/client/api.ts";
import { setClock } from "../../src/client/clock.ts";
import { makeLizard } from "../../src/client/lizard.ts";
import { raise } from "../../src/client/companions/bodies.ts";
import { KINDS, butterfly } from "../../src/client/companions/butterflies.ts";
import { beetle as firefly } from "../../src/client/companions/fireflies.ts";
import { companions } from "../../src/client/companions/index.ts";
import { GAPS, trilly } from "../../src/client/companions/trilobite.ts";
import { stella } from "../../src/client/companions/wisp.ts";
import { stagModel, thunderModel } from "../../src/client/marvels.ts";
import { FINISHES } from "../../src/client/worlds/finishes.ts";
import { FAR_COMPANIONS, PAINTERS } from "../../src/client/worlds/index.ts";
import type { Now, Painter, Source } from "../../src/client/worlds/painter.ts";
import { sleeper } from "../../src/client/worlds/hall/sleeper.ts";
import { season } from "../../src/client/worlds/thaw/seasons.ts";
import { limb, matte, painted, put, rock, stoneRing } from "../../src/client/worlds/props.ts";
import { beetle } from "../../src/client/worlds/vesper/beetles.ts";
import { family } from "../../src/client/worlds/vesper/burrows.ts";
import { moth } from "../../src/client/worlds/vesper/embers.ts";
import { flyer, SPAN } from "../../src/client/worlds/vesper/kites.ts";
import { iceTree } from "../../src/client/worlds/vesper/orchard.ts";
import { deckchair } from "../../src/client/worlds/vesper/referee.ts";
import { shape as shadelingShape } from "../../src/client/worlds/vesper/shadelings.ts";
import { piece } from "./pieces.ts";
import { pine } from "./pine.ts";
import { giant, glider, heater, made, oldOne, sidewinder, snake } from "./snakes.ts";
import { findModel, FIND_IDS } from "../../src/client/finds.ts";
import { inHand } from "../../src/client/dressings.ts";
import { lying } from "../../src/client/gear/alone.ts";
import { CLEAR, VIALS } from "../../src/client/gear/vials.ts";
import { vial } from "../../src/client/sips.ts";
import { mouse as deerMouse } from "../../src/client/worlds/valley/bodies.ts";
import { mitten } from "../../src/client/worlds/valley/wool.ts";
import { REGULAR, towel } from "../../src/client/worlds/thaw/shift.ts";
import { frog } from "../../src/client/worlds/thaw/life.ts";
import { createAnimal } from "procedural-animals";
import type { Animal } from "procedural-animals";

/** What stands still for its picture, and how to put it away again. */
export interface Sitter extends Pose {
  /** What has to be so while it is drawn, and only then. */
  during?(draw: () => void): void;
  done?(): void;
}

/** A moment at noon in which nobody is about. */
const NOW={
  there:{dials:[0,.5,.6],phase:.25,scenes:[],marks:[],creatures:[]} as unknown as There,
  you:{x:900,z:900} as You,view:{hikers:[],snakes:[]} as unknown as View,
  focus:new THREE.Vector3(900,0,900),camera:new THREE.PerspectiveCamera(),time:1.35,dt:.016,still:true,
} as unknown as Now;

// ---- The valley, which has no painter of its own ----

function hive() {
  const one=new THREE.Group(), bark=matte(0x7a5638,{roughness:1}), dark=matte(0x24160d);
  const log=put(one,new THREE.CylinderGeometry(.34,.38,1.7,14,1,true),bark,0,.36,0);
  log.rotation.z=Math.PI/2-.04;
  put(one,new THREE.CylinderGeometry(.27,.27,.02,14),dark,.84,.37,0).rotation.z=Math.PI/2;
  put(one,new THREE.TorusGeometry(.31,.045,7,18),matte(0xc99a5f),.85,.37,0).rotation.y=Math.PI/2;
  for (let i=0;i<4;i++) put(one,new THREE.SphereGeometry(.09-.012*i,8,6),matte(0xe0a02e,{roughness:.3}),.88,.2-.07*i,.04*Math.sin(i*2)).scale.y=1.4;
  for (let i=0;i<9;i++) {
    const bee=new THREE.Group();
    for (let k=0;k<4;k++) put(bee,new THREE.SphereGeometry(.035-.004*Math.abs(k-1),7,6),matte(k%2 ? 0x2a1a0e : 0xe8a92c),0,0,.026*k);
    for (const side of [-1,1]) put(bee,new THREE.SphereGeometry(.036,7,5),matte(0xf4ead2),.034*side,.035,.03).scale.set(1.2,.12,.7);
    bee.position.set(.95+.34*Math.cos(i*2.1),.42+.12*i,.42*Math.sin(i*1.7));
    bee.rotation.y=i*1.3;
    one.add(bee);
  }
  return one;
}

function thunder() {
  const {group,neck}=thunderModel();
  neck.rotation.y=.35;
  return group;
}
function stag() {
  const {group}=stagModel();
  // A spirit is only light. Ink needs something to hold on to.
  group.traverse(part=>{ if (part instanceof THREE.Mesh) part.material=matte(0xaebdc4); });
  return group;
}

/** One of the real animals, standing or sitting as it would for whoever is quiet. */
async function alive(coming: Promise<Animal>,grow: number,iris: number): Promise<Sitter> {
  const one=await coming;
  for (let i=0;i<30;i++) one.update(.05);
  // Fur and whiskers are finer than any pen.
  for (const part of [...one.object.children]) if (part.name==="shells" || part.name==="fins") part.removeFromParent();
  if (grow) eyes(one.object,one.object.children.filter(({name})=>/^eye\d$/.test(name)) as THREE.Mesh[],{grow,irises:[iris],slit:false});
  return {object:one.object,reach:1.5,done:()=>one.dispose()};
}
const PLACE={ground:()=>0,position:new THREE.Vector3(),heading:0} as const;
const ALIVE: Record<string, () => Promise<Sitter>>={
  mouse:()=>alive(deerMouse({...PLACE,whisker:.01}),1.5,0x0b0806),
  // The same one that sits in the river.
  frog:()=>alive(createAnimal("frog",{...PLACE,variant:"bullfrog",seed:804,quality:made}),0,0),
  trout:()=>alive(createAnimal("fish",{...PLACE,variant:"trout",seed:12,quality:made}),1.1,0xd8b050),
};

/** Those who are best seen from the side. */
const ASIDE: Record<string, THREE.Vector3>={
  trout:new THREE.Vector3(1,.22,.12).normalize(),mouse:new THREE.Vector3(1,.45,1.15).normalize(),frog:new THREE.Vector3(.75,.35,1).normalize(),drifter:new THREE.Vector3(1,.02,.95).normalize(),
  comb:new THREE.Vector3(.25,.2,1).normalize(),snowherd:new THREE.Vector3(1,.5,.7).normalize(),"sail-tree":new THREE.Vector3(-1,.12,-.5).normalize(),
};

/** Those who are so finely made that all their lines would be one blot. */
const FINE: Record<string, number>={pine:.3};

function lizard() {
  const one=makeLizard();
  // Paper has no ground for a shadow to lie on.
  one.getObjectByName("contact")?.removeFromParent();
  return one;
}

const VALLEY: Record<string, () => THREE.Object3D>={
  lizard,
  pine,honey:hive,thunder,stag,
};

// ---- Those who have to be asked to sit another way ----

const model=({models}: Painter,name: string)=>{ const kind=models[name], one=Array.isArray(kind) ? kind[0] : kind; return one!(); };
/** The same chair everywhere, from the side that it is meant to be seen from. */
const FROM_ASIDE=new THREE.Vector3(.35,.55,1).normalize();
const chair=(painter: Painter): Sitter=>({object:model(painter,"deckchair"),eye:FROM_ASIDE});
/** A creature after it has been at it for a while. Always the same while, so that it can be measured. */
function busy(painter: Painter,name: string) {
  const one=painter.creatures![name]!();
  setClock(1.8e12);
  for (let i=0;i<2;i++) one.move?.(NOW,.4);
  one.object.position.set(0,0,0);
  return one.object;
}

/** A shape whose colors are made by the graphics card in the game, with plain ones. `place` may move its corners. */
function toned(shape: THREE.BufferGeometry,tone: (i: number) => THREE.Color,place?: (i: number) => readonly [number,number,number]) {
  const at=shape.getAttribute("position"), one=new THREE.BufferGeometry(), spots=new Float32Array(3*at.count), shades=new Float32Array(3*at.count);
  for (let i=0;i<at.count;i++) { spots.set(place?.(i) ?? [at.getX(i),at.getY(i),at.getZ(i)],3*i); tone(i).toArray(shades,3*i); }
  one.setAttribute("position",new THREE.BufferAttribute(spots,3));
  one.setAttribute("color",new THREE.BufferAttribute(shades,3));
  one.setIndex(shape.index);
  one.computeVertexNormals();
  return new THREE.Mesh(one,painted({side:THREE.DoubleSide}));
}

const POSED: Record<string, (painter: Painter) => Sitter | Promise<Sitter>>={
  // Somebody sits in this one, who is drawn on another page.
  "vesper/giant":()=>oldOne("vesper-sun"),
  "vesper/deckchair":()=>({object:deckchair(),eye:FROM_ASIDE}),
  "plume/deckchair":chair,"yon/deckchair":chair,"hither/deckchair":chair,
  // The old one on Plume is mostly garden by now, and its head and its rattle are outside.
  "plume/giant":()=>giant("plume-old"),
  /** It only bends for somebody who is near. Its three stalks lean farther out than they do, or its pods would be one. */
  "plume/source"(painter) {
    const {object,show}=painter.source!(), root=object.children.find(part=>part instanceof THREE.Bone)!;
    show(true,{...NOW,focus:new THREE.Vector3(4,0,0)});
    for (const {quaternion} of root.children) quaternion.multiply(quaternion.clone());
    return {object,eye:new THREE.Vector3(1,.22,.07).normalize()};
  },
  "umbra/regular":painter=>({object:model(painter,"regular"),eye:new THREE.Vector3(-.3,.5,-1).normalize()}),
  /** Closer together than they sit, or there would be more snow than frogs. Here they look up, for once. */
  "thaw/clink"(painter) {
    const object=busy(painter,"clink");
    object.children.forEach((one,i)=>{ one.position.multiplyScalar(.52); one.rotation.y=.75+.5*Math.sin(i*2.1); });
    return {object};
  },
  /** Many moths are many dots. These are seven, near enough to count their wings. */
  "vesper/embers"() {
    const object=new THREE.Group(), shape=moth(true), shade=shape.getAttribute("shade"), side=shape.getAttribute("side"), at=shape.getAttribute("position");
    const one=toned(shape,i=>new THREE.Color(shade.getX(i),shade.getY(i),shade.getZ(i)),i=>{
      // Its wings are half up, as they are most of the time.
      const out=Math.abs(at.getX(i)), up=side.getX(i) ? .55 : 0;
      return up ? [side.getX(i)*out*Math.cos(up),at.getY(i)+out*Math.sin(up),at.getZ(i)] : [at.getX(i),at.getY(i),at.getZ(i)];
    });
    for (let i=0;i<7;i++) {
      const next=one.clone(), out=.15*Math.sqrt(i+.3);
      next.position.set(out*Math.sin(i*2.4),.07*i-.05*(i%3),out*Math.cos(i*2.4));
      next.rotation.set(.75-.3*Math.sin(i*4),.6+.5*Math.sin(i*1.7),.4*Math.cos(i*3),"YXZ");
      next.scale.setScalar(1-.05*i);
      object.add(next);
    }
    return {object};
  },
  /** One is up, and one is on the way. */
  "vesper/burrow"() {
    const object=new THREE.Group(), {heap,one}=family(), fur=one.getAttribute("color");
    heap.traverse(part=>{ if (part instanceof THREE.Mesh) part.material=matte(0x8a6a58); });
    // What is still in the ground is not in the picture.
    const at=one.getAttribute("position"), coat=(i: number)=>new THREE.Color(fur.getX(i),fur.getY(i),fur.getZ(i)).multiplyScalar(1.5), sunk=(low: number)=>toned(one,coat,i=>[at.getX(i),Math.max(low,at.getY(i)),at.getZ(i)]);
    const up=sunk(.02), down=sunk(.27), next=heap.clone();
    next.position.set(.62,0,-.5);
    down.position.set(.62,-.27,-.5);
    down.rotation.y=.7;
    up.position.set(.02,-.03,0);
    object.add(heap,next,up,down);
    return {object,eye:new THREE.Vector3(.35,.22,1).normalize()};
  },
  /** It is mostly shadow. Here it runs, because then one can see how it is made. */
  "vesper/shadeling"() {
    const shape_=shadelingShape(true), eye=shape_.getAttribute("eye"), at=shape_.getAttribute("position");
    const object=toned(shape_,i=>new THREE.Color(eye.getX(i)>.5 ? 0xf6e2b0 : 0x3a2f4e),i=>[at.getX(i),at.getY(i)+.03*Math.sin(at.getZ(i)*8+1),at.getZ(i)*1.15]);
    return {object:new THREE.Group().add(object),eye:new THREE.Vector3(1,.45,.8).normalize()};
  },
  /** On paper the whole sky does not fit into its back. */
  "vesper/mirror-beetle"() {
    const shape_=beetle(2), made=shape_.getAttribute("made");
    return {object:new THREE.Group().add(toned(shape_,i=>new THREE.Color(made.getX(i)>.8 ? 0xd9d3cc : made.getX(i)>.4 ? 0x8c8480 : 0x3b322e))),eye:new THREE.Vector3(.8,.75,1).normalize()};
  },
  /** In the dark one sees two eyes and nothing else. On paper it is the other way round, unless somebody helps. */
  "umbra/hush"(painter) {
    const object=busy(painter,"hush"), both: THREE.Mesh[]=[];
    object.traverse(part=>{ if (part instanceof THREE.Mesh && part.material.color.getHex()===0xe8d6a0) both.push(part); });
    for (const eye of both) eye.updateMatrix();
    eyes(both[0]!.parent!,both,{grow:2.4,irises:[0xe8d6a0],slit:false});
    return {object};
  },
  /** Only its shelf. The rest of the picture would be rack. Its rattle hangs over the edge. */
  "hall/snake-rack"() {
    const {object}=sleeper(.33), steel=matte(0x8b959b,{roughness:.4});
    put(object,new THREE.BoxGeometry(.8,.06,.62),steel,0,-.031,0);
    for (let i=0;i<3;i++) put(object,new THREE.BoxGeometry(.018,.018,.01),matte(0xffa04a),-.36+.045*i,-.031,.312);
    return {object,eye:new THREE.Vector3(.35,.75,1).normalize(),reach:1.5};
  },
  /** Clear enough to see how much old air is in it, and how it lies in strings. */
  "thaw/source"(painter) {
    const {object}=source(painter.source!()), ice=matte(0xb4d8ea,{transparent:true,opacity:.55,roughness:.2}), silver=matte(0xffffff,{emissive:0x9fb8c4,emissiveIntensity:.5});
    let air: THREE.InstancedMesh | undefined;
    object.traverse(part=>{
      if (part instanceof THREE.InstancedMesh) { part.visible=false; air=part; }
      // One sees through the near side of it, and paper has no far side.
      else if (part instanceof THREE.Mesh && part.visible) { part.visible=part.material.side!==THREE.BackSide; part.material=ice; }
    });
    const place=new THREE.Matrix4();
    for (let i=0;i<air!.count;i++) {
      air!.getMatrixAt(i,place);
      // Those that would be on their way out have not set off.
      if (place.getMaxScaleOnAxis()>.5) continue;
      const one=put(object,new THREE.SphereGeometry(1.35,14,10),silver);
      place.decompose(one.position,one.quaternion,one.scale);
      one.scale.y*=.6;
    }
    return {object,inner:.8};
  },
  /** With the Regular in it, up to the neck. Its rattle is out of the water, and off duty. A frog waits for its turn. */
  async "thaw/spring"() {
    const bather=await snake(REGULAR), object=new THREE.Group(), stone=matte(0x8d8a84), guest=frog(), cloth=towel(.12), WATER=.5;
    put(object,new THREE.CylinderGeometry(1.5,1.7,WATER,48),matte(0xc9824e),0,WATER/2-.02,0);
    put(object,new THREE.CylinderGeometry(1.36,1.36,.02,48),matte(0x67bfa8),0,WATER,0);
    // With a gap behind its rattle, which is the way in.
    for (let i=0;i<15;i++) if (i!==9 && i!==10) {
      const turn=i*Math.PI*2/15;
      put(object,rock(.2+.05*((i*7)%4)/3,i+3,{color:0x8d8a84,top:0xb4b0a6,cut:.3,detail:3}),stone,1.55*Math.sin(turn),WATER-.02,1.55*Math.cos(turn));
    }
    const hat=towel(.17);
    hat.position.copy(bather.spine![0]!).add(new THREE.Vector3(.03,.1,.02));
    cloth.position.set(0,.36,.09);
    guest.group.add(cloth);
    guest.freeze(0);
    guest.group.scale.setScalar(.8);
    guest.group.position.set(1.32,WATER+.12,.75);
    guest.group.rotation.y=-1.9;
    object.add(bather.object,hat,guest.group);
    return {...bather,object,spine:undefined,eye:new THREE.Vector3(.25,.42,1).normalize()};
  },
  /** Its thread is much longer. */
  "vesper/kite"() {
    const object=new THREE.Group(), shape_=flyer(true,false), own=shape_.getAttribute("own"), dark=new THREE.Color(0x4a1c26), rim=new THREE.Color(0xf2a25a);
    const animal=toned(shape_,i=>{
      const kind=own.getW(i), out=Math.abs(own.getZ(i))/SPAN, eye=Math.hypot((own.getX(i)+.3)/.3,(Math.abs(own.getZ(i))-1.02)/.3);
      if (kind>.5) return kind>1.5 && kind<2.5 && Math.abs(own.getZ(i))>.05 ? rim : dark;
      return eye<.5 ? dark : eye<1.1 ? new THREE.Color(0xf6e2b8) : new THREE.Color().lerpColors(dark,rim,Math.min(1,out*2.6));
    },i=>{
      const [x,y,z,kind]=[own.getX(i),own.getY(i),own.getZ(i),own.getW(i)], out=Math.abs(z)/SPAN, back=Math.max(0,-.85-x);
      return kind<.5 ? [x,y+.55*out*out,z*(1-.06*out)] : kind<2.5 ? [x*.8,y-.1*back*back,z+.28*Math.sin(back*2)*Math.min(1,back)] : [x,y,z];
    });
    animal.position.set(-1.1,3.4,0);
    // It leans back, so that one sees it as those below it do.
    animal.rotation.z=1.02;
    object.add(animal);
    put(object,rock(.55,14,{color:0x6b4a42,top:0x9a7360,detail:3}),painted(),0,.2,0);
    put(object,limb([[0,.6,0],[-.2,1.8,0],[-1,3.3,0]],.012,.012,4,10),matte(0xe8dcc8));
    return {object,eye:new THREE.Vector3(1,.12,.42).normalize()};
  },
  /** Nobody has ever seen one. So this is what there is to see: a piece of the lake, and lights that go by below it, two after one another. */
  "vesper/singer"() {
    const object=new THREE.Group(), ice=matte(0xa9d2e6,{transparent:true,opacity:.42,roughness:.2,side:THREE.DoubleSide}), white=matte(0xf4fbff,{roughness:1});
    const slab=new THREE.CylinderGeometry(1.5,1.44,.13,46,1), spots=slab.attributes.position!;
    for (let i=0;i<spots.count;i++) { const turn=Math.atan2(spots.getX(i),spots.getZ(i)), out=1+.07*Math.sin(turn*3+1)+.05*Math.sin(turn*7)+.035*Math.sin(turn*13+2); spots.setX(i,spots.getX(i)*out*1.05); spots.setZ(i,spots.getZ(i)*out*.95); }
    slab.computeVertexNormals();
    put(object,slab,ice,0,1.5,0);
    for (const line of [[[-1.4,0,.25],[-.8,0,.0],[-.1,0,.2],[.6,0,-.1],[1.45,0,.05]],[[-.1,0,.2],[-.3,0,.7],[-.1,0,1.25]],[[.6,0,-.1],[.45,0,-.6],[.8,0,-1.2]],[[-.8,0,0],[-.95,0,-.45],[-.6,0,-1]]] as [number,number,number][][]) put(object,limb(line,.013,.007,5),white,0,1.57,0);
    // Two long ones, seen by their lights: the one in front is large, and each behind it is smaller.
    for (const [who,color] of [0x35c8b4,0x6f9cf0].entries()) for (let k=0;k<7;k++) {
      const lamp=matte(color,{emissive:color,emissiveIntensity:.5}), big=(k ? .085-.008*k : .15)*(1-.2*who), one=new THREE.Group();
      put(one,new THREE.SphereGeometry(big,16,12),lamp);
      for (let r=0;r<10;r++) { const turn=r*Math.PI/5+.2*k, long=big*(r%2 ? .55 : .95), ray=put(one,new THREE.ConeGeometry(.011,long,5),lamp,Math.sin(turn)*(big*1.45+long/2),Math.cos(turn)*(big*1.45+long/2),0); ray.rotation.z=-turn; }
      one.position.set((who ? -1.15 : 1.05)+(who ? .37 : -.37)*k,(who ? .28 : .82)+.13*Math.sin(k*.95+who*2.2),.75);
      one.rotation.set(-.45,.32,0);
      object.add(one);
    }
    return {object,eye:new THREE.Vector3(.33,.5,1).normalize()};
  },
  /** Its ice shows whatever stands behind it, and on paper that is nothing. So here it is blue where it is thick, and white at each tip. */
  "vesper/ice-tree"() {
    const tree=new THREE.Group(), thick=new THREE.Color(0x6fa8cc), tip=new THREE.Color(0xf2faff);
    // From far away it has fewer feathers, and each is larger, as a pen would have them.
    (iceTree(3)().userData.far as THREE.Object3D).traverse(part=>{
      if (!(part instanceof THREE.Mesh)) return;
      const shape=part.geometry as THREE.BufferGeometry, out=shape.getAttribute("uv");
      tree.add(toned(shape,i=>thick.clone().lerp(tip,out.getX(i)>1.5 ? .1 : out.getY(i))));
    });
    return {object:tree,eye:new THREE.Vector3(1,.12,.55).normalize(),inner:.12};
  },
  /** A bell's skin is a trick of the light. On paper it is glass. */
  "vesper/source"(painter) {
    const {object}=source(painter.source!());
    object.traverse(part=>{ if (part instanceof THREE.Mesh && part.material.userData.alone) part.material=matte(0x5fc4b2,{transparent:true,opacity:.62,side:THREE.DoubleSide,roughness:.3}); });
    return {object};
  },
};

// ---- Everybody else ----

function source({object,show}: Source): Sitter {
  show(true,NOW);
  return {object};
}

/** Thaw keeps its summer to itself, except for a portrait. */
function inBloom(draw: () => void) {
  const was=season.bloom.value;
  season.bloom.value=1;
  draw();
  season.bloom.value=was;
}

async function native(world: string,model: string): Promise<Sitter | null> {
  if (model==="diamondback") return snake({});
  if (world==="valley") return ALIVE[model]?.() ?? (VALLEY[model] ? {object:VALLEY[model]()} : null);
  const painter=PAINTERS[world];
  if (!painter) return null;
  const posed=POSED[world+"/"+model];
  if (posed) return posed(painter);
  if (model==="giant") return giant(Object.keys(FINISHES).find(finish=>finish.startsWith(world)) ?? "");
  if (model==="plume-glider") return glider(model);
  if (model==="vesper-sun") return sidewinder(model);
  if (model==="vesper-dark") return heater(model);
  if (FINISHES[model]) return snake({finish:model});
  if (model==="source") return painter.source ? source(painter.source()) : null;
  if (painter.creatures?.[model]) return {object:busy(painter,model)};
  const kind=painter.models[model], one=Array.isArray(kind) ? kind[0] : kind;
  return one ? {object:one()} : null;
}

/** Three butterflies close together, each with its wings half open. */
function ribbon() {
  const all=new THREE.Group();
  for (const [i,kind] of KINDS.entries()) {
    const {one,wings}=butterfly(kind);
    for (const {hinge,side} of wings) hinge.rotation.z=side*.32;
    one.position.set([-.13,.02,.15][i]!,[.05,-.13,.06][i]!,.02*i);
    one.rotation.set(1.05,[.5,-.25,-.55][i]!,[.25,0,-.3][i]!);
    all.add(one);
  }
  return all;
}
/** Five fireflies on their way up. */
function lantern() {
  const all=new THREE.Group();
  for (let i=0;i<5;i++) {
    const {one,wings}=firefly(), out=.052*Math.sqrt(i);
    for (const {lid,blade,side} of wings) { lid.rotation.set(-.5,side*-.75,side*.55,"YXZ"); blade.rotation.z=side*.4; }
    one.position.set(out*Math.sin(i*2.4+.4),.032*i-.06,out*Math.cos(i*2.4+.4));
    one.rotation.set(-.3,i*1.9-.6,.2*Math.sin(i*3));
    all.add(one);
  }
  return all;
}
/** On the bottom of its sea, with every leg out. */
function crawler() {
  const {group,parts,legs}=trilly();
  let back=0;
  for (const [i,part] of parts.entries()) part.position.z=back-=GAPS[i]!;
  for (const {hinge,side,i} of legs) hinge.rotation.y=side*.3*Math.sin(i*.9);
  group.position.z=.17;
  return group;
}
/** In its coil like any of them, and with its kerchief on. */
async function hatchling(): Promise<Sitter> {
  const animal=await sit(NOODLE,made,{pet:true}), cloth=kerchief();
  cloth.follow(animal.motion);
  animal.object.add(cloth.object);
  return {...posed(animal,NOODLE,1.5),done:()=>animal.dispose()};
}
const PETS: Record<string, () => Sitter | Promise<Sitter>>={
  noodle:hatchling,
  raven:()=>alive(raise("raven",{...PLACE,quality:made}),0,0),
  canary:()=>alive(raise("canary",{...PLACE,quality:made}),0,0),
  fox:()=>alive(raise("fox",{...PLACE,quality:made}),0,0),
  packrat:()=>alive(raise("packrat",{...PLACE,quality:made}),0,0),
  frog:()=>alive(raise("frog",{...PLACE,quality:made}),0,0),
  butterflies:()=>({object:ribbon()}),
  fireflies:()=>({object:lantern()}),
  trilobite:()=>({object:crawler()}),
  wisp:()=>({object:stella().face}),
};
function pet(id: string): Sitter | null | Promise<Sitter> {
  if (PETS[id]) return PETS[id]();
  const one=FAR_COMPANIONS[id]?.();
  one?.tick(.4,false);
  return one ? {object:one.group} : null;
}

/** A few things on a table together. Each is made as large as it says, and stands where it says. */
function together(...things: [one: THREE.Object3D, large: number, x: number, z: number, turn: number][]) {
  const all=new THREE.Group(), box=new THREE.Box3(), size=new THREE.Vector3();
  for (const [one,large,x,z,turn] of things) {
    const stand=new THREE.Group();
    stand.add(one);
    stand.rotation.y=turn;
    box.setFromObject(stand).getSize(size);
    stand.scale.setScalar(large/Math.max(size.x,size.y,size.z));
    const {min,max}=box.setFromObject(stand);
    stand.position.set(x-(min.x+max.x)/2,-min.y,z-(min.z+max.z)/2);
    all.add(stand);
  }
  return all;
}
/** A sheet of paper with a few lines on it, pinned to a board. */
function notice() {
  const one=new THREE.Group(), ink=matte(0x3a3028), wood=matte(0x9a7046);
  put(one,new THREE.BoxGeometry(.62,.8,.03),wood,0,.4,0);
  put(one,new THREE.BoxGeometry(.46,.6,.012),matte(0xf6efdc),0,.4,.022);
  put(one,new THREE.SphereGeometry(.018,12,8),matte(0xb8382c),0,.67,.035);
  for (let i=0;i<6;i++) put(one,new THREE.BoxGeometry(i ? .34-.05*(i%3) : .22,i ? .014 : .034,.006),ink,i ? -.025*(i%3) : 0,.6-.075*i,.03);
  one.rotation.x=-.12;
  return one;
}
/** A tray with six places, a label for each, and nothing in it yet. */
function tray() {
  const one=new THREE.Group(), wood=matte(0x9a7046), felt=matte(0x55684f), paper=matte(0xf6efdc);
  put(one,new THREE.BoxGeometry(1.5,.04,1.04),felt,0,.02,0);
  for (const z of [-.52,0,.52]) put(one,new THREE.BoxGeometry(1.56,.2,.05),wood,0,.1,z);
  for (const x of [-.76,-.255,.255,.76]) put(one,new THREE.BoxGeometry(.05,.2,1.04),wood,x,.1,0);
  for (const x of [-.51,0,.51]) for (const z of [-.36,.16]) put(one,new THREE.BoxGeometry(.26,.012,.12),paper,x,.05,z);
  return one;
}
/** The stones on the hill, in their grass, with the rattle in the floor awake. */
function hill() {
  const {object,glow}=stoneRing();
  glow.emissiveIntensity=1.6;
  put(object,new THREE.CylinderGeometry(3.7,3.8,.3,48),matte(0x7d9a4c),0,-.13,0);
  return object;
}
const COVERS: Record<string, () => THREE.Object3D>={
  beyond:hill,
  finds:()=>together([tray(),1.5,0,0,0]),
  camp:()=>together([lying("satchel",""),1,0,0,0],[lying("lamp",""),.62,.62,.34,0],[lying("canteen",""),.46,-.55,.42,.3],[lying("rope",""),.5,.12,.66,0]),
  // The first of them begins with a notice about a red mitten.
  stories:()=>together([lying("lamp",""),1,-.25,0,0],[notice(),1.05,.55,-.1,-.2],[mitten(undefined,{left:true}),.66,.2,.55,.3]),
};

/** Whatever lies on a table to be drawn is seen a little from above. */
const LYING=new THREE.Vector3(-.35,.32,1).normalize();
/** Far enough above to see what is inside. */
const OVER=new THREE.Vector3(-.3,.85,1).normalize();
const THINGS: Record<string, (id: string) => Sitter | null | Promise<Sitter | null>>={
  pet,
  find:id=>FIND_IDS.includes(id) ? {object:findModel(id),eye:LYING} : null,
  cover:id=>COVERS[id] ? {object:COVERS[id](),eye:id==="beyond" || id==="finds" ? OVER : LYING} : null,
  story:piece,
  form(id) {
    const {palette,pattern}=leadFor(id)!;
    return snake({palette,pattern,markSeed:7*Number(id.slice(-1))});
  },
  /** With the stopper and the cord that it has on a belt, and with glass that ink can hold on to. */
  vial(id) {
    const object=vial(VIALS[id] ?? CLEAR), brass=matte(0xd0a660,{roughness:.4}), cord=matte(0xc9ae7c), glass=matte(0xd6e8ea,{transparent:true,opacity:.5,roughness:.2});
    const [liquid,...round]=object.children as THREE.Mesh[];
    for (const part of round) part.material=glass;
    if (id==="empty") liquid!.removeFromParent();
    put(object,new THREE.CylinderGeometry(.0125,.0105,.014,16),brass,0,.066,0);
    put(object,new THREE.TorusGeometry(.0125,.0028,8,20),brass,0,.06,0).rotation.x=Math.PI/2;
    put(object,limb([[0,.072,0],[.012,.094,0],[.004,.112,.004],[-.011,.1,.004],[-.004,.073,0]],.0024,.0024,6),cord);
    return {object,eye:new THREE.Vector3(.2,.16,1).normalize()};
  },
  /** From above, where a hand would not see that a tin has an inside. */
  medicine(id) {
    const object=inHand(id);
    object.traverse(part=>{ if (part instanceof THREE.Mesh) for (const material of [part.material].flat()) material.side=THREE.DoubleSide; });
    return {object,eye:new THREE.Vector3(.35,.75,1).normalize()};
  },
  gear(id) {
    const [,item,look]=/^([a-z]+)-(.*)$/.exec(id)!;
    return {object:lying(item!,look==="plain" ? "" : look!),eye:LYING};
  },
};

/** Whoever goes by this name. Nobody, if there is no such model. */
export async function sitter(name: string): Promise<Sitter | null> {
  const [,kind,id]=/^([a-z]+)-(.*)$/.exec(name)!;
  if (THINGS[kind!]) return THINGS[kind!]!(id!);
  const who=await native(kind!,id!);
  return who && {eye:ASIDE[id!],inner:FINE[id!],during:kind==="thaw" ? inBloom : undefined,...who};
}

/** What lies on the trail, and who walks along with a player. */
export const SMALL=[...FIND_IDS.map(id=>"find-"+id),...new Set([...Object.keys(companions),...Object.keys(FAR_COMPANIONS)].map(id=>"pet-"+id))];
