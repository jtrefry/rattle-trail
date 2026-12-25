// Copyright 2026 James Trefry
// SPDX-License-Identifier: MIT

// Draws whatever far world the player is in. The server says what is there
// and where, and the world's own folder says how it looks. Only what is near
// the player is ever built, so a world may be as large as it likes.
import * as THREE from "three";
import { api } from "./api.ts";
import type { Realm, There, View, You } from "./api.ts";
import { makeFlame } from "./flame.ts";
import { PAINTERS } from "./worlds/index.ts";
import { noise, speck, toLine, underfoot } from "./worlds/painter.ts";
import type { Air, Creature, Light, Model, Now, Painter, Sound, Source, Stage } from "./worlds/painter.ts";
import { gather, keepOnly, nearer } from "./worlds/surfaces.ts";
import { growCover } from "./worlds/cover.ts";
import { herd, makeSight } from "./worlds/herd.ts";
import type { Herd } from "./worlds/herd.ts";
import { makeEvents } from "./events/index.ts";
import { airWell, campTent, grain, lump, matte, put, stoneRing, weld } from "./worlds/props.ts";

/** A square of ground, in meters, and into how many parts its shape and its picture divide. */
const TILE=48, CELLS=32, DOTS=96;
/** Things are placed again each time the player has gone this far. */
const STEP=8;
/** Phones draw less. */
const phone=matchMedia("(pointer:coarse)").matches;
/** Only what is this near the player casts a shadow. */
const SHADE=phone ? 24 : 40;

interface Spot { x: number; z: number }

/** The lights and the sky that every world shares. */
interface Lights {
  scene: THREE.Scene;
  sun: THREE.DirectionalLight;
  ambient: THREE.HemisphereLight;
  lamp: THREE.PointLight;
  renderer: THREE.WebGLRenderer;
}

export type Far=ReturnType<typeof createFar>;

export function createFar(lights: Lights,sound: Sound,still: boolean) {
  /** The world on the page, or on its way. Only one is ever kept, and it goes when nobody is in it. */
  let next: { id: string; world: ReturnType<typeof buildWorld> | null } | null=null;
  let shown: ReturnType<typeof buildWorld> | null=null;

  /** Ask for a world, before anybody is there. */
  function fetchWorld(id: string) {
    const painter=PAINTERS[id];
    if (!painter || next?.id===id) return;
    next?.world?.discard();
    keepOnly(painter.pictures ?? []);
    const coming: NonNullable<typeof next>={id,world:null};
    next=coming;
    Promise.all([api("GET /worlds/{id}",undefined,{path:{id}}),gather(painter.pictures ?? [])]).then(([realm])=>{
      if (next===coming) coming.world=buildWorld(realm,painter,lights,sound,still);
    }).catch(error=>{
      // Ask again: without its world a player would walk in the dark.
      console.error(error);
      setTimeout(()=>{ if (next===coming) next=null; },2000);
    });
  }
  /** Nobody is there anymore. */
  function letGo() {
    next?.world?.discard();
    next=null;
    keepOnly([]);
  }

  return {
    /** Before anything is drawn: which ground everybody stands on. Whoever has just arrived is told where to look, if there is a place for it. */
    enter(you: You): Painter["gaze"] {
      if (you.there) fetchWorld(you.there.id);
      const here=you.there && next?.id===you.there.id ? next.world : null;
      underfoot.height=you.there ? PAINTERS[you.there.id]?.height ?? (()=>0) : null;
      underfoot.loops=here?.realm.loops ?? 0;
      underfoot.gravity=here?.realm.gravity ?? 1;
      if (here!==shown) {
        shown?.hide();
        shown=here;
        shown?.show();
        if (here && you.there) return PAINTERS[you.there.id]?.gaze;
      }
      // Home again, and not beside a ring that could lead back.
      if (!you.there && !you.ring && next) letGo();
    },
    /** Somebody is about to go there: ask for it now. The world they are still in stays, so its pictures only come nearer. */
    expect(id: string) {
      if (shown) nearer(PAINTERS[id]?.pictures ?? []);
      else fetchWorld(id);
    },
    /** Draw the world around the player. False if they are in the valley. */
    draw(you: You,view: View,focus: THREE.Vector3,camera: THREE.PerspectiveCamera,dt: number,time: number) {
      if (!you.there) return false;
      if (shown) shown.draw(you,you.there,view,focus,camera,dt,time);
      else {
        (lights.scene.fog as THREE.Fog).far=12;
        lights.scene.background=(lights.scene.fog as THREE.Fog).color;
      }
      return true;
    },
    realm:()=>shown?.realm ?? null,
    get ground() { return shown?.ground ?? null; },
    get solid() { return shown?.solid ?? []; },
  };
}

/** Many copies of one model, of which those near the player are drawn. */
interface Crowd {
  at: Realm["things"][number]["at"];
  parts: { mesh: THREE.InstancedMesh; herd: Herd; local: THREE.Matrix4 }[];
  reach: number;
  /** All of them face the same way. */
  fixed: boolean;
  /** How many of those that are drawn stand near enough to cast a shadow. They come first. */
  near: number;
}

function buildWorld(realm: Realm,painter: Painter,lights: Lights,sound: Sound,still: boolean) {
  const {scene,sun,ambient,lamp,renderer}=lights;
  const group=new THREE.Group(), sky=new THREE.Group(), ground=new THREE.Group(), things=new THREE.Group();
  group.add(sky,ground,things);
  scene.add(group);
  const height=painter.height, [west,east,north,south]=realm.ground as [number, number, number, number];
  const length=realm.loops ?? 0;
  /** The nearest copy of a place, in a world that comes round to itself. */
  const nearest=(x: number,by: number)=>length ? x+length*Math.round((by-x)/length) : x;

  const dome=makeDome();
  sky.add(dome.mesh);
  const stand=(object: THREE.Object3D,x: number,z: number,parent: THREE.Object3D=group)=>{
    object.position.set(x,height(x,z),z);
    parent.add(object);
    return object;
  };

  const rings=realm.rings.map(([x,z])=>{ const ring=stoneRing(); stand(ring.object,x,z); return ring; });
  stand(painter.camp?.() ?? campTent(),realm.camp.x,realm.camp.z);
  const flame=makeFlame();
  stand(flame,realm.camp.x+1.6,realm.camp.z-3.4);
  flame.position.y+=.35;
  const sources: Source[]=realm.sources.map(([x,z])=>{ const source=painter.source?.() ?? airWell(); stand(source.object,x,z); return source; });
  const creatures=realm.creatures.map(id=>{
    const creature: Creature=painter.creatures?.[id]?.() ?? {object:new THREE.Group()};
    group.add(creature.object);
    return {creature,x:NaN,z:0,pace:0};
  });
  const bag=stand(fallenPack(),0,0);
  const crowds=realm.things.flatMap(({kind,at})=>{
    const models=painter.models[kind];
    if (!models) { console.warn("Nothing draws "+kind); return []; }
    const all=Array.isArray(models) ? models : [models];
    return all.map((model,which)=>crowd(kind,at.filter(([x,z])=>Math.floor(all.length*speck(Math.round(x*9),Math.round(z*9)))===which),model,things));
  });
  const onTrail=(x: number,z: number)=>realm.trails.reduce((least,[a,b,c,d])=>{ const by=nearest((a+c)/2,x)-(a+c)/2; return Math.min(least,toLine(x,z,[a+by,b,c+by,d])); },Infinity);
  const cover=painter.cover && growCover(painter.cover,height,onTrail,x=>nearest(x,(west+east)/2),things,phone);
  const stage: Stage={realm,group,sky,height,sound,phone,air:dome.air};
  const live=painter.build?.(stage), events=makeEvents(stage);

  // ---- The ground, a square at a time ----

  const tiles=new Map<string, THREE.Mesh<THREE.BufferGeometry, THREE.MeshStandardMaterial>>();
  const bumps=grain().clone();
  bumps.repeat.setScalar(TILE/6);
  function tile(i: number,j: number) {
    const key=i+","+j;
    const old=tiles.get(key);
    if (old) return old;
    const mesh=makeTile(i,j,painter,realm.trails.map(one=>{
      const shift=nearest((one[0]+one[2])/2,(i+.5)*TILE)-(one[0]+one[2])/2;
      return [one[0]+shift,one[1],one[2]+shift,one[3]] as [number, number, number, number];
    }),bumps);
    tiles.set(key,mesh);
    ground.add(mesh);
    return mesh;
  }
  /** Build what is missing near the player, nearest first, and let go of what is far. */
  function lay(at: Spot,reach: number,most: number) {
    if (!painter.soil) return;
    const wanted: [away: number, i: number, j: number][]=[];
    const spread=Math.ceil(reach/TILE), ci=Math.floor(at.x/TILE), cj=Math.floor(at.z/TILE);
    for (let i=ci-spread;i<=ci+spread;i++) for (let j=cj-spread;j<=cj+spread;j++) {
      if (!length && ((i+1)*TILE<west-TILE || i*TILE>east+TILE)) continue;
      if ((j+1)*TILE<north-TILE || j*TILE>south+TILE) continue;
      const away=Math.hypot((i+.5)*TILE-at.x,(j+.5)*TILE-at.z)-TILE*.7;
      if (away<reach) wanted.push([away,i,j]);
    }
    wanted.sort((a,b)=>a[0]-b[0]);
    for (const [,i,j] of wanted) if (!tiles.has(i+","+j)) {
      if (most--<=0) break;
      tile(i,j);
    }
    if (tiles.size<wanted.length*2+20) return;
    const keep=new Set(wanted.map(([,i,j])=>i+","+j));
    for (const [key,mesh] of tiles) if (!keep.has(key)) {
      mesh.geometry.dispose(); mesh.material.map?.dispose(); mesh.material.dispose();
      ground.remove(mesh);
      tiles.delete(key);
    }
  }

  // ---- Everything that stands on it ----

  let placedAt: Spot | null=null, placedFor=0;
  const matrix=new THREE.Matrix4(), turn=new THREE.Quaternion(), up=new THREE.Vector3(0,1,0), where=new THREE.Vector3(), scale=new THREE.Vector3();
  function place(at: Spot,reach: number) {
    if (placedAt && placedFor===reach && Math.hypot(at.x-placedAt.x,at.z-placedAt.z)<STEP) return;
    placedAt={x:at.x,z:at.z}; placedFor=reach;
    for (const one of crowds) {
      const {at: spots,parts,reach: own,fixed}=one;
      let n=0;
      const put=(near: boolean)=>{
        for (const [sx,z,,size,facing] of spots) {
          const x=nearest(sx,at.x), away=Math.hypot(x-at.x,z-at.z)-own*size-STEP;
          if (away>reach || away<SHADE!==near) continue;
          matrix.compose(where.set(x,height(x,z),z),turn.setFromAxisAngle(up,fixed ? 0 : facing),scale.setScalar(size));
          for (const {mesh,local} of parts) {
            mesh.setMatrixAt(n,part.multiplyMatrices(matrix,local));
            if (spots.length>3) mesh.setColorAt(n,tone.setHSL(speck(Math.round(sx*5),Math.round(z*5)),.1,.86+.12*speck(Math.round(z*5),Math.round(sx*5))));
          }
          n++;
        }
      };
      put(true);
      one.near=n;
      put(false);
      for (const {herd} of parts) { herd.settle(n,one.near); herd.show(sight); }
    }
  }
  const tone=new THREE.Color(), part=new THREE.Matrix4(), sight=makeSight();

  // ---- Its clock ----

  let phase=NaN;
  const dials: number[]=[];
  /** The last view, moved on to this moment. */
  function smooth(there: There,dt: number): There {
    const gap=((there.phase-phase)%1+1.5)%1-.5;
    phase=Number.isNaN(phase) || Math.abs(gap)>.05 ? there.phase : (phase+dt*1000/realm.year+gap*Math.min(1,dt*2)+1)%1;
    const share=1-Math.exp(-dt/.35);
    there.dials.forEach((value,i)=>{ dials[i]=dials[i]==null || Math.abs(value-dials[i])>60 ? value : dials[i]+(value-dials[i])*share; });
    return {...there,phase,dials:[...dials],scenes:there.scenes.map(one=>({...one,age:aged(one,dt)}))};
  }
  const ages=new Map<string, number>();
  /** The age of a scene goes on evenly between two views. */
  function aged({id,age}: There["scenes"][number],dt: number) {
    const was=ages.get(id), next=was===undefined || Math.abs(age-was)>1 ? age : was+dt+Math.max(0,age-was-dt)*Math.min(1,dt*2);
    ages.set(id,next);
    return next;
  }

  const fog=scene.fog as THREE.Fog, tint=new THREE.Color();
  /** Take the color out of the whole picture, and of nothing that is written over it. */
  function fade(drain: number) {
    const style=renderer.domElement.style, filter=drain>.01 ? "saturate("+(1-.9*drain).toFixed(2)+")" : "";
    if (style.filter!==filter) style.filter=filter;
  }
  function shine(light: Light,focus: THREE.Vector3,camera: THREE.PerspectiveCamera,snake: boolean) {
    sun.visible=true;
    sun.color.set(light.sun);
    sun.intensity=light.strength;
    sun.position.set(...light.from).normalize().multiplyScalar(34).add(focus);
    ambient.color.set(light.sky).lerp(tint.set(0xffffff),.35);
    ambient.groundColor.set(light.bounce);
    ambient.intensity=light.fill;
    fog.color.set(light.horizon);
    [fog.near,fog.far]=light.haze;
    scene.background=fog.color;
    scene.backgroundIntensity=1;
    scene.environmentIntensity=.16*light.fill;
    renderer.toneMappingExposure=1.08;
    dome.paint(light);
    if (light.lamp) {
      lamp.position.set(focus.x,focus.y+.7,focus.z);
      lamp.intensity=(snake ? 1.8 : 6)*light.lamp;
    }
    fade(light.drain ?? 0);
    const far=Math.max(180,light.haze[1]*1.4);
    if (camera.far!==far) { camera.far=far; camera.updateProjectionMatrix(); }
  }

  group.visible=false;
  return {
    realm, ground,
    /** What the camera must not go through. */
    solid:[things] as THREE.Object3D[],
    show() { group.visible=true; placedAt=null; phase=NaN; dials.length=0; cover?.again(); },
    hide() {
      group.visible=false;
      fade(0);
      ambient.color.set(0xdaebff);
      ambient.groundColor.set(0x957150);
    },
    /** Free everything that the graphics card holds of it. What other worlds share is simply sent there again. */
    discard() {
      this.hide();
      scene.remove(group);
      group.traverse(one=>{
        const mesh=one as THREE.Mesh;
        mesh.geometry?.dispose();
        for (const look of [mesh.material ?? []].flat()) {
          for (const value of Object.values(look)) if (value instanceof THREE.Texture) value.dispose();
          for (const {value} of Object.values((look as THREE.ShaderMaterial).uniforms ?? {})) if (value instanceof THREE.Texture) value.dispose();
          look.dispose();
        }
        if (one instanceof THREE.InstancedMesh) one.dispose();
      });
    },
    draw(you: You,raw: There,view: View,focus: THREE.Vector3,camera: THREE.PerspectiveCamera,dt: number,time: number) {
      const there=smooth(raw,dt);
      const now: Now={realm,there,you,view,focus,camera,time:still ? 0 : time,dt,still};
      const light=painter.light(now), reach=light.haze[1];
      shine(light,focus,camera,you.role==="snake");
      sky.position.set(camera.position.x,0,camera.position.z);
      lay(focus,reach,tiles.size<9 ? 9 : 1);
      const turned=sight.follow(camera);
      if (turned) for (const {parts} of crowds) for (const {herd} of parts) herd.show(sight);
      place(focus,reach);
      cover?.follow(now,sight,turned);
      const heard=ringHears(you,view);
      rings.forEach(({glow},i)=>{
        const [x,z]=realm.rings[i]!;
        glow.emissiveIntensity=glowing(Math.hypot(x-focus.x,z-focus.z),heard,now.time);
      });
      sources.forEach((source,i)=>source.show(there.full.includes(i),now));
      there.creatures.forEach(([cx,z],i)=>{
        const one=creatures[i]!, x=nearest(cx,focus.x);
        if (Number.isNaN(one.x) || Math.hypot(x-one.x,z-one.z)>40) { one.x=x; one.z=z; }
        const share=1-Math.exp(-dt/.5), dx=(x-one.x)*share, dz=(z-one.z)*share, went=Math.hypot(dx,dz);
        one.x+=dx; one.z+=dz;
        one.pace+=((dt ? went/dt : 0)-one.pace)*Math.min(1,dt*3);
        const object=one.creature.object;
        object.position.set(one.x,height(one.x,one.z),one.z);
        if (went>.002) object.rotation.y+=Math.atan2(Math.sin(Math.atan2(dx,dz)-object.rotation.y),Math.cos(Math.atan2(dx,dz)-object.rotation.y))*Math.min(1,dt*3);
        object.visible=Math.hypot(one.x-focus.x,one.z-focus.z)<reach+60;
        if (object.visible) one.creature.move?.(now,one.pace);
      });
      bag.visible=Boolean(there.fallen);
      if (there.fallen) bag.position.set(there.fallen.x,height(there.fallen.x,there.fallen.z),there.fallen.z);
      live?.(now);
      events(now);
    },
  };
}

/** Whether somebody near this player is rattling, or a snake is close. */
export const ringHears=(you: You,view: View)=>
  you.role==="snake" || Boolean(view.snakes?.some(snake=>snake.rattled && Math.hypot(snake.x-you.x,snake.z-you.z)<14));

/** How bright the carved lines of a ring are, from this far. */
export const glowing=(away: number,heard: boolean,time: number)=>
  (heard ? 2.2 : .35)*Math.max(0,1-away/(heard ? 26 : 9))*(1+.25*Math.sin(time*(heard ? 9 : 1.6)));

function crowd(kind: string,at: Crowd["at"],model: Model,parent: THREE.Object3D): Crowd {
  const whole=weld(model());
  whole.updateMatrixWorld(true);
  const box=new THREE.Box3().setFromObject(whole);
  const one: Crowd={at,parts:[],near:0,fixed:Boolean(whole.userData.fixed),reach:box.isEmpty() ? 0 : Math.max(-box.min.x,box.max.x,-box.min.z,box.max.z)};
  for (const mesh of whole.children as THREE.Mesh[]) {
    const many=new THREE.InstancedMesh(mesh.geometry,mesh.material,Math.max(1,at.length));
    let all=0;
    many.count=0;
    if (at.length>3) many.setColorAt(0,new THREE.Color(1,1,1));
    many.name=kind;
    many.castShadow=mesh.castShadow;
    many.receiveShadow=mesh.receiveShadow;
    many.renderOrder=mesh.renderOrder;
    many.onBeforeShadow=()=>{ all=many.count; many.count=one.near; };
    many.onAfterShadow=()=>{ many.count=all; };
    parent.add(many);
    one.parts.push({mesh:many,herd:herd(many),local:mesh.matrixWorld.clone()});
  }
  return one;
}

/** The light and the haze of the sky, on the inside of a great ball. */
function makeDome() {
  const air: Air={top:{value:new THREE.Color()},low:{value:new THREE.Color()},haze:{value:new THREE.Vector2()}};
  const mesh=new THREE.Mesh(new THREE.SphereGeometry(150,24,16),new THREE.ShaderMaterial({
    side:THREE.BackSide,depthWrite:false,depthTest:false,fog:false,
    uniforms:{top:air.top,low:air.low},
    vertexShader:"varying vec3 v;void main(){v=position;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}",
    fragmentShader:`uniform vec3 top,low;varying vec3 v;
      void main(){gl_FragColor=vec4(mix(low,top,smoothstep(.02,.62,normalize(v).y)),1.);
      #include <tonemapping_fragment>
      #include <colorspace_fragment>
      }`,
  }));
  mesh.renderOrder=-20;
  mesh.frustumCulled=false;
  return {mesh,air,paint({sky,horizon,haze}: Light) { air.top.value.set(sky); air.low.value.set(horizon); air.haze.value.set(...haze); }};
}

/** Grit and small stones, for whoever looks down. Both sizes fit a square a whole number of times, so no seam shows. */
const gritty: THREE.Material["onBeforeCompile"]=shader=>{
  shader.uniforms.grain={value:grain()};
  shader.fragmentShader="uniform sampler2D grain;\n"+shader.fragmentShader.replace("#include <color_fragment>",`#include <color_fragment>
    float away=length(vViewPosition),far=smoothstep(8.,46.,away);
    float grit=.5*texture2D(grain,vBumpMapUv*3.).r+.5*mix(texture2D(grain,vBumpMapUv*13.).r,.5,far);
    diffuseColor.rgb*=.5+grit;`)
    // Far off, one pixel holds many bumps, and would show only one of them.
    .replace("#include <normal_fragment_maps>","normal=perturbNormalArb(-vViewPosition,normal,dHdxy_fwd()*(1.-.92*smoothstep(4.,22.,away)),faceDirection);");
};

function makeTile(i: number,j: number,painter: Painter,trails: [number, number, number, number][],bumps: THREE.Texture) {
  const x0=i*TILE, z0=j*TILE;
  const shape=new THREE.PlaneGeometry(TILE,TILE,CELLS,CELLS);
  shape.rotateX(-Math.PI/2);
  const at=shape.attributes.position!, normal=shape.attributes.normal!, side=TILE/CELLS, way=new THREE.Vector3();
  const lies=(x: number,z: number)=>painter.height(x,z)-(painter.under?.(x,z) ?? 0);
  for (let n=0;n<at.count;n++) {
    const x=at.getX(n)+x0+TILE/2, z=at.getZ(n)+z0+TILE/2;
    at.setY(n,lies(x,z));
    // From the world and not from this square, so that no seam shows.
    way.set(lies(x-side,z)-lies(x+side,z),2*side,lies(x,z-side)-lies(x,z+side)).normalize();
    normal.setXYZ(n,way.x,way.y,way.z);
  }
  shape.computeBoundingSphere();
  const near=trails.filter(([a,b,c,d])=>Math.min(a,c)<x0+TILE+3 && Math.max(a,c)>x0-3 && Math.min(b,d)<z0+TILE+3 && Math.max(b,d)>z0-3);
  const dots=new Uint8Array(DOTS*DOTS*4), color=new THREE.Color(), worn=new THREE.Color(painter.trail);
  for (let v=0;v<DOTS;v++) for (let u=0;u<DOTS;u++) {
    // The edge dots of two squares lie on the same line.
    const x=x0+TILE*u/(DOTS-1), z=z0+TILE*(1-v/(DOTS-1)), n=4*(v*DOTS+u);
    painter.soil?.(x,z,color);
    let away=Infinity;
    for (const trail of near) away=Math.min(away,toLine(x,z,trail));
    if (away<2.5) color.lerp(worn,.85*(1-THREE.MathUtils.smoothstep(away+.45*noise(x*.7,z*.7),.6,2)));
    const {r,g,b}=color.clone().convertLinearToSRGB();
    dots[n]=255*Math.min(1,r); dots[n+1]=255*Math.min(1,g); dots[n+2]=255*Math.min(1,b); dots[n+3]=255;
  }
  const map=new THREE.DataTexture(dots,DOTS,DOTS);
  map.colorSpace=THREE.SRGBColorSpace;
  map.magFilter=THREE.LinearFilter;
  map.minFilter=THREE.LinearMipmapLinearFilter;
  map.generateMipmaps=true;
  map.anisotropy=4;
  // The dots stand on the edges of the square, so the picture is a little wider than it.
  map.repeat.setScalar((DOTS-1)/DOTS);
  map.offset.setScalar(.5/DOTS);
  map.needsUpdate=true;
  const look=new THREE.MeshStandardMaterial({map,bumpMap:bumps,bumpScale:1.4,roughness:.95});
  look.onBeforeCompile=gritty;
  const mesh=new THREE.Mesh(shape,look);
  mesh.position.set(x0+TILE/2,0,z0+TILE/2);
  mesh.receiveShadow=true;
  return mesh;
}

/** What a hiker dropped, with a light to find it by. */
function fallenPack() {
  const object=new THREE.Group();
  put(object,lump(.36,31,.2),matte(0xb5593c),0,.24,0).scale.set(1,.8,.75);
  const light=put(object,new THREE.CylinderGeometry(.05,.16,5,10,1,true),new THREE.MeshBasicMaterial({color:0xffd58c,transparent:true,opacity:.4,depthWrite:false,blending:THREE.AdditiveBlending}),0,2.7,0);
  light.castShadow=light.receiveShadow=false;
  return object;
}
