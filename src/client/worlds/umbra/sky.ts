// Copyright 2026 James Trefry
// SPDX-License-Identifier: MIT

// Umbra's sky. The giant never moves, because Umbra always keeps the same
// face to it. We are near the pole, so the sun goes round and never sets.
// Only the giant can hide it.
import * as THREE from "three";
import { rise, speck } from "../painter.ts";
import type { Now, Stage } from "../painter.ts";
import { playing } from "../scene.ts";
import { pool, ranges, SHEER } from "../vista.ts";
import { play } from "./band.ts";
import { tutti } from "./concert.ts";
import { POND } from "./land.ts";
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

const GALAXY=toward(-29,18), OVERHEAD=toward(-29,64);

/** Which way the sun is. It slows down behind the giant: that is the one thing here we stretch. */
export function sunward(now: Now) {
  const from=((clock(now)-MIDDLE)/TURN%1+1.5)%1*TURN-TURN/2, away=Math.abs(from);
  const turned=away<HALF ? WIDE*away/HALF : WIDE+(180-WIDE)*(away-HALF)/(TURN/2-HALF);
  // It has come out early if somebody has called it back, and waits at the edge until the clock agrees.
  const seen=Math.max(turned,THREE.MathUtils.lerp(WIDE+.8,turned,shade(now)));
  return toward(seen*(from<0 ? -1 : 1),HIGH+13*(1-Math.cos(seen*RAD)));
}
/** Where the light comes from in the dark. */
export const starward=GALAXY;

// However large it grows, none of it is ever too far away to be drawn.
const PLANE="varying vec2 p;void main(){p=2.*uv-1.;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);gl_Position.z=min(gl_Position.z,.99999*gl_Position.w);}";
const FINISH=`
#include <tonemapping_fragment>
#include <colorspace_fragment>
}`;
const NOISE=`
float dots(vec2 i){return fract(sin(dot(i,vec2(127.1,311.7)))*43758.5453);}
float gentle(vec2 q){vec2 i=floor(q),f=fract(q);f=f*f*(3.-2.*f);return mix(mix(dots(i),dots(i+vec2(1,0)),f.x),mix(dots(i+vec2(0,1)),dots(i+vec2(1,1)),f.x),f.y);}
float cloud(vec2 q){return .5*gentle(q)+.3*gentle(q*2.1+7.)+.2*gentle(q*4.3+3.);}`;

/** Something flat, far away, that faces the player. */
function poster<U extends Record<string, THREE.IUniform>>(half: number,order: number,uniforms: U,fragment: string,add=false) {
  const material=new THREE.ShaderMaterial({uniforms,vertexShader:PLANE,fragmentShader:"varying vec2 p;"+NOISE+fragment+FINISH,
    ...SHEER,blending:add ? THREE.AdditiveBlending : THREE.CustomBlending});
  const mesh=new THREE.Mesh(new THREE.PlaneGeometry(2*half,2*half),material);
  mesh.renderOrder=order;
  mesh.frustumCulled=false;
  return {mesh,uniforms};
}
const num=(value=0)=>({value});

/** The giant, where its middle is (0, 0) and its edge is 1 away. */
const GIANT=`
    vec4 giant(vec2 q,vec3 sun,float dark,float hours){
      float r=length(q),inside=1.-smoothstep(.992,1.,r);
      vec3 n=vec3(q,sqrt(max(0.,1.-r*r)));
      // Tilted a little, so that the stripes lean.
      float high=n.y*.97+n.x*.24,along=atan(n.x,n.z+.001)+hours;
      // Each stripe goes its own way, and where two meet they curl.
      float wind=cloud(vec2(along*3.,high*9.))-.5,fine=cloud(vec2(along*9.+6.*wind,high*30.))-.5;
      float y=high+.05*wind+.012*fine*cos(high*30.),bands=.5+.5*sin(y*23.+2.*sin(y*7.)),thin=.5+.5*sin(y*61.+wind*3.+fine*2.);
      vec3 c=mix(vec3(.72,.55,.40),vec3(.90,.84,.74),bands);
      c=mix(c,vec3(.50,.23,.17),smoothstep(.55,.95,.5+.5*sin(y*11.+1.3))*.8);
      c=mix(c,vec3(.20,.42,.47),smoothstep(.35,.75,y)*.75+smoothstep(-.45,-.85,y)*.7);
      c*=.86+.2*thin+.25*wind+.22*fine;
      // One old storm, still turning, and three young ones.
      vec2 eye=vec2(n.x-.32,(high+.27)*2.1);
      float reach=length(eye),swirl=.5+.5*sin(atan(eye.y,eye.x)*2.+reach*46.-hours*9.);
      c=mix(c,mix(vec3(.72,.27,.14),vec3(.94,.62,.42),swirl),smoothstep(.24,.13,reach)*.9);
      for (int i=0;i<3;i++) c=mix(c,vec3(.97,.93,.86),.8*smoothstep(.05,.025,length(vec2(n.x+.42-.23*float(i),(high-.36)*1.5))));
      float day=max(0.,dot(n,sun));
      c*=.035+1.05*pow(day,.8);
      // With the sun behind it, its air is lit all the way round.
      float edge=exp(-abs(r-1.)*42.)+.35*exp(-abs(r-1.)*9.);
      vec3 ring=vec3(1.,.36,.13)*edge*dark+vec3(.35,.5,.8)*exp(-abs(r-1.)*30.)*day*.5*(1.-dark);
      return vec4(c*inside*(1.-.96*dark)+ring,max(inside,min(1.,edge*dark)));
    }`;
function giantFace() {
  return poster(FAR*Math.tan(WIDE*RAD)*1.25,-18.4,{sun:{value:new THREE.Vector3(0,0,1)},dark:num(),hours:num()},GIANT+`
    uniform vec3 sun;uniform float dark,hours;
    void main(){ gl_FragColor=giant(p*1.25,sun,dark,hours);`);
}

const SPIRAL=`
    vec3 spiral(vec2 p){
      // It leans away from us, so its circle is a wide oval.
      vec2 q=mat2(.86,.51,-.51,.86)*p;q.y*=1.75;
      float r=length(q),turn=atan(q.y,q.x),dust=cloud(q*7.+3.);
      float arm=.5+.5*cos(2.*turn+7.5*log(r+.03)+1.4*(dust-.5));
      float disc=exp(-r*3.1)*smoothstep(1.,.55,r);
      vec3 c=vec3(.42,.56,1.)*disc*pow(arm,2.2)*(.45+1.3*dust);
      c+=vec3(1.,.42,.55)*disc*pow(arm,7.)*smoothstep(.55,.8,cloud(q*16.))*.8;
      c+=vec3(1.,.83,.62)*(1.1*exp(-r*r*190.)+.30*exp(-r*7.));
      float grain=dots(floor(p*330.));
      return c+vec3(.9,.95,1.)*step(.985,grain)*disc*(.4+arm)*1.6;
    }`;
const galaxyFace=()=>poster(FAR*.72,-19.5,{shown:num()},SPIRAL+"uniform float shown;void main(){gl_FragColor=vec4(spiral(p)*shown,1.);",true);

/** The same sky once more, for the water. */
const REFLECTED=NOISE+GIANT+SPIRAL+`
    uniform vec3 giantSun,sunAt,giantAt,spiralAt;uniform float dark,hours,shown,big;
    vec2 beside(vec3 way,vec3 at){
      // How far to the right and how far up from it, as seen by whoever looks at it.
      vec3 right=normalize(cross(at,vec3(0.,1.,0.))),up=cross(right,at);
      float ahead=dot(way,at);
      return ahead<.1 ? vec2(9.) : vec2(dot(way,right),dot(way,up))/ahead;
    }
    vec3 heavens(vec3 from,vec3 way,vec3 color){
      vec2 grid=vec2(atan(way.z,way.x)*90.,way.y*110.);
      color+=shown*step(.992,dots(floor(grid)))*smoothstep(.5,.1,length(fract(grid)-.5));
      vec2 far=beside(way,spiralAt)/(.72*big);
      if (length(far)<1.) color+=spiral(far)*shown;
      color+=(1.-dark)*vec3(1.,.93,.8)*(1.6*smoothstep(.9993,.9997,dot(way,sunAt))+.5*pow(max(0.,dot(way,sunAt)),420.));
      vec2 q=beside(way,giantAt)/${Math.tan(WIDE*RAD).toFixed(4)};
      if (length(q)<1.6) { vec4 face=giant(q,giantSun,dark,hours); color=mix(color,face.rgb,face.a); }
      return color;
    }`;

/** A sister moon, and the glow round it while it hums. */
const moonFace=(half: number,r: number,g: number,b: number)=>poster(half*2.6,-18.2,{sun:{value:new THREE.Vector3(0,0,1)},hum:num()},`
    uniform vec3 sun;uniform float hum;
    void main(){
      vec2 q=p*2.6;float r=length(q),inside=1.-smoothstep(.95,1.,r);
      vec3 n=vec3(q,sqrt(max(0.,1.-r*r)));
      vec3 c=vec3(${r.toFixed(2)},${g.toFixed(2)},${b.toFixed(2)})*(.75+.5*cloud(q*4.))*(.08+max(0.,dot(n,sun)));
      float rings=(.5+.5*cos(r*14.))*exp(-(r-1.)*1.3)*step(1.,r)*smoothstep(2.6,1.8,r)*hum;
      gl_FragColor=vec4(c*inside+vec3(.62,.84,1.)*(rings*.8+inside*hum*.3),max(inside,rings*.8));`);

/** The sisters: how wide each swings, how often it goes round, and its note. F, A and C, and never all of them. */
const SISTERS=[{swing:47,times:1,half:3.1,color:[.78,.74,.68]},{swing:33,times:2,half:2.5,color:[.62,.72,.80]},{swing:22,times:4,half:2,color:[.84,.62,.48]}] as const;

export function buildSky({sky,group,height,air}: Stage) {
  const stars=starField(), galaxy=galaxyFace(), giant=giantFace();
  // The hills stand lower toward the giant.
  const land=ranges(sky,air,[{seed:57,high:19,kind:"peaks",shade:.7,gap:Math.PI/2},{seed:21,high:10,kind:"mesas",shade:.52,gap:Math.PI/2},{seed:9,high:4,kind:"hills",shade:.36,gap:Math.PI/2}]);
  galaxy.mesh.position.copy(GALAXY).multiplyScalar(FAR);
  giant.mesh.position.copy(toward(0,HIGH,FAR));
  const sun=poster(9,-19,{shown:num(1)},`uniform float shown;void main(){float r=length(p);gl_FragColor=vec4(vec3(1.,.93,.8)*(smoothstep(.2,.17,r)*2.+.5*pow(max(0.,1.-r),3.))*shown,1.);`,true);
  const moons=SISTERS.map(({half,color: [r,g,b]})=>moonFace(half,r,g,b));
  sky.add(stars);
  for (const {mesh} of [galaxy,sun,giant,...moons]) {
    sky.add(mesh);
    mesh.lookAt(0,0,0);
  }
  const reflected={
    giantSun:giant.uniforms.sun,dark:giant.uniforms.dark,hours:giant.uniforms.hours,shown:galaxy.uniforms.shown,
    sunAt:{value:new THREE.Vector3()},giantAt:{value:toward(0,HIGH)},spiralAt:{value:GALAXY},big:num(1),
  };
  const pond=pool(height,{west:POND.x-27,east:POND.x+27,north:POND.z-16,south:POND.z+16,level:POND.level,deep:0x1a1f3c,rough:.035,air,land,heavens:REFLECTED,uniforms:reflected});
  group.add(pond.mesh);
  const back=new THREE.Quaternion(), lit=new THREE.Vector3();
  /** The sun's direction, as something on the sky sees it. */
  const across=(mesh: THREE.Mesh,way: THREE.Vector3)=>lit.copy(way).applyQuaternion(back.copy(mesh.quaternion).invert());
  let hummed=-1;

  return (now: Now)=>{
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
    const chord=playing(now,"chord"), closer=chord ? chord.through("closer",8)*(1-chord.through("back",6)) : 0;
    galaxy.mesh.scale.setScalar(1+1.1*closer);
    galaxy.mesh.position.copy(GALAXY).lerp(OVERHEAD,.34*closer).normalize().multiplyScalar(FAR);
    galaxy.mesh.lookAt(0,0,0);
    galaxy.uniforms.shown.value=night*(1+.5*closer);
    reflected.big.value=1+1.1*closer;
    reflected.sunAt.value.copy(way);
    pond.flow(now.time);
    moons.forEach(({mesh,uniforms},i)=>{
      const {swing,times}=SISTERS[i]!;
      // The fastest is half a round ahead, so the three can never meet.
      const turned=2*Math.PI*3*times*time/TURN+(i===2 ? Math.PI : 0), front=-Math.cos(turned);
      const aside=swing*Math.sin(turned);
      mesh.position.copy(toward(aside,HIGH+aside*.16+2.5*(i-1),FAR));
      mesh.lookAt(0,0,0);
      // While it sings to the ending, its light comes through whatever is before it.
      const sings=tutti.moons[i]!;
      mesh.renderOrder=front>0 || sings>.01 ? -18.2 : -18.6;
      mesh.scale.setScalar(1+.7*sings);
      if (sings>.01) tutti.from.copy(mesh.position).normalize();
      uniforms.sun.value.copy(across(mesh,way));
      const humming=front>.9;
      uniforms.hum.value+=(Math.max(humming ? 1 : 0,3*sings)-uniforms.hum.value)*Math.min(1,now.dt*2);
      if (humming && Math.floor(time/3)!==hummed) play("hum",[41,45,48][i]!,4.6,null,{loud:.034});
    });
    hummed=Math.floor(time/3);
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
  const stars=new THREE.Points(field,new THREE.PointsMaterial({size:1.6,sizeAttenuation:false,vertexColors:true,...SHEER}));
  stars.renderOrder=-20;
  stars.frustumCulled=false;
  return stars;
}
