// Copyright 2026 James Trefry
// SPDX-License-Identifier: MIT

// Everything that hangs, falls, or climbs in the air of Plume. All of it goes
// with the wind, so it shows which way the forest is breathing.
import * as THREE from "three";
import { rise, speck } from "../painter.ts";
import type { Now, Stage } from "../painter.ts";
import { leaves, plain } from "../cover.ts";
import { foliage, lump, matte, painted, put, rock, swarm, weld } from "../props.ts";
import { playing } from "../scene.ts";
import { ranges } from "../vista.ts";
import { FALL, HOLLOW, ROOF, UPDRAFT, VINES, X, floor, height, ridge } from "./ground.ts";
import { drifterBody } from "./life.ts";
import { daylight, outside, sunHigh } from "./light.ts";
import { onPurpose } from "./purpose.ts";
import { roads } from "./sky.ts";
import { well } from "./well.ts";

type Part=(now: Now) => void;

/** Everything in the air. Each part moves itself. */
export function air(stage: Stage): Part {
  const parts=[fog,motes,slowFall,updraft,halfway,risingDrifters,treetops,well,heavens,song,roads,onPurpose].map(part=>part(stage));
  return now=>{ for (const part of parts) part(now); };
}

/** Up is 1 and down is -1. Two moments make everything climb. */
function wind({there}: Now) {
  const lifted=there.scenes.some(one=>one.id==="up" || one.id==="wrong-breath");
  return lifted ? 1.6 : there.dials[1] ?? 0;
}
const seconds=({still,dt}: Now)=>still ? 0 : dt;
const wrap=(x: number,size: number)=>((x%size)+size)%size;

/** Thin sheets, one over the other, so that the edge is soft. */
function fog({group,phone,height}: Stage): Part {
  const side=168, cells=42, shape=new THREE.PlaneGeometry(side,side,cells,cells), sheets=new THREE.Group();
  shape.rotateX(-Math.PI/2);
  const land=new THREE.BufferAttribute(new Float32Array(shape.attributes.position!.count),1);
  shape.setAttribute("land",land);
  const uniforms={tint:{value:new THREE.Color()},drift:{value:0},plain};
  const material=new THREE.ShaderMaterial({
    transparent:true,depthWrite:false,side:THREE.DoubleSide,uniforms,
    vertexShader:`attribute float land;uniform float drift;varying vec3 at;varying float swell,deep;
      void main(){
        vec4 w=modelMatrix*vec4(position,1.);
        // Billows. They only ever stand higher than the true edge, so nobody trusts them too far.
        swell=sin(w.x*.21+drift*9.+1.7*sin(w.z*.13-drift*5.))*sin(w.z*.19-drift*7.+1.3*sin(w.x*.11));
        w.y+=.3+.3*swell;
        at=w.xyz;
        deep=w.y-land;
        gl_Position=projectionMatrix*viewMatrix*w;
      }`,
    fragmentShader:`uniform vec3 tint;uniform float drift;uniform vec4 plain[8];varying vec3 at;varying float swell,deep;
      float hash(vec2 p){return fract(sin(dot(p,vec2(12.99,78.23)))*4375.5);}
      float soft(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(hash(i),hash(i+vec2(1,0)),f.x),mix(hash(i+vec2(0,1)),hash(i+1.),f.x),f.y);}
      void main(){
        float east=at.x-${X}.;
        vec2 p=vec2(east,at.z)*.11+at.y*.7;
        // It rolls: one slow wave moves the next, and the tops of them catch the light.
        vec2 roll=vec2(soft(p*.7+drift),soft(p*.7+9.-drift*.8));
        float curl=.5*soft(p+1.7*roll)+.3*soft(p*2.6+2.*roll-drift*1.6)+.2*soft(p*6.1+drift*2.), away=distance(at,cameraPosition);
        float lit=curl-.5*soft(p+1.7*roll+vec2(.35,.22))-.25;
        float thick=(.2+.85*smoothstep(.25,.75,curl))*(1.-smoothstep(${ROOF-X-9}.,${ROOF-X+3}.,east))*smoothstep(.2,2.4,away)*(1.-smoothstep(34.,80.,away))*smoothstep(0.,.6,deep);
        // Along every line of sight that ends at a snake it is thin. It may hide the ground, but not what bites.
        vec3 way=normalize(at-cameraPosition);
        for (int i=0;i<8;i++) if (plain[i].w>0.) {
          vec3 to=plain[i].xyz-cameraPosition;
          float ahead=dot(to,way);
          if (ahead>away-.5) thick*=mix(.1,1.,smoothstep(.3,.85,length(to-way*ahead)/plain[i].w));
        }
        gl_FragColor=vec4(tint*(.5+.6*curl+1.1*lit+.12*swell),thick);
        #include <tonemapping_fragment>
        #include <colorspace_fragment>
      }`,
  });
  for (let i=0;i<(phone ? 2 : 3);i++) {
    const sheet=new THREE.Mesh(shape,material);
    sheet.position.y=-.3*i;
    sheet.renderOrder=4-i;
    sheet.frustumCulled=false;
    sheets.add(sheet);
  }
  group.add(sheets);
  const night=new THREE.Color(0x3d5a50), day=new THREE.Color(0xc8c67e), spots=shape.attributes.position!, cell=side/cells;
  let laid="";
  return now=>{
    // It moves on by whole cells, so the sheet never seems to slide.
    const x=Math.round(now.focus.x/cell)*cell, z=Math.round(now.focus.z/cell)*cell;
    if (laid!==x+","+z) {
      laid=x+","+z;
      for (let i=0;i<spots.count;i++) {
        const px=x+spots.getX(i), pz=z+spots.getZ(i);
        spots.setY(i,floor(px,pz));
        land.setX(i,height(px,pz));
      }
      spots.needsUpdate=land.needsUpdate=true;
    }
    sheets.position.set(x,ridge(now.there.dials[0] ?? 22),z);
    sheets.visible=x<ROOF+90;
    uniforms.tint.value.copy(night).lerp(day,daylight(now));
    uniforms.drift.value=now.time*.035;
  };
}

/** Everything that dies above comes down as snow, for ever, unless the wind says otherwise. */
function motes({group}: Stage): Part {
  const count=620, wide=46, high=20, spots=new Float32Array(count*3), shape=new THREE.BufferGeometry();
  shape.setAttribute("position",new THREE.BufferAttribute(spots,3));
  const material=new THREE.PointsMaterial({size:.13,map:softDot(),color:0xf2ead2,transparent:true,depthWrite:false});
  const cloud=new THREE.Points(shape,material);
  cloud.frustumCulled=false;
  group.add(cloud);
  let climbed=0;
  return now=>{
    climbed+=seconds(now)*(-.3+.95*wind(now));
    const {x,y,z}=now.focus, low=y-5;
    for (let i=0;i<count;i++) {
      const sway=.5*Math.sin(now.time*.4+i);
      spots[3*i]=x-wide/2+wrap(speck(i,1)*wide+sway-x,wide);
      spots[3*i+1]=low+wrap(speck(i,2)*high+climbed*(.6+.8*speck(i,4))-low,high);
      spots[3*i+2]=z-wide/2+wrap(speck(i,3)*wide-z,wide);
    }
    shape.attributes.position!.needsUpdate=true;
    material.opacity=(.35+.5*daylight(now))*(1-.7*outside(now));
  };
}

/** A round dot with a soft edge. */
function softDot() {
  const side=16, dots=new Uint8Array(side*side*4);
  for (let i=0;i<side*side;i++) {
    const away=Math.hypot(i%side-7.5,Math.floor(i/side)-7.5)/7.5;
    dots.set([255,255,255,255*(1-rise(.3,1,away))],4*i);
  }
  const dot=new THREE.DataTexture(dots,side,side);
  dot.needsUpdate=true;
  return dot;
}

/** Water that breaks into drops as big as blueberries, and takes its time. */
function slowFall({group}: Stage): Part {
  const base=height(FALL.x,FALL.z), high=26, water=matte(0xbfe6f4,{transparent:true,opacity:.75,roughness:.05,emissive:0x4f9fc0,emissiveIntensity:.35});
  const pool=put(group,new THREE.CircleGeometry(4.6,30),matte(0x3f7f94,{transparent:true,opacity:.8,roughness:.08,emissive:0x1c4a5a,emissiveIntensity:.4}),FALL.x,base+.16,FALL.z);
  pool.rotation.x=-Math.PI/2;
  const rim=new THREE.Group();
  for (let i=0;i<17;i++) {
    const x=4.8*Math.sin(i*.37), z=4.8*Math.cos(i*.37), wide=.45+.5*speck(i,2);
    put(rim,rock(wide,i+120,{color:0x5f5a4c,top:0x7a9a3c,detail:2}),painted(),x,.05,z);
    put(rim,foliage(.3+.3*speck(i,3),i+140,0x2f5220,0xa4cc54,{flat:.6,cards:12}),painted({side:THREE.DoubleSide}),x*1.09,.25+wide*.4,z*1.09);
    if (i%3===0) put(rim,leaves({count:9,long:.7,wide:.2,rise:.55,root:0x2c5a24,tip:0x9cc850,seed:i}),painted({side:THREE.DoubleSide}),x*1.2,.1,z*1.2);
  }
  rim.position.set(FALL.x,base,FALL.z);
  group.add(weld(rim));
  // The branch it comes from, far overhead, and the first of the water, still in one piece.
  const branch=put(group,new THREE.CylinderGeometry(.5,1.5,34,9),matte(0x57412e),FALL.x-5,base+high+.8,FALL.z+15);
  branch.rotation.set(1.42,0,.3);
  put(group,new THREE.CylinderGeometry(.5,.16,9,10,1,true),water,FALL.x,base+high-4.5,FALL.z);
  // A veil of the smallest drops, too fine to count.
  put(group,new THREE.CylinderGeometry(.35,2.3,high,20,1,true),matte(0xcdeaf2,{transparent:true,opacity:.16,side:THREE.DoubleSide,depthWrite:false,emissive:0x6fa8bc,emissiveIntensity:.5}),FALL.x,base+high/2,FALL.z).castShadow=false;
  const count=300, drops=swarm(group,new THREE.SphereGeometry(.15,9,7),water,count);
  let fallen=0;
  return now=>{
    drops.mesh.visible=Math.abs(now.focus.x-FALL.x)<120;
    if (!drops.mesh.visible) return;
    fallen+=seconds(now)*2.2*(1-1.02*Math.min(1,Math.max(0,wind(now))));
    for (let i=0;i<count;i++) {
      const down=wrap(speck(i,1)*high+fallen,high), out=(.2+1.9*down/high)*Math.sqrt(speck(i,2)), way=6.28*speck(i,3);
      drops.place(i,FALL.x+out*Math.sin(way),base+high-down+.12*Math.sin(now.time*1.3+i),FALL.z+out*Math.cos(way),.5+speck(i,4));
    }
  };
}

/** Warm wind beside the tallest tree. It can be seen by what it carries. */
function updraft({group}: Stage): Part {
  const base=height(UPDRAFT.x,UPDRAFT.z), high=44;
  const leaves=swarm(group,new THREE.CircleGeometry(.2,5),matte(0xc9a24a,{side:THREE.DoubleSide,emissive:0x6b4a10,emissiveIntensity:.4}),150);
  let climbed=0;
  return now=>{
    const blows=Math.max(0,wind(now));
    leaves.mesh.visible=Math.abs(now.focus.x-UPDRAFT.x)<130;
    if (!leaves.mesh.visible) return;
    climbed+=seconds(now)*3.4*blows;
    for (let i=0;i<150;i++) {
      // With no wind they lie about on the ground.
      const rises=wrap(speck(i,1)*high+climbed,high)*rise(0,.25,blows), out=.8+1.9*speck(i,2), way=6.28*speck(i,3)+rises*.35;
      leaves.place(i,UPDRAFT.x+out*Math.sin(way),base+.1+rises,UPDRAFT.z+out*Math.cos(way),.6+.8*speck(i,4),way*3);
    }
  };
}

/** What hangs halfway up the Hollow Trunk, for whoever is there between two breaths. */
function halfway({group}: Stage): Part {
  const base=height(HOLLOW.x,HOLLOW.z), lost=new THREE.Group(), felt=[0xc98a4a,0x9a5a3a,0xd8c08a,0x5f7f8a,0xb0563f].map(color=>matte(color)), leather=matte(0x8a5a34), scale=matte(0xb5c983);
  for (let i=0;i<5;i++) {
    const hat=new THREE.Group();
    put(hat,new THREE.CylinderGeometry(.34,.34,.03,18),felt[i]!);
    put(hat,new THREE.CylinderGeometry(.16,.2,.2,14),felt[i]!,0,.11,0);
    hat.position.set(2.6*Math.sin(i*2.4),4.4+.9*i,2.6*Math.cos(i*2.4));
    hat.rotation.set(.4*i,i,.3);
    lost.add(hat);
  }
  put(lost,new THREE.BoxGeometry(.18,.42,.2),leather,1.4,5.2,-.6);
  put(lost,new THREE.BoxGeometry(.18,.14,.44),leather,1.4,5,-.48);
  // Small, and patient, and with its rattle up.
  const wave=Array.from({length:9},(_,i)=>new THREE.Vector3(-1.6+.17*i,4+.12*Math.sin(i*1.5),-.8+.1*Math.cos(i*1.5)));
  put(lost,new THREE.TubeGeometry(new THREE.CatmullRomCurve3(wave),30,.06,8),scale);
  put(lost,new THREE.SphereGeometry(.09,10,8),scale,-.18,4,-.78).scale.set(1.4,.7,1);
  for (let i=0;i<5;i++) put(lost,new THREE.SphereGeometry(.055-.005*i,8,6),matte(0xd8b988),-1.64-.05*i,4.04+.05*i,-.75).scale.x=.6;
  // The door that everybody else goes past too fast to see.
  put(lost,new THREE.BoxGeometry(1.1,2,.12),matte(0xdfe6e8),0,6.4,6.6);
  put(lost,new THREE.SphereGeometry(.06,8,6),matte(0x8a959a,{metalness:.6,roughness:.3}),.4,6.3,6.5);
  lost.position.set(HOLLOW.x,base-1.6,HOLLOW.z);
  group.add(lost);
  return ({there,time})=>{
    lost.visible=there.scenes.some(one=>one.id==="halfway");
    lost.position.y=base-1.6+.12*Math.sin(time*.8);
  };
}

/** At dawn, and at the end of the story, every Drifter on Plume goes up into the light. */
function risingDrifters({group,height}: Stage): Part {
  const count=70, swarms=(weld(drifterBody(false)).children as THREE.Mesh<THREE.BufferGeometry, THREE.Material>[]).map(({geometry,material})=>swarm(group,geometry,material,count));
  const base=height(UPDRAFT.x,UPDRAFT.z);
  return now=>{
    const {there,focus}=now, play=playing(now,"up"), year=1380;
    const age=play ? play.since("drifters") : there.phase<.06 ? there.phase*year : -1;
    for (const {mesh} of swarms) mesh.visible=age>=0 && focus.x>ROOF;
    if (age<0 || focus.x<=ROOF) return;
    if (play) {
      // They come up out of the leaves, all round whoever is up there, and stay as long as the others do.
      const goes=1-play.ending(16);
      for (let i=0;i<count;i++) {
        const near=i<22, way=2.4*i+age*.012*(i%2 ? 1 : -1), out=(near ? 15+30*speck(i,2) : 48+110*speck(i,2))+70*goes*goes, late=(near ? 7 : 12)*speck(i,3), up=rise(0,24,age-late);
        for (const {place} of swarms) place(i,UPDRAFT.x+out*Math.sin(way),base-7+up*(37+24*speck(i,4))+.8*Math.sin(age*.3+i),UPDRAFT.z+out*Math.cos(way),(.55+.45*speck(i,5))*rise(0,3,age-late)*play.ending(2),way+1.4*(i%2 ? 1 : -1));
      }
      return;
    }
    for (let i=0;i<count;i++) {
      const way=6.28*speck(i,1), out=26+120*speck(i,2), y=2+(age-14*speck(i,3))*(.5+.6*speck(i,4));
      for (const {place} of swarms) place(i,X+400+out*Math.sin(way),y,out*Math.cos(way),y<4 ? 0 : .55+.4*speck(i,5),way);
    }
  };
}

/** The sea of leaves goes on past where anybody can walk. From the top you can see how it was planted. */
function treetops({group,sky,air}: Stage): Part {
  const step=19, places: [number, number][]=[];
  for (let x=ROOF+50;x<X+780;x+=step) for (let z=-360;z<=360;z+=step) if (Math.abs(z)>202 || x>X+602) places.push([x,z]);
  // Round for whoever walks along the edge, and plainer behind that.
  const edge=([x,z]: [number, number])=>Math.abs(z)<245 && x<X+650, leaf=matte(0x4f8a3a), rows=[places.filter(edge),places.filter(one=>!edge(one))].map((all,which)=>{
    const tops=swarm(group,lump(8.1,140,.2,1-which),leaf,all.length);
    all.forEach(([x,z],i)=>tops.place(i,x,floor(Math.min(x,X+600),z)-4+1.6*speck(i,1),z,.86+.3*speck(i,2)));
    return tops.mesh;
  });
  const beyond=new THREE.Group();
  sky.add(beyond);
  ranges(beyond,air,[{seed:41,high:13,kind:"hills",shade:.82},{seed:77,high:8,kind:"hills",shade:.62},{seed:15,high:4,kind:"hills",shade:.42}]);
  return ({focus})=>{ for (const one of [...rows,beyond]) one.visible=focus.x>ROOF; };
}

/** The sun and the stars, for whoever has come far enough up to see them. */
function heavens({sky}: Stage): Part {
  const flat={transparent:true,fog:false,depthWrite:false,depthTest:false} as const;
  const sun=new THREE.Mesh(new THREE.CircleGeometry(5,36),new THREE.MeshBasicMaterial({color:0xfff3cc,...flat}));
  sun.renderOrder=-18;
  const count=700, spots=new Float32Array(count*3);
  for (let i=0;i<count;i++) {
    const y=.04+.96*speck(i,7), way=6.28*speck(i,8), wide=Math.sqrt(1-y*y);
    spots.set([142*wide*Math.sin(way),142*y,142*wide*Math.cos(way)],3*i);
  }
  const field=new THREE.BufferGeometry();
  field.setAttribute("position",new THREE.BufferAttribute(spots,3));
  const stars=new THREE.Points(field,new THREE.PointsMaterial({color:0xe6eeff,size:1.6,sizeAttenuation:false,...flat}));
  stars.renderOrder=-19;
  stars.frustumCulled=false;
  sky.add(stars,sun);
  return now=>{
    const high=sunHigh(now), open=outside(now), along=2*Math.PI*now.there.phase;
    sun.position.set(128*Math.cos(along),4+96*high,-42);
    sun.lookAt(sky.position);
    sun.material.opacity=open*rise(-.12,0,high);
    stars.material.opacity=open*(1-daylight(now));
  };
}

/** The whistle vines sing the wind: up the scale as the forest breathes out, and down as it breathes in. */
function song({sound}: Stage): Part {
  const notes=[293.7,349.2,392,440,523.3];
  let wait=0, step=0;
  return now=>{
    const away=Math.hypot(now.focus.x-VINES.x,now.focus.z-VINES.z), blows=now.there.dials[1] ?? 0;
    wait-=now.dt;
    if (away>34 || wait>0 || Math.abs(blows)<.12) return;
    step=(step+1)%notes.length;
    // A rest after each tune.
    wait=step===4 ? 3.2 : .55;
    sound.tone(notes[blows>0 ? step : 4-step]!,.7,.03*(1-away/34),"sine");
  };
}
