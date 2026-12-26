// Copyright 2026 James Trefry
// SPDX-License-Identifier: MIT

// The ring between Hither and Yon, while it is open. Its floor is gone, and
// through it is the other world, the other way up: its sky, its stones, and
// whoever stands at its edge. Nothing is drawn twice. What belongs to the other
// side stands upside down under the floor, and each point of it is shown only
// where a line from the eye to it goes through the ring.
import * as THREE from "three";
import { rise } from "../painter.ts";
import { stoneRing, weld } from "../props.ts";
import type { Heavens } from "./sky.ts";

/** How wide the opening is, and how high it lies over the ground, so that it covers the floor of the ring. */
export const WIDE=2.34, SILL=.15;

export interface Opening {
  /** Turns a point of the other world, seen from its own ground, into one of this world. */
  under(x: number,y: number,z: number,into: THREE.Vector3): THREE.Vector3;
  /** Let this be seen through the ring. With `both`, also the part of it that has come out on this side. */
  through(object: THREE.Object3D,both?: boolean): void;
  /** How far it is open, from 0 to 1, and where something has just touched it, `rings` seconds ago. */
  show(open: number,{camera,time,touched}: { camera: THREE.Camera; time: number; touched: number }): void;
}

/** `sky` is the sky of the other world, as GLSL, with what it needs. */
export function opening(group: THREE.Group,at: THREE.Vector3,sky: Heavens): Opening {
  const level=at.y+SILL;
  const lens={hole:{value:new THREE.Vector4()},lens:{value:new THREE.Vector4()},screen:{value:new THREE.Vector2()},spun:{value:new THREE.Matrix3()}};
  const touch={value:-1}, moved={value:0};

  /** Where a point on the screen is, seen from the eye, and what to do with it if it lies under the floor. */
  const clip=(both: boolean)=>`
    uniform vec4 hole,lens; uniform vec2 screen; uniform mat3 spun;
    void main(){
      float deep=-lens.w/(gl_FragCoord.z*2.-1.+lens.z);
      vec3 from=spun*vec3((gl_FragCoord.xy/screen*2.-1.)/lens.xy*-deep,deep);
      float over=from.y-hole.y; gl_FragDepth=gl_FragCoord.z;
      if (over<0.) {
        // The eye is above the floor, or it sees nothing of this.
        float share=hole.y/from.y; vec3 cross_=from*share;
        if (hole.y>=0. || share>=1. || distance(cross_.xz,hole.xz)>hole.w) discard;
        // Just in front of the floor. What is farther behind it is a little less so.
        float near_=deep*share; near_+=.03*(1.-min(1.,(1.-share)*length(from)/9.));
        gl_FragDepth=.5+.5*(lens.z*near_+lens.w)/-near_;
      }${both ? "" : " else discard;"}
      itself();
    }`;
  function look(material: THREE.Material,both: boolean) {
    const before=material.onBeforeCompile, key=material.customProgramCacheKey();
    material.onBeforeCompile=(shader,renderer)=>{
      before.call(material,shader,renderer);
      Object.assign(shader.uniforms,lens);
      shader.fragmentShader=shader.fragmentShader.replace(/void\s+main\s*\(\s*(void)?\s*\)/,"void itself()")+clip(both);
    };
    material.customProgramCacheKey=()=>"through"+both+key;
    material.needsUpdate=true;
  }
  function through(object: THREE.Object3D,both=false) {
    const changed=new Map<THREE.Material, THREE.Material>();
    const change=(material: THREE.Material)=>{
      // Someone who comes a second time brings the same toolbox.
      if (material.userData.through) return material;
      let own=changed.get(material);
      if (!own) {
        // A snake's materials are its own. Anything else shares them with things that are not over there.
        own=both ? material : material.clone();
        own.onBeforeCompile=material.onBeforeCompile;
        own.userData.through=true;
        look(own,both);
        changed.set(material,own);
      }
      return own;
    };
    object.traverse(part=>{
      const mesh=part as THREE.Mesh;
      if (!mesh.isMesh) return;
      if (!both) mesh.castShadow=false;
      mesh.material=Array.isArray(mesh.material) ? mesh.material.map(change) : change(mesh.material);
    });
  }

  const floor=new THREE.Mesh(new THREE.CircleGeometry(WIDE,72).rotateX(-Math.PI/2),new THREE.ShaderMaterial({
    uniforms:{...sky.uniforms,touch,moved,reach:{value:0}},
    vertexShader:"varying vec3 v;varying vec2 on;void main(){on=position.xz;v=(modelMatrix*vec4(position,1.)).xyz-cameraPosition;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}",
    fragmentShader:`uniform vec3 top,low;uniform float touch,moved,reach;varying vec3 v;varying vec2 on;
      ${sky.heavens}
      void main(){
        float out_=length(on); if (out_>reach) discard;
        // Where two noses touch it, it rings like water.
        float ring=touch<0. ? 0. : sin(out_*13.-touch*9.)*exp(-touch*.9)*smoothstep(touch*1.6+.2,touch*1.6-.4,out_)*.09;
        vec3 way=normalize(v+vec3(on.x,0.,on.y)/max(.05,out_)*(ring+.012*sin(out_*5.-moved*1.4))*length(v));
        // Over there, up is down, and north is south.
        way=vec3(way.x,abs(way.y),-way.z);
        vec3 air=mix(low,top,smoothstep(.02,.62,way.y));
        // Its stars, when it is night there.
        vec3 cell=floor(way*46.), at_=fract(way*46.)-.5; float spark=fract(sin(dot(cell,vec3(12.99,78.23,37.72)))*43758.5);
        air+=vec3(.85,.9,1.)*step(.965,spark)*smoothstep(.22,.04,length(at_))*(1.-smoothstep(.02,.2,air.r+air.g+air.b))*fract(spark*97.);
        vec3 color=heavens(vec3(0.),way,air);
        float edge=smoothstep(reach-.3,reach,out_);
        gl_FragColor=vec4(color*(.8-.28*edge)+vec3(1.,.8,.5)*(1.3*smoothstep(reach-.075,reach-.01,out_)+max(0.,ring)*3.),1.);
        #include <tonemapping_fragment>
        #include <colorspace_fragment>
      }`,
  }));
  floor.position.set(at.x,level,at.z);
  floor.onBeforeRender=renderer=>{ renderer.getDrawingBufferSize(lens.screen.value); };
  floor.name="the ring, open";

  // The stones on the other side, foot to foot with the ones on this side.
  const ring=stoneRing().object;
  for (const part of [...ring.children]) if (Math.hypot(part.position.x,part.position.z)<2.6) part.removeFromParent();
  const stones=weld(ring);
  stones.rotation.x=Math.PI;
  stones.position.set(at.x,level+SILL,at.z);
  through(stones);
  const all=new THREE.Group();
  all.add(floor,stones);
  all.visible=false;
  group.add(all);
  return {
    under:(x,y,z,into)=>into.set(at.x+x,level+SILL-y,at.z-z),
    through,
    show(open,{camera,time,touched}) {
      all.visible=open>0;
      const wide=WIDE*rise(0,1,open), p=camera.projectionMatrix.elements;
      (floor.material as THREE.ShaderMaterial).uniforms.reach!.value=wide;
      touch.value=touched;
      moved.value=time;
      // It has moved in this frame, and nobody has said so yet.
      camera.updateMatrixWorld();
      lens.hole.value.set(at.x-camera.position.x,level-camera.position.y,at.z-camera.position.z,wide);
      lens.lens.value.set(p[0]!,p[5]!,p[10]!,p[14]!);
      lens.spun.value.setFromMatrix4(camera.matrixWorld);
    },
  };
}

/** A light that stands up out of the open ring, for whoever is too far away to see into it. Whoever is beside it does not have it before their eyes. */
export function shaft(group: THREE.Group,at: THREE.Vector3) {
  const high=26, uniforms={lit:{value:0},time:{value:0}};
  const light=new THREE.Mesh(new THREE.CylinderGeometry(WIDE*1.25,WIDE,high,40,1,true).translate(0,high/2,0),new THREE.ShaderMaterial({
    uniforms,transparent:true,depthWrite:false,side:THREE.DoubleSide,blending:THREE.AdditiveBlending,
    vertexShader:"varying float up,edge;void main(){up=position.y/"+high.toFixed(1)+";vec4 spot=modelViewMatrix*vec4(position,1.);edge=abs(dot(normalize(normalMatrix*normal),normalize(spot.xyz)));gl_Position=projectionMatrix*spot;}",
    fragmentShader:"uniform float lit,time;varying float up,edge;void main(){float waves=.86+.14*sin(up*22.-time*3.);gl_FragColor=vec4(vec3(1.,.78,.45)*waves,lit*pow(1.-up,1.6)*smoothstep(0.,.8,edge)*.5);\n#include <colorspace_fragment>\n}",
  }));
  light.position.copy(at).setY(at.y+SILL);
  light.visible=false;
  light.name="the light of the ring";
  group.add(light);
  /** How far the ring is open, and how far away the player is, in meters. */
  return (open: number,away: number,time: number)=>{
    uniforms.lit.value=open*rise(9,20,away);
    uniforms.time.value=time;
    light.visible=uniforms.lit.value>0;
  };
}
