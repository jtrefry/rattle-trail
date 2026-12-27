// Copyright 2026 James Trefry
// SPDX-License-Identifier: MIT

// The five companions that Procedural Animals can build: a fox, a raven, a
// canary, a pack rat, and a frog. Each has a coat of its own. Many players may
// have one, and a phone draws them all, so each comes in lighter versions too.
import * as THREE from "three";
import type { Animal, CreateAnimalOptions } from "procedural-animals";
import { createAnimal, versionsOf } from "../hatch.ts";
import type { Coat } from "../hatch.ts";
import { phone } from "../worlds/painter.ts";

/** One corner of the skin, in meters of an animal of the usual size: which way it faces, what it is made of, and the bone that moves it. Where it is and its stuff may be changed. */
interface Spot { x: number; y: number; z: number; stuff: number; readonly up: number; readonly bone: string;
  /** How far out it is moved. */
  out: number }
/** What a corner can be made of, by the package's numbers. */
const FUR=0, BARE=3, HORN=5, SCALES=6, FEATHER=9, QUILL=10;

interface Body extends Pick<CreateAnimalOptions, "variant" | "sex" | "age" | "seed"> {
  species: string;
  /** How large it is beside others of its kind, and how far it reaches from its middle, in meters. */
  size: number;
  reach: number;
  /** What else is unusual about its shape. */
  overrides?: Record<string, unknown>;
  /** Whether one sees single hairs from near. */
  hairy?: boolean;
  /** How plainly one sees the edge of each feather. */
  edges?: number;
  paint?(at: Spot,tint: THREE.Color): void;
}
export type Kind="fox" | "raven" | "canary" | "packrat" | "frog";

const soft=THREE.MathUtils.smoothstep, color=(hex: number)=>new THREE.Color(hex);
/** Make something about a place on its body larger. */
const larger=(k: number,c: readonly number[],r0: number,r1: number)=>({type:"scaleAbout",c,k,r0,r1});
/** The middle of the head of a crow, and of its throat, and where its bill begins and how high that is. */
const HEAD=[0,.305,.105], THROAT=[0,.262,.1], BILL={y:.29,z:.135};
/** Another bill for it: so much longer, and so much higher. */
function bill(at: Spot,long: number,high: number) {
  const past=at.z-BILL.z;
  if (past<=0 || at.y<.25) return;
  at.z=BILL.z+past*long;
  at.y=BILL.y+(at.y-BILL.y)*(1+(high-1)*soft(past,0,.012));
}
const COAL=color(0x24262d), SHEEN=color(0x47506c), YELLOW=color(0xf6c628), LEMON=color(0xffe27a), OLIVE=color(0x6f6a2a), PINK=color(0xe2a184),
  BUFF=color(0xb9a27f), ASH=color(0x857f78), WHITE=color(0xece6da), SHELL=color(0xb08d7e), ROSE=color(0xc98f83), MOSS=color(0x5f9a34), DEEP=color(0x2f5a24), BUTTER=color(0xe9dc92);

const BODIES: Record<Kind, Body>={
  // Red, with four black socks. The package's own fox needs nothing else.
  fox:{species:"fox",variant:"red",sex:"female",age:"adult",seed:11,size:1,reach:.8,hairy:true},
  // A raven is a third larger than a crow, with a heavier bill, a shaggy throat, and a shine of blue.
  raven:{species:"crow",variant:"carrion",sex:"male",age:"adult",seed:4,size:1.34,reach:.75,edges:.8,
    overrides:{gloss:1.3,wear:0,warps:[larger(1.14,THROAT,.03,.06)]},
    paint(at,tint) { bill(at,1.34,1.3); if (at.stuff===FEATHER || at.stuff===QUILL) tint.copy(COAL).lerp(SHEEN,.5*soft(at.up,-.1,.9)); }},
  // A canary is a crow of a finger's length, with a round head and next to no bill.
  canary:{species:"crow",variant:"american",sex:"female",age:"adult",seed:9,size:.56,reach:.4,edges:.12,
    overrides:{gloss:.5,wear:0,warps:[larger(1.24,HEAD,.05,.08),{type:"legs",k:.82,top:.12},{type:"girth",k:1.1,cy:.16,z0:-.08,z1:.1,fade:.04}]},
    paint(at,tint) {
      const {x,y,z,up,stuff}=at;
      bill(at,.6,.8);
      if (stuff===HORN || stuff===SCALES || y>.27 && z>BILL.z+.006) tint.copy(PINK);
      else if (stuff===QUILL) tint.copy(YELLOW).lerp(OLIVE,.35+.45*soft(Math.abs(x),.1,.24));
      else if (stuff===FEATHER) tint.copy(YELLOW).lerp(LEMON,.8*(1-soft(up,-.6,.3))).lerp(OLIVE,.38*soft(up,.35,.95)*(1-soft(z,.05,.09))*soft(y,.14,.2));
    }},
  // A bushy-tailed wood rat: gray and buff, white below, with large ears and white feet.
  packrat:{species:"rat",variant:"agouti",sex:"male",age:"adult",seed:8,size:1.95,reach:.62,hairy:true,overrides:{ear:1.5,earWidth:1.35,muzzle:.86,headWidth:1.12,tail:.86,tailThick:1.25,whisker:.55},
    paint(at,tint) {
      const {x,y,z,up,stuff,bone}=at;
      if (bone.startsWith("ear")) tint.copy(SHELL);
      else if (stuff===SCALES && bone.startsWith("tail")) {
        // A real rat's tail has scales. This one has hair, and more of it towards the end.
        at.stuff=FUR;
        at.out=.012*soft(-z,.085,.13)*(1-.8*soft(-z,.165,.186));
        tint.copy(ASH).lerp(BUFF,.35).lerp(WHITE,.8*(1-soft(up,-.7,-.1)));
      } else if (stuff===FUR) tint.copy(BUFF).lerp(ASH,.7*soft(y,.055,.09)).lerp(WHITE,1-soft(y,.026+.012*soft(Math.abs(x),.01,.03),.046));
      else if (stuff===4) tint.copy(ROSE);
      else if (stuff===BARE) tint.lerp(ROSE,.4);
    }},
  // A pond frog as green as they come, with a pale belly.
  frog:{species:"frog",variant:"bullfrog",sex:"female",age:"adult",seed:3,size:1.7,reach:.55,
    paint({y,up,stuff},tint) { if (stuff===7) tint.lerp(MOSS,.8*soft(up,-.3,.3)).lerp(DEEP,.35*soft(up,.7,1)*soft(y,.05,.065)).lerp(BUTTER,.7*(1-soft(up,-.8,-.2))); }},
};
/** About how many triangles it has when it is near, a few steps away, and far off. */
const GOALS=[5200,2200,700];
/** From this many points of the page across the body each of them is drawn, and the hair on it from the first. */
const FROM=phone ? [Infinity,150,46] : [230,90,34];

/** Give a body the coat that is its own. */
function dress({size,paint}: Body,{pos,nrm,tint,coat,comb,nV,skinIndex,skinWeight,bones}: Coat) {
  if (!paint) return;
  const one=new THREE.Color();
  // How the hair on the back is, for skin that had none.
  let back=0;
  for (let i=0;i<nV;i++) if (tint[i*4+3]===FUR && (tint[back*4+3]!==FUR || pos[i*3+1]!>pos[back*3+1]!)) back=i;
  for (let i=0;i<nV;i++) {
    const at=i*3, dye=i*4, most=[0,1,2,3].reduce((a,b)=>skinWeight[dye+b]!>skinWeight[dye+a]! ? b : a);
    const spot: Spot={x:pos[at]!/size,y:pos[at+1]!/size,z:pos[at+2]!/size,up:nrm[at+1]!,stuff:tint[dye+3]!,bone:bones[skinIndex[dye+most]!]!.name,out:0};
    paint(spot,one.setRGB(tint[dye]!,tint[dye+1]!,tint[dye+2]!));
    if (spot.stuff!==tint[dye+3]) {
      coat.copyWithin(dye,back*4,back*4+4);
      comb.set([0,0,-1],at);
    }
    tint.set([one.r,one.g,one.b,spot.stuff],dye);
    [spot.x,spot.y,spot.z].forEach((v,k)=>{ pos[at+k]=(v+nrm[at+k]!*spot.out)*size; });
  }
}

/** With a `quality` it is as fine as the package can make it, for a portrait, and without whiskers: no pen is as fine as those. */
export async function raise(kind: Kind,options: Pick<CreateAnimalOptions, "ground" | "water" | "position" | "heading" | "quality">): Promise<Animal> {
  const body=BODIES[kind], {species,size,reach,variant,sex,age,seed,overrides}=body, portrait=options.quality!==undefined;
  const animal=await createAnimal(species,{quality:"low",castShadow:true,receiveShadow:true,...options,variant,sex,age,seed,overrides:{...overrides,size,...(portrait ? {whisker:.01} : {})}},{name:kind,goals:portrait ? [] : GOALS,paint:shape=>dress(body,shape)});
  if (!body.hairy) animal.setCoverings(false);
  if (body.edges!==undefined) (animal as unknown as { render: { uniforms: Record<string, THREE.IUniform> } }).render.uniforms.uFeatherEdge!.value=body.edges;
  if (!portrait) drawBySize(animal,reach);
  return animal;
}

const size=new THREE.Vector2(), eye=new THREE.Vector3();
/** Draw it as finely as it is seen, and not at all when it is out of the picture. */
function drawBySize(animal: Animal,reach: number) {
  const layer=(name: string)=>animal.object.children.find(one=>one.name===name) as THREE.Mesh, base=layer("base"), hair=layer("shells");
  const ball=new THREE.Sphere(new THREE.Vector3(),reach), versions=versionsOf(animal);
  // It moves by itself, so its place is not that of its meshes.
  ball.center=animal.position;
  base.geometry.boundingSphere=hair.geometry.boundingSphere=ball;
  base.frustumCulled=hair.frustumCulled=true;
  let wide=0, fine=true;
  base.onBeforeRender=(renderer,_scene,camera)=>{
    const target=renderer.getRenderTarget(), high=target ? target.height/renderer.getPixelRatio() : renderer.getSize(size).y;
    const across=2*reach*camera.projectionMatrix.elements[5]!*high/2/Math.max(.05,eye.setFromMatrixPosition(camera.matrixWorld).distanceTo(ball.center));
    wide=Math.max(wide,across);
    const at=FROM.findIndex(from=>across>=from), [from,many]=versions[at<0 ? versions.length-1 : at+1]!;
    for (const {geometry} of [base,hair]) geometry.setDrawRange(from,many);
  };
  base.onBeforeShadow=()=>base.geometry.setDrawRange(...versions.at(-2)!);
  // Hair, and eyes that shine, are for whoever is near. The others have painted ones.
  const update=animal.update;
  animal.update=function (dt) {
    const near=wide>FROM[0]!*(fine ? .85 : 1);
    if (wide && near!==fine) this.setQuality((fine=near) ? "low" : "crowd");
    wide=0;
    return update.call(this,dt);
  };
}
