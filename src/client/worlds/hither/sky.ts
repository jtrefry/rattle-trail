// Copyright 2026 James Trefry
// SPDX-License-Identifier: MIT

// What Hither and Yon both see when they look up: each other, and two suns.
//
// The other world never moves, because the two always show each other the same
// face. The suns come up on its left, pass behind it at noon, and go down on
// its right. Everything here follows from `sunAt`, and from which of the two
// worlds you stand on.
import * as THREE from "three";
import { rise, speck } from "../painter.ts";
import type { Light, Now, Stage } from "../painter.ts";
import { matte, put, tent } from "../props.ts";
import { playing } from "../scene.ts";
import { SHEER } from "../vista.ts";
import { BLUE, fieldOf, GOLD, oneThenSix } from "./lights.ts";
import { FRIENDS } from "./sign.ts";

/** One of the two worlds: how it looks from the other, and the colors of its own sky. */
interface Look {
  land: number; shore: number; sea: number; air: number;
  day: number; dayEdge: number;
  dusk: number; duskEdge: number;
  night: number; nightEdge: number;
  /** Light thrown up by the ground. */
  bounce: number;
  /** What the other world's light looks like at night. */
  shine: number;
}
type Twin="hither" | "yon";
const LOOKS: Record<Twin, Look>={
  hither:{
    land:0x4f8f6a,shore:0x8fb58a,sea:0x1f5f9c,air:0x7cc4ff,
    day:0x4f94c8,dayEdge:0xa4d2e2, dusk:0x6a5a94,duskEdge:0xf0a383, night:0x0a1230,nightEdge:0x24365c,
    bounce:0x4a7a72,shine:0xffdca0,
  },
  yon:{
    land:0xc98a3a,shore:0xf2e6c4,sea:0xd9a94f,air:0xffc97a,
    day:0x3f78b8,dayEdge:0xf2ddb0, dusk:0x7a4f7c,duskEdge:0xff9a5c, night:0x0f0d2a,nightEdge:0x382f55,
    bounce:0xb5854a,shine:0x9fd0ff,
  },
};
const other=(world: Twin): Twin=>world==="yon" ? "hither" : "yon";

/** The sky of one of them, for anything that has the sky in it. */
export interface Heavens { heavens: string; uniforms: Record<string, THREE.IUniform> }

const DEGREE=Math.PI/180;
/** Half of how wide the other world looks. Really it would be 6 degrees. */
const HALF_WIDE=14*DEGREE;

/** How high the other world hangs, and how far north of the way the trail goes. The suns never stand higher. */
const HIGH=19*DEGREE, NORTH=9*DEGREE;

/** Which way the other world is, always. It is where the suns are at noon. */
export const TWIN=new THREE.Vector3(Math.cos(HIGH)*Math.cos(NORTH),Math.sin(HIGH),-Math.cos(HIGH)*Math.sin(NORTH));
const SUNRISE=new THREE.Vector3(-Math.sin(NORTH),0,-Math.cos(NORTH));

/** For whoever arrives: turned to face the other world, and looking up at it a little. */
export const GAZE: [turn: number, up: number]=[Math.atan2(-TWIN.x,-TWIN.z),.17];

/** Which way a sun is, once the day has turned this far from its sunrise. */
const sunAt=(turned: number,into: THREE.Vector3)=>into.copy(SUNRISE).multiplyScalar(Math.cos(turned)).addScaledVector(TWIN,Math.sin(turned));

/** The hour, as either world tells it. Yon's morning is Hither's evening, and `over` asks the world overhead. */
function hour({there}: Pick<Now,"there">,over=false) {
  const turned=2*Math.PI*(there.phase+(there.id==="yon"!==over ? .5 : 0));
  const [height=0,gap=0]=over ? [-(there.dials[0] ?? 0),there.dials[1]] : there.dials;
  // How far the suns are from the middle of the other world.
  const off=Math.acos(Math.sin(turned));
  return {
    turned,height,gap:gap*DEGREE,
    /** From 0 at night to 1 in full day. */
    day:rise(-.05,.35,height),
    /** How much of the suns the other world hides. */
    hidden:1-rise(HALF_WIDE*.8,HALF_WIDE*1.12,off),
    /** How much of the other world is lit, from new to full. */
    full:(1-Math.sin(turned))/2,
    /** From 0 to 1, how far one sun has gone behind the other. */
    merged:1-rise(.4,4,Math.abs(gap)),
  };
}

/** How much color goes out of a world while one sun is behind the other. */
const drained=(time: ReturnType<typeof hour>)=>time.merged*time.day*(1-time.hidden);

const palette=()=>({sun:new THREE.Color(),sky:new THREE.Color(),horizon:new THREE.Color(),bounce:new THREE.Color()});
const ours=palette(), theirs=palette();
const scratch=new THREE.Color(), way=new THREE.Vector3();

/** The light on either world: the white sun by day, and the other world by night. `over` is how it is overhead. */
export function light(now: Pick<Now,"there">,over=false): Light {
  const here: Twin=now.there.id==="yon" ? "yon" : "hither", {day,dayEdge,dusk,duskEdge,night,nightEdge,bounce,shine}=LOOKS[over ? other(here) : here];
  const colors=over ? theirs : ours, time=hour(now,over), up=time.day*(1-.93*time.hidden), low=1-rise(.06,.5,Math.abs(time.height));
  const blend=(into: THREE.Color,dark: number,bright: number,edge: number)=>
    into.setHex(dark).lerp(scratch.setHex(bright),up).lerp(scratch.setHex(edge),.75*low*(1-time.hidden)*rise(-.5,.12,time.height));
  const sunny=time.day>.04;
  sunAt(time.turned,way);
  return {
    sun:sunny ? colors.sun.setHex(0xdce9ff) : colors.sun.setHex(shine),
    strength:sunny ? .1+2.7*up : .35+1.1*time.full,
    // At night the light comes from the other world, raised a little so that shadows are not a mile long.
    from:sunny ? [way.x,Math.max(.16,way.y),way.z] : [TWIN.x,.6,TWIN.z],
    sky:blend(colors.sky,night,day,dusk),
    horizon:blend(colors.horizon,nightEdge,dayEdge,duskEdge),
    fill:.75+.45*up,
    bounce:colors.bounce.setHex(bounce).multiplyScalar(.35+.65*up),
    haze:[30,150],
    gloom:.7*(1-up),
    drain:drained(time),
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
  // The middle is as bright as a screen can be, and never less than what is round it.
  disc.add(halo,hang(new THREE.Mesh(new THREE.CircleGeometry(wide,36),new THREE.MeshBasicMaterial({color,toneMapped:false,...SHEER})),-19));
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
export function raise({sky,group}: Stage,here: Twin) {
  const colored=({land,shore,sea,air}: Look)=>({
    sun:{value:new THREE.Vector3()},toUs:{value:TWIN.clone().negate()},day:{value:0},hidden:{value:0},weather:{value:0},
    land:{value:new THREE.Color(land)},shore:{value:new THREE.Color(shore)},sea:{value:new THREE.Color(sea)},air:{value:new THREE.Color(air)},
  });
  const mirror={sunny:{value:new THREE.Vector3()},twin:{value:TWIN},wideness:{value:120*Math.sin(HALF_WIDE)}};
  const paint=new THREE.ShaderMaterial({
    ...SHEER,vertexShader:passThrough,
    fragmentShader:planetPaint+"varying vec3 n;void main(){gl_FragColor=planet(normalize(n));\n#include <tonemapping_fragment>\n#include <colorspace_fragment>\n}",
    uniforms:colored(LOOKS[other(here)]),
  });
  const planet=hang(new THREE.Mesh(new THREE.SphereGeometry(120*Math.sin(HALF_WIDE),64,40),paint),-18);
  planet.position.copy(TWIN).multiplyScalar(120);
  const white=sunDisc(0xf6f9ff,2.3), orange=sunDisc(0xff9a4c,3.1);
  sky.add(stars(),orange,white,planet);
  const heavens: Heavens={heavens:mirrored,uniforms:{...paint.uniforms,...mirror}};
  /** The same, for whoever stands on the other world, looking up at this one. */
  const theirs: Heavens={heavens:mirrored,uniforms:{...colored(LOOKS[here]),...mirror,sunny:{value:new THREE.Vector3()},top:{value:new THREE.Color()},low:{value:new THREE.Color()}}};
  /** Turn a planet and its suns to this hour. */
  const set=({uniforms}: Heavens,time: ReturnType<typeof hour>,moved: number)=>{
    sunAt(time.turned,uniforms.sun!.value);
    uniforms.day!.value=time.day;
    uniforms.hidden!.value=time.hidden;
    uniforms.weather!.value=moved;
    sunAt(time.turned+time.gap,uniforms.sunny!.value);
  };

  // A flat page in front of the other world, for what is small enough to be drawn on it.
  const page=new THREE.Group();
  page.position.copy(TWIN).multiplyScalar(88);
  page.lookAt(0,0,0);
  sky.add(page);
  // Two snakes, nose to nose, one of each color. They grow from the noses back, both at once.
  const lamps=FRIENDS.flatMap((dots,which)=>dots.map((at,i)=>({at,color:which ? GOLD : BLUE,turn:2*i+which})));
  const lights=fieldOf(lamps,19);
  const lamp=hang(new THREE.Mesh(new THREE.CircleGeometry(.42,14),skyPaint(0xffe2a0)),-16);
  lamp.position.set(-9,-4,0);
  const people=[0,1,2].map(i=>{
    const one=farFigure(i ? 1.7 : 2.3);
    one.figure.position.set(-7.2+3.1*i,-5.2+.5*(i%2),0);
    page.add(one.figure);
    return one;
  });
  page.add(lights.object,lamp);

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
    set(heavens,time,now.time);
    set(theirs,hour(now,true),now.time);
    const over=light(now,true);
    theirs.uniforms.top!.value.copy(over.sky);
    theirs.uniforms.low!.value.copy(over.horizon);
    way.copy(mirror.sunny.value);
    second.position.set(way.x,Math.max(.16,way.y),way.z).normalize().multiplyScalar(34).add(now.focus);
    second.target.position.copy(now.focus);
    second.intensity=2.4*up*(1-drained(time));
    // It needs one shadow map even at night, or nothing at all can be drawn.
    second.shadow.autoUpdate=up>.02 || !second.shadow.map;

    // Somebody over there has a lamp. On, and off, and on again.
    const seen=scene("lamp"), met=playing(now,here==="hither" ? "introduced" : "hither/introduced"), friends=scene("wave");
    lamp.visible=time.day>.2 && time.hidden<.5 && (seen ? Math.sin(seen.age*5)>-.3 : now.still || Math.sin(now.time*1.3)>.2);
    lamp.scale.setScalar(seen ? 1.7 : 1);
    people.forEach((one,i)=>{
      one.figure.visible=Boolean(friends || seen && !i);
      one.wave(now.time);
    });
    // One light comes on. Then six. Then a whole field of them.
    lights.show(met ? oneThenSix(met.since("lights"),lamps.length,24) : 0,met ? met.ending(5) : 0,now.time);
  };
  return {follow,theirs,...heavens};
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
  field.onBeforeRender=()=>{ field.material.opacity=1-rise(.02,.18,ours.sky.r+ours.sky.g+ours.sky.b); };
  return field;
}

/** Each camp has a tent, and a lamp large enough to be seen from another planet. */
export function camp(canvas: number): THREE.Object3D {
  const all=new THREE.Group(), iron=matte(0x3b4146,{metalness:.5,roughness:.45}), home=tent(canvas);
  home.position.set(-4.4,0,-1.4);
  home.rotation.y=.7;
  all.add(home);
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
