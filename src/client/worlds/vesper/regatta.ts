// SPDX-License-Identifier: MIT

// Leaf cutters. At home ants cut leaves into pieces and carry them over their
// heads, in a line that goes on all day. Here the leaves are sails, and there
// is a wind. So the line crosses the trail like a small regatta, everybody
// heels over in the same gust, and one or two are always a little out of
// control. They go round a boot, and round a snake, and close up behind it.
// On an evening of their own they cross somewhere else each time.
import * as THREE from "three";
import { mergeGeometries } from "three/addons/utils/BufferGeometryUtils.js";
import { rework } from "../../rework.ts";
import { noise, phone, rise, speck } from "../painter.ts";
import type { Now, Stage } from "../painter.ts";
import { limb } from "../props.ts";
import { starlit } from "../thin.ts";
import { WIND, WINDY } from "../wind.ts";
import { evening, lot, seconds } from "./evenings.ts";
import { between, flock, piece, TURNS } from "./flock.ts";
import type { Shades } from "./flock.ts";
import type { Passer } from "./passers.ts";

const MOST=phone ? 46 : 92;
/** How long the line is from the fallen sail to the door, and how fast it goes, in meters and seconds. */
const LONG=46, PACE=.34;
const BODY=0, LEGS=1, SAIL=2;

/** One of them, seen from the front of its own nose: along z. */
function cutter() {
  const shade=new THREE.Color(), hull=new THREE.Color(0x7a2c1c), dark=new THREE.Color(0x34110c), leaf=new THREE.Color(0x201820), wine=new THREE.Color(0x8a2c26);
  const plain=(color: THREE.Color): Shades=>()=>shade.copy(color), all: THREE.BufferGeometry[]=[];
  const lump=(radius: number,long: number,y: number,z: number,color: THREE.Color)=>all.push(piece(new THREE.SphereGeometry(radius,phone ? 5 : 7,phone ? 3 : 5).scale(1,.86,long).translate(0,y,z),BODY,[0,0,0],plain(color)));
  lump(.022,1.45,.036,-.045,dark);
  lump(.015,1.3,.036,-.005,hull);
  lump(.02,1.1,.04,.032,hull);
  for (const side of [-1,1]) for (let k=0;k<3;k++) {
    const z=-.016+.016*k, out=side*(.05+.006*k), far=z+(k-1)*.034;
    // Each leg turns about where it hangs, and the middle one goes with the two on the other side.
    all.push(piece(limb([[side*.01,.036,z],[side*.034,.056,(z+far)/2],[out,0,far]],.0042,.0026,3,3),LEGS,[(k%2 ? -1 : 1)*side,.036,z],plain(dark)));
  }
  // A piece of a sail, bitten off in a curve, held up at the back edge.
  const across=phone ? 3 : 6, up=phone ? 4 : 11, sail=new THREE.PlaneGeometry(1,1,across,up), at=sail.attributes.position!;
  for (let i=0;i<at.count;i++) {
    const u=at.getX(i)+.5, v=at.getY(i)+.5, wide=.21*(1-.42*v)*(.9+.2*Math.sin(v*4.3+1))*(1-(phone ? 0 : .11*Math.abs(Math.sin(v*17))*Math.abs(2*u-1)));
    at.setXYZ(i,.022*Math.sin(Math.PI*u)*(.4+.6*v),.05+.235*v*(1-.22*(u-.35)**2),(u-.45)*wide+.03*v-.012);
  }
  sail.computeVertexNormals();
  all.push(piece(sail,SAIL,[0,.05,.01],(_x,y,z)=>shade.copy(leaf).lerp(wine,.75*rise(.05,.1,Math.abs(z-.02))+.35*rise(.18,.28,y))));
  return mergeGeometries(all)!;
}

function sailing() {
  return rework(starlit(new THREE.MeshLambertMaterial({vertexColors:true,side:THREE.DoubleSide}),.5),"cutter",shader=>{
    Object.assign(shader.uniforms,WIND);
    shader.vertexShader=`attribute vec4 joint;attribute vec2 gait;varying float thin_;varying vec2 leafAt;${TURNS}${WINDY}
`+shader.vertexShader.replace("#include <begin_vertex>",`#include <begin_vertex>
      thin_=0.;leafAt=position.zy;
      float legs=abs(joint.w-1.),step_=sin(gait.x*26.*joint.x);
      if(legs<.5){
        float along=sin(gait.x*26.+(joint.x>0.?0.:3.1416));
        transformed.z+=.014*along*(1.-transformed.y/.036);
        transformed.y+=.01*max(0.,cos(gait.x*26.+(joint.x>0.?0.:3.1416)))*(1.-transformed.y/.036);
      }
      if(joint.w>1.5){
        thin_=1.;
        // The same gust that bends the straw. It pushes on the side of a sail, so that is the way it goes over.
        vec3 root=(modelMatrix*instanceMatrix*vec4(0.,0.,0.,1.)).xyz;
        vec3 blown=vec3(push(root.xz),0.).xzy*mat3(instanceMatrix)/max(1e-4,dot(instanceMatrix[1].xyz,instanceMatrix[1].xyz));
        float over=clamp(blown.x*.75,-1.1,1.1)*(1.-gait.y);
        transformed=joint.xyz+beside(-over)*(transformed-joint.xyz);
        transformed.x+=.02*sin(gait.x*9.+transformed.y*30.)*transformed.y*4.;
        transformed.y*=1.-.95*gait.y;
      }`);
    shader.fragmentShader="varying float thin_;varying vec2 leafAt;\n"+shader.fragmentShader.replace("#include <color_fragment>",`#include <color_fragment>
      // One thick vein up the middle, thinner ones out to the edge, and a grain between them.
      float out_=leafAt.x-.03*(leafAt.y-.05)/.235,vein_=max(smoothstep(.004,.0015,abs(out_)),smoothstep(.12,.03,abs(fract(leafAt.y*24.-abs(out_)*17.)-.5)));
      diffuseColor.rgb*=1.+thin_*(1.5*vein_-.25+.3*fract(sin(dot(floor(leafAt*240.),vec2(12.7,78.2)))*437.5));`).replace("#include <lights_fragment_begin>",`#include <lights_fragment_begin>
      #if NUM_DIR_LIGHTS > 0
        // With the sun behind it, a sail is a small red window.
        reflectedLight.directDiffuse+=thin_*directionalLights[0].color*vec3(.34,.05,.03)*pow(max(0.,dot(-normalize(vViewPosition),directionalLights[0].direction)),2.);
      #endif`);
  });
}

/** Where they cross the trail this evening, in meters east of the middle. It is always where the ground is mild. */
const CROSSINGS=[-172,-118,28,84,126,158];
export const crossing=()=>CROSSINGS[Math.floor(lot(3)*CROSSINGS.length)]!;

export function regatta({group,height,sound}: Stage,middle: number,trail: (x: number) => number,clear: (x: number,z: number) => number) {
  const shape=cutter(), gait=new THREE.InstancedBufferAttribute(new Float32Array(2*MOST),2);
  shape.setAttribute("gait",gait);
  const {place,done}=flock(group,"cutters",shape,sailing(),MOST);
  // Each keeps out of the way a little longer than it has to.
  const aside=new Float32Array(MOST), flat=new Float32Array(MOST);
  let ticks=0;
  /** Where the line runs, `s` meters from its start. The wind is behind them for most of it. */
  function along(s: number): [x: number, z: number] {
    const cross=crossing(), side=lot(4)<.5 ? 1 : -1, t=s-LONG/2;
    return [middle+cross-.62*t+1.5*Math.sin(s*.21+9*lot(5)),trail(cross)+side*(.78*t+.9*Math.sin(s*.33))];
  }
  return {
    /** The middle of it, or nothing on any other evening. */
    where: ()=>evening()==="sails" ? along(LONG/2) : null,
    move({focus,time,dt,still}: Now,passers: readonly Passer[]) {
      const [cx,cz]=along(LONG/2), away=Math.hypot(cx-focus.x,cz-focus.z);
      if (evening()!=="sails" || away>LONG/2+34) { done(0); return; }
      const now=seconds(), gap=LONG/MOST;
      let heard=Infinity;
      for (let i=0;i<MOST;i++) {
        // Never quite the same distance apart: each hurries and dawdles for itself.
        const s=((i*gap+(still ? 0 : now*PACE)+.35*Math.sin(now*.23+i*2.4))%LONG+LONG)%LONG, [x,z]=along(s), [nx,nz]=along(s+.12), way=Math.atan2(nx-x,nz-z), ax=Math.cos(way), az=-Math.sin(way);
        let wants=.12*noise(i*7.7,now*.2), duck=0;
        for (const one of passers) {
          const dx=x-one.x, dz=z-one.z, off=Math.hypot(dx,dz), room=one.snake ? .8 : .55;
          if (off>room+.7) continue;
          const by=dx*ax+dz*az;
          wants+=(by<0 ? -1 : 1)*Math.max(0,room-Math.abs(by))*(1-rise(room,room+.7,off));
          // Something that large and that quick: put the sail down and hold on.
          if (one.pace>1.5) duck=Math.max(duck,1-rise(room,room+.6,off));
          heard=Math.min(heard,off);
        }
        aside[i]!+=(wants-aside[i]!)*Math.min(1,dt*5);
        flat[i]!+=(duck-flat[i]!)*Math.min(1,dt*(duck>flat[i]! ? 14 : 1.6));
        const px=x+ax*aside[i]!, pz=z+az*aside[i]!, ends=rise(0,1.4,s)*(1-rise(LONG-1.4,LONG,s)), size=(1.05+.5*speck(i,4))*ends*Math.max(.001,clear(px,pz));
        place(i,px,height(px,pz)+.004,pz,way+between(0,.25*Math.sin(now*1.1+i))+(wants-aside[i]!)*1.2,size);
        gait.setXY(i,still ? i : (time*PACE*2.4+i*.7)*(1-.8*flat[i]!),flat[i]!);
      }
      done(MOST);
      gait.needsUpdate=true;
      // Six feet each, on dry ground: a very small sound, for whoever bends down.
      if ((ticks-=dt)<0 && heard<1.3) { ticks=.09+.1*speck(Math.floor(now*9),3); sound.rustle(.02,.012,5200+900*speck(Math.floor(now*11),5)); }
    },
  };
}
