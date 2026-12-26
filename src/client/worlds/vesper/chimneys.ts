// Copyright 2026 James Trefry
// SPDX-License-Identifier: MIT

// Ice chimneys. Warm, wet air breathes out of a crack in the ground, and what
// is in it freezes as soon as it is out: round the crack, higher each year. A
// volcano in Antarctica has a row of them. Beside one it is never cold, and
// what lives in the crack makes a light like embers.
import * as THREE from "three";
import { rework } from "../../rework.ts";
import { noise, phone, rise, speck } from "../painter.ts";
import type { Model, Now, Stage } from "../painter.ts";
import { put } from "../props.ts";

/** How far its warmth goes, in meters. `vesper.rt` has the same. */
export const WARMS=5;
/** Seconds from one breath to the next. */
const BREATH=8.5;
const breathed={value:0};

/** Rime outside, and light inside that comes through wherever it is thin. The light is in the colors of its corners. */
let made: THREE.Material | undefined;
const rime=()=>made??=rework(new THREE.MeshStandardMaterial({color:0xa8bfdc,roughness:.42,vertexColors:true,side:THREE.DoubleSide}),"chimney",shader=>{
  shader.uniforms.breathed=breathed;
  shader.vertexShader="uniform float breathed;varying float lets;\n"+shader.vertexShader.replace("#include <begin_vertex>",`#include <begin_vertex>
    lets=0.;
    #ifdef USE_INSTANCING
      lets=instanceMatrix[3].x*.37;
    #endif
    lets=.62+.38*sin(6.28318*(breathed+lets));`);
  shader.fragmentShader="varying float lets;\n"+shader.fragmentShader.replace("#include <color_fragment>","").replace("#include <emissivemap_fragment>",`{
    float along=1.-abs(dot(normal,normalize(vViewPosition)));
    totalEmissiveRadiance=vColor.rgb*lets*(gl_FrontFacing?.55+.45*(1.-along):1.7)+(.6*airTop+.4*airLow)*(.35+.9*along*along);
  }`);
});

/** One of them, about three meters tall, with a smaller one that has begun at its foot. */
export const chimney=(seed: number): Model=>()=>{
  const one=new THREE.Group(), far=new THREE.Group();
  for (const [to,round,steps] of [[one,phone ? 18 : 26,phone ? 14 : 22],[far,9,7]] as const) for (const [x,z,tall,wide] of [[0,0,3.1,.62],[.78,.42,1.15,.36]] as const) {
    const shape=new THREE.LatheGeometry(Array.from({length:steps+1},(_,i)=>{
      const t=i/steps; return new THREE.Vector2(wide*(1.35-.75*t**.6+.16*Math.sin(t*9+seed)*(1-t)),tall*t-.12);
    }),round), at=shape.attributes.position!, glow=new Float32Array(3*at.count), warm=new THREE.Color();
    for (let i=0;i<at.count;i++) {
      const px=at.getX(i), py=at.getY(i), pz=at.getZ(i), turn=Math.atan2(pz,px), t=Math.max(0,py/tall), lump=noise(Math.cos(turn)*2.2+seed*3,py*2.1+Math.sin(turn)*2.2), knob=noise(Math.cos(turn)*6+seed,py*6+Math.sin(turn)*6), out=1+.30*lump+.15*knob;
      // It leans into the wind, and its lip is ragged.
      at.setXYZ(i,px*out+.42*t*t*(tall/3)+x,py+(t>.96 ? .34*knob+.2*lump : 0),pz*out+z);
      warm.set(0xff6a2c).lerp(new THREE.Color(0xffc27a),Math.max(0,1-3*t)).multiplyScalar((.10+.95*(1-t)**2.2+.35*rise(.86,1,t))*rise(.55,-.45,lump+.5*knob));
      glow.set([warm.r,warm.g,warm.b],3*i);
    }
    shape.setAttribute("color",new THREE.BufferAttribute(glow,3));
    shape.computeVertexNormals();
    put(to,shape,rime());
  }
  one.userData.far=far;
  return one;
};

/** What comes out of them, and what one hears of it. */
export function chimneys(stage: Stage) {
  const {group,height,sound,realm}=stage, all=realm.things.filter(one=>one.kind==="chimney").flatMap(one=>one.at), each=phone ? 22 : 40;
  const spots=new Float32Array(3*all.length*each), ways=new Float32Array(3*all.length*each);
  all.forEach(([x,z,,size],n)=>{
    for (let i=0;i<each;i++) {
      spots.set([x+.35*size,height(x,z)+2.85*size,z],3*(n*each+i));
      ways.set([speck(i,n),speck(i,n+40),x*.37],3*(n*each+i));
    }
  });
  const shape=new THREE.BufferGeometry(), time={value:0}, pixel={value:1}, warmth={value:new THREE.Color(0xff9a5c)}, air={value:new THREE.Color()};
  shape.setAttribute("position",new THREE.BufferAttribute(spots,3));
  shape.setAttribute("way",new THREE.BufferAttribute(ways,3));
  const steam=new THREE.Points(shape,new THREE.ShaderMaterial({
    transparent:true,depthWrite:false,uniforms:{time,pixel,warmth,air},
    vertexShader:`attribute vec3 way;uniform float time,pixel;varying float much,age;
      void main(){
        float t=fract(time/${(BREATH*.75).toFixed(2)}+way.x),puff=.55+.45*sin(6.28318*(time/${BREATH.toFixed(1)}+way.z-.22*t));
        vec3 at=position;
        at.y+=4.6*pow(t,.72);
        // The wind has it as soon as it is out.
        at.x+=-5.2*t*t+.5*t*sin(way.y*40.+time*.5);
        at.z+=-.6*t*t+.7*t*(way.y-.5)+.35*t*sin(way.x*30.+time*.7);
        vec4 seen=modelViewMatrix*vec4(at,1.);
        gl_Position=projectionMatrix*seen;
        gl_PointSize=min(260.,pixel*(.5+2.3*t)/max(.6,-seen.z));
        age=t;much=smoothstep(0.,.08,t)*pow(1.-t,1.5)*puff*smoothstep(70.,38.,-seen.z)*smoothstep(1.2,4.,-seen.z);
      }`,
    fragmentShader:`uniform vec3 warmth,air;varying float much,age;
      void main(){float soft=1.-smoothstep(0.,.5,length(gl_PointCoord-.5));
        gl_FragColor=vec4(mix(warmth*.55,air,smoothstep(0.,.35,age)),.20*soft*soft*much);
        if(gl_FragColor.a<.003)discard;
        #include <tonemapping_fragment>
        #include <colorspace_fragment>
      }`,
  }));
  steam.frustumCulled=false;
  steam.raycast=()=>{};
  steam.renderOrder=3;
  group.add(steam);
  let heard=0;
  return (now: Now,sky: THREE.Color)=>{
    const {focus,camera}=now, gaps=all.map(([x,z])=>Math.hypot(focus.x-x,focus.z-z)), near=Math.min(...gaps);
    steam.visible=near<85;
    if (!steam.visible) return;
    // A picture that stands still has steam in it, too.
    time.value=now.still ? 4 : now.time;
    breathed.value=time.value/BREATH;
    pixel.value=innerHeight*Math.min(2,devicePixelRatio)/Math.tan(THREE.MathUtils.degToRad((camera as THREE.PerspectiveCamera).fov/2))*.5;
    air.value.copy(sky).multiplyScalar(1.5).addScalar(.09);
    const which=gaps.indexOf(near), turn=Math.floor(breathed.value+all[which]![0]*.37+.25);
    if (near<16 && turn!==heard) { if (heard) sound.rustle(3.4,.05*(1-near/16),520,.1); heard=turn; }
  };
}
/** How much of the cold is left somewhere, from none beside a chimney to all of it. */
let known: Stage["realm"]["things"] | undefined, stands: (readonly [x: number, z: number])[]=[];
export function besideOne(things: Stage["realm"]["things"],x: number,z: number) {
  if (things!==known) { known=things; stands=things.filter(one=>one.kind==="chimney").flatMap(one=>one.at.map(([ax,az])=>[ax,az] as const)); }
  let left=1;
  for (const [ax,az] of stands) left=Math.min(left,rise(WARMS-1.5,WARMS+1.5,Math.hypot(ax-x,az-z)));
  return left;
}
