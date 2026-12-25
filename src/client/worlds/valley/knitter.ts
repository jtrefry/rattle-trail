// Copyright 2026 James Trefry
// SPDX-License-Identifier: MIT

// The dead bush on the northern trail, the stair under it, and who lives at
// the bottom. She has been at this for a long time, and nobody has thanked her.
import * as THREE from "three";
import { carpentry } from "../../cellar.ts";
import { bend, tilt } from "../../crouch.ts";
import { gripAt } from "../../bushcraft.ts";
import { makeFlame } from "../../flame.ts";
import { standardSurface } from "../../maps.ts";
import { sawnPine } from "../../timber.ts";
import type { Actor } from "../../actor.ts";
import { cord, loft } from "../loft.ts";
import type { Ring } from "../loft.ts";
import { rise, speck } from "../painter.ts";
import { matte, put, weld } from "../props.ts";
import { playing } from "../scene.ts";
import type { Play } from "../scene.ts";
import { dug, FLOOR, rim, ROOM, STAIR, STEPS, TOP, TREAD, weeds } from "./pit.ts";
import { carvedStaff } from "./staff.ts";
import { beginner, softDot } from "./setting.ts";
import type { Build, Now, Setting } from "./setting.ts";
import { visitor } from "./visitor.ts";
import { ball, cloth, CREAM, mitten, patterned, RED, together, wool, YARNS } from "./wool.ts";

const V=THREE.Vector3;
/** Where she sits, and how high her seat is. She faces the stair. */
const SEAT={x:-61.12,z:19.5,high:.4};
/** Where the basket is. */
const GUEST={x:-62.02,z:18.98};

/** The one dead bush among green ones. `burn` goes from 0 to 1. */
function deadBush() {
  const object=new THREE.Group(), burnt={value:0}, points=(a: THREE.Vector3,b: THREE.Vector3,seed: number)=>Array.from({length:5},(_,i)=>{
    const t=i/4;
    return new V().lerpVectors(a,b,t).add(new V((speck(seed,i)-.5)*.12*t,0,(speck(seed,i+9)-.5)*.12*t));
  });
  const parts=new THREE.Group(), dry=new THREE.MeshStandardMaterial({color:0x8d8272,roughness:1});
  for (let i=0;i<17;i++) {
    const turn=i*2.39996, out=.28+.42*speck(i,1), tall=.55+.55*speck(i,2), foot=new V(.05*Math.sin(turn),-.05,.05*Math.cos(turn)), tip=new V(out*Math.sin(turn),tall*(1-.35*out),out*Math.cos(turn)), stem=points(foot,tip,i);
    const wood=loft(stem.map((p,k): Ring=>({at:[p.x,p.y,p.z],wide:.016*(1-.17*k),high:.016*(1-.17*k)})),{around:6,up:[.3,.1,1]});
    put(parts,wood,dry);
    for (let k=1;k<5;k++) {
      const from=stem[Math.min(4,k)]!, side=turn+(k%2 ? 1 : -1)*(.7+speck(i,k)), long=.14+.2*speck(i,k+20), end=from.clone().add(new V(long*Math.sin(side),long*(.35+.5*speck(k,i)),long*Math.cos(side)));
      put(parts,cord(points(from,end,i*9+k),.0042,{steps:5,around:4}),dry);
      // One leaf in ten never fell.
      if (speck(i,k+40)<.3) { const leaf=put(parts,new THREE.CircleGeometry(.03,5),dry,end.x,end.y-.02,end.z); leaf.rotation.set(speck(i,k)*3,speck(k,i)*6,0); }
    }
  }
  const whole=weld(parts);
  whole.traverse(node=>{
    const mesh=node as THREE.Mesh<THREE.BufferGeometry, THREE.MeshStandardMaterial>;
    if (!mesh.isMesh) return;
    const look=mesh.material=mesh.material.clone();
    look.side=THREE.DoubleSide;
    look.onBeforeCompile=shader=>{
      shader.uniforms.burnt=burnt;
      shader.vertexShader="varying vec3 vWood;\n"+shader.vertexShader.replace("#include <begin_vertex>","#include <begin_vertex>\nvWood=position;");
      // The fire starts at the bottom and eats its way out along each twig.
      shader.fragmentShader="uniform float burnt;varying vec3 vWood;\n"+shader.fragmentShader.replace("#include <map_fragment>",`#include <map_fragment>
        float left=length(vWood*vec3(1.,.8,1.))*.9+.09*sin(vWood.x*41.)*sin(vWood.y*37.+vWood.z*29.)+.12-burnt*1.35;
        if (burnt>0. && left<0.) discard;
        float char_=burnt>0. ? 1.-smoothstep(0.,.3,left) : 0.;
        diffuseColor.rgb*=1.-.93*char_;`).replace("#include <emissivemap_fragment>","#include <emissivemap_fragment>\nif (burnt>0.) totalEmissiveRadiance+=vec3(3.2,.7,.06)*(1.-smoothstep(0.,.045,left));");
    };
  });
  object.add(whole);
  return {object,burnt};
}

/** Earth walls, boards, a stair, and what she needs. All of it stands still. */
function room({forest,ground}: Setting,at: THREE.Vector3) {
  const object=new THREE.Group(), {maps}=forest, here=new THREE.Group();
  // Everything in here is built where it is in the world.
  here.position.set(-at.x,-at.y,-at.z);
  object.add(here);
  const edge=rim(), many=edge.length;

  // The lip: turf that hangs over the cut, down to bare earth. Its picture goes on from the ground's.
  const strip=(profile: [out: number, up: number, shade: number][],map: "ground" | "dirt",walls=false)=>{
    const spots: number[]=[], uvs: number[]=[], shades: number[]=[], faces: number[]=[];
    for (let i=0;i<=many;i++) {
      const [x,z,nx,nz]=edge[i%many]!;
      profile.forEach(([out,up,shade],k)=>{
        const rough=(speck(i%many,k)-.5)*(k ? .045 : 0), px=x+nx*(out+rough), pz=z+nz*(out+rough), high=ground(px,pz);
        const y=walls ? THREE.MathUtils.lerp(high-.06,FLOOR-.04,up) : high+up+(speck(i%many,k+7)-.5)*(k ? .03 : 0);
        spots.push(px,y,pz);
        if (map==="ground") uvs.push(px/4.2+.1*Math.sin(pz*.76),pz/4.2+.08*Math.sin(px)+(k>2 ? (high-y)*.25 : 0));
        else uvs.push(i*.11*.55,y*.55);
        shades.push(shade,shade*(map==="ground" ? .98 : .93),shade*(map==="ground" ? .82 : .84));
        if (i && k) { const n=profile.length, b=i*n+k, a=b-n; faces.push(a-1,a,b-1,a,b,b-1); }
      });
    }
    const shape=new THREE.BufferGeometry();
    shape.setAttribute("position",new THREE.Float32BufferAttribute(spots,3));
    shape.setAttribute("uv",new THREE.Float32BufferAttribute(uvs,2));
    shape.setAttribute("color",new THREE.Float32BufferAttribute(shades,3));
    shape.setIndex(faces);
    shape.computeVertexNormals();
    const look=standardSurface(maps[map],{vertexColors:true,side:THREE.DoubleSide,...(map==="dirt" ? {} : {bumpScale:.12})});
    if (map==="dirt") look.bumpMap=maps.rock.bumpMap;
    const mesh=put(here,shape,look);
    return mesh;
  };
  strip([[.4,-.012,.8],[.22,.045,.86],[.06,.055,.9],[-.05,.01,.66],[-.075,-.1,.4],[-.03,-.2,.28]],"ground");
  strip([[-.02,0,.34],[.02,.16,.5],[.0,.38,.46],[.03,.62,.42],[.0,.85,.36],[.02,1,.24]],"dirt",true);
  // Roots that the spade went through.
  const root=matte(0x5b4330,{roughness:1}), roots=new THREE.Group();
  for (let i=0;i<34;i++) {
    const [x,z,nx,nz]=edge[Math.floor(speck(i,1)*many)]!, y=ground(x,z)-.06-.16*speck(i,2), long=.08+.22*speck(i,3), side=(speck(i,4)-.5)*.2;
    put(roots,cord([new V(x+nx*.06,y,z+nz*.06),new V(x-nx*.05+nz*side*.4,y-long*.3,z-nz*.05-nx*side*.4),new V(x-nx*.07+nz*side,y-long,z-nz*.07-nx*side)],.003+.006*speck(i,5),{steps:7,around:5}),root);
  }
  here.add(weld(roots));
  // Stones in the walls, as they were found.
  const stone=new THREE.IcosahedronGeometry(1,2), stones=new THREE.InstancedMesh(stone,standardSurface(maps.rock,{color:0xa49a8b}),30), place=new THREE.Object3D();
  for (let i=0;i<30;i++) {
    const [x,z,nx,nz]=edge[Math.floor((i+.5)/30*many)]!, top=ground(x,z);
    place.position.set(x+nx*.05,THREE.MathUtils.lerp(FLOOR,top-.25,speck(i,6)),z+nz*.05);
    place.rotation.set(speck(i,7)*6,speck(i,8)*6,0);
    place.scale.set(.06+.09*speck(i,9),.05+.05*speck(i,10),.06+.08*speck(i,11));
    place.updateMatrix();
    stones.setMatrixAt(i,place.matrix);
  }
  stones.castShadow=stones.receiveShadow=true;
  here.add(stones);

  const pine=sawnPine(0x9d7a55), old=sawnPine(0x6f543a), wood=carpentry(here,pine);
  const {box}=wood, rx=ROOM.x, west=ROOM.x-ROOM.wide, east=ROOM.x+ROOM.wide, south=ROOM.z+ROOM.long, north=ROOM.z-ROOM.long;
  box(old,rx,FLOOR-.045,ROOM.z,ROOM.wide*2+.1,.03,ROOM.long*2+.1);
  for (let i=0;i<13;i++) box(old,west+.12+i*.21,FLOOR-.02,(north+south)/2,.204,.04,ROOM.long*2+.1);
  for (let i=0;i<STEPS;i++) {
    const y=TOP+(FLOOR-TOP)*(i+1)/STEPS, z=STAIR.z-STAIR.long+TREAD*(i+.5);
    box(pine,STAIR.x,y-.02,z+.01,STAIR.wide*2-.03,.042,TREAD+.03);
    box(old,STAIR.x,y+.1,z-TREAD/2+.01,STAIR.wide*2-.06,.2,.025);
  }
  // Posts and a beam at the back, shelves, and a string of finished pairs.
  for (const x of [west+.09,east-.09]) for (const z of [north+.08,south-.08]) box(old,x,(FLOOR+ground(x,z))/2-.06,z,.11,ground(x,z)-FLOOR-.1,.11);
  for (const y of [.02,.4]) box(pine,rx,y,south-.13,ROOM.wide*2-.24,.028,.2);
  for (const x of [west+.24,east-.24]) for (const y of [-.05,.33]) box(old,x,y,south-.07,.035,.12,.1);
  wood.finish();
  const shelf=new THREE.Group();
  for (let i=0;i<9;i++) for (const left of [false,true]) {
    const one=mitten(YARNS[(i*2)%YARNS.length]!,{left});
    one.position.set(west+.32+i*.255+(left ? .055 : -.055),i%2 ? .435 : .055,south-.15);
    one.rotation.y=Math.PI+(left ? .12 : -.12);
    shelf.add(one);
  }
  for (let i=0;i<7;i++) { const yarnBall=ball(YARNS[(i*3+1)%YARNS.length]!,.05+.018*speck(i,2),{far:true}); yarnBall.position.set(west+.42+i*.31,i%2 ? .085 : .475,south-.15+.03*speck(i,4)); shelf.add(yarnBall); }
  const kept=together(shelf);
  // The sun does not come in this far.
  for (const one of kept.children) one.castShadow=false;
  here.add(kept);
  // A stove no larger than it has to be, with a kettle on it.
  const iron=new THREE.MeshStandardMaterial({color:0x2c2b2a,metalness:.55,roughness:.55}), parts=new THREE.Group(), glow=new THREE.MeshBasicMaterial({color:0xff8a35,toneMapped:false});
  put(parts,loft([[.08,.17],[.1,.19],[.42,.19],[.45,.2],[.47,.17]].map(([y,wide]): Ring=>({at:[0,y!,0],wide:wide!,high:wide!})),{up:[0,0,1],around:24}),iron);
  put(parts,loft([[.47,.045],[1.25,.045]].map(([y,wide]): Ring=>({at:[0,y!,.09],wide:wide!,high:wide!})),{up:[0,0,1],around:12}),iron);
  for (const x of [-1,1]) for (const z of [-1,1]) put(parts,new THREE.CylinderGeometry(.014,.01,.1,6),iron,x*.11,.05,z*.11);
  put(parts,new THREE.PlaneGeometry(.15,.09),glow,-.196,.27,0).rotation.y=-Math.PI/2;
  for (let i=-2;i<=2;i++) put(parts,new THREE.BoxGeometry(.012,.11,.01),iron,-.2,.27,i*.034);
  const kettle=new THREE.MeshStandardMaterial({color:0x9c5a37,metalness:.7,roughness:.35});
  put(parts,loft([[.475,.07],[.49,.083],[.54,.078],[.575,.05],[.585,.02],[.6,.012]].map(([y,wide]): Ring=>({at:[0,y!,-.05],wide:wide!,high:wide!})),{up:[0,0,1]}),kettle);
  put(parts,cord([new V(-.07,.51,-.05),new V(-.11,.54,-.05),new V(-.13,.575,-.05)],.011),kettle);
  put(parts,new THREE.TorusGeometry(.06,.006,6,18,Math.PI),iron,0,.575,-.05);
  const stove=weld(parts);
  stove.position.set(east-.36,FLOOR,south-.45);
  here.add(stove);
  // A lantern, on an arm that somebody nailed to the corner post.
  const lamp=new THREE.Group(), brass=matte(0xb8893e,{metalness:.75,roughness:.35});
  put(lamp,new THREE.CylinderGeometry(.05,.055,.03,18),brass,0,-.11,0);
  put(lamp,new THREE.CylinderGeometry(.03,.052,.035,18),brass,0,.05,0);
  put(lamp,new THREE.CylinderGeometry(.036,.036,.13,18),new THREE.MeshBasicMaterial({color:0xffd58c,toneMapped:false}),0,-.03,0);
  put(lamp,new THREE.TorusGeometry(.034,.004,6,20),iron,0,.098,0);
  const lantern=weld(lamp);
  lantern.position.set(west+.34,FLOOR+1.02,north+.34);
  here.add(lantern);
  const arm=new V(west+.09,FLOOR+1.22,north+.08), hook=new V(lantern.position.x,FLOOR+1.2,lantern.position.z);
  put(here,cord([arm,arm.clone().lerp(hook,.5).add(new V(0,.018,0)),hook.clone().addScaledVector(hook.clone().sub(arm).normalize(),.05)],.017,{steps:8,around:8}),old);
  put(here,cord([arm.clone().setY(FLOOR+1),arm.clone().lerp(hook,.55).add(new V(0,.005,0))],.011,{steps:4,around:6}),old);
  put(here,cord([hook,hook.clone().setY(FLOOR+1.15)],.004,{steps:3,around:5}),iron);
  return {object,here,stove,lantern};
}

/** The rocking chair, on y = 0, facing +z. */
function chair() {
  const object=new THREE.Group(), parts=carpentry(object,sawnPine(0x8a5a35)), {box,wood}=parts, turned=new THREE.Group();
  for (const s of [-1,1]) {
    put(turned,loft(Array.from({length:13},(_,i): Ring=>{ const t=i/12*2-1; return {at:[s*.235,.022+.1*t*t,.42*t],wide:.014,high:.02,square:2.5}; }),{around:10}),wood);
    for (const [z,top] of [[.2,.62],[-.2,.42]] as const) put(turned,loft([[.05,.016],[.18,.021],[.3,.015],[top-.02,.018],[top,.014]].map(([y,wide]): Ring=>({at:[s*.235,y!,z],wide:wide!,high:wide!})),{up:[0,0,1],around:10}),wood);
    put(turned,loft([[-.26,.016],[-.1,.026],[.1,.03],[.27,.034],[.29,.02]].map(([z,wide]): Ring=>({at:[s*.255,.63,z!],wide:wide!,high:.013,square:2})),{around:12}),wood);
    put(turned,loft([[.38,.018],[.7,.02],[1.08,.017],[1.13,.006]].map(([y,wide]): Ring=>({at:[s*.225,y!,-.2-(y!-.38)*.2],wide:wide!,high:wide!})),{up:[0,0,1],around:10}),wood);
  }
  for (let i=-3;i<=3;i++) put(turned,loft([[.42,.007],[.72,.011],[1.02,.007]].map(([y,wide]): Ring=>({at:[i*.056,y!,-.21-(y!-.4)*.2],wide:wide!,high:wide!})),{up:[0,0,1],around:7}),wood);
  put(turned,loft([[-.25,.03],[-.12,.05],[0,.056],[.12,.05],[.25,.03]].map(([x,high]): Ring=>({at:[x!,1.06,-.335],wide:.012,high:high!,square:1.6}))),wood);
  box(wood,0,.4,0,.5,.03,.46);
  parts.finish();
  object.add(turned);
  return weld(object);
}

/** Cream, brown, and tan: a diamondback, as well as wool can say it. The end has black and white bands. */
function cosyColor(s: number,turn: number,long: number) {
  const across=Math.abs(((turn+.25)%1)-.5)*4, left=long-s;
  if (left<.42) return Math.floor(left/.07)%2 ? 0xf0e8d6 : 0x2a2622;
  const beat=((s/.21)%1)*2-1, diamond=Math.abs(beat)+Math.abs(across);
  return diamond<.62 ? 0x74492c : diamond<.9 ? 0x35241a : diamond<1.12 ? 0xefe3c4 : across>1.5 ? 0xe6d8b8 : 0xb98f58;
}

/** What she is knitting: it has two needles at one end, and has been going on for some time. */
function cosy() {
  // Off her lap, over her knees, twice round the floor, and up the side of the stair.
  const points=[[0,.64,.3],[.01,.625,.42],[.02,.55,.53],[.02,.34,.62],[.02,.12,.68],[-.04,.05,.83],[-.3,.045,.95],[-.7,.045,.86],[-1.0,.045,.56],[-1.05,.045,.16],[-.82,.045,-.1],[-.55,.045,.06],[-.46,.045,.4],[-.5,.075,.7],[-.52,.155,.92],[-.5,.075,1.1],[-.52,.1,1.24],[-.5,.27,1.4],[-.53,.5,1.7],[-.5,.73,1.97],[-.55,.94,2.25],[-.5,1.18,2.5],[-.35,1.23,2.7]];
  const path=new THREE.CatmullRomCurve3(points.map(p=>new V(...p as [number, number, number])),false,"centripetal"), long=path.getLength(), steps=230, around=16;
  const rings=path.getSpacedPoints(steps).map((p,i): Ring=>{
    const s=i/steps*long, left=long-s, fat=.07*(1-.55*rise(.5,0,left))*(1+.05*Math.sin(s*31));
    return {at:[p.x,p.y,p.z],wide:fat,high:fat*.52,square:1.15};
  });
  const shape=loft(rings,{around}), at=shape.attributes.position!, uv=shape.attributes.uv!, shades=new Float32Array(3*at.count), shade=new THREE.Color();
  for (let i=0;i<at.count;i++) shade.set(cosyColor(uv.getY(i),(i%(around+1))/around,long)).toArray(shades,3*i);
  shape.setAttribute("color",new THREE.BufferAttribute(shades,3));
  const mesh=new THREE.Mesh(shape,patterned());
  mesh.castShadow=mesh.receiveShadow=true;
  return mesh;
}

/** The coat, folded, and tied with what was left of the red. */
export function foldedCoat() {
  const object=new THREE.Group(), blue=wool(0x3c5a72), cream=wool(CREAM);
  const slab=(y: number,wide: number,long: number,high: number)=>loft([[-1,.4],[-.96,.8],[-.8,1],[.8,1],[.96,.85],[1,.45]].map(([t,k]): Ring=>({at:[0,y,t!*long],wide:wide*(.93+.07*k!),high:high*k!,square:2.6})));
  for (let i=0;i<4;i++) put(object,slab(.028+.043*i,.17-.004*i,.13-.003*i,.026),blue);
  // The collar, on top, and three buttons down the front.
  put(object,loft([[-.12,.014],[-.06,.024],[0,.027],[.06,.024],[.12,.014]].map(([x,high]): Ring=>({at:[x!,.182+.01*Math.cos(x!*20),-.07+.5*x!*x!],wide:.034,high:high!})),{up:[0,1,0]}),cream);
  for (let i=0;i<3;i++) put(object,new THREE.CylinderGeometry(.012,.012,.006,14),matte(0x6a4326,{roughness:.4}),.0,.186,-.01+.045*i);
  for (const turn of [0,Math.PI/2]) { const band=put(object,new THREE.TorusGeometry(1,.02,5,40),matte(RED,{roughness:1}),0,.092,0); band.scale.set(turn ? .137 : .176,.105,.2); band.rotation.y=turn; }
  return object;
}

/** The knitter herself, once her body has come. */
function herself(setting: Setting) {
  const actor=setting.person({body:"Female_Adult_01",height:94,skin:"olive",hair:"white",shirt:"wine",pants:"slate",boots:"rust",pack:"sand"});
  if (!actor) return null;
  const group=actor.group, bone=(name: string)=>group.getObjectByName("Bip01_"+name)!;
  // A hiker has a pack. She does not need one: she is home.
  group.traverse(node=>{ if (node.name==="pack") node.visible=false; });
  const spine=bone("Spine2"), head=bone("Head"), neck=bone("Neck"), hips=bone("Pelvis");
  group.updateMatrixWorld(true);
  const wear=(on: THREE.Object3D,object: THREE.Object3D)=>{ group.add(object); group.updateMatrixWorld(true); on.attach(object); return object; };
  // How high things are on her while she stands.
  const high=(one: THREE.Object3D)=>group.worldToLocal(one.getWorldPosition(new V())), top=high(neck), face=high(head);
  const shawl=new THREE.Group(), rows=[[.035,.078,.076],[.0,.108,.098],[-.04,.18,.145],[-.09,.236,.182],[-.18,.262,.202],[-.29,.274,.21],[-.37,.284,.216]];
  put(shawl,loft(rows.map(([y,wide,deep]): Ring=>({at:[0,top.y+.02+y!,top.z+.005+(y!<-.03 ? .02 : .004)],wide:wide!,high:deep!,square:1.12})),{open:true,up:[0,0,1],around:40}),cloth(0x6f7f9c));
  const fringe=new THREE.Group();
  for (let i=0;i<46;i++) { const t=i/46*2*Math.PI, x=.28*Math.cos(t), z=top.z+.025+.214*Math.sin(t); put(fringe,new THREE.CylinderGeometry(.005,.003,.06,4),matte(0x6f7f9c,{roughness:1}),x,top.y-.375,z).rotation.z=.12*Math.cos(t); }
  shawl.add(weld(fringe));
  wear(spine,shawl);
  const glasses=new THREE.Group(), wire=matte(0xb09455,{metalness:.8,roughness:.3}), lens=new THREE.MeshPhysicalMaterial({color:0xffffff,transparent:true,opacity:.16,roughness:.05,depthWrite:false});
  const eyes=face.y+.075, front=face.z+.118;
  for (const s of [-1,1]) {
    put(glasses,new THREE.TorusGeometry(.021,.0019,6,26),wire,s*.0305,eyes,front);
    put(glasses,new THREE.CircleGeometry(.021,20),lens,s*.0305,eyes,front).castShadow=false;
    put(glasses,cord([new V(s*.051,eyes+.002,front-.003),new V(s*.068,eyes+.004,front-.04),new V(s*.072,eyes-.004,front-.1)],.0016),wire);
  }
  put(glasses,cord([new V(-.01,eyes+.004,front+.001),new V(0,eyes+.009,front+.004),new V(.01,eyes+.004,front+.001)],.0017),wire);
  wear(head,weld(glasses));
  // A bun, with a spare needle through it.
  const bun=new THREE.Group(), hair=new THREE.MeshStandardMaterial({color:0xe8e2d6,roughness:.75});
  for (let i=0;i<4;i++) put(bun,new THREE.TorusGeometry(.028-.005*i,.0145,8,22),hair,0,0,-.006*i).rotation.z=i;
  put(bun,new THREE.SphereGeometry(.024,14,10),hair,0,0,-.014);
  const spare=put(bun,new THREE.CylinderGeometry(.0028,.0028,.19,6),matte(0xc9ccd0,{metalness:.8,roughness:.25}),0,0,-.012);
  spare.rotation.z=1;
  put(bun,new THREE.SphereGeometry(.008,10,8),matte(RED),-.079,.051,-.012);
  const knot=weld(bun);
  knot.position.set(0,face.y+.15,face.z-.085);
  knot.rotation.x=.5;
  wear(head,knot);
  // Her skirt, over her knees.
  const skirt=new THREE.Mesh(loft([[-.12,.46,.15,.1],[0,.47,.185,.115],[.16,.47,.2,.1],[.3,.465,.205,.09],[.42,.44,.205,.085],[.5,.36,.205,.075],[.53,.24,.21,.075],[.545,.11,.215,.08]].map(([z,y,wide,deep]): Ring=>({at:[0,y!,z!],wide:wide!,high:deep!,square:1.5})),{around:32,open:true}),cloth(0x4b4a58));
  skirt.castShadow=skirt.receiveShadow=true;
  return {actor,group,neck,head,hips,spine,skirt};
}

/** All of it: the bush, and what is under it. */
export const bush: Build=(at,setting)=>{
  const object=new THREE.Group(), origin=new V(at.x,at.y,at.z), {object: twigs,burnt}=deadBush(), {ground,sound,forest}=setting;
  object.add(twigs);
  const below=room(setting,origin), here=below.here;
  object.add(below.object);
  below.object.visible=false;
  const seat=new THREE.Group(), rocker=new THREE.Group(), stool=chair(), work=cosy(), clear=weeds(forest.surface);
  seat.position.set(SEAT.x,FLOOR,SEAT.z);
  seat.rotation.y=Math.PI;
  here.add(seat);
  seat.add(rocker,work);
  rocker.add(stool);
  const steel=new THREE.MeshStandardMaterial({color:0xd5d8dc,metalness:.9,roughness:.2}), needles=[-1,1].map(()=>{
    const one=new THREE.Group();
    put(one,new THREE.CylinderGeometry(.0035,.0035,.3,8),steel);
    put(one,new THREE.SphereGeometry(.009,10,8),matte(RED,{roughness:.4}),0,-.15,0);
    rocker.add(one);
    return one;
  });
  // A basket for whoever is being measured.
  const basket=new THREE.Group(), willow=matte(0xa07a48,{roughness:.9});
  basket.position.set(GUEST.x,FLOOR,GUEST.z);
  for (let i=0;i<9;i++) { const y=.012+.02*i, wide=.17+.016*Math.sqrt(i)*2; put(basket,new THREE.TorusGeometry(wide,.0125,6,40),willow,0,y,0).rotation.x=Math.PI/2; }
  for (let i=0;i<20;i++) { const t=i/20*2*Math.PI; put(basket,cord([new V(.165*Math.cos(t),0,.165*Math.sin(t)),new V(.215*Math.cos(t),.09,.215*Math.sin(t)),new V(.262*Math.cos(t),.19,.262*Math.sin(t))],.008,{steps:5}),willow); }
  put(basket,new THREE.CylinderGeometry(.2,.19,.05,28),wool(0x74497f),0,.05,0);
  here.add(weld(basket));
  const guest=visitor(setting,{markSeed:9041,stage:"juvenile"},{size:.54,floor:(x,z)=>Math.hypot(x-GUEST.x,z-GUEST.z)<.3 ? FLOOR+.085 : FLOOR});
  const coat=foldedCoat(), stick=carvedStaff();
  coat.visible=stick.visible=false;
  setting.scene.add(coat,stick);
  void setting.warm(coat);
  void setting.warm(stick);
  const flames=Array.from({length:7},(_,i)=>{ const one=makeFlame({open:true}), a=i*2.39996, far=i ? .14+.17*speck(i,8) : 0; one.position.set(far*Math.sin(a),0,far*Math.cos(a)); one.scale.setScalar(.01); object.add(one); return one; });
  // Clods that fall in as the ground goes.
  const clods=new THREE.InstancedMesh(new THREE.IcosahedronGeometry(1,1),standardSurface(forest.maps.dirt,{color:0x7a6550}),46), clod=new THREE.Object3D();
  clods.castShadow=true;
  here.add(clods);
  const puffs=new THREE.InstancedMesh(new THREE.PlaneGeometry(1,1),new THREE.MeshBasicMaterial({color:0x9a8263,transparent:true,opacity:.0,depthWrite:false,map:softDot()}),34);
  puffs.frustumCulled=false;
  object.add(puffs);

  let she: ReturnType<typeof herself>=null, clicked=0, crackled=0, heard="", glance=0, rests: [THREE.Object3D, THREE.Quaternion][]=[];
  const hipsAt=new V();

  /** She is at home before anybody opens the stair, so that nothing has to be made while they look. */
  function settle() {
    if (she) return;
    she=herself(setting);
    if (!she) return;
    rocker.add(she.group,she.skirt);
    void setting.warm(rocker);
  }

  /** She rocks, she knits, and she looks up when somebody comes. */
  function live(now: Now,scene: Play | null) {
    if (!she) return;
    const {actor,group,neck,head,hips,spine}=she, t=now.time, rock=.035*Math.sin(t*1.15);
    rocker.rotation.x=rock;
    for (const [bone,was] of rests) bone.quaternion.copy(was);
    if (rests.length) hips.position.copy(hipsAt);
    actor.mixer?.update(now.dt);
    hipsAt.copy(hips.position);
    rests=["Pelvis","Spine","Spine1","Spine2","Neck","Head",...["L_","R_"].flatMap(s=>["Thigh","Calf","Foot","UpperArm","Forearm","Hand",...[1,2,3,4].flatMap(n=>["","1","2"].map(k=>"Finger"+n+k))].map(n=>s+n))]
      .flatMap(name=>{ const one=group.getObjectByName("Bip01_"+name); return one ? [[one,one.quaternion.clone()] as [THREE.Object3D, THREE.Quaternion]] : []; });
    group.position.set(0,0,-.1);
    rocker.updateWorldMatrix(true,true);
    const low=group.localToWorld(new V(0,SEAT.high+.115,.015));
    hips.position.copy(hips.parent!.worldToLocal(low));
    hips.updateWorldMatrix(false,true);
    const facing=group.getWorldQuaternion(new THREE.Quaternion()), across=new V(1,0,0).applyQuaternion(facing), ahead=new V(0,.5,1).applyQuaternion(facing);
    for (const [side,x] of [["L",.1],["R",-.1]] as const) {
      const part=(name: string)=>group.getObjectByName("Bip01_"+side+"_"+name)!, foot=part("Foot"), sole=foot.getWorldQuaternion(new THREE.Quaternion());
      bend(part("Thigh"),part("Calf"),foot,group.localToWorld(new V(x,.1,.5)),ahead.clone());
      foot.quaternion.copy(foot.parent!.getWorldQuaternion(new THREE.Quaternion()).invert().multiply(sole));
    }
    // Up from her knitting: for whoever opened the stair, and for anybody who comes near.
    const up=scene && scene.since("look")>0 ? 1-rise(6,7.5,scene.since("knit")) : now.known("knitter") && !scene ? rise(4.6,3.4,now.away)*(Math.sin(t*.35)>-.3 ? 1 : .15) : 0;
    glance+=(up-glance)*Math.min(1,now.dt*2.2);
    const nod=.07*Math.sin(t*1.9)*(1-glance);
    tilt(spine,across,.1-.1*glance);
    tilt(neck,across,.32-.44*glance+nod);
    tilt(head,across,.26-.36*glance);
    const eye=head.getWorldPosition(new V()), who=scene ? catcher(now,scene) : now.you, aside=THREE.MathUtils.clamp(Math.atan2(-(who.x-eye.x),-(who.z-eye.z)),-.8,.8)*glance;
    tilt(neck,new V(0,1,0),aside*.5);
    tilt(head,new V(0,1,0),aside*.5);
    // Throwing takes one arm. Knitting takes both, and never quite stops.
    const cast=scene ? Math.max(...(["coat","stick"] as const).map(step=>{ const s=scene.since(step); return s<-.5 || s>1 ? 0 : s<0 ? rise(-.5,0,s) : 1-rise(.35,1,s); })) : 0;
    const beat=t*5.4, busy=1-.92*Math.max(cast,scene && scene.since("look")>.6 && scene.since("knit")<0 ? .9 : 0);
    const hand=(s: number)=>new V(s*(.095+.012*Math.sin(beat+(s>0 ? 0 : 2))*busy),.66+.014*Math.cos(beat+(s>0 ? 0 : 1.6))*busy,.29+.012*Math.sin(beat*.5+s)*busy);
    group.updateWorldMatrix(true,true);
    const right=hand(-1), left=hand(1), toss=scene ? Math.max(0,1-Math.abs(Math.max(scene.since("coat"),scene.since("stick")>-1 ? scene.since("stick") : -9)-.12)/.45) : 0;
    right.lerp(new V(-.22,.95+.35*toss,.12+.45*toss),cast);
    const poor=actor as Actor;
    poor.grip=[];
    const grips=[gripAt(poor,"R",right,-.6),gripAt(poor,"L",left,.6)];
    poor.grip=null as never;
    needles.forEach((needle,i)=>{
      const s=i ? 1 : -1, hold=rocker.worldToLocal(group.localToWorld(grips[i]!.clone())), tip=new V(-s*.03+.01*Math.sin(beat+i),.69+.012*Math.sin(beat*1.0+i*2)*busy,.4);
      if (i===0) tip.lerp(hold.clone().add(new V(0,.1,.12)),cast);
      const way=tip.sub(hold).normalize();
      needle.position.copy(hold).addScaledVector(way,.075);
      needle.quaternion.setFromUnitVectors(new V(0,1,0),way);
    });
    work.scale.y=1+.006*Math.sin(beat);
    if (now.away<9 && busy>.5 && (clicked-=now.dt)<0) { clicked=.29; sound.tone(3900+500*speck(Math.floor(t*4),1),.022,.007*(1-now.away/9),"sine",3400); }
  }
  /** Whoever a scene is for: this player if they had a part in it, and otherwise the hiker who began it. */
  const catcher=(now: Now,scene: Play)=>beginner(now,scene) ?? {x:at.x,z:at.z-1.5};

  function thrown(now: Now,scene: Play,step: "coat" | "stick",one: THREE.Object3D,take: number) {
    const since=scene.since(step), t=since/take;
    one.visible=since>-.5 && t<1.35;
    if (!one.visible) return;
    const who=catcher(now,scene), from=here.localToWorld(new V(SEAT.x+.24,FLOOR+1.15,SEAT.z-.4)), to=new V(who.x,ground(who.x,who.z)+1.15,who.z+.28), u=THREE.MathUtils.clamp(t,0,1);
    one.position.lerpVectors(from,to,u);
    one.position.y+=2.1*u*(1-u);
    one.rotation.set(step==="coat" ? -2.6*u : -Math.PI/2+Math.PI*2*u+.9*(1-u),step==="coat" ? .5 : .3,step==="stick" ? .4 : .3*u);
    one.scale.setScalar(rise(-.5,-.2,since)*(1-.9*rise(1.1,1.35,t)));
    if (heard!==step && t>=1) { heard=step; sound.rustle(.18,.12,step==="coat" ? 700 : 1500); if (step==="stick") sound.tone(210,.09,.08,"triangle",160); }
  }

  return {object,reach:48,leave() { dug.value=0; clear(false); guest.hide(); coat.visible=stick.visible=false; },move(now) {
    const scene=playing(now,"knitter"), known=now.known("knitter");
    if (now.away<26) { guest.ready(); settle(); }
    const burn=scene ? THREE.MathUtils.clamp(scene.since("burn")/4.6,0,1) : 0, stays=known || (scene!==null && scene.mine && scene.since("caught")>0);
    // For anybody who only watched, the ground closes again, and the bush is back.
    const open=scene ? scene.through("stair",3.2)*(stays ? 1 : scene.ending(2.4)) : known ? 1 : 0;
    burnt.value=scene ? burn : 0;
    twigs.visible=scene ? burn<1 || (!stays && scene.ending(2)<.4) : !known;
    if (scene && burn>=1) burnt.value=0;
    twigs.scale.setScalar(scene && burn>=1 ? 1-scene.ending(2.4) : 1);
    dug.value=open;
    clear(open>.02);
    below.object.visible=open>.02;
    const fire=scene ? rise(0,.7,scene.since("burn"))*(1-rise(3.2,4.9,scene.since("burn"))) : 0;
    flames.forEach((one,i)=>{ one.visible=fire>.01; const big=Math.max(.01,fire*(1.9-.13*i)*(.8+.4*speck(i,3))); one.scale.setScalar(big); one.position.y=.178*big-.07+(i>4 ? .3*fire : 0); });
    if (fire>0) {
      now.lamp(at.x,at.y+.9,at.z,0xff9a3c,16*fire*(now.still ? 1 : .85+.15*Math.sin(now.time*17)));
      if ((crackled-=now.dt)<0) { crackled=.05+.11*speck(Math.floor(now.time*20),2); sound.rustle(.04+.05*speck(Math.floor(now.time*20),3),.12*fire,900+2600*speck(Math.floor(now.time*20),4)); }
    }
    // The clods go down, bounce, and are not seen again.
    const fall=scene ? scene.since("stair") : -1;
    clods.visible=puffs.visible=fall>0 && fall<5.5;
    if (clods.visible) {
      for (let i=0;i<clods.count;i++) {
        const t=Math.max(0,fall-2.6*speck(i,1)), x=STAIR.x+(speck(i,2)-.5)*(i%2 ? 2.4 : 1.1), z=i%2 ? ROOM.z+(speck(i,3)-.5)*1.5 : STAIR.z+(speck(i,3)-.5)*1.4, top=TOP+.25;
        const y=top-4.4*t*t, floor=z<STAIR.z+STAIR.long ? TOP+(FLOOR-TOP)*THREE.MathUtils.clamp((z-STAIR.z+STAIR.long)/TREAD/STEPS,0,1) : FLOOR;
        clod.position.set(x,Math.max(y,floor+.02),z);
        clod.rotation.set(t*5*speck(i,4),t*4,0);
        clod.scale.setScalar(t<=0 ? 0 : (.03+.055*speck(i,5))*(1-rise(1.6,2.8,t)));
        clod.updateMatrix();
        clods.setMatrixAt(i,clod.matrix);
      }
      clods.instanceMatrix.needsUpdate=true;
      for (let i=0;i<puffs.count;i++) {
        // Dust, all along where the ground falls in, and not one cloud in the middle.
        const t=THREE.MathUtils.clamp((fall-2.2*speck(i,6))/2.8,0,1), out=1+.35*t;
        clod.position.set((i%2 ? 1 : -1)*(.35+.85*speck(i,8))*out,.12+.75*t*(.4+speck(i,7)),(1.9*speck(i,9)-.1)*out);
        clod.quaternion.copy(now.camera.quaternion);
        clod.rotateZ(i+t);
        clod.scale.setScalar(t>0 && t<1 ? (.22+.8*Math.sqrt(t))*(1-rise(.6,1,t)) : 0);
        clod.updateMatrix();
        puffs.setMatrixAt(i,clod.matrix);
      }
      puffs.instanceMatrix.needsUpdate=true;
      (puffs.material as THREE.MeshBasicMaterial).opacity=.3*rise(0,.4,fall)*(1-rise(3.6,5.4,fall));
      if (heard!=="stair") { heard="stair"; for (let i=0;i<7;i++) { sound.rustle(.5,.13,180+60*i,.28*i); sound.tone(70-4*i,.3,.1,"sine",42,.3*i); } }
    } else if (!scene) heard="";
    if (open>.4) {
      live(now,scene);
      guest.show(GUEST.x-.13,GUEST.z+.06,Math.PI-.6,now,{coiled:true});
      const warm=now.still ? 1 : 1+.06*Math.sin(now.time*9)+.04*Math.sin(now.time*23), on=rise(.4,1,open);
      now.lamp(below.lantern.position.x+.12,below.lantern.position.y+.02,below.lantern.position.z+.1,0xffca82,2.9*on*warm);
      now.lamp(below.stove.position.x-.45,FLOOR+.42,below.stove.position.z-.15,0xff8b3d,3.1*on*(2-warm));
    } else guest.hide();
    if (scene) { thrown(now,scene,"coat",coat,.95); thrown(now,scene,"stick",stick,.95); }
    else coat.visible=stick.visible=false;
  }};
};
