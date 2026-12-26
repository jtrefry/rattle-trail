// Copyright 2026 James Trefry
// SPDX-License-Identifier: MIT

// The big lamps at the two camps. A flash of one is a light in the sky of the
// other world, there and then. `server/src/game/voices.rt` has the rule. The
// first flash on Hither has a story, and `lamp.ts` and `faraway.ts` draw that one.
import * as THREE from "three";
import { fading, voices } from "../../voices.ts";
import type { Voice } from "../../voices.ts";
import { rise } from "../painter.ts";
import type { Now, Stage } from "../painter.ts";
import { playing } from "../scene.ts";
import { SHEER } from "../vista.ts";
import { campOn } from "./faraway.ts";
import type { Handle } from "./handle.ts";
import { BLUE, GOLD } from "./lights.ts";
import { LAMP as STANDS } from "./places.ts";
import { HALF_WIDE, other, turnOf, TWIN } from "./sky.ts";
import type { Twin } from "./sky.ts";

/** The middle of each world on the server, and the color of its big lamp. */
const MIDDLE: Record<Twin, number>={hither:18000,yon:21000}, LAMP: Record<Twin, number>={hither:BLUE,yon:GOLD};
/** How far away the page with the light is, and how wide the other world is there. */
const AWAY=86, WIDE=AWAY*Math.tan(HALF_WIDE);

const shine=(color: number,wide: number)=>{
  const look=new THREE.ShaderMaterial({
    ...SHEER,uniforms:{tint:{value:new THREE.Color(color)},lit:{value:0}},
    vertexShader:"varying vec2 v;void main(){v=uv*2.-1.;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}",
    // A white heart, a glow, and the four thin rays that eyes add by themselves. A dark edge keeps it a light over a bright sea, too.
    fragmentShader:`uniform vec3 tint;uniform float lit;varying vec2 v;void main(){
      float d=length(v),heart=1.-smoothstep(.07,.13,d),glow=pow(max(0.,1.-1.6*d),2.);
      float rays=max(0.,1.-d)*(exp(-abs(v.x)*52.)+exp(-abs(v.y)*52.));
      float light=min(1.,heart+glow+.9*rays),edge=.62*pow(max(0.,1.-1.25*d),1.4);
      gl_FragColor=vec4(mix(vec3(.01,.015,.05),mix(tint,vec3(1.),max(heart,.7*rays)),light),max(light,edge)*lit);
      #include <colorspace_fragment>
    }`,
  }), one=new THREE.Mesh(new THREE.PlaneGeometry(2*wide,2*wide),look);
  one.renderOrder=-14;
  one.frustumCulled=false;
  one.visible=false;
  return {one,set(lit: number) { one.visible=lit>.01; look.uniforms.lit!.value=lit; }};
};

/** How long a lamp is on, and off, for each word. Slow enough for any eyes. */
const ON=.5, OFF=.4;
/** How bright a lamp is `age` seconds after its first flash began, from 0 to 1. Without motion, it comes up once and goes. */
function flashing(age: number,{beats}: Voice,still: boolean) {
  if (age<0) return 0;
  if (still) return rise(0,.6,age)*(1-rise(1.6,3,age));
  const turn=Math.floor(age/(ON+OFF)), t=age-turn*(ON+OFF);
  if (turn>=beats) return 0;
  return rise(0,.06,t)*(turn===beats-1 ? fading(t*1.3) : 1-rise(ON-.1,ON,t));
}

/** Hang the light of the other lamp in the sky, and light the lamp of this world. It runs for each frame. */
export function lightLamps(stage: Stage,here: Twin,handle: Handle) {
  const {sky,group,height,sound}=stage, over=other(here), page=new THREE.Group();
  page.position.copy(TWIN).multiplyScalar(AWAY);
  page.lookAt(0,0,0);
  sky.add(page);

  const light=shine(LAMP[over],12);
  page.add(light.one);

  // The lamp at this camp: a beam, as wide as a field by the time it leaves, and its glass, too bright to look at.
  const beam=new THREE.Group(), long=70;
  const ray=new THREE.ShaderMaterial({
    transparent:true,depthWrite:false,side:THREE.DoubleSide,blending:THREE.AdditiveBlending,uniforms:{tint:{value:new THREE.Color(LAMP[here])},lit:{value:0}},
    vertexShader:"varying vec3 n,to;varying float gone;void main(){vec4 at=modelViewMatrix*vec4(position,1.);n=normalMatrix*normal;to=-at.xyz;gone=uv.y;gl_Position=projectionMatrix*at;}",
    // Light in air is thickest along the middle, and has no edge.
    fragmentShader:"uniform vec3 tint;uniform float lit;varying vec3 n,to;varying float gone;void main(){float deep=abs(dot(normalize(n),normalize(to)));gl_FragColor=vec4(tint*lit*.5*pow(deep,1.8)*pow(1.-gone,1.6),1.);\n#include <colorspace_fragment>\n}",
  });
  const glass=new THREE.MeshBasicMaterial({color:0xffffff,transparent:true,opacity:0,depthWrite:false,side:THREE.DoubleSide,fog:false});
  beam.add(new THREE.Mesh(new THREE.CylinderGeometry(5.5,.6,long,40,1,true).translate(0,long/2,0).rotateX(Math.PI/2),ray),new THREE.Mesh(new THREE.CircleGeometry(.86,32).translate(0,0,-.3),glass));
  const x=MIDDLE[here]+STANDS.x, z=STANDS.z;
  beam.position.set(x,height(x,z)+STANDS.high,z);
  beam.lookAt(TWIN.clone().multiplyScalar(50).add(beam.position));
  beam.visible=false;
  group.add(beam);

  const rung=new WeakMap<Voice, number>();
  /** A sound for each flash as it begins, and never twice. */
  const ring=(voice: Voice,age: number,make: (beat: number) => void)=>{
    const beat=age<0 ? -1 : Math.min(voice.beats-1,Math.floor(age/(ON+OFF)));
    if (beat>(rung.get(voice) ?? -1)) { rung.set(voice,beat); make(beat); }
  };

  return (now: Now)=>{
    let there=0, mine=0;
    const camp=campOn(WIDE,2*Math.PI*turnOf(now)), story=playing(now,here==="hither" ? "lamp" : "hither/lamp");
    light.one.position.set(camp.x,camp.y+1.1,0);
    for (const voice of voices) if (voice.how==="lamp") {
      if (story && !voice.words && Math.abs(story.age-voice.age)<1.5) continue;
      if (voice.world===here) {
        const age=voice.age-voice.after;
        there=Math.max(there,flashing(age,voice,now.still));
        voice.at=page.localToWorld((voice.at ?? new THREE.Vector3()).set(camp.x,camp.y+3.5,0));
        ring(voice,age,beat=>{ sound.tone(784*(beat%2 ? 1.122 : 1),.7,.045,"sine"); sound.tone(1568*(beat%2 ? 1.122 : 1),.4,.014,"sine"); });
      } else {
        mine=Math.max(mine,flashing(voice.age,voice,now.still));
        const takes=now.still ? 1.6 : voice.beats*(ON+OFF)-OFF;
        handle.pull(flashing(voice.age,voice,now.still),rise(-.1,.2,voice.age)*(1-rise(takes,takes+.5,voice.age)));
        const loud=Math.max(0,1-Math.hypot(now.focus.x-x,now.focus.z-z)/24);
        // The shutter, open and shut.
        ring(voice,voice.age,()=>{ sound.rustle(.04,.16*loud,1700); sound.tone(148,.09,.09*loud,"triangle",92); sound.rustle(.05,.12*loud,900,ON); });
      }
    }
    light.set(there);
    beam.visible=mine>.01;
    ray.uniforms.lit!.value=mine;
    glass.opacity=mine;
  };
}
