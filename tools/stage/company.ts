// Copyright 2026 James Trefry
// SPDX-License-Identifier: MIT

// The game's own picture with hikers in it, and no server. `openStage` opens
// this page for `company:true`. A test sends somebody to a far world and back
// here, and counts what the graphics card still holds.
import type { State } from "../../src/client/world.ts";
import type { Hiker, There } from "../../src/client/api.ts";

/** Every picture that is on the graphics card. The game asks for each of them here. */
const pictures=new Set<WebGLTexture>(), {createTexture,deleteTexture}=WebGL2RenderingContext.prototype;
WebGL2RenderingContext.prototype.createTexture=function() { const one=createTexture.call(this); pictures.add(one); return one; };
WebGL2RenderingContext.prototype.deleteTexture=function(one) { if (one) pictures.delete(one); deleteTexture.call(this,one); };

const { createWorld } = await import("../../src/client/world.ts");
const world=createWorld(document.querySelector("canvas")!,{tone() {},rustle() {},shake() {},play() {},hush() {},body() {}} as unknown as Parameters<typeof createWorld>[1],null);
const BODIES=["Male_Adult_01","Female_Adult_01","Gardener_Male_01","Female_Adult_02"];
const LOOK={height:100,skin:"#b98263",hair:"#2f241d",shirt:"#7a5a3c",pants:"#4a4a42",boots:"#3a2a20",pack:"#5c6b48"};
const common={stance:"stand",water:null,sprinting:false,jumping:false,jumpUntil:0,bites:0,flungAt:0,pick:false,miningUntil:0};
const there=(id: string)=>({id,phase:0,dials:[-200,-300,140],creatures:world.realm()?.creatures.map(()=>[0,1e5,0]) ?? [],full:[],scenes:[],known:[],marks:[],acts:[],ropes:[],caches:[],wind:[0,0],haven:false} as unknown as There);

const company={
  /** Go to a far world, or home with null. True once it can be drawn. */
  enter(id: string | null) { const you={...common,id:"me",x:0,z:0,there:id ? there(id) : null}; world.enter(you as never); return Boolean(world.realm()) || !id; },
  /** Draw one moment, with this many hikers near. */
  draw(id: string | null,x: number,z: number,many: number) {
    const hikers=Array.from({length:many},(_,i)=>({...common,id:`${id}-${i}`,name:"",x:x+2*i-many,z:z+3,facingX:0,facingZ:1,look:{...LOOK,body:BODIES[i%BODIES.length]!}} as unknown as Hiker));
    const you={...common,id:"me",name:"",role:"hiker",x,z,facingX:0,facingZ:1,look:{...LOOK,body:BODIES[0]!},there:id ? there(id) : null,snake:null,gear:[],collected:[],strikes:{},kit:{hand:"",cuts:0,tools:false,flax:false,rod:false,busy:0,fedUntil:0},guide:{owned:[],earned:[],clues:[],hints:{},pressure:1}};
    world.render({you,view:{type:"view",you,day:.4,hikers,snakes:[],newborns:[],gems:[],food:[],fish:[],tracks:[],dust:[],playing:{hikers:1+many,snakes:0}}} as unknown as State);
  },
  pictures:()=>pictures.size,
};
export type Company=typeof company;
Object.assign(window,{company});
