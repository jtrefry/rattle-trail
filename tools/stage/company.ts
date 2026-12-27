// SPDX-License-Identifier: MIT

// The game's own picture with hikers in it, and no server. `openStage` opens
// this page for `company:true`. A test sends somebody to a far world and back
// here, and counts what the graphics card still holds, what it draws, and what
// one hiker costs. It can also take the card away, as a driver does that starts
// again.
import * as THREE from "three";
import type { State } from "../../src/client/world.ts";
import type { Hiker, There } from "../../src/client/api.ts";

/** Every picture that is on the graphics card. The game asks for each of them here. */
const pictures=new Set<WebGLTexture>(), {createTexture,deleteTexture}=WebGL2RenderingContext.prototype;
WebGL2RenderingContext.prototype.createTexture=function() { const one=createTexture.call(this); pictures.add(one); return one; };
WebGL2RenderingContext.prototype.deleteTexture=function(one) { if (one) pictures.delete(one); deleteTexture.call(this,one); };
/** What the graphics card was asked to draw, with the shadows. */
const drawn={calls:0,triangles:0}, {drawElements,drawArrays,drawElementsInstanced,drawArraysInstanced}=WebGL2RenderingContext.prototype;
const counts=(kind: number,many: number,times=1)=>{ drawn.calls++; if (kind===WebGL2RenderingContext.TRIANGLES) drawn.triangles+=many/3*times; };
Object.assign(WebGL2RenderingContext.prototype,{
  drawElements(this: WebGL2RenderingContext,...how: Parameters<typeof drawElements>) { counts(how[0],how[1]); drawElements.apply(this,how); },
  drawArrays(this: WebGL2RenderingContext,...how: Parameters<typeof drawArrays>) { counts(how[0],how[2]); drawArrays.apply(this,how); },
  drawElementsInstanced(this: WebGL2RenderingContext,...how: Parameters<typeof drawElementsInstanced>) { counts(how[0],how[1],how[4]); drawElementsInstanced.apply(this,how); },
  drawArraysInstanced(this: WebGL2RenderingContext,...how: Parameters<typeof drawArraysInstanced>) { counts(how[0],how[2],how[3]); drawArraysInstanced.apply(this,how); },
});

/** Every program that the card was asked to read, and how often. */
const programs=new Map<string,number>(), texts=new WeakMap<WebGLShader,string>(), {shaderSource,linkProgram}=WebGL2RenderingContext.prototype;
WebGL2RenderingContext.prototype.shaderSource=function(shader,text) { texts.set(shader,text); shaderSource.call(this,shader,text); };
WebGL2RenderingContext.prototype.linkProgram=function(program) {
  // A card that was lost a moment ago has none.
  const text=(this.getAttachedShaders(program) ?? []).map(one=>texts.get(one)).join("");
  programs.set(text,(programs.get(text) ?? 0)+1);
  linkProgram.call(this,program);
};

/** Whether to draw also what the camera does not see. */
let whole=false;
const {intersectsObject}=THREE.Frustum.prototype;
THREE.Frustum.prototype.intersectsObject=function(object) { return whole || intersectsObject.call(this,object); };

// With smooth edges, some cards lose the color of a thing now and then while
// they are busy: it is there, in the color of the sky, for one picture. A test
// that compares pictures cannot have that.
const {getContext}=HTMLCanvasElement.prototype;
HTMLCanvasElement.prototype.getContext=function(this: HTMLCanvasElement,kind: string,how?: object) { return getContext.call(this,kind,kind==="webgl2" ? {...how,antialias:false} : how); } as typeof getContext;

// In play, whatever is new is missing until the card has read how to draw it. A test
// does not wait, so this card never says that it needs a while. And `see` draws on
// until everything is there.
const card=WebGL2RenderingContext.prototype;
card.fenceSync=()=>null;
card.getExtension=new Proxy(card.getExtension,{apply:(get,one,[name])=>name==="KHR_parallel_shader_compile" ? null : Reflect.apply(get,one,[name])});

const { createWorld } = await import("../../src/client/world.ts"), { groundHeight } = await import("../../src/client/forest.ts"), { setClock } = await import("../../src/client/clock.ts");
const canvas=document.querySelector("canvas")!;
const world=createWorld(canvas,{tone() {},rustle() {},shake() {},play() {},keep() {},hush() {},body() {}} as unknown as Parameters<typeof createWorld>[1],null);
const BODIES=["Male_Adult_01","Female_Adult_01","Gardener_Male_01","Female_Adult_02"];
const LOOK={height:100,skin:"#b98263",hair:"#2f241d",shirt:"#7a5a3c",pants:"#4a4a42",boots:"#3a2a20",pack:"#5c6b48"};
const common={stance:"stand",water:null,sprinting:false,jumping:false,jumpUntil:0,bites:0,flungAt:0,pick:false,miningUntil:0};
/** What a world works out from its clock: a calm hour by day. */
const DIALS: Record<string, number[]>={vesper:[0,-220,220],umbra:[0,.4,1],hither:[.6,.35],yon:[.6,.35]};
/** Every creature is out of sight, or beside the player. */
const there=(id: string,beside: [number, number] | null=null)=>({id,phase:.3,dials:DIALS[id] ?? [0,0,0],creatures:world.realm()?.creatures.map(()=>beside ? [...beside,0] : [0,1e5,0]) ?? [],full:[],scenes:[],known:[],found:[],marks:[],acts:[],ropes:[],caches:[],wind:[0,0],haven:false} as unknown as There);
const HANDS={hand:"",cuts:0,tools:false,flax:false,rod:false,busy:0,fedUntil:0};
/** A hiker who only stands there, but for what is said here. */
const person=(own: object,body: number)=>({...common,name:"",facingX:0,facingZ:1,look:{...LOOK,body:BODIES[body%BODIES.length]!},...own} as unknown as Hiker);

const company={
  /** Go to a far world, or home with null. True once it can be drawn. */
  enter(id: string | null) { const you={...common,id:"me",x:0,z:0,there:id ? there(id) : null}; world.enter(you as never); return Boolean(world.realm()) || !id; },
  /** Draw one moment, with this many hikers near. The player may go along with the first creature. */
  draw(id: string | null,x: number,z: number,many: number,along=false) {
    // Whoever goes along looks where the creature goes. Everybody else looks east.
    if (!along) world.faceEast();
    const hikers=Array.from({length:many},(_,i)=>person({id:`${id}-${i}`,x:x+2*i-many,z:z+3},i));
    company.see({x,z,there:id ? there(id,along ? [x+2,z] : null) : null,along:along ? {ride:0,place:0} : null},{hikers,playing:{hikers:1+many,snakes:0}});
  },
  /** Look east at these, for as many pictures, and say what the dearest of the last ten cost. The shadows are not laid in every one. `away` is how many meters to the east. */
  cost(id: string | null,x: number,z: number,others: (Partial<Hiker> & { away: number; aside?: number })[],frames=10) {
    world.faceEast();
    let most={calls:0,triangles:0};
    for (let i=0;i<frames;i++) {
      company.see({x,z,there:id ? there(id) : null},{hikers:others.map(({away,aside=0,look,...one},i)=>person({id:"other-"+i,x:x+away,z:z+aside,facingX:-1,facingZ:0,kit:HANDS,...one,look:{...LOOK,body:BODIES[i%2]!,...look}},i)),playing:{hikers:1+others.length,snakes:0}});
      if (i>=frames-10 && drawn.triangles>most.triangles) most={...drawn};
    }
    return most;
  },
  /** Draw one moment with everything that is there, also behind the camera. What cannot be drawn is among the errors of the page. */
  whole(id: string | null,x: number,z: number) { whole=true; company.draw(id,x,z,0); whole=false; },
  /** Draw one moment as the server might tell it: what is said here about the player, and whom they see. */
  see(own: { there?: There | null; [more: string]: unknown },seen: object) {
    // Whatever goes by the trail's own time sees the same hour in every picture, however long a test takes. Otherwise Vesper's sun may flash in one of them.
    if (own.there) setClock(own.there.phase*(world.realm()?.year ?? 0));
    const you={...person({id:"me",x:0,z:0},0),role:"hiker",there:null,along:null,snake:null,gear:[],collected:[],strikes:{},kit:HANDS,guide:{owned:[],earned:[],clues:[],hints:{},pressure:1},...own};
    const state={you,view:{type:"view",you,day:.4,hikers:[],snakes:[],newborns:[],gems:[],food:[],fish:[],tracks:[],dust:[],playing:{hikers:1,snakes:0},...seen}} as unknown as State;
    do {
      Object.assign(drawn,{calls:0,triangles:0});
      world.render(state);
    } while (!world.complete && !document.hidden);
  },
  person,
  /** For whoever turns the view, or comes nearer, and wants to know how high something is there. */
  world,
  ground:groundHeight,
  pictures:()=>pictures.size,
  /** How many programs the card has read for snakes so far, with their shadows, and which of all it was asked for again. */
  programs() {
    const all=[...programs], count=(some: typeof all)=>some.reduce((sum,[,times])=>sum+times,0);
    return {snakes:count(all.filter(([text])=>/uRings|uIrises|uDQ[^]*DEPTH_PACKING/.test(text))),again:all.filter(([,times])=>times>1).map(([text])=>`${/SHADER_TYPE (.*)/.exec(text)?.[1]}, ${text.length} letters`)};
  },
  /** What was asked of the card for the last picture, and that picture as 12 by 8 patches of light, from 0 to 255. Call it right after `draw`. */
  seen() {
    const small=document.createElement("canvas"), pen=small.getContext("2d",{willReadFrequently:true})!;
    small.width=12; small.height=8;
    pen.imageSmoothingQuality="high";
    // On a busy card, a copy may otherwise be taken before the picture is done.
    canvas.getContext("webgl2")!.finish();
    pen.drawImage(canvas,0,0,12,8);
    const {data}=pen.getImageData(0,0,12,8);
    return {calls:drawn.calls,light:Array.from({length:96},(_,i)=>Math.round((data[4*i]!+data[4*i+1]!+data[4*i+2]!)/3))};
  },
  /** Take the graphics card away for a moment, and give it back. It happens while nobody looks: otherwise the second time the trail would ask for less. */
  lose:()=>new Promise<void>(done=>{
    const card=(canvas.getContext("webgl2")!).getExtension("WEBGL_lose_context")!;
    Object.defineProperty(document,"hidden",{value:true,configurable:true});
    canvas.addEventListener("webglcontextlost",()=>{
      Reflect.deleteProperty(document,"hidden");
      setTimeout(()=>card.restoreContext(),100);
    },{once:true});
    canvas.addEventListener("webglcontextrestored",()=>setTimeout(done,0),{once:true});
    card.loseContext();
  }),
};
export type Company=typeof company;
Object.assign(window,{company});
