// Copyright 2026 James Trefry
// SPDX-License-Identifier: MIT

// The view from the high rocks. In the last minutes of winter, and all summer,
// one can see from there over the whole valley to the far side of the lake.
// Only what is near is ever built, so this is the rest of it: the shape of the
// land, its colors, and a dark mark for each tree.
import * as THREE from "three";
import { speck } from "../painter.ts";
import type { Now, Stage } from "../painter.ts";
import { early, lakeward, melts, rillward, season, SPRUNG, toll, TOLLS, X } from "./seasons.ts";

const CELL=8, WEST=-72, EAST=488, WIDE=200;

/** `soil` is the color of the ground, and `edge` how far the snow near the player reaches. */
export function outlook({group,height,realm}: Stage,soil: (x: number,z: number,color: THREE.Color) => void,edge: { value: THREE.Vector3 }) {
  const across=(EAST-WEST)/CELL, down=2*WIDE/CELL, land=new THREE.PlaneGeometry(EAST-WEST,2*WIDE,across,down).rotateX(-Math.PI/2).translate((EAST+WEST)/2,0,0);
  const at=land.attributes.position!, shades=new Float32Array(3*at.count), late=new Float32Array(at.count), shade=new THREE.Color();
  for (let i=0;i<at.count;i++) {
    const x=at.getX(i)+X, z=at.getZ(i);
    // Water lies on top of it, and so does what is near.
    at.setY(i,height(x,z)+(lakeward(x,z)<1.12 || rillward(x,z)<6 ? -.3 : .12));
    soil(x,z,shade);
    shades.set([shade.r,shade.g,shade.b],3*i);
    late[i]=melts(x,z);
  }
  land.setAttribute("color",new THREE.BufferAttribute(shades,3));
  land.setAttribute("lasts",new THREE.BufferAttribute(late,1));
  land.computeVertexNormals();
  const uniforms={early,edge,toll,snow:season.snow,bloom:season.bloom}, look=new THREE.MeshStandardMaterial({roughness:.95,vertexColors:true});
  look.onBeforeCompile=shader=>{
    Object.assign(shader.uniforms,uniforms);
    shader.vertexShader="attribute float lasts;varying float late;varying vec3 spot;\n"+shader.vertexShader.replace("#include <begin_vertex>","#include <begin_vertex>\nspot=position;late=lasts;");
    shader.fragmentShader=SPRUNG+TOLLS+"uniform vec3 edge;uniform float snow,bloom;varying float late;varying vec3 spot;\n"+shader.fragmentShader.replace("#include <color_fragment>",`#include <color_fragment>
      vec2 off=abs(spot.xz-edge.xy);
      if (max(off.x,off.y)<edge.z) discard;
      float green=sprung(spot.xz,0.),mottle=fract(sin(dot(floor(spot.xz/2.3),vec2(12.99,78.23)))*4375.5),open=max(bloom,sprung(spot.xz,16.));
      // A meadow, seen from far away, is one color with crumbs of others in it.
      vec3 petals=mottle<.34 ? vec3(.80,.24,.10) : mottle<.67 ? vec3(.92,.88,.80) : vec3(.42,.36,.80);
      vec3 meadow=mix(diffuseColor.rgb*1.15,petals,open*.4*step(.62,fract(mottle*17.)))*mix(vec3(1.),vec3(.95,1.25,.8),open);
      diffuseColor.rgb=mix(meadow,mix(vec3(.76,.86,.98),vec3(1.,.99,.97),mottle*.5+.4),late<1.5 ? smoothstep(-.02,.05,min(snow,1.03-1.1*green)-late*(1.-green)) : 0.);
      if (toll.w>0. && snow>.5) { float wave=tolls(spot.xz); diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.30,.50,.80),.75*wave*(1.-smoothstep(.6,1.,wave))); diffuseColor.rgb=mix(diffuseColor.rgb,vec3(1.3),smoothstep(.6,1.,wave)); }`);
  };
  const ground=new THREE.Mesh(land,look);
  ground.position.x=X;
  ground.frustumCulled=false;
  // A crown and a trunk: from here nobody can tell.
  const spots=realm.things.find(({kind})=>kind==="larch")?.at.filter(([x])=>x<X+EAST && x>X+WEST) ?? [];
  const cone=new THREE.ConeGeometry(1.5,6.6,5,2,true).translate(0,4.2,0), needles=new THREE.MeshStandardMaterial({color:0x4a4038,roughness:1});
  needles.onBeforeCompile=shader=>{
    Object.assign(shader.uniforms,uniforms);
    shader.vertexShader=SPRUNG+"uniform vec3 edge;uniform float bloom,snow;varying float leaf,rime;\n"+shader.vertexShader.replace("#include <begin_vertex>",`#include <begin_vertex>
      vec2 root=instanceMatrix[3].xz,off=abs(root-edge.xy); leaf=max(bloom,sprung(root,16.)); rime=min(snow,1.-sprung(root,0.));
      transformed.xz*=.45+.55*leaf; if (max(off.x,off.y)<edge.z+20.) transformed*=0.;`);
    shader.fragmentShader="varying float leaf,rime;\n"+shader.fragmentShader.replace("#include <color_fragment>","#include <color_fragment>\ndiffuseColor.rgb=mix(mix(diffuseColor.rgb,vec3(.24,.40,.09),leaf),vec3(.72,.78,.86),.45*rime);");
  };
  const trees=new THREE.InstancedMesh(cone,needles,Math.max(1,spots.length)), matrix=new THREE.Matrix4();
  spots.forEach(([x,z,,size],i)=>trees.setMatrixAt(i,matrix.makeScale(size*(.8+.4*speck(i,3)),size,size).setPosition(x-X,height(x,z),z)));
  trees.count=spots.length;
  trees.position.x=X;
  trees.frustumCulled=false;
  group.add(ground,trees);
  return ({camera}: Now,clear: number)=>{
    ground.visible=trees.visible=clear>.01 && camera.position.x>X-200;
  };
}
