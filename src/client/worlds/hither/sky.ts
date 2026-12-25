// Copyright 2026 James Trefry
// SPDX-License-Identifier: MIT

// What Hither and Yon both see when they look up: each other, and two suns.
//
// The other world never moves, because the two always show each other the same
// face. The suns go round behind it once a day. Everything here follows from
// `sunAt`, and from which of the two worlds you stand on.
import * as THREE from "three";
import { rise, speck } from "../painter.ts";
import type { Light, Now, Stage } from "../painter.ts";
import { matte, put } from "../props.ts";
import { SERPENT } from "./sign.ts";

/** One of the two worlds, as seen from the other. */
export interface Face { land: number; shore: number; sea: number; air: number }

/** The colors of a world's own sky. */
export interface Weather {
  day: number; dayEdge: number;
  dusk: number; duskEdge: number;
  night: number; nightEdge: number;
  /** Light thrown up by the ground. */
  bounce: number;
  /** What the other world's light looks like at night. */
  shine: number;
}

const DEGREE=Math.PI/180;
/** How far along their path the suns pass behind the other world, from sunrise. */
const CROSSING=16*DEGREE;
/** Half of how wide the other world looks. Really it would be 6 degrees. */
const HALF_WIDE=14*DEGREE;

// The suns come up a little north of east, go over to the south, and set in the west.
const NORTH=18*DEGREE, STEEP=57*DEGREE;
const SUNRISE=new THREE.Vector3(Math.cos(NORTH),0,-Math.sin(NORTH));
const NOON=new THREE.Vector3(Math.sin(NORTH)*Math.cos(STEEP),Math.sin(STEEP),Math.cos(NORTH)*Math.cos(STEEP));

/** Which way a sun is, once the day has turned this far from its sunrise. */
const sunAt=(turned: number,into: THREE.Vector3)=>into.copy(SUNRISE).multiplyScalar(Math.cos(turned)).addScaledVector(NOON,Math.sin(turned));

/** Which way the other world is, always. */
export const TWIN=sunAt(CROSSING,new THREE.Vector3());

/** The hour, as either world tells it. Yon's morning is Hither's evening. */
function hour({there}: Now) {
  const turned=2*Math.PI*(there.phase+(there.id==="yon" ? .5 : 0));
  const [height=0,gap=0]=there.dials;
  const off=Math.abs(Math.atan2(Math.sin(turned-CROSSING),Math.cos(turned-CROSSING)));
  return {
    turned,height,gap:gap*DEGREE,
    /** From 0 at night to 1 in full day. */
    day:rise(-.04,.3,height),
    /** How much of the suns the other world hides. */
    hidden:1-rise(HALF_WIDE*.8,HALF_WIDE*1.12,off),
    /** How much of the other world is lit, from new to full. */
    full:(1-Math.cos(turned-CROSSING))/2,
  };
}

const colors={sun:new THREE.Color(),sky:new THREE.Color(),horizon:new THREE.Color(),bounce:new THREE.Color()};
const scratch=new THREE.Color(), way=new THREE.Vector3();

/** The light on either world: the white sun by day, and the other world by night. */
export function light(now: Now,{day,dayEdge,dusk,duskEdge,night,nightEdge,bounce,shine}: Weather): Light {
  const time=hour(now), up=time.day*(1-.93*time.hidden), low=1-rise(.05,.42,Math.abs(time.height));
  const blend=(into: THREE.Color,dark: number,bright: number,edge: number)=>
    into.setHex(dark).lerp(scratch.setHex(bright),up).lerp(scratch.setHex(edge),.75*low*(1-time.hidden)*rise(-.4,.1,time.height));
  const sunny=time.day>.04;
  sunAt(time.turned,way);
  return {
    sun:sunny ? colors.sun.setHex(0xdce9ff) : colors.sun.setHex(shine),
    strength:sunny ? .1+2*up : .35+1.1*time.full,
    // At night the light comes from the other world, raised a little so that shadows are not a mile long.
    from:sunny ? [way.x,Math.max(.16,way.y),way.z] : [TWIN.x,.6,TWIN.z],
    sky:blend(colors.sky,night,day,dusk),
    horizon:blend(colors.horizon,nightEdge,dayEdge,duskEdge),
    fill:.75+.45*up,
    bounce:colors.bounce.setHex(bounce).multiplyScalar(.35+.65*up),
    haze:[30,150],
    lamp:.7*(1-up),
  };
}

const passThrough="varying vec3 n;void main(){n=normal;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}";
/** A planet with seas, weather, and a night side. By day its dark side is little more than sky. */
const planetPaint=`
  uniform vec3 sun,land,shore,sea,air,toUs;uniform float day,hidden,weather;
  float hash(vec3 p){p=fract(p*.3183+.1);p*=17.;return fract(p.x*p.y*p.z*(p.x+p.y+p.z));}
  float soft(vec3 p){vec3 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);
    return mix(mix(mix(hash(i),hash(i+vec3(1,0,0)),f.x),mix(hash(i+vec3(0,1,0)),hash(i+vec3(1,1,0)),f.x),f.y),
      mix(mix(hash(i+vec3(0,0,1)),hash(i+vec3(1,0,1)),f.x),mix(hash(i+vec3(0,1,1)),hash(i+vec3(1,1,1)),f.x),f.y),f.z);}
  float rough(vec3 p){return .48*soft(p)+.25*soft(p*2.1+3.)+.14*soft(p*4.3+7.)+.08*soft(p*8.7+11.)+.05*soft(p*17.9+5.);}
  vec4 planet(vec3 at){
    // Coasts wander, and mountains stand along the middle of the land.
    vec3 bent=at*3.1+.7*vec3(soft(at*4.+2.),soft(at*4.+9.),soft(at*4.+15.));
    float ground=rough(bent+5.),edge=1.-max(0.,dot(at,toUs)),far=rough(at*9.+1.);
    vec3 color=mix(sea*.55,sea,smoothstep(.34,.47,ground));
    color=mix(color,shore,smoothstep(.468,.482,ground));
    color=mix(color,land*(.55+.9*far),smoothstep(.482,.51,ground));
    color=mix(color,shore*1.05,smoothstep(.6,.7,ground+.12*(far-.5)));
    color=mix(color,vec3(.93),smoothstep(.8,.9,abs(at.y)+.12*(far-.5)));
    // Weather in long bands, with storms in it.
    vec3 wind=at*vec3(2.6,6.5,2.6)+1.3*vec3(soft(at*3.+weather*.01),0.,soft(at*3.+6.));
    float cloud=smoothstep(.5,.72,rough(wind+vec3(weather*.004,0.,9.))+.12*(rough(at*13.)-.5));
    float lit=smoothstep(-.06,.22,dot(at,sun)),rim=pow(edge,3.5);
    color=mix(color*(1.-.35*cloud),vec3(.97),cloud*.9);
    vec3 faint=mix(vec3(.012,.016,.03),mix(air,color,.45)*.6,day);
    color=mix(faint,color*1.15+air*rim*1.4,lit);
    // When it hides the suns, its edge is every sunset over there at once.
    float glow=pow(edge,5.)*hidden;
    color=mix(color,vec3(.004),hidden)+vec3(1.5,.32,.08)*glow;
    return vec4(color,max(max(lit*.94,glow),1.-day*(.74-hidden*.7)));
  }`;
/** The other world and both suns, for water to have in it. See `pool` in vista.ts. */
const mirrored=planetPaint+`
  uniform vec3 twin,sunny;uniform float wideness;
  vec3 heavens(vec3 from,vec3 way,vec3 color){
    float on=dot(way,twin)*120.,through=on*on-14400.+wideness*wideness;
    if (on>0. && through>0.) { vec4 there=planet(normalize(way*(on-sqrt(through))-twin*120.)); color=mix(color,there.rgb,there.a); }
    float near=max(0.,dot(way,sun)),second=max(0.,dot(way,sunny));
    return color+day*(1.-hidden)*(vec3(1.,.97,.9)*(1.6*smoothstep(.9994,.9999,near)+.3*pow(near,160.))+vec3(1.,.5,.2)*(smoothstep(.999,.9997,second)+.2*pow(second,90.)));
  }`;

/**
 * For anything in the sky that can be seen through. Things marked transparent
 * are drawn last, over every hill and tree. These blend without the mark, so
 * they are drawn first, and the ground covers them.
 */
const SHEER={transparent:false,blending:THREE.CustomBlending,fog:false,depthWrite:false,depthTest:false} as const;

/** Something in the sky is drawn in order, behind everything on the ground. */
function hang<T extends THREE.Mesh | THREE.Points>(object: T,order: number): T {
  object.renderOrder=order;
  object.frustumCulled=false;
  return object;
}
const skyPaint=(color: number)=>new THREE.MeshBasicMaterial({color,...SHEER});

/** A sun, facing the player, with a glow round it. */
function sunDisc(color: number,wide: number) {
  const disc=new THREE.Group();
  const halo=hang(new THREE.Mesh(new THREE.CircleGeometry(wide*7,40),new THREE.ShaderMaterial({
    ...SHEER,blending:THREE.AdditiveBlending,uniforms:{tint:{value:new THREE.Color(color)}},
    vertexShader:"varying vec2 v;void main(){v=uv-.5;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}",
    fragmentShader:"uniform vec3 tint;varying vec2 v;void main(){float d=max(0.,1.-2.*length(v));gl_FragColor=vec4(tint*d*d*d*.8,1.);}",
  })),-19);
  disc.add(halo,hang(new THREE.Mesh(new THREE.CircleGeometry(wide,36),skyPaint(color)),-19));
  return disc;
}

/** Somebody very small and very far away, with one arm up. */
function farFigure(tall: number) {
  const figure=new THREE.Group(), ink=skyPaint(0xfff2cf);
  const part=(shape: THREE.BufferGeometry,x: number,y: number)=>{ const mesh=hang(new THREE.Mesh(shape,ink),-16); mesh.position.set(x*tall,y*tall,0); return mesh; };
  figure.add(part(new THREE.PlaneGeometry(.26*tall,.62*tall),0,.31),part(new THREE.CircleGeometry(.16*tall,10),0,.78));
  const arm=new THREE.Group();
  arm.position.set(.12*tall,.55*tall,0);
  arm.add(part(new THREE.PlaneGeometry(.1*tall,.5*tall),0,.25));
  figure.add(arm);
  return {figure,wave(time: number) { arm.rotation.z=-.5+.45*Math.sin(time*7); }};
}

/** Hang the other world and both suns in the sky. `follow` runs for each frame, and `heavens` is the same sky for water. */
export function raise({sky,group}: Stage,face: Face) {
  const paint=new THREE.ShaderMaterial({
    ...SHEER,vertexShader:passThrough,
    fragmentShader:planetPaint+"varying vec3 n;void main(){gl_FragColor=planet(normalize(n));\n#include <tonemapping_fragment>\n#include <colorspace_fragment>\n}",
    uniforms:{
      sun:{value:new THREE.Vector3()},toUs:{value:TWIN.clone().negate()},day:{value:0},hidden:{value:0},weather:{value:0},
      land:{value:new THREE.Color(face.land)},shore:{value:new THREE.Color(face.shore)},sea:{value:new THREE.Color(face.sea)},air:{value:new THREE.Color(face.air)},
    },
  });
  const planet=hang(new THREE.Mesh(new THREE.SphereGeometry(120*Math.sin(HALF_WIDE),64,40),paint),-18);
  planet.position.copy(TWIN).multiplyScalar(120);
  const white=sunDisc(0xf6f9ff,2.3), orange=sunDisc(0xff9a4c,3.1);
  sky.add(stars(),orange,white,planet);
  const sunny={value:new THREE.Vector3()};

  // A flat page in front of the other world, for what is small enough to be drawn on it.
  const page=new THREE.Group();
  page.position.copy(TWIN).multiplyScalar(88);
  page.lookAt(0,0,0);
  sky.add(page);
  const spots=new Float32Array(SERPENT.flatMap(([x,y])=>[14*x,14*y+1,0]));
  const field=new THREE.BufferGeometry().setAttribute("position",new THREE.BufferAttribute(spots,3));
  const lights=hang(new THREE.Points(field,new THREE.PointsMaterial({color:0xffe9a6,size:5,sizeAttenuation:false,...SHEER})),-16);
  const lamp=hang(new THREE.Mesh(new THREE.CircleGeometry(.42,14),skyPaint(0xffe2a0)),-16);
  lamp.position.set(-9,-4,0);
  const people=[0,1,2].map(i=>{
    const one=farFigure(i ? 1.7 : 2.3);
    one.figure.position.set(-7.2+3.1*i,-5.2+.5*(i%2),0);
    page.add(one.figure);
    return one;
  });
  page.add(lights,lamp);

  // The second sun has a shadow of its own, so everything here has two. What
  // the white sun misses is lit by the orange one, and the other way round.
  const second=new THREE.DirectionalLight(0xff7c2a,0);
  second.castShadow=true;
  second.shadow.mapSize.set(1024,1024);
  second.shadow.camera.near=1;
  second.shadow.camera.far=70;
  second.shadow.camera.left=second.shadow.camera.bottom=-20;
  second.shadow.camera.right=second.shadow.camera.top=20;
  second.shadow.bias=-.0012;
  group.add(second,second.target);

  const follow=(now: Now)=>{
    const time=hour(now), {scenes}=now.there, up=time.day*(1-.95*time.hidden);
    const scene=(id: string)=>scenes.find(one=>one.id===id);
    for (const [disc,ahead] of [[white,0],[orange,time.gap]] as const) {
      sunAt(time.turned+ahead,disc.position).multiplyScalar(138);
      disc.visible=disc.position.y>-14;
      disc.lookAt(sky.position);
    }
    sunAt(time.turned,paint.uniforms.sun!.value);
    paint.uniforms.day!.value=time.day;
    paint.uniforms.hidden!.value=time.hidden;
    paint.uniforms.weather!.value=now.time;

    sunAt(time.turned+time.gap,way);
    sunny.value.copy(way);
    second.position.set(way.x,Math.max(.16,way.y),way.z).normalize().multiplyScalar(34).add(now.focus);
    second.target.position.copy(now.focus);
    second.intensity=2.1*up;
    // It needs one shadow map even at night, or nothing at all can be drawn.
    second.shadow.autoUpdate=up>.02 || !second.shadow.map;

    // Somebody over there has a lamp. On, and off, and on again.
    const seen=scene("lamp"), met=scene("introduced"), friends=scene("wave");
    lamp.visible=time.day>.2 && time.hidden<.5 && (seen ? Math.sin(seen.age*5)>-.3 : now.still || Math.sin(now.time*1.3)>.2);
    lamp.scale.setScalar(seen ? 1.7 : 1);
    people.forEach((one,i)=>{
      one.figure.visible=Boolean(friends || seen && !i);
      one.wave(now.time);
    });
    // One light comes on. Then six. Then a whole field of them.
    lights.visible=Boolean(met);
    if (met) {
      field.setDrawRange(0,Math.floor(1+SERPENT.length*rise(2,26,met.age)));
      lights.material.opacity=1-rise(met.lasts-6,met.lasts,met.age);
    }
  };
  return {follow,heavens:mirrored,uniforms:{...paint.uniforms,sunny,twin:{value:TWIN},wideness:{value:120*Math.sin(HALF_WIDE)}}};
}

function stars() {
  const count=700, spots=new Float32Array(count*3);
  for (let i=0;i<count;i++) {
    const y=.03+.97*speck(i,21), turn=2*Math.PI*speck(i,22), wide=Math.sqrt(1-y*y);
    spots.set([142*wide*Math.sin(turn),142*y,142*wide*Math.cos(turn)],i*3);
  }
  const field=hang(new THREE.Points(new THREE.BufferGeometry().setAttribute("position",new THREE.BufferAttribute(spots,3)),
    new THREE.PointsMaterial({color:0xdfe6ff,size:1.6,sizeAttenuation:false,...SHEER})),-19);
  // The sky in front of them is brighter by day.
  field.onBeforeRender=()=>{ field.material.opacity=1-rise(.02,.18,colors.sky.r+colors.sky.g+colors.sky.b); };
  return field;
}

/** Each camp has a tent, and a lamp large enough to be seen from another planet. */
export function camp(canvas: number): THREE.Object3D {
  const all=new THREE.Group(), cloth=matte(canvas,{side:THREE.DoubleSide}), wood=matte(0x5f4a38), iron=matte(0x3b4146,{metalness:.5,roughness:.45});
  const tent=new THREE.Group();
  for (const side of [-1,1]) {
    const sheet=put(tent,new THREE.PlaneGeometry(3.2,2.3),cloth,.72*side,.88,0);
    sheet.rotation.set(0,Math.PI/2,0);
    sheet.rotateX(-.67*side);
  }
  put(tent,new THREE.CylinderGeometry(.04,.04,3.5,6),wood,0,1.78,0).rotation.x=Math.PI/2;
  tent.position.set(-4.4,0,-1.4);
  tent.rotation.y=.7;
  all.add(tent);
  // The lamp is a dish and a flame, on three legs, aimed at the neighbors.
  const lamp=new THREE.Group();
  for (let i=0;i<3;i++) {
    const turn=i*2*Math.PI/3+.4, leg=put(lamp,new THREE.CylinderGeometry(.06,.08,2.5,7),iron,.45*Math.sin(turn),1.15,.45*Math.cos(turn));
    leg.rotation.set(-.36*Math.cos(turn),0,.36*Math.sin(turn));
  }
  const head=new THREE.Group();
  put(head,new THREE.SphereGeometry(1,24,12,0,2*Math.PI,0,1.15),matte(0xc9cfcf,{side:THREE.DoubleSide,metalness:.3,roughness:.4})).rotation.x=-Math.PI/2;
  put(head,new THREE.SphereGeometry(.24,14,10),matte(0xffedc4,{emissive:0xffc766,emissiveIntensity:2.4}),0,0,-.45).castShadow=false;
  head.position.set(0,2.6,0);
  head.lookAt(TWIN.clone().multiplyScalar(50).add(head.position));
  lamp.add(head);
  lamp.position.set(7,0,6.4);
  all.add(lamp);
  return all;
}
