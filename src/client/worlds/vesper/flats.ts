// Copyright 2026 James Trefry
// SPDX-License-Identifier: MIT

// The Glass Flats. A flare melted the sand here, and it set as green glass: a
// floor in plates, splashes round the edge of it, and three waves that never
// broke. Light goes through all of it. Nothing here is drawn see-through: the
// sky is worked out for each line of sight, as in still water, and dyed green
// by as much glass as the line goes through.
//
// Uneven glass is a lens, so bright spots lie on the floor, and creep along as
// the light swings. And the plates ring, each with a note of its own.
import * as THREE from "three";
import { mergeGeometries } from "three/addons/utils/BufferGeometryUtils.js";
import { trailTime } from "../../clock.ts";
import { rework } from "../../rework.ts";
import { hills, noise, phone, rise, speck } from "../painter.ts";
import type { Model, Now, Stage } from "../painter.ts";
import { grain, matte, put } from "../props.ts";
import { faceOf, lightHigh, sunHigh, sunny } from "./light.ts";

const X=6000;
/** The middle, as on the server, and how far the glass goes. */
export const FLATS={x:X-470,z:110};
const REACH=43;
/** From 0 beyond the glass to 1 on it. Its edge is as ragged as that of a puddle. */
export const fused=(x: number,z: number)=>{
  const away=Math.hypot(x-FLATS.x,z-FLATS.z);
  return away>REACH+9 ? 0 : 1-rise(REACH-5,REACH+1,away+4.5*noise(x/9,z/9)+2*noise(x/3.1,z/3.1));
};

const time={value:0};
/** `caustic(at)` is how light lies on the ground under uneven glass: a net of bright threads. */
const CAUSTIC=`
  float caustic(vec2 p,float t){
    // It repeats every two pi, and needs numbers far from 0.
    p=mod(p,6.28318)-250.;
    vec2 i=p;float c=1.;
    for(int n=0;n<3;n++){
      float k=t*(1.-1.1/float(n+1));
      i=p+vec2(cos(k-i.x)+sin(k+i.y),sin(k-i.y)+cos(k+i.x));
      c+=1./length(vec2(p.x/(sin(i.x+k)*200.),p.y/(cos(i.y+k)*200.))+1e-4);
    }
    c=1.17-pow(c/3.,1.4);
    return clamp(pow(abs(c),8.),0.,1.);
  }`;

// ---- What stands ----

/** Glass that stands up. `thin` runs from 0, where it is as thick as a wall, to 1, where it is as thin as paper. */
let standing: THREE.MeshStandardMaterial | undefined;
function bottle() {
  if (standing) return standing;
  const look=new THREE.MeshStandardMaterial({color:0x0c2a1a,roughness:.12,side:THREE.DoubleSide});
  look.userData.alone=true;
  return standing=rework(look,"bottle",shader=>{
    Object.assign(shader.uniforms,{grain:{value:grain()}});
    shader.vertexShader="attribute float thin;varying float thin_;varying vec2 flow_;\n"+shader.vertexShader.replace("#include <begin_vertex>","#include <begin_vertex>\nthin_=thin;flow_=vec2(position.z,position.y+position.x*.6);");
    shader.fragmentShader="uniform sampler2D grain;varying float thin_;varying vec2 flow_;\n"+shader.fragmentShader.replace("#include <emissivemap_fragment>",`#include <emissivemap_fragment>
      {
        vec3 look=normalize(vFogWay),out_=inverseTransformDirection(normal,viewMatrix);
        if (dot(look,out_)>0.) out_=-out_;
        float face=clamp(-dot(look,out_),0.,1.);
        // It ran while it was hot: streaks along the way it went, and bubbles that did not get out.
        vec4 run=texture2D(grain,flow_*vec2(1.35,.16));
        float bubbles=.45*smoothstep(.74,.82,texture2D(grain,flow_*3.9).r);
        out_=normalize(out_+(run.rgb-.5)*.35);
        // What stands behind it, bent on the way through.
        vec3 way=normalize(look-out_*.24*(1.-face)-vec3(0.,.06,0.)),behind=mix(horizon(way)*vec3(.62,.55,.42),heaven(way),smoothstep(-.06,.02,way.y));
        float thick=mix(1.9,.22,thin_)*(.72+.6*run.r)/(.35+.65*face);
        vec3 through=behind*exp(-thick*vec3(1.55,.34,.92));
        // The sun itself, spread by all that is in the glass.
        float sun=max(0.,dot(look,normalize(airSun)));
        through+=airGlow*exp(-thick*vec3(1.35,.22,.8))*(.55*pow(sun,3.)+.9*pow(sun,24.))*(.6+.9*run.g);
        float shine=.05+.95*pow(1.-face,4.);
        vec3 mirror=heaven(normalize(reflect(look,out_)*vec3(1.,.9,1.)+vec3(0.,.12,0.)));
        totalEmissiveRadiance+=mix(through*(1.-.35*bubbles),mirror,shine*.8)+airGlow*bubbles*.25*thin_;
      }`);
  });
}

/** A sheet with a front, a back and a torn edge. `at(u,v)` is a point of it, with how thin it is there, and `u` runs along it. */
function sheet(across: number,up: number,at: (u: number,v: number) => readonly [x: number, y: number, z: number, thin: number]) {
  const spots: number[]=[], thin: number[]=[], faces: number[]=[];
  for (let j=0;j<=up;j++) for (let i=0;i<=across;i++) { const [x,y,z,t]=at(i/across,j/up); spots.push(x,y,z); thin.push(t); }
  for (let j=0;j<up;j++) for (let i=0;i<across;i++) { const a=j*(across+1)+i, b=a+across+1; faces.push(a,a+1,b, a+1,b+1,b); }
  const shape=new THREE.BufferGeometry();
  shape.setAttribute("position",new THREE.Float32BufferAttribute(spots,3));
  shape.setAttribute("thin",new THREE.Float32BufferAttribute(thin,1));
  shape.setIndex(faces);
  shape.computeVertexNormals();
  return shape;
}

/** The line of a wave that is about to break, from its back on the ground, over the crest, to the lip. It goes toward +x, and is 1 high. */
const LINE=new THREE.CatmullRomCurve3([[-.78,-.03],[-.52,.16],[-.33,.45],[-.17,.76],[.06,.965],[.31,.98],[.5,.86],[.585,.68]].map(([x,y])=>new THREE.Vector3(x,y,0)));
/** And its hollow front, from the lip back down to the ground. */
const HOLLOW=new THREE.CatmullRomCurve3([[.585,.68],[.48,.80],[.3,.875],[.1,.82],[-.05,.62],[-.12,.36],[-.1,.12],[.02,-.03]].map(([x,y])=>new THREE.Vector3(x,y,0)));

function wave(fine: boolean) {
  const along=fine ? phone ? 26 : 44 : 14, up=fine ? phone ? 14 : 22 : 7, spot=new THREE.Vector3();
  const side=(line: THREE.Curve<THREE.Vector3>,front: boolean)=>sheet(along,up,(u,v)=>{
    const s=2*u-1, end=Math.max(0,1-Math.abs(s)**3.2), ragged=1+.1*hills(s*3.3,2,3)+.05*noise(s*19,7);
    line.getPoint(v,spot);
    // It is highest in the middle, and at both ends it is only a swell.
    const tall=(.12+.88*end**.8)*ragged, lip=front ? 1-v : v, curl=rise(.35,1,lip);
    // The lip hangs down in drops, some long and some short.
    const drops=curl**5*(.1*Math.abs(noise(s*23,3))+.07*Math.max(0,noise(s*41,9)));
    const x=spot.x*(.35+.65*end)*(1+.1*noise(s*5,v*3+4))-.16*s*s+.03*hills(s*9,v*6,2);
    return [x,Math.max(-.04,spot.y*tall-drops*(1+curl)),s*1.02+.03*noise(v*7,s*6),front ? 1-v*.92 : .06+.94*v**2.2] as const;
  });
  const shape=mergeGeometries([side(LINE,false),side(HOLLOW,true)]);
  return new THREE.Mesh(shape,bottle());
}
/** As high as it is large: the server says how high each is. */
export const glassWave: Model=()=>{
  const one=new THREE.Group().add(wave(true));
  // Light goes through it, so it throws none of a shadow.
  Object.assign(one.userData,{far:new THREE.Group().add(wave(false)),casts:new THREE.Group(),plainFrom:phone ? 40 : 70});
  return one;
};

/** A splash that never came down: a few blades, each thinner toward its tip, and a drop on one of them. */
export const glassFin=(seed: number): Model=>()=>{
  const roll=(use: number)=>speck(use,seed*17), build=(fine: boolean)=>{
    const parts: THREE.BufferGeometry[]=[], many=[4,3,5][seed-1]!;
    for (let i=0;i<many;i++) {
      const turn=i*2.4+roll(i), tall=(i ? .55+.6*roll(i+9) : 1.35), wide=.34+.3*roll(i+20), lean=.25+.45*roll(i+30), out=i ? .22+.2*roll(i+40) : 0;
      parts.push(sheet(fine ? 5 : 2,fine ? 9 : 4,(u,v)=>{
        const s=2*u-1, half=wide*(1-.86*v**1.6)*(1+.12*noise(v*5+i,s)), bow=lean*v*v*tall;
        return [s*half,tall*v*(1-.12*s*s)-.06,bow+.28*wide*s*s+.05*noise(v*6,i+s),.12+.85*v] as const;
      }).rotateY(turn).translate(out*Math.sin(turn),0,out*Math.cos(turn)));
    }
    return new THREE.Mesh(mergeGeometries(parts),bottle());
  };
  const one=new THREE.Group().add(build(true));
  Object.assign(one.userData,{far:new THREE.Group().add(build(false)),casts:new THREE.Group(),plainFrom:phone ? 18 : 30});
  return one;
};

/** A kettle on three pebbles, and two cups. */
export const glassKettle: Model=()=>{
  const one=new THREE.Group(), tin=matte(0xd23a26,{roughness:.3}), dark=matte(0x2b2320), blue=matte(0xe9e2d0,{roughness:.35});
  const turned=(line: [number, number][],around=20)=>new THREE.LatheGeometry(line.map(([r,y])=>new THREE.Vector2(r,y)),around);
  put(one,turned([[0,.05],[.15,.05],[.175,.09],[.17,.17],[.125,.245],[.075,.27],[.075,.283],[0,.3]]),tin);
  put(one,new THREE.SphereGeometry(.018,10,8),dark,0,.312,0);
  put(one,new THREE.CylinderGeometry(.012,.03,.17,10),tin,.2,.2,0).rotation.z=-.95;
  put(one,new THREE.TorusGeometry(.115,.009,8,20,Math.PI),dark,0,.27,0);
  for (let i=0;i<3;i++) put(one,new THREE.IcosahedronGeometry(.055,1),matte(0x6a5a50),.12*Math.sin(i*2.1),.022,.12*Math.cos(i*2.1)).scale.y=.6;
  for (const [x,z,full] of [[.14,-.4,false],[-.24,-.36,true]] as const) {
    put(one,turned([[0,.01],[.04,.01],[.05,.03],[.056,.1],[.05,.1],[.045,.03],[0,.022]],16),blue,x,0,z);
    put(one,new THREE.TorusGeometry(.024,.006,6,12),blue,x-.062,.055,z).rotation.y=0;
    if (full) put(one,new THREE.CircleGeometry(.048,16).rotateX(-Math.PI/2),matte(0x5a2c12,{roughness:.15}),x,.082,z);
  }
  return one;
};

// ---- What lies ----

/** How many steps the floor remembers, how far apart two are, and how many who stand on it darken it. */
const STEPS=8, STRIDE=.78, FEET=6;
/** How long a bright spot takes to come round to the kettle, in seconds, and how long it stays. */
const ROUND=76, STAYS=17;

/** The floor: plates of glass, with the sand far down under them. */
function floor(height: Stage["height"],small: boolean,shared: Record<string, THREE.IUniform>) {
  const cell=small ? 2.2 : 1.4, wide=REACH+6, count=Math.ceil(2*wide/cell), spots: number[]=[], much: number[]=[], faces: number[]=[];
  for (let j=0;j<=count;j++) for (let i=0;i<=count;i++) {
    const x=FLATS.x-wide+i*cell, z=FLATS.z-wide+j*cell, here=fused(x,z);
    spots.push(x-FLATS.x,height(x,z)+.05,z-FLATS.z);
    much.push(here);
  }
  for (let j=0;j<count;j++) for (let i=0;i<count;i++) {
    const a=j*(count+1)+i, b=a+count+1;
    if (Math.max(much[a]!,much[a+1]!,much[b]!,much[b+1]!)>.02) faces.push(a,b,a+1, a+1,b,b+1);
  }
  const shape=new THREE.BufferGeometry();
  shape.setAttribute("position",new THREE.Float32BufferAttribute(spots,3));
  shape.setAttribute("much",new THREE.Float32BufferAttribute(much,1));
  shape.setIndex(faces);
  shape.computeVertexNormals();
  const look=rework(new THREE.MeshStandardMaterial({color:0x143a26,roughness:.2,transparent:true,polygonOffset:true,polygonOffsetFactor:-1,polygonOffsetUnits:-2}),"glass-floor",shader=>{
    Object.assign(shader.uniforms,shared,{grain:{value:grain()}});
    shader.vertexShader="attribute float much;varying float much_;varying vec2 spot_;\n"+shader.vertexShader.replace("#include <begin_vertex>","#include <begin_vertex>\nmuch_=much;spot_=(modelMatrix*vec4(position,1.)).xz;");
    shader.fragmentShader=`uniform sampler2D grain;uniform vec4 steps[${STEPS}];uniform vec3 feet[${FEET}];uniform vec3 burner,tint;uniform float time,light;varying float much_;varying vec2 spot_;${CAUSTIC}
      vec2 dice(vec2 p){return fract(sin(vec2(dot(p,vec2(127.1,311.7)),dot(p,vec2(269.5,183.3))))*43758.5453);}
      // Which plate this is, and how far it is to the next.
      vec3 plate(vec2 p){
        vec2 i=floor(p),f=p-i,id=i;float a=9.,b=9.;
        for(int y=-1;y<=1;y++)for(int x=-1;x<=1;x++){vec2 g=vec2(x,y),r=g+.12+.76*dice(i+g)-f;float d=dot(r,r);if(d<a){b=a;a=d;id=i+g;}else if(d<b)b=d;}
        return vec3(id,sqrt(b)-sqrt(a));
      }
      /** One bright spot: a hard rim where the light folds over, and a net of threads in it. */
      float spot(vec2 off,float size,float seed){
        // It is long in the direction of the light.
        off*=vec2(.62,1.);
        float turn=atan(off.y,off.x),edge=size*(1.+.2*sin(turn*3.+seed+time*.11)+.1*sin(turn*5.-seed*2.)),away=length(off)/edge;
        float rim=(smoothstep(.036,0.,abs(away-.95))+.45*smoothstep(.02,0.,abs(away-.84-.05*sin(turn*4.+seed))))*(.55+.45*sin(turn*2.+seed)*sin(turn*3.-seed)),fill=smoothstep(1.,.8,away);
        return max(0.,rim)+fill*(.13+1.9*caustic(off*2.6/size+seed,time*.32+seed));
      }
      `+shader.fragmentShader.replace("#include <normal_fragment_maps>",`#include <normal_fragment_maps>
      vec3 one=plate(spot_/2.35+.5*(texture2D(grain,spot_*.043).rg-.5)+.09*(texture2D(grain,spot_*.31).rg-.5));
      vec2 tilt=dice(one.xy+7.)-.5;
      float swirl=texture2D(grain,spot_*.21+tilt).r;
      vec3 up_=normalize(vec3(tilt.x*.07+.05*(swirl-.5),1.,tilt.y*.07+.05*(texture2D(grain,spot_*.19).g-.5)));
      normal=normalize((viewMatrix*vec4(up_,0.)).xyz);`)
      .replace("#include <shadowmap_pars_fragment>","#include <shadowmap_pars_fragment>\n#include <shadowmask_pars_fragment>")
      .replace("#include <emissivemap_fragment>",`#include <emissivemap_fragment>
      {
        vec3 look=normalize(vFogWay);
        // What stands on it takes some of the light, and most of it right under the feet.
        float shaded=.5+.5*getShadowMask();
        for(int i=0;i<${FEET};i++){vec2 off=spot_-feet[i].xy;shaded*=1.-feet[i].z*exp(-dot(off,off)*7.);}
        float down=max(.02,-look.y),away=length(vFogWay);
        // Bubbles and veils lie deeper in it, so they move as somebody walks by.
        vec2 deep=spot_+look.xz/max(.22,down)*.22;
        float veil=texture2D(grain,deep*.17).r;
        // Round bubbles, one to a hand's breadth or none, each with the light on one side.
        vec2 cell_=floor(deep*5.),her_=dice(cell_+3.),in_=(fract(deep*5.)-.3-.4*her_)/(.06+.12*her_.y*her_.y);
        float seeds=step(.74,her_.x)*smoothstep(1.,.8,length(in_))*(.35+.65*smoothstep(.2,1.,length(in_+vec2(.3,0.))))*smoothstep(16.,5.,away);
        float forward=pow(max(0.,dot(normalize(look.xz),normalize(airSun.xz))),3.),crack=1.-smoothstep(.006,.022+.0012*away,one.z),near=smoothstep(60.,18.,away);
        vec3 sun=airGlow+airLow*.6;
        // The light runs through it from the side of the sun, and comes up green.
        vec3 body=sun*vec3(.045,.40,.17)*(.2+.62*forward)*(.55+.9*veil)*(.8+.4*dice(one.xy).x)+sun*vec3(.25,.6,.35)*seeds*.3;
        body*=1.-.7*crack*near;
        body+=sun*vec3(.3,.9,.5)*smoothstep(.06,.02,one.z)*(1.-crack)*near*(.04+.2*forward);
        vec3 mirror=heaven(normalize(reflect(look,up_)*vec3(1.,1.,1.)+vec3(0.,.02,0.)));
        float shine=.035+.9*pow(1.-down,5.);
        vec3 color=mix(body,mirror,shine*(1.-.6*crack));
        // The bright spots, each on its own slow way.
        float bright=0.;
        for(int k=0;k<2;k++){
          float size=k==0 ? 8.5 : 5.2;
          vec2 grid=spot_/size+float(k)*.5+time*vec2(.0052,.0031)*(k==0 ? 1. : -1.3),cell=floor(grid),her=dice(cell+float(k)*31.);
          vec2 at=.5+.26*vec2(sin(time*.061+her.x*6.3),cos(time*.047+her.y*6.3));
          bright+=step(.42,her.x)*spot((grid-cell-at)*size,k==0 ? 1.05+.7*her.y : .5+.4*her.y,her.y*40.);
        }
        bright+=burner.z*spot(spot_-burner.xy,.95,3.);
        color+=light*tint*vec3(.72,1.,.6)*bright;
        color*=shaded;
        // Rings of light that run out from every step.
        for(int i=0;i<${STEPS};i++){
          float age=time-steps[i].z;
          if(age<0.||age>2.6)continue;
          float far=distance(spot_,steps[i].xy);
          color+=sun*vec3(.45,1.2,.7)*steps[i].w*(smoothstep(.16,0.,abs(far-.15-age*3.4))*exp(-age*1.7-far*.22)+.8*exp(-far*far*2.4-age*3.2));
        }
        totalEmissiveRadiance+=color;
        diffuseColor.a=smoothstep(.30,.36,much_+.34*(texture2D(grain,spot_*.071).r-.5)+.12*(texture2D(grain,spot_*.37).r-.5));
      }`);
  });
  const mesh=new THREE.Mesh(shape,look);
  mesh.position.set(FLATS.x,0,FLATS.z);
  mesh.receiveShadow=true;
  mesh.renderOrder=1;
  mesh.raycast=()=>{};
  mesh.name="glass-floor";
  return mesh;
}

/** Green light on the ground on the far side of each wave, as long as a shadow would be. */
function greenLight(waves: readonly (readonly [x: number, z: number, wide: number, size: number, turn: number])[],shared: Record<string, THREE.IUniform>,height: Stage["height"]) {
  const spots: number[]=[], ways: number[]=[], faces: number[]=[], many=16, long=8;
  for (const [x,z,,high,turn] of waves) for (let j=0;j<=long;j++) for (let i=0;i<=many;i++) {
    const s=2*i/many-1, first=spots.length/3, px=x+s*high*Math.sin(turn), pz=z+s*high*Math.cos(turn);
    spots.push(px,height(px,pz)+.09,pz);
    ways.push(s,j/long,high*(.12+.88*Math.max(0,1-Math.abs(s)**3.2)**.8));
    if (i<many && j<long) faces.push(first,first+many+1,first+1, first+1,first+many+1,first+many+2);
  }
  const shape=new THREE.BufferGeometry();
  shape.setAttribute("position",new THREE.Float32BufferAttribute(spots,3));
  shape.setAttribute("way",new THREE.Float32BufferAttribute(ways,3));
  shape.setIndex(faces);
  const mesh=new THREE.Mesh(shape,new THREE.ShaderMaterial({
    transparent:true,depthWrite:false,blending:THREE.AdditiveBlending,polygonOffset:true,polygonOffsetFactor:-4,polygonOffsetUnits:-8,uniforms:{...shared},
    vertexShader:`attribute vec3 way;uniform float steep;varying vec3 v;varying vec2 spot;varying float away;
      void main(){v=way;vec3 at=position;at.xz+=vec2(.995,.1)*(way.y*min(30.,way.z/steep)-.3);spot=at.xz;vec4 seen=viewMatrix*vec4(at,1.);away=-seen.z;gl_Position=projectionMatrix*seen;}`,
    fragmentShader:`uniform float time,light;uniform vec3 tint;varying vec3 v;varying vec2 spot;varying float away;${CAUSTIC}
      void main(){
        // The lip is thin, and lets the most of it through. The foot lets none.
        float much=smoothstep(.02,.5,v.y)*(1.-smoothstep(.93,1.,v.y))*(1.-smoothstep(.8,1.,abs(v.x)))*smoothstep(90.,45.,away);
        float net=caustic(spot*vec2(.42,.9),time*.21);
        gl_FragColor=vec4(.6*light*tint*mix(vec3(.02,.42,.17),vec3(.4,1.,.55),v.y*v.y)*much*(.2+.95*net),1.);
        #include <tonemapping_fragment>
        #include <colorspace_fragment>
      }`,
  }));
  mesh.frustumCulled=false;
  mesh.renderOrder=2;
  mesh.raycast=()=>{};
  return mesh;
}

/** Steam from the spout, while the bright spot is on the kettle. */
function steam() {
  const much={value:0}, puffs=new THREE.InstancedBufferGeometry(), plane=new THREE.PlaneGeometry(1,1), count=9;
  puffs.setIndex(plane.index);
  puffs.setAttribute("position",plane.attributes.position!);
  puffs.setAttribute("uv",plane.attributes.uv!);
  puffs.setAttribute("n",new THREE.InstancedBufferAttribute(Float32Array.from({length:count},(_,i)=>i/count),1));
  puffs.instanceCount=count;
  const mesh=new THREE.Mesh(puffs,new THREE.ShaderMaterial({transparent:true,depthWrite:false,uniforms:{much,time},
    vertexShader:`attribute float n;uniform float time,much;varying vec2 v;varying float left;
      void main(){float age=fract(time*.42+n);left=(1.-age)*smoothstep(0.,.12,age)*much;v=uv-.5;
        vec4 at=modelViewMatrix*vec4(.27+.35*age+.1*sin(age*7.+n*20.),.27+.95*age,.08*sin(age*5.+n*30.),1.);
        at.xy+=position.xy*(.07+.42*age);gl_Position=projectionMatrix*at;}`,
    fragmentShader:`varying vec2 v;varying float left;void main(){gl_FragColor=vec4(vec3(1.,.97,.92),.5*left*smoothstep(.5,.05,length(v)));
      #include <tonemapping_fragment>
      #include <colorspace_fragment>
    }`}));
  mesh.frustumCulled=false;
  mesh.raycast=()=>{};
  return {mesh,much};
}

/** The notes of the plates. Whichever two follow each other, they go together. */
const NOTES=[392,440,523.3,587.3,659.3,784,880,1046.5,1174.7,1318.5];

export function flats({realm,group,height,sound,phone: small}: Stage) {
  const of=(kind: string)=>realm.things.find(one=>one.kind===kind)?.at ?? [];
  const steps=Array.from({length:STEPS},()=>new THREE.Vector4(0,0,-99,0)), light={value:1}, tint={value:new THREE.Color()}, steep={value:.5}, burner={value:new THREE.Vector3()}, feet=Array.from({length:FEET},()=>new THREE.Vector3(0,0,0)), shared={time,feet:{value:feet},light,tint,steep,burner,steps:{value:steps}};
  const all=new THREE.Group(), kettle=of("glass-kettle")[0], mist=steam();
  all.add(floor(height,small,shared),greenLight(of("glass-wave") as [number, number, number, number, number][],shared,height));
  if (kettle) { mist.mesh.position.set(kettle[0],height(kettle[0],kettle[1]),kettle[1]); all.add(mist.mesh); }
  group.add(all);
  let next=0, sings=0;
  /** Glass rings with more than one voice, and the high ones are gone first. */
  function ring(x: number,z: number,loud: number,long: number) {
    const which=Math.floor(NOTES.length*speck(Math.round(x/2.35),Math.round(z/2.35))), hz=NOTES[which] ?? 440;
    sound.tone(hz,1.9*long,.052*loud,"sine");
    sound.tone(hz*2.76,.8*long,.02*loud,"sine");
    sound.tone(hz*5.4,.28*long,.011*loud,"sine");
  }
  const walkers=new Map<string, { x: number; z: number; gone: number; seen: number }>();
  function step(id: string,x: number,z: number,snake: boolean,now: Now) {
    const was=walkers.get(id) ?? {x,z,gone:0,seen:0}, far=Math.hypot(x-was.x,z-was.z);
    walkers.set(id,was);
    was.seen=now.time;
    // Somebody who was carried here did not walk.
    was.gone+=far<3 ? far : 0;
    was.x=x; was.z=z;
    if (was.gone<STRIDE*(snake ? 1.6 : 1)) return;
    was.gone=0;
    if (fused(x,z)<.35) return;
    const away=Math.hypot(x-now.focus.x,z-now.focus.z), loud=away<3 ? 1 : Math.max(0,1-away/28)**1.6;
    if (loud<.03) return;
    steps[next++%STEPS]!.set(x,z,time.value,snake ? .55 : 1);
    // A hiker strikes it. A snake is drawn over it like a finger over the rim of a glass.
    ring(x,z,loud*(snake ? .5 : 1),snake ? 2.2 : 1);
  }
  return (now: Now)=>{
    const {focus,camera,you,view}=now, away=Math.hypot(focus.x-FLATS.x,focus.z-FLATS.z);
    all.visible=Math.hypot(camera.position.x-FLATS.x,camera.position.z-FLATS.z)<REACH+142;
    if (!all.visible) return;
    const clock=trailTime()/1000, meters=sunny(now,X), high=lightHigh(sunHigh(meters));
    // The spots keep time with everybody's clock, and not with this page.
    time.value=now.still ? 400 : clock%7200;
    steep.value=Math.tan(high);
    light.value=rise(20,190,meters)*(1.1+.7*rise(150,520,meters));
    tint.value.copy(faceOf(meters));
    const round=clock%ROUND, there=1-rise(STAYS*.3,STAYS*.55,Math.abs(round-ROUND/2));
    if (kettle) {
      // It comes from the south, waits as if it had read the instructions, and goes on.
      const off=round-ROUND/2, by=Math.sign(off)*Math.max(0,Math.abs(off)-STAYS*.4)*.34;
      burner.value.set(kettle[0]+.5*by,kettle[1]-by,1.25*(1-rise(9,13,Math.abs(by))));
      mist.much.value+=(there*rise(20,120,meters)-mist.much.value)*Math.min(1,now.dt*.8);
      mist.mesh.visible=mist.much.value>.02;
      const near=Math.hypot(kettle[0]-focus.x,kettle[1]-focus.z);
      // It does not whistle. It hums, and is a little flat.
      if (mist.much.value>.6 && near<14 && (sings-=now.dt)<0) { sings=1.6; sound.tone(1175,1.7,.022*(1-near/14),"sine",1246); sound.rustle(1.5,.03*(1-near/14),5200); }
    }
    if (away>REACH+30) return;
    const here=[you,...view.hikers,...view.snakes].filter(one=>Math.hypot(one.x-focus.x,one.z-focus.z)<30);
    feet.forEach((one,i)=>{ const who=here[i]; one.set(who?.x ?? 0,who?.z ?? 0,who ? .72 : 0); });
    step("you",you.x,you.z,you.role==="snake",now);
    for (const one of view.hikers) if (!one.climb?.how) step(one.id,one.x,one.z,false,now);
    for (const one of view.snakes) step(one.id,one.x,one.z,true,now);
    if (walkers.size>60) for (const [id,one] of walkers) if (now.time-one.seen>5) walkers.delete(id);
  };
}
