// SPDX-License-Identifier: MIT

// A far world with nobody in it. `stage.mjs` opens this page, says where the
// camera stands and what hour it is, and takes a picture. Nothing here is part
// of the game.
import * as THREE from "three";
import type { TrailAnimal } from "../../src/client/animal.ts";
import { setClock } from "../../src/client/clock.ts";
import { createFar } from "../../src/client/far.ts";
import { keepPrograms } from "../../src/client/programs.ts";
import { createTrailSnake, shadeSnake } from "../../src/client/snake.ts";
import { makeUnder } from "../../src/client/shadow.ts";
import type { Traits } from "../../src/client/snake-skin.ts";
import type { There, View, You } from "../../src/client/api.ts";
import type { Sight } from "../../src/client/sights.ts";
import { settle } from "../../src/client/thrift.ts";
import { underfoot } from "../../src/client/worlds/painter.ts";
import { holding } from "../../src/client/worlds/surfaces.ts";
import { dotsOf, named } from "./seen.ts";

/** Where somebody stands and looks: `yaw` in degrees from north by way of east, `pitch` upward, and `up` above the ground. The camera is `back` meters behind them: 0 for their own eyes, about 4 to follow, and 16 from high above. */
export interface Look { x: number; z: number; yaw?: number; pitch?: number; up?: number; back?: number; phase?: number; dials?: number[]; time?: number; fov?: number; there?: Partial<There>; snakes?: Partial<View["snakes"][number]>[] }

/** A snake that lies coiled on the ground. A giant has a `size` in its look. `shade` is how pale the heat has made it, or, below zero, how dark the cold. */
export interface Lying { look: Traits & { size?: number }; x: number; z: number; turn?: number; shade?: number }

const canvas=document.querySelector("canvas")!;
const renderer=new THREE.WebGLRenderer({canvas,antialias:true,preserveDrawingBuffer:true});
renderer.shadowMap.enabled=true;
renderer.shadowMap.type=THREE.PCFShadowMap;
renderer.toneMapping=THREE.ACESFilmicToneMapping;
renderer.setSize(innerWidth,innerHeight,false);
const scene=new THREE.Scene(), camera=new THREE.PerspectiveCamera(55,innerWidth/innerHeight,.05,180);
scene.fog=new THREE.Fog(0xb7c9b4,28,92);
const sun=new THREE.DirectionalLight(0xffffff,3), ambient=new THREE.HemisphereLight(0xffffff,0x957150,1), lamp=new THREE.PointLight(0xffb454,0,14,1.6);
sun.castShadow=true;
sun.shadow.mapSize.set(2048,2048);
Object.assign(sun.shadow.camera,{near:1,far:70,left:-22,right:22,top:22,bottom:-22});
scene.add(sun,sun.target,ambient,lamp);
const programs=keepPrograms(renderer,scene,camera), far=createFar({scene,sun,ambient,lamp,renderer,programs},{tone() {},rustle() {},shake() {},play() {},keep() {},hush() {}},false);
const lying: {animal: TrailAnimal, x: number, z: number}[]=[], under=makeUnder(scene);
let alone=false;
/** Take the picture, of the snakes that lie there alone if only they are asked for. */
function take() {
  const rest=alone ? scene.children.filter(one=>one.visible && !(one instanceof THREE.Light) && one!==sun.target && !lying.some(({animal})=>animal.object===one)) : [];
  for (const one of rest) one.visible=false;
  // A card that is short of room gives less than it was asked for, now or later.
  settle(renderer);
  renderer.render(scene,camera);
  for (const one of rest) one.visible=true;
}
const focus=new THREE.Vector3(), way=new THREE.Vector3();
const wall=new THREE.Mesh(new THREE.PlaneGeometry(400,400),new THREE.MeshBasicMaterial({color:0,side:THREE.DoubleSide}));

const you=(there: There | null,x: number,z: number)=>({id:"nobody",name:"",role:"hiker",x,z,facingX:0,facingZ:1,stance:"stand",there,snake:null} as unknown as You);
const there=(id: string,{phase=0,dials=[],there: more={}}: Partial<Look>): There=>({id,phase,dials,creatures:far.realm()?.creatures.map(()=>[0,1e5,0]) ?? [],full:[],scenes:[],known:[],found:[],marks:[],acts:[],ropes:[],caches:[],wind:[0,0],haven:false,...more});

const stage={
  /** Go to a world, or home with null. True once it is ready to be drawn. */
  enter(id: string | null) { far.enter(you(id ? there(id,{}) : null,0,0)); return Boolean(far.realm()) || !id; },
  /** Lay snakes down, in place of those that were there. A phone gets those that a phone has. */
  async lay(snakes: Lying[]) {
    for (const {animal} of lying.splice(0)) { scene.remove(animal.object); animal.dispose(); }
    for (const {look,x,z,turn=0,shade=0} of snakes) {
      const ground=(x: number,z: number)=>underfoot.height?.(x,z) ?? 0;
      const animal=await createTrailSnake(look,{onTrail:true,ground,water:()=>null,position:new THREE.Vector3(x,ground(x,z),z),heading:turn});
      await programs.ready(animal.object);
      shadeSnake(animal,shade);
      scene.add(animal.object);
      lying.push({animal,x,z});
    }
  },
  /** Draw one moment of it. Several frames, because the ground is laid a square at a time. */
  draw(id: string,look: Look,frames=1) {
    const {x,z,yaw=0,pitch=0,up=1.62,back=0,time=9,fov=55,snakes=[]}=look, turn=THREE.MathUtils.degToRad(yaw), tilt=THREE.MathUtils.degToRad(pitch), now=there(id,look);
    camera.fov=fov;
    camera.updateProjectionMatrix();
    for (let i=0;i<frames;i++) {
      // Whatever goes by the trail's own time sees the hour that was asked for, however long a picture takes.
      setClock(now.phase*(far.realm()?.year ?? 0));
      for (const {animal} of lying) animal.render.update({dt:1/60});
      far.enter(you(now,x,z));
      far.move(you(now,x,z),1/60);
      focus.set(x,(underfoot.height?.(x,z) ?? 0)+up,z);
      way.set(Math.sin(turn)*Math.cos(tilt),Math.sin(tilt),-Math.cos(turn)*Math.cos(tilt));
      camera.position.copy(focus).addScaledVector(way,-back);
      camera.lookAt(way.add(focus));
      camera.updateMatrixWorld();
      sun.target.position.copy(focus);
      sun.target.updateMatrixWorld();
      far.draw(you(now,x,z),{snakes,hikers:[],newborns:[],gems:[],food:[],fish:[],tracks:[],dust:[],playing:{hikers:1,snakes:0}} as unknown as View,focus,camera,1/60,time+i/60);
    }
    // A scene of whoever is asked for may bring the view close, as in the game.
    far.comeClose(camera);
    under(lying,camera.position);
    take();
  },
  /** Leave everything but the snakes out of the picture. Without a graphics card, the rest takes a second every time. */
  alone(on: boolean) { alone=on; },
  /** How bright the picture is, its middle dot and its brightest, from 0 to 1, in rows of the same height from the top down. */
  bright(rows=3) {
    const gl=renderer.getContext(), {width,height}=canvas, dots=new Uint8Array(4*width*height);
    gl.readPixels(0,0,width,height,gl.RGBA,gl.UNSIGNED_BYTE,dots);
    return Array.from({length:rows},(_,row)=>{
      const all: number[]=[];
      const first=Math.floor(height*(rows-1-row)/rows)*width, last=Math.floor(height*(rows-row)/rows)*width;
      for (let i=4*first;i<4*last;i+=4) all.push((.2126*dots[i]!+.7152*dots[i+1]!+.0722*dots[i+2]!)/255);
      all.sort((a,b)=>a-b);
      return {mean:all.reduce((sum,one)=>sum+one,0)/all.length,middle:all[all.length>>1]!,most:all.at(-1)!};
    });
  },
  /** What the graphics card holds, and what the last picture cost. */
  cost:()=>({pictures:renderer.info.memory.textures,shapes:renderer.info.memory.geometries,held:holding(),calls:renderer.info.render.calls,triangles:renderer.info.render.triangles}),
  /** What the snakes alone cost in the last picture, with their shadows. */
  weight() {
    const cost=(on: boolean)=>{ for (const {animal} of lying) animal.object.visible=on; take(); const {calls,triangles}=renderer.info.render; return {calls,triangles}; };
    const none=cost(false), all=cost(true);
    return {calls:all.calls-none.calls,triangles:all.triangles-none.triangles};
  },
  /**
   * How each snake looks in the last picture: the middle color of its dots, as
   * light from 0 to 1, how many dots its rattle has, and how far their color is
   * from what is behind them, where 1 is from black to white.
   */
  shown() {
    const gl=renderer.getContext(), {width,height}=canvas;
    const read=()=>{ take(); const all=new Uint8Array(4*width*height); gl.readPixels(0,0,width,height,gl.RGBA,gl.UNSIGNED_BYTE,all); return all; };
    const onPicture=(at: THREE.Vector3)=>{ at.project(camera); return new THREE.Vector3((at.x+1)/2*width,(at.y+1)/2*height,0); };
    // The shadows stay as they were in the picture before.
    renderer.shadowMap.autoUpdate=false;
    const all=read(), light=(byte: number)=>(byte/255)**2.2;
    const out=lying.map(({animal})=>{
      animal.object.visible=false;
      const without=read();
      animal.object.visible=true;
      const {px,py,pz,TL}=animal.motion, last=px.length-1, joint=(i: number)=>new THREE.Vector3(px[i]!,py[i]!,pz[i]!), root=joint(last);
      const rattle=new THREE.Line3(onPicture(root.clone()),onPicture(root.clone().addScaledVector(root.clone().sub(joint(last-1)).normalize(),.05*TL)));
      const wide=rattle.distance()*.35, dot=new THREE.Vector3(), on=new THREE.Vector3(), color=[0,0,0];
      let many=0, rattles=0, apart=0;
      for (let i=0;i<all.length;i+=4) {
        const off=Math.hypot(all[i]!-without[i]!,all[i+1]!-without[i+1]!,all[i+2]!-without[i+2]!);
        if (off<9) continue;
        many++;
        for (let k=0;k<3;k++) color[k]!+=light(all[i+k]!);
        dot.set(i/4%width,Math.floor(i/4/width),0);
        if (rattle.closestPointToPoint(dot,true,on).distanceTo(dot)<wide) { rattles++; apart+=off/(255*Math.sqrt(3)); }
      }
      return {dots:many,color:color.map(sum=>sum/Math.max(1,many)),rattle:{dots:rattles,apart:apart/Math.max(1,rattles)}};
    });
    // All of them are there again for whoever wants the picture.
    take();
    renderer.shadowMap.autoUpdate=true;
    return out;
  },
  /** What has the most triangles of all that is in the picture, with how many of it are drawn. Shadows come on top of that. */
  costly(most=30) {
    const called=(one: THREE.Mesh)=>{ const name=named(one); return (name ? name+" " : "")+(one.name ? "" : one.geometry.type); };
    const all: [triangles: number, line: string][]=[], picture=new THREE.Frustum().setFromProjectionMatrix(new THREE.Matrix4().multiplyMatrices(camera.projectionMatrix,camera.matrixWorldInverse));
    scene.traverseVisible(one=>{
      if (!(one instanceof THREE.Mesh) || one.frustumCulled && !picture.intersectsObject(one)) return;
      const {index,attributes,drawRange}=one.geometry as THREE.BufferGeometry, each=Math.min((index ?? attributes.position!).count,drawRange.count)/3, many=one instanceof THREE.InstancedMesh ? one.count : 1;
      all.push([each*many,`  ${Math.round(each*many)} triangles: ${many} of ${called(one)} with ${Math.round(each)}${one.castShadow ? ", and a shadow" : ""}`]);
    });
    return all.sort((a,b)=>b[0]-a[0]).slice(0,most).map(([,line])=>line);
  },
  /** Stand a black wall there in place of the last one, or none, for whoever measures the haze. Whatever can be seen of it is haze. */
  wall(at: [x: number, z: number] | null,turn=0) {
    scene.remove(wall);
    if (!at) return;
    wall.position.set(at[0],0,at[1]);
    wall.rotation.y=THREE.MathUtils.degToRad(-turn);
    scene.add(wall);
  },
  /** All that has a name within 40 meters of a spot, at this hour, as the game would name it. */
  sights:(id: string,look: Look)=>far.sights(you(there(id,look),look.x,look.z),there(id,look)).map(one=>({...one})),
  /** The dots of the last picture that show this one thing, without its shadow: red, green, and blue in a row. */
  seen(sight: Sight) {
    const gl=renderer.getContext(), {width,height}=canvas;
    // The shadows stay as they were in the picture before.
    renderer.shadowMap.autoUpdate=false;
    const dots=dotsOf(sight,scene,()=>{ take(); const all=new Uint8Array(4*width*height); gl.readPixels(0,0,width,height,gl.RGBA,gl.UNSIGNED_BYTE,all); return all; });
    renderer.shadowMap.autoUpdate=true;
    return dots;
  },
  realm:far.realm,
  /** For whoever measures a shadow. */
  scene,sun,
};
export type Stage=typeof stage;
Object.assign(window,{stage});
