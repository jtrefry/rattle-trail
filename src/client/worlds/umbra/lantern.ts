// Copyright 2026 James Trefry
// SPDX-License-Identifier: MIT

// The lamplighters. Each hangs a few paper husks out to listen with, and there
// is a seed in every one. When something is loud the seed lights up, and the
// husk is a lantern for as long as the sound goes on. It is shy of real lamps.
// Husks, leaves, stalks and seeds are all in one picture, so a plant is drawn
// at once.
import * as THREE from "three";
import { rework } from "../../rework.ts";
import { rise, speck } from "../painter.ts";
import type { Model } from "../painter.ts";
import { limb, put } from "../props.ts";
import { shy } from "../shy.ts";
import { clad } from "../surfaces.ts";
import { cutOut, EDGES } from "../thin.ts";
import { WIND, WINDY } from "../wind.ts";
import { echoes, LISTENS, WAVES } from "./waves.ts";

const WARM=new THREE.Color(0xff9a3c);

const paper=()=>clad("umbra-lamp-cut","lamp",map=>{
  const look=cutOut(new THREE.MeshStandardMaterial({map,vertexColors:true,roughness:.7,...EDGES}));
  rework(look,"hears",echoes(.22));
  return rework(look,"lamp",shader=>{
    Object.assign(shader.uniforms,WIND,{ownLight:{value:WARM}});
    // It nods in the air, and trembles as a sound goes by.
    shader.vertexShader=WINDY+LISTENS+shader.vertexShader.replace("#include <begin_vertex>",`#include <begin_vertex>
      {
        vec4 root=vec4(0.,0.,0.,1.);
        #ifdef USE_INSTANCING
          root=instanceMatrix*root;
        #endif
        float high=max(0.,position.y),told=0.,mood=position.x*31.+position.z*17.+root.x;
        vec3 stands=(modelViewMatrix*root).xyz;
        for (int i=0;i<${WAVES};i++) told+=waveLoud[i]*exp(-abs(distance(stands,waveAt[i].xyz)-waveAt[i].w)*.4);
        transformed.xz+=high*high*(.11*push(root.xz)+.05*min(told,1.)*vec2(sin(breeze*23.+mood),cos(breeze*19.+mood)));
      }`);
    shader.fragmentShader="uniform vec3 ownLight;\n"+shader.fragmentShader.replace("#include <lights_physical_fragment>",`{
        // The seed is all light, and the husk lets it out between its veins.
        float husk=step(vMapUv.x,.5),seed=step(.87,vMapUv.x)*step(vMapUv.y,.49),still=0.;
        // It goes on for a moment after the sound has passed.
        for (int i=0;i<${WAVES};i++) { float gone=distance(-vViewPosition,waveAt[i].xyz)-waveAt[i].w; still+=waveLoud[i]*.5*step(gone,0.)*exp(min(gone,0.)*.06); }
        float open_=dot(diffuseColor.rgb,vec3(.3,.6,.1));
        totalEmissiveRadiance+=ownLight*(heardNow+still)*(husk*2.6*smoothstep(.12,.62,open_)*(1.-.45*vMapUv.y)+seed*(1.+5.*open_));
      }
      #include <lights_physical_fragment>`)
      // By day the sun comes through a husk, and no other part of it is thin.
      .replace("#include <lights_fragment_begin>",`#include <lights_fragment_begin>
      #if NUM_DIR_LIGHTS > 0
      {
        float toward=max(0.,dot(-geometryViewDir,directLight.direction));
        reflectedLight.directDiffuse+=directLight.color*diffuseColor.rgb*step(vMapUv.x,.5)*mix(.1,.5,toward*toward);
      }
      #endif`);
    shy(shader);
  });
});

/** From the stalk down to the tips: how high in the picture, how far out, and how far down. The mouth is a little open, as an ear is. */
const HUSK=[[.995,.05,0],[.95,.27,-.03],[.84,.43,-.14],[.68,.5,-.32],[.5,.47,-.53],[.36,.40,-.7],[.2,.42,-.86],[.1,.5,-.95],[.004,.62,-1]] as const;
/** One husk, hanging from 0. A bud has not opened yet. */
function husk(long: number,fine: boolean,bud: boolean,tint: number): THREE.BufferGeometry {
  // Ten sides: the middle and the edge of each of its five leaves. From afar, only the edges.
  const rows=fine ? HUSK : [1,3,5,8].map(i=>HUSK[i]!), around=fine ? 10 : 5, spots: number[]=[], places: number[]=[], shades: number[]=[], ways: number[]=[], faces: number[]=[], way=new THREE.Vector3();
  rows.forEach(([v,out,down],j)=>{
    const [,last]=rows[Math.max(0,j-1)]!, [,next]=rows[Math.min(rows.length-1,j+1)]!, wide=.8*long*(bud && v<.6 ? out*Math.max(.03,v/.6) : out);
    for (let i=0;i<=around;i++) {
      const turn=2*Math.PI*i/around, ridge=fine ? 1-.09*Math.cos(5*turn) : 1.04, x=Math.sin(turn), z=Math.cos(turn);
      spots.push(wide*ridge*x,down*long,wide*ridge*z);
      places.push(.5*i/around,v);
      way.set(x,1.1*(next<last ? -1 : 1)*Math.abs(next-last)*Number(v<.9)+(v<.9 ? 0 : 1.4),z).normalize();
      ways.push(way.x,way.y,way.z);
      const shade=.86+.22*speck(tint,i%around);
      shades.push(shade,shade*(.9+.12*speck(tint,7)),shade*(.84+.24*speck(tint,8)));
      if (j<rows.length-1 && i<around) { const a=j*(around+1)+i, b=a+around+1; faces.push(a,b,a+1, b,b+1,a+1); }
    }
  });
  return shape(spots,ways,places,shades,faces);
}
function shape(spots: number[],ways: number[] | null,places: number[],shades: number[],faces: number[]): THREE.BufferGeometry {
  const all=new THREE.BufferGeometry();
  all.setAttribute("position",new THREE.Float32BufferAttribute(spots,3));
  all.setAttribute("uv",new THREE.Float32BufferAttribute(places,2));
  all.setAttribute("color",new THREE.Float32BufferAttribute(shades,3));
  all.setIndex(faces);
  if (ways) all.setAttribute("normal",new THREE.Float32BufferAttribute(ways,3));
  else all.computeVertexNormals();
  return all;
}

/** A leaf that grows from 0 toward +z, up at first and then over, and cupped like a hand behind an ear. */
function leaf(long: number,up: number,over: number,fine: boolean,seed: number): THREE.BufferGeometry {
  const across=fine ? 4 : 2, rows=fine ? 6 : 2, spots: number[]=[], places: number[]=[], shades: number[]=[], faces: number[]=[];
  let y=0, z=0;
  for (let j=0;j<=rows;j++) {
    const t=j/rows, rises=up-over*t*t;
    if (j) { y+=long/rows*Math.sin(rises); z+=long/rows*Math.cos(rises); }
    for (let i=0;i<=across;i++) {
      const s=2*i/across-1, cup=.17*long*s*s*(1-.5*t)+.018*long*Math.sin(5*t*3.1+seed+s*2)*Math.abs(s);
      spots.push(.32*long*s,y+cup*Math.cos(rises),z-cup*Math.sin(rises));
      places.push(.52+.16*(1+s),.004+.992*t);
      const shade=(.55+1.05*rise(0,.55,t))*(.85+.3*speck(seed,3));
      shades.push(shade,shade,shade*(.95+.1*speck(seed,4)));
      if (i<across && j<rows) { const a=j*(across+1)+i, b=a+across+1; faces.push(a,a+1,b, a+1,b+1,b); }
    }
  }
  return shape(spots,null,places,shades,faces);
}

/** Move a shape's picture to where its part is, and shade it from the ground up. */
function wears(one: THREE.BufferGeometry,[x,y,w,h]: readonly [number, number, number, number],turned: boolean): THREE.BufferGeometry {
  const uv=one.attributes.uv!, at=one.attributes.position!, shades=new Float32Array(3*at.count);
  for (let i=0;i<uv.count;i++) {
    const u=uv.getX(i), v=uv.getY(i);
    // A limb says first how far along it is, and then how far round.
    uv.setXY(i,x+w*(turned ? 1-Math.abs(2*v-1) : u),y+h*(turned ? u : v));
    shades.fill(turned ? .8+.9*rise(0,.22,at.getY(i)) : 1,3*i,3*i+3);
  }
  one.setAttribute("color",new THREE.BufferAttribute(shades,3));
  return one;
}
const STALK=[.9,.53,.085,.45] as const, SEED=[.9,.02,.085,.45] as const;

export const lamplighter=(seed: number,fine=true): Model=>()=>{
  const plant=new THREE.Group(), look=paper(), roll=(use: number,i=0)=>speck(use+7*seed,i*13+use);
  if (fine) plant.userData.far=lamplighter(seed,false)();
  const add=(one: THREE.BufferGeometry,shadow=fine)=>{ const mesh=put(plant,one,look); mesh.castShadow=shadow; return mesh; };
  const hang=(x: number,y: number,z: number,long: number,turn: number,tilt: number,bud: boolean,i: number)=>{
    const lamp=add(husk(long,fine,bud,i+9*seed));
    lamp.position.set(x,y,z);
    // Each of them has its mouth toward something else.
    lamp.rotation.set(-tilt,turn,0,"YXZ");
    if (!fine || bud) return;
    const kernel=add(wears(new THREE.SphereGeometry(.19*long,8,6),SEED,false),false);
    kernel.position.copy(new THREE.Vector3(0,-.52*long,0).applyEuler(lamp.rotation)).add(lamp.position);
    kernel.rotation.copy(lamp.rotation);
  };
  for (let i=0;i<3+seed;i++) {
    const turn=i*2.4+seed+.5*roll(1,i), x=Math.sin(turn), z=Math.cos(turn), out=.10+.1*roll(2,i), tall=.36+.34*roll(3,i), long=.105+.045*roll(4,i);
    const line: [number, number, number][]=[[.2*out*x,-.03,.2*out*z],[.55*out*x,.45*tall,.55*out*z],[1.05*out*x,.86*tall,1.05*out*z],[1.65*out*x,.98*tall,1.65*out*z],[2.1*out*x,.9*tall,2.1*out*z]];
    add(wears(limb(line,.0105,.004,fine ? 5 : 3,fine ? 10 : 4),STALK,true));
    const [ex,ey,ez]=line[4]!;
    hang(ex,ey,ez,long,turn,.3+.5*roll(5,i),false,i);
    if (!fine) continue;
    // Higher up the stalk is a younger one, and lower down a leaf.
    const side=turn+(i%2 ? 1.3 : -1.3), [bx,by,bz]=line[2]!, bud=.5*long, sx=bx+.03*Math.sin(side), sz=bz+.03*Math.cos(side);
    add(wears(limb([[bx,by,bz],[bx+.018*Math.sin(side),by+.012,bz+.018*Math.cos(side)],[sx,by-.006,sz]],.004,.003,3,3),STALK,true),false);
    hang(sx,by-.006,sz,bud,side,.5,true,i+20);
    const [lx,ly,lz]=line[1]!;
    add(leaf(.1+.05*roll(6,i),.75,1.3,fine,i+seed)).position.set(lx,ly,lz);
    plant.children.at(-1)!.rotation.y=turn+2.2;
  }
  for (let i=0;i<(fine ? 6 : 3);i++) {
    const turn=i*(fine ? 2.4 : 2.1)+seed*1.7, one=add(leaf(.2+.12*roll(8,i),.95+.35*roll(9,i),1.5+.5*roll(10,i),fine,i+seed*5));
    one.position.set(.02*Math.sin(turn),-.015,.02*Math.cos(turn));
    one.rotation.y=turn;
  }
  return plant;
};
