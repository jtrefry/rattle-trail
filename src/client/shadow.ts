// SPDX-License-Identifier: MIT

// How close a shadow comes to whoever throws it, and the dark under a snake.
import * as THREE from "three";
import type { TrailAnimal } from "./animal.ts";
import { AIR, VEILED } from "./worlds/haze.ts";

// The map of shadows reaches 22 meters to each side, and beyond it nothing has any. Where everything lies in the shade, such as in
// a wood, one saw a straight line of light over the ground there. So shadows grow faint over the last meters of the map.
const shadows=THREE.ShaderChunk.shadowmap_pars_fragment, points=shadows.indexOf("float getPointShadow(");
THREE.ShaderChunk.shadowmap_pars_fragment=shadows.slice(0,points).replaceAll("return mix( 1.0, shadow, shadowIntensity );",`
  vec2 rim=1.-smoothstep(.36,.5,abs(shadowCoord.xy-.5));
  return mix(1.,shadow,shadowIntensity*rim.x*rim.y*(1.-smoothstep(.92,1.,shadowCoord.z)));`)+shadows.slice(points);

const way=new THREE.Vector3();
/**
 * The map of shadows is coarse, so the light must reach a little past the first
 * thing it meets, or the ground is full of stripes. The lower the sun, the more
 * of that is needed. Too much of it, and a coiled snake, which is no thicker
 * than this gap, throws no shadow and seems to hang in the air. So it is only
 * ever as much as this sun needs. Call it whenever the sun has moved.
 */
export function shadowGap(sun: THREE.DirectionalLight) {
  way.subVectors(sun.position,sun.target.position);
  const low=Math.hypot(way.x,way.z)/Math.max(.01,way.y);
  sun.shadow.bias=-Math.min(.0008,.00006+.00025*low);
  // A wall is lit at a slant also when the sun is high.
  sun.shadow.normalBias=.008;
}

const up=new THREE.Vector3(0,1,0), normal=new THREE.Vector3();
/**
 * Which way the ground looks under a snake. It lies on it with a good part of
 * itself, so those places tell. One that is stretched out says nothing about
 * the ground beside it, and there it is taken as level.
 */
export function slope(contacts: readonly {contact: boolean, position: THREE.Vector3}[],out: THREE.Quaternion) {
  let many=0, x=0, y=0, z=0;
  for (const {contact,position} of contacts) if (contact) { many++; x+=position.x; y+=position.y; z+=position.z; }
  if (!many) return out.identity();
  x/=many; y/=many; z/=many;
  let xx=0, zz=0, xz=0, xy=0, zy=0;
  for (const {contact,position} of contacts) if (contact) {
    const a=position.x-x, b=position.z-z, high=position.y-y;
    xx+=a*a; zz+=b*b; xz+=a*b; xy+=a*high; zy+=b*high;
  }
  const level=.03*(xx+zz)+1e-9, whole=(xx+level)*(zz+level)-xz*xz;
  return out.setFromUnitVectors(up,normal.set(-(xy*(zz+level)-zy*xz)/whole,1,-(zy*(xx+level)-xy*xz)/whole).normalize());
}

/** How many patches there are, and from how many meters away nobody can see them. */
const PATCHES=600, SEEN=30;
/**
 * Less light gets in under a snake, in the sun and out of it. In the shade
 * there is nothing else to say that it lies on the ground, and it seems to hang
 * in the air. So there is a soft dark patch under each part of it that touches
 * the ground, and no patch is very dark, because in a coil many of them lie on
 * each other. All of them are drawn at once.
 */
export function makeUnder(scene: THREE.Scene) {
  const patches=new THREE.InstancedMesh(new THREE.PlaneGeometry(1,1).rotateX(-Math.PI/2),new THREE.ShaderMaterial({
    transparent:true, depthWrite:false, polygonOffset:true, polygonOffsetFactor:-2, polygonOffsetUnits:-4, uniforms:{airVeil:AIR.airVeil!},
    vertexShader:"varying vec2 v;varying vec3 way; void main(){v=uv;way=(modelMatrix*instanceMatrix*vec4(position,1.)).xyz-cameraPosition;gl_Position=projectionMatrix*modelViewMatrix*instanceMatrix*vec4(position,1.);}",
    fragmentShader:`varying vec2 v;varying vec3 way;${VEILED} void main(){gl_FragColor=vec4(.012,.008,.006,.42*(1.-smoothstep(.1,.5,length(v-.5)))*(1.-veiled(way)));}`,
  }),PATCHES), at=new THREE.Matrix4(), size=new THREE.Vector3(), spot=new THREE.Vector3(), lies=new THREE.Quaternion();
  patches.frustumCulled=false;
  scene.add(patches);
  /** Every frame, whoever lies on the ground now, how far each has slid from its place, and where they are seen from. */
  return (snakes: Iterable<{animal: TrailAnimal, slid?: THREE.Vector3 | null}>,from: THREE.Vector3)=>{
    let count=0;
    for (const {animal:{motion:{state:{contacts},hwMax}},slid} of snakes) {
      if (!contacts[0] || contacts[0].position.distanceTo(from)>SEEN) continue;
      size.setScalar(hwMax*6);
      // A level patch would go into the side of a dune, and end there in a straight line.
      slope(contacts,lies);
      for (let i=1;i<contacts.length && count<PATCHES;i+=2) {
        const {contact,position}=contacts[i]!;
        if (contact) patches.setMatrixAt(count++,at.compose(slid ? spot.addVectors(position,slid) : position,lies,size));
      }
    }
    patches.count=count;
    patches.visible=count>0;
    patches.instanceMatrix.needsUpdate=true;
  };
}
