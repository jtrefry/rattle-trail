// Copyright 2026 James Trefry
// SPDX-License-Identifier: MIT

// Umbra's sky. The giant never moves, because Umbra always keeps the same
// face to it. We are near the pole, so the sun goes round and never sets.
// Only the giant can hide it.
import * as THREE from "three";
import { rise, speck } from "../painter.ts";
import type { Now, Stage } from "../painter.ts";
import { skyline } from "../props.ts";
import { clock, shade } from "./waves.ts";

const RAD=Math.PI/180;
/** How far away the sky is drawn: behind the hills on the horizon. */
const FAR=155;
/** The giant's middle is this high, and from there to its edge is as far. It is drawn larger than it would be. */
const HIGH=12, WIDE=13;
/** The middle of the eclipse, and half its length, in seconds: as on the server. */
const MIDDLE=936, HALF=180, TURN=1560;

/** Which way something is, by degrees north or south of due east, and degrees up. */
const toward=(aside: number,up: number,far=1)=>
  new THREE.Vector3(Math.cos(up*RAD)*Math.cos(aside*RAD),Math.sin(up*RAD),Math.cos(up*RAD)*Math.sin(aside*RAD)).multiplyScalar(far);

const GALAXY=toward(-29,18);

/** Which way the sun is. It slows down behind the giant: that is the one thing here we stretch. */
export function sunward(now: Now) {
  const from=((clock(now)-MIDDLE)/TURN%1+1.5)%1*TURN-TURN/2, away=Math.abs(from);
  const turned=away<HALF ? WIDE*away/HALF : WIDE+(180-WIDE)*(away-HALF)/(TURN/2-HALF);
  return toward(turned*Math.sign(from),HIGH+13*(1-Math.cos(turned*RAD)));
}
/** Where the light comes from in the dark. */
export const starward=GALAXY;

const PLANE="varying vec2 p;void main(){p=2.*uv-1.;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}";
const FINISH=`
#include <tonemapping_fragment>
#include <colorspace_fragment>
}`;
const NOISE=`
float dots(vec2 i){return fract(sin(dot(i,vec2(127.1,311.7)))*43758.5453);}
float soft(vec2 q){vec2 i=floor(q),f=fract(q);f=f*f*(3.-2.*f);return mix(mix(dots(i),dots(i+vec2(1,0)),f.x),mix(dots(i+vec2(0,1)),dots(i+vec2(1,1)),f.x),f.y);}
float cloud(vec2 q){return .5*soft(q)+.3*soft(q*2.1+7.)+.2*soft(q*4.3+3.);}`;

/** Something flat, far away, that faces the player. */
function poster<U extends Record<string, THREE.IUniform>>(half: number,order: number,uniforms: U,fragment: string,add=false) {
  const material=new THREE.ShaderMaterial({uniforms,vertexShader:PLANE,fragmentShader:"varying vec2 p;"+NOISE+fragment+FINISH,
    transparent:true,depthWrite:false,fog:false,blending:add ? THREE.AdditiveBlending : THREE.NormalBlending});
  const mesh=new THREE.Mesh(new THREE.PlaneGeometry(2*half,2*half),material);
  mesh.renderOrder=order;
  mesh.frustumCulled=false;
  return {mesh,uniforms};
}
const num=(value=0)=>({value});

function giantFace() {
  return poster(FAR*Math.tan(WIDE*RAD)*1.25,-16,{sun:{value:new THREE.Vector3(0,0,1)},dark:num(),hours:num()},`
    uniform vec3 sun;uniform float dark,hours;
    void main(){
      vec2 q=p*1.25;float r=length(q),inside=1.-smoothstep(.992,1.,r);
      vec3 n=vec3(q,sqrt(max(0.,1.-r*r)));
      // Tilted a little, so that the stripes lean.
      float high=n.y*.97+n.x*.24,along=atan(n.x,n.z+.001)+hours;
      float wind=cloud(vec2(along*3.,high*9.))-.5;
      float y=high+.05*wind,bands=.5+.5*sin(y*23.+2.*sin(y*7.)),thin=.5+.5*sin(y*61.+wind*3.);
      vec3 c=mix(vec3(.72,.55,.40),vec3(.86,.80,.70),bands);
      c=mix(c,vec3(.50,.23,.17),smoothstep(.55,.95,.5+.5*sin(y*11.+1.3))*.8);
      c=mix(c,vec3(.20,.42,.47),smoothstep(.35,.75,y)*.75+smoothstep(-.45,-.85,y)*.7);
      c*=.86+.2*thin+.25*wind;
      // One old storm.
      vec2 eye=vec2((n.x-.32)*1.,(high+.27)*2.1);
      c=mix(c,vec3(.80,.36,.20),smoothstep(.22,.12,length(eye))*.85);
      float day=max(0.,dot(n,sun));
      c*=.035+1.05*pow(day,.8);
      // With the sun behind it, its air is lit all the way round.
      float edge=exp(-abs(r-1.)*42.)+.35*exp(-abs(r-1.)*9.);
      vec3 ring=vec3(1.,.36,.13)*edge*dark;
      gl_FragColor=vec4(c*inside*(1.-.96*dark)+ring,max(inside,min(1.,edge*dark)));`);
}

function galaxyFace() {
  return poster(FAR*.72,-19,{shown:num()},`
    uniform float shown;
    void main(){
      // It leans away from us, so its circle is a wide oval.
      vec2 q=mat2(.86,.51,-.51,.86)*p;q.y*=1.75;
      float r=length(q),turn=atan(q.y,q.x),dust=cloud(q*7.+3.);
      float arm=.5+.5*cos(2.*turn+7.5*log(r+.03)+1.4*(dust-.5));
      float disc=exp(-r*3.1)*smoothstep(1.,.55,r);
      vec3 c=vec3(.42,.56,1.)*disc*pow(arm,2.2)*(.45+1.3*dust);
      c+=vec3(1.,.42,.55)*disc*pow(arm,7.)*smoothstep(.55,.8,cloud(q*16.))*.8;
      c+=vec3(1.,.83,.62)*(1.1*exp(-r*r*190.)+.30*exp(-r*7.));
      float grain=dots(floor(p*330.));
      c+=vec3(.9,.95,1.)*step(.985,grain)*disc*(.4+arm)*1.6;
      gl_FragColor=vec4(c*shown,1.);`,true);
}

/** A sister moon, and the glow round it while it hums. */
const moonFace=(half: number,r: number,g: number,b: number)=>poster(half*2.6,-15,{sun:{value:new THREE.Vector3(0,0,1)},hum:num()},`
    uniform vec3 sun;uniform float hum;
    void main(){
      vec2 q=p*2.6;float r=length(q),inside=1.-smoothstep(.95,1.,r);
      vec3 n=vec3(q,sqrt(max(0.,1.-r*r)));
      vec3 c=vec3(${r.toFixed(2)},${g.toFixed(2)},${b.toFixed(2)})*(.75+.5*cloud(q*4.))*(.08+max(0.,dot(n,sun)));
      float rings=(.5+.5*cos(r*14.))*exp(-(r-1.)*1.3)*step(1.,r)*smoothstep(2.6,1.8,r)*hum;
      gl_FragColor=vec4(c*inside+vec3(.62,.84,1.)*(rings*.8+inside*hum*.3),max(inside,rings*.8));`);

/** The sisters: how wide each swings, how often it goes round, and its note. F, A and C, and never all of them. */
const SISTERS=[{swing:47,times:1,half:3.1,hz:87.3,color:[.78,.74,.68]},{swing:33,times:2,half:2.5,hz:110,color:[.62,.72,.80]},{swing:22,times:4,half:2,hz:130.8,color:[.84,.62,.48]}] as const;

export function buildSky({sky,sound}: Stage) {
  const stars=starField(), galaxy=galaxyFace(), giant=giantFace(), ridge=skyline(9,57,1.6);
  galaxy.mesh.position.copy(GALAXY).multiplyScalar(FAR);
  giant.mesh.position.copy(toward(0,HIGH,FAR));
  const sun=poster(9,-17,{shown:num(1)},`uniform float shown;void main(){float r=length(p);gl_FragColor=vec4(vec3(1.,.93,.8)*(smoothstep(.2,.17,r)*2.+.5*pow(max(0.,1.-r),3.))*shown,1.);`,true);
  const moons=SISTERS.map(({half,color: [r,g,b]})=>moonFace(half,r,g,b));
  // The hills hide whatever is behind them, so they have a depth.
  ridge.material.depthWrite=ridge.material.depthTest=true;
  sky.add(stars,ridge);
  for (const {mesh} of [galaxy,sun,giant,...moons]) {
    sky.add(mesh);
    mesh.lookAt(0,0,0);
  }
  const back=new THREE.Quaternion(), lit=new THREE.Vector3();
  /** The sun's direction, as something on the sky sees it. */
  const across=(mesh: THREE.Mesh,way: THREE.Vector3)=>lit.copy(way).applyQuaternion(back.copy(mesh.quaternion).invert());
  let hummed=-1, closer=0;

  return (now: Now,horizon: THREE.Color)=>{
    const dark=shade(now), way=sunward(now), time=clock(now), night=rise(.4,1,dark);
    sun.mesh.position.copy(way).multiplyScalar(FAR);
    sun.mesh.lookAt(0,0,0);
    sun.uniforms.shown.value=1-dark;
    giant.uniforms.sun.value.copy(across(giant.mesh,way));
    giant.uniforms.dark.value=dark;
    giant.uniforms.hours.value=time/TURN*2*Math.PI;
    stars.material.opacity=night;
    galaxy.uniforms.shown.value=night;
    // It seems to come closer. It is only your eyes.
    const chord=now.there.scenes.some(one=>one.id==="chord");
    closer+=((chord ? 1 : 0)-closer)*Math.min(1,now.dt*.6);
    galaxy.mesh.scale.setScalar(1+.45*closer);
    ridge.material.color.copy(horizon).multiplyScalar(.5);
    moons.forEach(({mesh,uniforms},i)=>{
      const {swing,times,hz}=SISTERS[i]!;
      // The fastest is half a round ahead, so the three can never meet.
      const turned=2*Math.PI*3*times*time/TURN+(i===2 ? Math.PI : 0), front=-Math.cos(turned);
      const aside=swing*Math.sin(turned);
      mesh.position.copy(toward(aside,HIGH+aside*.16+2.5*(i-1),FAR));
      mesh.lookAt(0,0,0);
      mesh.renderOrder=front>0 ? -15 : -16.5;
      uniforms.sun.value.copy(across(mesh,way));
      const humming=front>.9;
      uniforms.hum.value+=((humming ? 1 : 0)-uniforms.hum.value)*Math.min(1,now.dt*2);
      if (humming && Math.floor(time/2)!==hummed) sound.tone(hz,3.2,.022,"sine",hz);
    });
    hummed=Math.floor(time/2);
  };
}

function starField() {
  const many=1700, spots=new Float32Array(many*3), shades=new Float32Array(many*3);
  for (let i=0;i<many;i++) {
    const y=.02+.98*speck(i,11), turn=2*Math.PI*speck(i,12), wide=Math.sqrt(1-y*y), glow=.25+.75*speck(i,13)**4;
    spots.set([158*wide*Math.sin(turn),158*y,158*wide*Math.cos(turn)],i*3);
    shades.set([glow*(.8+.2*speck(i,14)),glow*.92,glow*(.85+.15*speck(i,15))],i*3);
  }
  const field=new THREE.BufferGeometry();
  field.setAttribute("position",new THREE.BufferAttribute(spots,3));
  field.setAttribute("color",new THREE.BufferAttribute(shades,3));
  const stars=new THREE.Points(field,new THREE.PointsMaterial({size:1.6,sizeAttenuation:false,vertexColors:true,transparent:true,fog:false,depthWrite:false}));
  stars.renderOrder=-20;
  stars.frustumCulled=false;
  return stars;
}
