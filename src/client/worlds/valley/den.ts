// Copyright 2026 James Trefry
// SPDX-License-Identifier: MIT

// Bear cave, with room in it. The other caves are a dark hole that nobody
// comes out of. In this one somebody sleeps on something soft, so there has to
// be a level doorstep, a roof, and a back wall that is too dark to see.
import * as THREE from "three";
import { standardSurface } from "../../maps.ts";
import { loft } from "../loft.ts";
import type { Ring } from "../loft.ts";
import { clearing } from "../../part.ts";
import { step, STEP, weeds } from "./pit.ts";
import type { Forest } from "./setting.ts";

/** The middle of the hollow from where the cave stands, and half its size. */
const MIDDLE=new THREE.Vector3(0,.35,-.2), HALF=new THREE.Vector3(1.24,1.42,1.36);
/** How square it is. 2 is a ball. */
const SQUARE=2.7;
/** The hollow ends here, and the rocks around its mouth begin. */
const MOUTH=.98;

/** Take the rock out of the cave nearest to here, and leave its mouth as it was. */
export function openDen({surface,maps}: Forest,ground: (x: number,z: number)=>number,x: number,z: number) {
  const cave=surface.children.filter(one=>one.name==="cave").sort((a,b)=>Math.hypot(a.position.x-x,a.position.z-z)-Math.hypot(b.position.x-x,b.position.z-z))[0];
  if (!cave) return;
  const middle={value:cave.position.clone().add(MIDDLE)}, hollow: { rock: THREE.MeshStandardMaterial | null }={rock:null};
  for (const one of cave.children) {
    const mesh=one as THREE.Mesh<THREE.BufferGeometry, THREE.MeshStandardMaterial>;
    if (mesh.name==="dark") { mesh.visible=false; continue; }
    if (mesh.position.z>.8) continue;
    if (!hollow.rock) {
      const rock=hollow.rock=mesh.material.clone();
      rock.onBeforeCompile=shader=>{
        shader.uniforms.middle=middle;
        shader.vertexShader="varying vec3 vRock;\n"+shader.vertexShader.replace("#include <begin_vertex>","#include <begin_vertex>\nvRock=(modelMatrix*vec4(position,1.)).xyz;");
        shader.fragmentShader="varying vec3 vRock;uniform vec3 middle;\n"+shader.fragmentShader.replace("#include <clipping_planes_fragment>",`#include <clipping_planes_fragment>
          {
            vec3 q=pow(abs(vRock-middle)/vec3(${HALF.toArray().map(n=>n.toFixed(3)).join()}),vec3(${SQUARE.toFixed(2)}));
            if (q.x+q.y+q.z<1.) discard;
          }`);
      };
      rock.customProgramCacheKey=()=>"den";
    }
    mesh.material=hollow.rock;
  }

  // Its walls, seen from inside. They are as dark as it is deep.
  const shape=new THREE.SphereGeometry(1,40,26).rotateY(Math.PI/2), spots=shape.attributes.position!, uvs=shape.attributes.uv!, colors: number[]=[], one=new THREE.Vector3(), kept: number[]=[];
  for (let i=0;i<spots.count;i++) {
    one.fromBufferAttribute(spots,i);
    const {x: a,y: b,z: c}=one, out=(Math.abs(a)**SQUARE+Math.abs(b)**SQUARE+Math.abs(c)**SQUARE)**(-1/SQUARE);
    const rough=1.004-.045*(1+Math.sin(a*7+c*5)*Math.cos(b*6+a*3))-.02*(1+Math.sin(b*17+c*13));
    one.multiplyScalar(out*rough).multiply(HALF).add(MIDDLE);
    spots.setXYZ(i,one.x,one.y,one.z);
    uvs.setXY(i,Math.atan2(one.x,one.y+.6)*.62,one.z*.62);
    const day=THREE.MathUtils.smoothstep(one.z,-1.1,1.2);
    colors.push(...[.62,.58,.54].map(tint=>tint*(.035+.62*day*day)));
  }
  const faces=shape.index!;
  for (let i=0;i<faces.count;i+=3) {
    const three=[0,1,2].map(k=>faces.getX(i+k));
    if (Math.min(...three.map(k=>spots.getZ(k)))<MOUTH) kept.push(...three);
  }
  shape.setIndex(kept);
  shape.setAttribute("color",new THREE.Float32BufferAttribute(colors,3));
  shape.computeVertexNormals();
  const wall=new THREE.Mesh(shape,standardSurface(maps.rock,{bumpScale:.24,vertexColors:true,side:THREE.DoubleSide,envMapIntensity:.12}));
  wall.receiveShadow=true;
  cave.add(wall);

  // Earth, where the doorstep is rounder than the hole in the hillside. It is level with the rock, or as low as the hill is there.
  const earth=new THREE.PlaneGeometry(2*STEP.wide+.3,2*STEP.long+.3,12,18).rotateX(-Math.PI/2).translate(STEP.x,0,STEP.z), under=earth.attributes.position!;
  for (let i=0;i<under.count;i++) {
    const wx=under.getX(i), wz=under.getZ(i);
    under.setXYZ(i,wx-cave.position.x,Math.min(ground(wx,wz)-.03-cave.position.y,-.05-.03*Math.sin(wx*9+wz*5)),wz-cave.position.z);
    earth.attributes.uv!.setXY(i,wx/2.2,wz/2.2);
  }
  earth.computeVertexNormals();
  const soil=new THREE.Mesh(earth,standardSurface(maps.ground,{color:0x9a9078,bumpScale:.1}));
  soil.receiveShadow=true;
  cave.add(soil);

  // A flat rock for a floor. It goes far down, because the hill does.
  step.value=1; step.high=cave.position.y;
  weeds(surface,[STEP])(true);
  // Whoever goes in and out has worn a way through the branches.
  clearing.nook.value.set(cave.position.x+.4,cave.position.y+.75,cave.position.z+1.85,1.45);
  const ledge: Ring[]=[], deepest=3.1;
  for (let i=0;i<=16;i++) {
    const t=i/16, y=-deepest*(1-t)**1.6, round=THREE.MathUtils.smoothstep(y,-.16,0);
    ledge.push({at:[0,y,STEP.z-cave.position.z],wide:STEP.wide+.2-.06*t-.1*round**2,high:STEP.long+.17-.05*t-.1*round**2,square:2.1});
  }
  const block=loft(ledge,{around:96,up:[0,0,1]}), corners=block.attributes.position!;
  for (let i=0;i<corners.count;i++) {
    one.fromBufferAttribute(corners,i);
    if (one.y>-.02) { corners.setY(i,one.y+.012*Math.sin(one.x*5+one.z*3)*Math.sin(one.z*4)); continue; }
    const rough=1+.045*Math.sin(one.y*3.1+one.x*2)+.03*Math.sin(one.x*7+one.y*5+one.z*6)+.016*Math.sin(one.y*17+one.z*3);
    corners.setX(i,one.x*rough);
    corners.setZ(i,(one.z-.5)*rough+.5);
  }
  block.computeVertexNormals();
  const floor=new THREE.Mesh(block,standardSurface(maps.rock,{bumpScale:.24,color:0xb4aea4}));
  floor.receiveShadow=true;
  cave.add(floor);
  // A few more rocks, where the hill would fall in.
  const jamb=cave.children.filter(child=>child.position.z>.8 && child.position.x>.5)[0] as THREE.Mesh | undefined;
  for (const [x,y,z,wide,high,long,turn] of [[1.74,.2,1.95,.74,.95,.95,2.1],[2.35,.55,1.7,1.05,1.7,.9,4.3],[1.4,.12,1.22,.6,.62,.95,.7]] as const) {
    const more=jamb?.clone();
    if (!more) continue;
    more.position.set(x,y,z);
    more.scale.set(wide,high,long);
    more.rotation.y=turn;
    cave.add(more);
  }

  // The daylight gives up a little farther in, on the floor as well.
  const dusk=new THREE.PlaneGeometry(2.3,2.7,1,12).rotateX(-Math.PI/2).translate(0,.02,-.25), fades: number[]=[], deep=dusk.attributes.position!;
  for (let i=0;i<deep.count;i++) fades.push(.03,.025,.02,.9*(1-THREE.MathUtils.smoothstep(deep.getZ(i),-1.1,1.05)));
  dusk.setAttribute("color",new THREE.Float32BufferAttribute(fades,4));
  const shade=new THREE.Mesh(dusk,new THREE.MeshBasicMaterial({vertexColors:true,transparent:true,depthWrite:false,polygonOffset:true,polygonOffsetFactor:-3,polygonOffsetUnits:-3}));
  cave.add(shade);
}
