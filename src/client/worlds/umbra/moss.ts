// Copyright 2026 James Trefry
// SPDX-License-Identifier: MIT

// The moss of the Quiet. It lies over every bough in cushions, one over the
// other, and hangs from them in threads. Sound goes in, and does not come out.
import * as THREE from "three";
import { partLeaves } from "../../part.ts";
import { rework } from "../../rework.ts";
import { noise, rise, speck } from "../painter.ts";
import type { Model } from "../painter.ts";
import { limb, put } from "../props.ts";
import { clad, surface } from "../surfaces.ts";
import { cutOut, EDGES, letThrough, sheets } from "../thin.ts";
import { WIND, WINDY } from "../wind.ts";
import { echoes } from "./waves.ts";

/** Something of the Quiet that has a picture and a bump. `echo` is how well it answers a sound, which is badly. */
const covered=(name: string,echo: number,deep: number,roughness=1)=>clad(name,"heard"+echo,map=>
  rework(new THREE.MeshStandardMaterial({map,normalMap:surface(name+"-bump"),normalScale:new THREE.Vector2(deep,deep),roughness,vertexColors:true}),"hears",echoes(echo)));
const soft=()=>clad("umbra-moss","soft",()=>rework(covered("umbra-moss",.3,1.2),"soft",shader=>{
  // Seen along its side it is all tips, and they are paler.
  shader.fragmentShader=shader.fragmentShader.replace("#include <lights_physical_fragment>","diffuseColor.rgb*=.92+.75*pow(1.-clamp(dot(normal,normalize(vViewPosition)),0.,1.),2.);\n#include <lights_physical_fragment>");
}));
export const trunkBark=(echo=.35)=>covered("umbra-bark",echo,1.3,.86);
const thread=()=>clad("umbra-strands-cut","thread",map=>{
  const look=cutOut(new THREE.MeshStandardMaterial({map,vertexColors:true,roughness:1,...EDGES}));
  letThrough(look,{color:0xb8d0a0,much:.3});
  rework(look,"hears",echoes(.3));
  // It hangs, so it moves most at the lower end.
  rework(look,"hangs",shader=>{
    Object.assign(shader.uniforms,WIND);
    shader.vertexShader=WINDY+"\n"+shader.vertexShader.replace("#include <begin_vertex>",`#include <begin_vertex>
      {
        vec2 root=position.xz;
        #ifdef USE_INSTANCING
          root+=instanceMatrix[3].xz;
        #endif
        float low=1.-uv.y;
        transformed.xz+=low*low*(.16*push(root)+.012*sin(breeze*1.7+root.yx*2.3));
      }`);
  });
  look.userData.airy=true;
  return partLeaves(look);
});

/** A trunk or a root in its bark. The picture runs along it, and is as large everywhere. */
export function barked(points: [x: number, y: number, z: number][],thick: number,thin: number,around: number,steps: number): THREE.BufferGeometry {
  const shape=limb(points,thick,thin,around,steps), uv=shape.attributes.uv!, at=shape.attributes.position!, shades=new Float32Array(3*at.count);
  const long=new THREE.CatmullRomCurve3(points.map(one=>new THREE.Vector3(...one))).getLength();
  for (let i=0;i<at.count;i++) {
    uv.setXY(i,uv.getY(i)*Math.max(1,Math.round(5*thick)),uv.getX(i)*long/1.1+thick*17);
    // Under all that moss, and near the ground, there is little light.
    shades.fill((.45+.55*rise(-.1,.7,at.getY(i)))*(1-.45*rise(1.9,2.9,at.getY(i))),3*i,3*i+3);
  }
  shape.setAttribute("color",new THREE.BufferAttribute(shades,3));
  return shape;
}

/** How far out the rim of a mantle is, all the way round. */
const bulge=(turn: number,seed: number)=>1+.15*Math.sin(turn*3+seed)+.08*Math.sin(turn*5+seed*3)+.035*Math.sin(turn*11+seed*5);
const FINE=[0,.3,.56,.77,.92,1], ROUGH=[0,.45,.82,1];
/** A cushion that lies over something: high in the middle, full at the rim, and curled in underneath. A fine one is closed below, because somebody will stand under it and look up. */
function mantle(radius: number,high: number,seed: number,fine: boolean,shade: THREE.Color): THREE.BufferGeometry {
  const around=fine ? 24 : 11, outs=fine ? FINE : ROUGH, under=fine ? [[1,-.15],[.76,-.23],[0,-.12]] as const : [[.9,-.2]] as const;
  // How far it is from the middle to each row, over the moss, so that the picture is not pulled long where it is steep.
  const reach: number[]=[];
  const spots: number[]=[], places: number[]=[], shades: number[]=[], faces: number[]=[], rows=outs.length+under.length;
  for (let j=0;j<rows;j++) for (let i=0;i<=around;i++) {
    const turn=2*Math.PI*i/around, x=Math.sin(turn), z=Math.cos(turn), low=under[j-outs.length], share=low?.[0] ?? outs[j]!, out=radius*share*bulge(turn,seed)**Math.min(1,share*1.3);
    // Small cushions on a large one.
    const lumps=noise(out*x*2.6/radius**.5+seed*9,out*z*2.6/radius**.5), small=noise(out*x*7+seed*5,out*z*7);
    const up=low ? high*low[1]*2 : high*((1-share**2.6)*.86+.14*(1-share))+(.24*lumps+.07*small)*high*(1-.5*share), fat=low ? 1 : 1+.06*lumps*share;
    spots.push(out*x*fat,up,out*z*fat);
    const last=3*((j-1)*(around+1)+i), far=j ? reach[(j-1)*(around+1)+i]!+Math.hypot(out*x*fat-spots[last]!,up-spots[last+1]!,out*z*fat-spots[last+2]!) : 0;
    reach.push(far);
    places.push((far*x+seed)/1.15,far*z/1.15);
    const light=low ? .42+.4*Math.max(0,low[0]-.7) : .62+.3*rise(-.5,.7,lumps)+.2*(1-share);
    shades.push(shade.r*light,shade.g*light,shade.b*light);
    if (j<rows-1 && i<around) { const a=j*(around+1)+i, b=a+around+1; faces.push(a,b,a+1, b,b+1,a+1); }
  }
  const all=new THREE.BufferGeometry();
  all.setAttribute("position",new THREE.Float32BufferAttribute(spots,3));
  all.setAttribute("uv",new THREE.Float32BufferAttribute(places,2));
  all.setAttribute("color",new THREE.Float32BufferAttribute(shades,3));
  all.setIndex(faces);
  all.computeVertexNormals();
  // The first and the last side are the same, so no seam shows.
  const ways=all.attributes.normal!;
  for (let j=0;j<rows;j++) {
    const a=j*(around+1), b=a+around, x=ways.getX(a)+ways.getX(b), y=ways.getY(a)+ways.getY(b), z=ways.getZ(a)+ways.getZ(b), long=Math.hypot(x,y,z) || 1;
    for (const n of [a,b]) ways.setXYZ(n,x/long,y/long,z/long);
  }
  return all;
}
/** Threads all the way round a rim. `share` is how near the rim they hang. */
function hem(radius: number,high: number,drop: number,seed: number,share: number,fine: boolean,shade: THREE.Color): THREE.BufferGeometry {
  const around=fine ? 22 : 11, rows=fine ? 2 : 1, times=Math.max(2,Math.round(2*Math.PI*radius*share/1.5)), spots: number[]=[], ways: number[]=[], places: number[]=[], shades: number[]=[], faces: number[]=[];
  for (let j=0;j<=rows;j++) for (let i=0;i<=around;i++) {
    const t=j/rows, turn=2*Math.PI*i/around, n=i%around, out=radius*share*bulge(turn,seed)*(1-.07*t+.05*t*(speck(n,seed+j)-.5)), long=drop*(.62+.55*speck(n,seed+31));
    spots.push(out*Math.sin(turn),-.12*high-long*t,out*Math.cos(turn));
    ways.push(.8*Math.sin(turn),.6-.3*t,.8*Math.cos(turn));
    places.push(times*i/around+seed*.37,.997-.994*t);
    const light=(share<.9 ? .42 : .7)+.4*t;
    shades.push(shade.r*light,shade.g*light,shade.b*light);
    if (j<rows && i<around) { const a=j*(around+1)+i, b=a+around+1; faces.push(a,b,a+1, b,b+1,a+1); }
  }
  const all=new THREE.BufferGeometry();
  all.setAttribute("position",new THREE.Float32BufferAttribute(spots,3));
  all.setAttribute("normal",new THREE.Float32BufferAttribute(ways,3));
  all.setAttribute("uv",new THREE.Float32BufferAttribute(places,2));
  all.setAttribute("color",new THREE.Float32BufferAttribute(shades,3));
  all.setIndex(faces);
  return all;
}

/** Some of it is green, some is blue with the dark, and some is old. */
const TINTS=[new THREE.Color(1.12,1.2,1.1),new THREE.Color(.92,1.08,1.16),new THREE.Color(1.3,1.24,1.1)] as const;
/** The moss of a whole tree: five mantles round a trunk that is about three and a half meters high. */
export function mossy(tree: THREE.Group,seed=0,fine=true) {
  for (let i=0;i<5;i++) {
    const wide=1.5-.2*i, turn=i*2.4+seed, out=i<4 ? .62-.07*i : 0, shade=TINTS[(i+Math.floor(seed))%3]!, one=new THREE.Group();
    one.position.set(out*Math.sin(turn),2.35+.46*i,out*Math.cos(turn));
    one.rotation.set(.12*Math.cos(turn),0,-.12*Math.sin(turn));
    put(one,mantle(wide,.62,i+seed,fine,shade),soft());
    put(one,hem(wide,.62,1.25-.13*i,i+seed,.985,fine,shade),thread()).castShadow=false;
    if (fine) put(one,hem(wide,.62,1.5-.15*i,i+seed+40,.72,false,shade),thread()).castShadow=false;
    tree.add(one);
  }
  if (!fine) return;
  // A few threads nearly reach the ground.
  for (let i=0;i<5;i++) {
    const turn=i*1.26+seed, tall=1.5+.75*speck(i,seed+9);
    put(tree,sheets({at:[(i*.19+.03)%.8,0,.19,1],wide:.42,tall,sheets:2,sunk:0,parts:[1,3]}),thread(),1.12*Math.sin(turn),2.5-tall,1.12*Math.cos(turn)).castShadow=false;
  }
  // And some of it has fallen, or never went up.
  for (let i=0;i<3;i++) {
    const turn=i*2.2+seed*1.3+.6, size=.34+.2*speck(i,seed+3);
    put(tree,mantle(size,.3,i+seed+7,false,TINTS[i]!),soft(),.62*Math.sin(turn),.02,.62*Math.cos(turn));
  }
}

/** A cushion on the ground, or four that have grown together. */
export const cushion=(seed: number,fine=true): Model=>()=>{
  const all=new THREE.Group();
  if (fine) all.userData.far=cushion(seed,false)();
  for (let i=0;i<(fine ? 4 : 2);i++) put(all,mantle(.4-.06*i,.36-.05*i,i+seed*9,fine && !i,TINTS[(i+seed)%3]!),soft(),.42*Math.sin(i*2.4+seed),.04,.42*Math.cos(i*2.4+seed));
  return all;
};
export const mossTree=(seed: number,fine=true): Model=>()=>{
  const tree=new THREE.Group(), bark=trunkBark();
  if (fine) tree.userData.far=mossTree(seed,false)();
  put(tree,barked([[0,-.2,0],[.12*seed,1.2,.1],[-.08,2.4,0],[0,3.4,.1]],.4,.2,fine ? 9 : 4,fine ? 7 : 5),bark);
  if (fine) for (let i=0;i<5;i++) {
    const turn=i*1.3+seed, x=Math.sin(turn), z=Math.cos(turn);
    put(tree,barked([[.1*x,.7,.1*z],[.5*x,.17,.5*z],[1.25*x,-.14,1.25*z]],.17,.05,5,4),bark).castShadow=false;
  }
  mossy(tree,seed*7,fine);
  return tree;
};
