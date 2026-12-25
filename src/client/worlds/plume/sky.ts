// Copyright 2026 James Trefry
// SPDX-License-Identifier: MIT

// The roads of Plume, which are made of air: columns that climb by day and
// sink by night, all that shows where they are, and what there is to jump
// from. `server/src/game/worlds/plume/sky.rt` says where everything is.
import * as THREE from "three";
import { greatLeaf, plainLeaf } from "../leaf.ts";
import { rise, speck } from "../painter.ts";
import type { Model, Now, Stage } from "../painter.ts";
import { foliage, limb, matte, painted, put, rock, weld } from "../props.ts";
import { column, flora } from "./flora.ts";
import { daylight } from "./light.ts";

type Spot=[x: number, y: number, z: number];
type Realm=Stage["realm"];

const cord=matte(0x8f9a4a), knot=matte(0xd8c890), pale=matte(0xf3e6c4), dark=matte(0x3a2c20), gold=matte(0xe0a040,{emissive:0x8a5210,emissiveIntensity:.5}), bark=painted({roughness:.95});
const lamp=matte(0xf0b565,{emissive:0xff9a34,emissiveIntensity:.9});

// ---- What there is to jump from ----

/** A vine with knots in it, from up there to the ground. Whoever climbs hangs `ROPE` in front of it. */
export function vine(parent: THREE.Object3D,x: number,z: number,top: number) {
  const line: Spot[]=[];
  for (let i=0;i<=8;i++) line.push([x+.05*Math.sin(i*2.3)*Math.min(1,8-i),top*(1-i/8),z+.05*Math.cos(i*1.9)*Math.min(1,8-i)]);
  put(parent,limb(line,.045,.05,6,36),cord);
  for (let y=.7;y<top-.4;y+=.62) {
    const one=put(parent,new THREE.SphereGeometry(.085,8,6),knot,x,y,z);
    one.scale.y=.75;
    one.castShadow=false;
  }
  // Where it ends it has been handled a good deal.
  for (let i=0;i<5;i++) put(parent,limb([[x,.35,z],[x+.16*Math.sin(i*1.26),.12,z+.16*Math.cos(i*1.26)],[x+.3*Math.sin(i*1.26),.05,z+.3*Math.cos(i*1.26)]],.018,.008,4,4),cord).castShadow=false;
}

/** A board that says what this is for, without a word: somebody small under a leaf, and the way down. */
export function board(parent: THREE.Object3D,x: number,z: number,turn: number) {
  const one=new THREE.Group();
  put(one,new THREE.CylinderGeometry(.045,.06,1.5,7),dark,0,.7,0);
  put(one,new THREE.BoxGeometry(1.15,.85,.07),pale,0,1.55,.04);
  put(one,new THREE.SphereGeometry(.2,14,8),gold,-.24,1.79,.09).scale.set(1.15,.34,.2);
  put(one,new THREE.BoxGeometry(.035,.17,.02),dark,-.24,1.63,.09);
  put(one,new THREE.SphereGeometry(.035,8,6),dark,-.24,1.72,.09);
  for (const side of [-1,1]) {
    put(one,new THREE.BoxGeometry(.02,.12,.02),dark,-.24+side*.05,1.74,.09).rotation.z=side*-.5;
    put(one,new THREE.BoxGeometry(.02,.12,.02),dark,-.24+side*.03,1.5,.09).rotation.z=side*.2;
  }
  for (let i=0;i<6;i++) put(one,new THREE.BoxGeometry(.08,.026,.02),dark,-.08+.095*i,1.6-.012*i*i,.09).rotation.z=-.05-.09*i;
  put(one,new THREE.ConeGeometry(.055,.11,4),dark,.47,1.21,.09).rotation.z=-2.5;
  put(one,new THREE.SphereGeometry(.1,10,6,0,6.29,0,1.6),lamp,.0,2.02,.04);
  one.position.set(x,0,z);
  one.rotation.y=turn;
  parent.add(one);
}

/** The end of a branch, where so many have stood that it shines, and rings of pale paint on the way there. */
function perchEnd(parent: THREE.Object3D,up: number,from: number,out: number,thick: number) {
  for (let i=0;i<3;i++) put(parent,new THREE.CylinderGeometry(thick*(1.06-.05*i),thick*(1.06-.05*i),.22,14,1,true),pale,0,up-thick,from+(out-from)*(.45+.2*i)).rotation.x=Math.PI/2;
  put(parent,new THREE.CylinderGeometry(.62,.5,.12,18),matte(0xd9b47c,{roughness:.35}),0,up-.05,out);
  // A strip of leaf on a stick, to see the wind by. It points the way off.
  put(parent,limb([[.44,up-.1,out-.5],[.49,up+.9,out-.5],[.46,up+1.75,out-.5]],.026,.018,5,5),pale);
  const strip=new THREE.PlaneGeometry(1.1,.2,10,1), at=strip.attributes.position!;
  for (let i=0;i<at.count;i++) { const far=at.getX(i)/1.1+.5; at.setXYZ(i,.46+.1*Math.sin(far*6),up+1.62-.22*far*far+at.getY(i)*(1-.75*far),out-.5+1.05*far); }
  strip.computeVertexNormals();
  put(parent,strip,matte(0xe8892e,{side:THREE.DoubleSide,emissive:0x7a3408,emissiveIntensity:.5}));
}

/** A tree with one long branch, `up` meters above the ground, that ends `out` meters from its middle. */
const lookout=(high: number,wide: number,up: number,out: number,foot: number,seed: number): Model=>()=>{
  const one=new THREE.Group(), thick=.44;
  put(one,column(high,wide,wide*.62,seed,18),bark);
  for (let i=0;i<6;i++) {
    const turn=i*1.05+.4, far=wide*(1.9+.8*speck(i,seed));
    if (Math.cos(turn)>.75) continue;
    put(one,limb([[wide*.4*Math.sin(turn),wide*1.8,wide*.4*Math.cos(turn)],[wide*Math.sin(turn),.6,wide*Math.cos(turn)],[far*Math.sin(turn),.1,far*Math.cos(turn)],[far*1.5*Math.sin(turn),-.4,far*1.5*Math.cos(turn)]],wide*.26,.07,5,6),matte(0x5f4730));
  }
  // It leaves the trunk on one side, so that there is room to come up.
  put(one,limb([[-.2,up-2.6,0],[-1.25,up-1,1.4],[-1.1,up-.62,foot+.6],[-.25,up-thick-.03,foot+1.7],[0,up-thick,foot+2.7]],.7,thick,9,18),matte(0x6b4e34));
  put(one,limb([[0,up-thick,foot+2.2],[0,up-thick,(foot+out)/2+1.2],[0,up-thick,out+.4],[.1,up-thick+.25,out+2.4],[-.2,up+.6,out+4.2]],thick,.07,9,20),matte(0x6b4e34));
  put(one,limb([[.1,up+1.4,0],[.05,up+2,foot*.5],[0,up+1.75,foot-.4]],.24,.09,6,8),matte(0x6b4e34));
  vine(one,0,foot-.4,up+1.8);
  perchEnd(one,up,foot+2,out,thick);
  board(one,1.9,foot+.5,.35);
  // Leaves above and at the end, but none in the way.
  const leafy=painted({side:THREE.DoubleSide,emissive:0x1d3a0c,emissiveIntensity:.3});
  for (let i=0;i<7;i++) {
    const turn=i*2.4, far=2.4+1.2*speck(i,seed);
    put(one,foliage(2.1+.7*speck(i,seed+1),i+seed*7,0x2c5420,0x9cc048,{flat:.6,cards:20,long:.45}),leafy,far*Math.sin(turn),high-.4+.7*(i%3),-1.2+far*Math.cos(turn));
  }
  for (let i=0;i<4;i++) put(one,foliage(.8,i+40+seed,0x2c5420,0xb0cc50,{flat:.6,cards:12}),leafy,-.4+.5*(i%2),up+.5+.2*i,out+2.8+.6*i).castShadow=false;
  for (let i=0;i<5;i++) put(one,new THREE.CylinderGeometry(.4,.14,.13,10),lamp,wide*.95*Math.sin(2.2+.3*i),1.4+1.1*i,wide*.95*Math.cos(2.2+.3*i)).castShadow=false;
  return one;
};

/** A great root that stood up, and broke. */
const cliff: Model=()=>{
  const one=new THREE.Group(), wood=matte(0x7a5a3c), up=12;
  put(one,limb([[-.7,-1.4,-.9],[-.6,3.4,-.5],[-1.05,8,-.1],[-1.15,10.5,1.6],[-.55,11.25,3.7],[0,11.4,5.6],[0,11.42,8.3]],1.75,.58,13,30),wood);
  for (let i=0;i<9;i++) put(one,new THREE.ConeGeometry(.09+.05*speck(i,2),.6+.9*speck(i,3),5),matte(i%2 ? 0xb58a5a : 0x9a7146),.4*Math.sin(i*.7),up-.6+.38*Math.cos(i*.7),8.5).rotation.x=Math.PI/2;
  for (const [x,z,far] of [[-1.6,1.2,1],[1.3,-1,.8],[-.6,-2,1.2],[1.5,1,.7]] as const) put(one,limb([[x*.4,2.4,z*.4],[x,.7,z],[x*1.8*far,.05,z*1.8*far],[x*2.6*far,-.5,z*2.6*far]],.5,.1,7,8),wood);
  put(one,limb([[-1,10.9,.8],[-.3,13.2,1.6],[0,13.6,2.4]],.3,.1,6,8),wood);
  vine(one,0,2.4,13.6);
  perchEnd(one,up,4.4,8,.6);
  board(one,2,3.1,.3);
  const moss=painted({side:THREE.DoubleSide});
  for (let i=0;i<14;i++) put(one,foliage(.32+.3*speck(i,5),i+90,0x3c5420,0x9cb848,{flat:.5,cards:10,long:.2}),moss,-1.1+1.3*(speck(i,6)-.5),i<5 ? 11.6 : 1+7*speck(i,7),(i<5 ? 1.2+.6*i : -1.2)+.4*speck(i,8)).castShadow=false;
  for (let i=0;i<4;i++) put(one,rock(.5+.4*speck(i,9),i+200,{color:0x6a5a44,top:0x7a8a3c,detail:2}),painted(),2.6*Math.sin(i*1.9+2.4),.1,2.6*Math.cos(i*1.9+2.4));
  return one;
};

/** A dead tree with one bare arm, where a snake lies that is in no hurry. */
const snag: Model=()=>{
  const one=new THREE.Group(), gray=matte(0x9a8f7c);
  put(one,column(15.6,.86,.42,11,14),matte(0x857a68));
  put(one,limb([[0,13.4,0],[-.1,14.3,1.2],[0,14.75,2.7],[0,14.84,4.6],[.15,15.2,5.6]],.34,.12,8,12),gray);
  // It widens at the end, and is worn there.
  put(one,new THREE.CylinderGeometry(.95,.6,.16,18),matte(0xc9b28a,{roughness:.4}),0,14.92,4.4);
  for (const [turn,up,long] of [[2.4,12.2,2.2],[4.1,9.6,1.7],[3.2,14.6,1.5]] as const) put(one,limb([[0,up,0],[long*.6*Math.sin(turn),up+.7,long*.6*Math.cos(turn)],[long*Math.sin(turn),up+1.7,long*Math.cos(turn)]],.16,.04,5,6),gray).castShadow=false;
  for (let i=0;i<4;i++) put(one,new THREE.ConeGeometry(.1,.7+.5*speck(i,3),5),matte(0xb0a488),.2*Math.sin(i*1.6),16.3,.2*Math.cos(i*1.6));
  // The groove goes round and round, and up.
  const groove=Array.from({length:44},(_,i)=>new THREE.Vector3((.9-.0075*i)*Math.sin(i*.5),.3+.34*i,(.9-.0075*i)*Math.cos(i*.5)));
  put(one,new THREE.TubeGeometry(new THREE.CatmullRomCurve3(groove),90,.06,4),matte(0xe0c890,{roughness:.4})).castShadow=false;
  return one;
};

export const roosts: Record<string, Model>={longbranch:lookout(27,1.5,24,10,2.6,5),lastbranch:lookout(20,1.3,18,8,2.6,8),cliff,snag};

/** The shelf on the front of the tree with the queue, and the way up to it. `way` is where it points. */
export function shelf(tree: THREE.Object3D,[wx,wz]: readonly [number,number],foot: number,out: number,up: number) {
  const one=new THREE.Group(), glow=matte(0xffcf86,{emissive:0xffa840,emissiveIntensity:.9}), middle=out-1.1;
  put(one,new THREE.CylinderGeometry(2.5,1.5,.42,26),matte(0xe8b06a,{roughness:.5}),0,up-.22,middle);
  put(one,new THREE.CylinderGeometry(2.52,2.5,.1,26,1,true),pale,0,up-.06,middle);
  put(one,new THREE.CylinderGeometry(1.5,.5,.3,20),glow,0,up-.56,middle);
  for (const side of [-1,1]) put(one,limb([[side*2,up-4,1.6],[side*2.3,up-1.8,4.2],[side*1.2,up-.6,middle-.8]],.5,.3,8,10),matte(0x6d5238));
  put(one,limb([[0,up+2.4,2],[0,up+2.6,foot*.7],[0,up+2.1,foot-.4]],.24,.1,6,8),matte(0x6d5238));
  vine(one,0,foot-.4,up+2.1);
  perchEnd(one,up,middle-1.2,out,.12);
  one.rotation.y=Math.atan2(wx,wz);
  tree.add(one);
}

// ---- The air ----

/** Everything that shows where the air climbs. */
export function roads(stage: Stage) {
  const {realm}=stage, loft=realm.loft;
  if (!loft) return ()=>{};
  const parts=[shafts(stage,loft.columns),spores(stage,loft.columns),streamers(stage,loft.columns),fallen(stage,loft.leaves),whistles(stage,loft.columns)];
  return (now: Now)=>{ for (const part of parts) part(now); };
}
type Columns=NonNullable<Realm["loft"]>["columns"];
const climbs=({there}: Now)=>there.dials[2] ?? 0;
const breath=({there}: Now)=>1+.17*(there.dials[1] ?? 0);
const seconds=({still,dt}: Now)=>still ? 0 : dt;
const WARM=new THREE.Color(0xffedb8), COOL=new THREE.Color(0x9cc4e8);

/** Where the wind goes up a hollow tree. It is as narrow as the tree. */
const chimney=({loft}: Realm)=>(loft?.launches ?? []).filter(one=>one.wind).map(({foot,up}): Columns[number]=>[foot.x,foot.z,3.6,up+6]);

/** Threads of haze, round and round, and up. They can be seen from the next column, through all the leaves between. */
function shafts({group,height,realm}: Stage,columns: Columns) {
  const uniforms={flow:{value:0},wide:{value:1},day:{value:1},tint:{value:new THREE.Color()}};
  const look=new THREE.ShaderMaterial({
    uniforms,transparent:true,depthWrite:false,side:THREE.DoubleSide,
    vertexShader:`uniform float wide;varying vec2 at;varying float away,edge;
      void main(){
        vec4 w=modelMatrix*vec4(position.x*wide,position.y,position.z*wide,1.);
        at=uv;away=distance(w.xyz,cameraPosition);
        vec3 out_=normalize(mat3(modelMatrix)*vec3(position.x,0.,position.z)),to=normalize(cameraPosition-w.xyz);
        // It has no walls, so it is gone where it is seen from the side.
        edge=abs(dot(out_,to));
        gl_Position=projectionMatrix*viewMatrix*w;
      }`,
    fragmentShader:`uniform vec3 tint;uniform float flow,day;varying vec2 at;varying float away,edge;
      float hash(vec2 p){return fract(sin(dot(p,vec2(12.99,78.23)))*4375.5);}
      float soft(vec2 p,float round){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);float a=mod(i.x,round),b=mod(i.x+1.,round);
        return mix(mix(hash(vec2(a,i.y)),hash(vec2(b,i.y)),f.x),mix(hash(vec2(a,i.y+1.)),hash(vec2(b,i.y+1.)),f.x),f.y);}
      void main(){
        // Eight and sixteen threads, wound round it, that slide along themselves.
        float turn=at.x*8.+at.y*5.-flow*.09;
        float thread=smoothstep(.45,.9,soft(vec2(turn,at.y*7.-flow*.32),8.))+.6*smoothstep(.5,.95,soft(vec2(turn*2.,at.y*15.-flow*.6),16.));
        float body=smoothstep(0.,.06,at.y)*(1.-smoothstep(.72,1.,at.y));
        float strength=(.1+.9*thread)*body*edge*edge*(1.7-.7*edge)*smoothstep(1.5,9.,away)*(1.-smoothstep(170.,260.,away));
        gl_FragColor=vec4(tint,min(.7,strength*day));
        #include <tonemapping_fragment>
        #include <colorspace_fragment>
      }`,
  });
  const all=[...columns,...chimney(realm)].map(([x,z,wide,top])=>{
    const one=new THREE.Group();
    for (const share of [.5,.92]) {
      const tube=new THREE.Mesh(new THREE.CylinderGeometry(wide*share*1.08,wide*share,top,30,1,true).translate(0,top/2,0),look);
      tube.renderOrder=5;
      one.add(tube);
    }
    one.position.set(x,height(x,z)-.4,z);
    group.add(one);
    return one;
  });
  return (now: Now)=>{
    const up=climbs(now), light=daylight(now);
    uniforms.flow.value+=seconds(now)*up*4;
    uniforms.wide.value=breath(now);
    uniforms.tint.value.copy(COOL).lerp(WARM,rise(-.3,.3,up));
    uniforms.day.value=(.2+.2*light)*(.25+.75*Math.abs(up));
    for (const one of all) one.visible=Math.hypot(one.position.x-now.focus.x,one.position.z-now.focus.z)<270;
  };
}

/** Pollen that rides the air: thick at the foot, round and round, and a cloud of it at the top. */
function spores({group,height,realm,phone}: Stage,columns: Columns) {
  const all=[...columns,...chimney(realm)], each=phone ? 90 : 170, middle: number[]=[], own: number[]=[], size: number[]=[];
  all.forEach(([x,z,wide,top],c)=>{
    for (let i=0;i<each;i++) {
      // Some stay at the top, and make the cloud that marks it from far away.
      const cloud=i%9===0;
      middle.push(x,height(x,z),z);
      own.push(wide*(cloud ? .2+.75*Math.sqrt(speck(i,c+7)) : .25+.7*Math.sqrt(speck(i,c+7))),6.283*speck(i,c+31),cloud ? 1 : speck(i,c+53),top);
      size.push(cloud ? 5+4*speck(i,c+3) : .14+.2*speck(i,c+3)**2);
    }
  });
  const shape=new THREE.BufferGeometry();
  shape.setAttribute("position",new THREE.Float32BufferAttribute(middle,3));
  shape.setAttribute("own",new THREE.Float32BufferAttribute(own,4));
  shape.setAttribute("size",new THREE.Float32BufferAttribute(size,1));
  const uniforms={flow:{value:0},time:{value:0},wide:{value:1},tint:{value:new THREE.Color()},pixels:{value:600},still:{value:1}};
  const cloud=new THREE.Points(shape,new THREE.ShaderMaterial({
    uniforms,transparent:true,depthWrite:false,
    vertexShader:`uniform float flow,time,wide,pixels,still;attribute vec4 own;attribute float size;varying float strength,puff;
      void main(){
        puff=step(1.,size);
        float share=mix(fract(own.z+flow/own.w),.93+.05*sin(own.y*7.),puff);
        // Air that sinks spreads out below, and air that climbs spreads out above.
        float out_=own.x*wide*mix(1.,.8+.5*share,1.-puff),turn=own.y+flow*.05+share*5.+.1*sin(time*.7+own.y*9.);
        vec3 w=position+vec3(out_*sin(turn),share*own.w+.6*sin(time*.5+own.y*5.)*puff,out_*cos(turn));
        vec4 v=viewMatrix*vec4(w,1.);
        float away=-v.z;
        strength=mix(smoothstep(0.,.05,share)*(1.-smoothstep(.85,1.,share)),.16,puff)*smoothstep(mix(.6,8.,puff),mix(2.5,22.,puff),away)*(1.-smoothstep(190.,280.,away))*still;
        gl_PointSize=max(size*pixels/max(.1,away),mix(1.6,1.,puff));
        gl_Position=projectionMatrix*v;
      }`,
    fragmentShader:`uniform vec3 tint;varying float strength,puff;
      void main(){
        float away=length(gl_PointCoord-.5)*2.,soft=1.-smoothstep(mix(.45,0.,puff),1.,away);
        gl_FragColor=vec4(tint,strength*soft);
        #include <tonemapping_fragment>
        #include <colorspace_fragment>
      }`,
  }));
  cloud.frustumCulled=false;
  cloud.renderOrder=6;
  group.add(cloud);
  const day=new THREE.Color(0xfff0c0), night=new THREE.Color(0x88b4d8);
  return (now: Now)=>{
    const up=climbs(now), lens=now.camera as THREE.PerspectiveCamera;
    uniforms.flow.value+=seconds(now)*up*4;
    uniforms.time.value=now.time;
    uniforms.wide.value=breath(now);
    uniforms.pixels.value=innerHeight*Math.min(2,devicePixelRatio)/2/Math.tan(THREE.MathUtils.degToRad(lens.fov)/2);
    uniforms.tint.value.copy(night).lerp(day,Math.max(.25*daylight(now),rise(-.3,.3,up)));
    uniforms.still.value=.35+.6*Math.abs(up);
  };
}

/** Whistle vines round the foot of each column, with ribbons that stand up straight by day and hang down by night. */
function streamers({group,height,phone}: Stage,columns: Columns) {
  const ring=phone ? 5 : 7, spots=columns.flatMap(([x,z,wide],c)=>Array.from({length:ring},(_,i)=>{
    const turn=6.283*(i+.5*speck(i,c+4))/ring, out=wide*(.95+.12*speck(i,c+9)), px=x+out*Math.sin(turn), pz=z+out*Math.cos(turn);
    return {x:px,y:height(px,pz),z:pz,turn,size:.85+.5*speck(i,c+12)};
  }));
  const place=new THREE.Matrix4(), turn=new THREE.Quaternion(), up=new THREE.Vector3(0,1,0);
  const compose=({x,y,z,turn: way,size}: typeof spots[number])=>place.compose(new THREE.Vector3(x,y,z),turn.setFromAxisAngle(up,way),new THREE.Vector3(size,size,size));
  // Those close by with everything on them, and the others plainer.
  const vine=(flora.vine as Model)(), [fine,plain]=[vine,vine.userData.far as THREE.Object3D].map((whole,k)=>(weld(whole).children as THREE.Mesh[]).map(({geometry,material})=>{
    const many=new THREE.InstancedMesh(geometry,material,spots.length);
    many.castShadow=!phone && !k;
    many.frustumCulled=false;
    group.add(many);
    return many;
  })) as [THREE.InstancedMesh[], THREE.InstancedMesh[]];
  const FINE=phone ? 9 : 26, sorted=new THREE.Vector2(1e9,0);
  /** Look again who is close, each time the player has gone a few meters. */
  function sort({focus}: Now) {
    if (Math.hypot(sorted.x-focus.x,sorted.y-focus.z)<3) return;
    sorted.set(focus.x,focus.z);
    for (const many of [...fine,...plain]) many.count=0;
    for (const spot of spots) {
      const away=Math.hypot(spot.x-focus.x,spot.z-focus.z);
      if (away<170) for (const many of away<FINE ? fine : plain) { many.setMatrixAt(many.count++,compose(spot)); many.instanceMatrix.needsUpdate=true; }
    }
  }
  // Three ribbons for each, from its tallest stems.
  const strips: number[]=[], roots: number[]=[], sides: number[]=[], faces: number[]=[], cells=10;
  spots.forEach((spot,s)=>{
    for (let k=0;k<3;k++) {
      const base=strips.length/3, way=spot.turn+k*2.1, long=3.4+2.2*speck(s,k+20);
      for (let i=0;i<=cells;i++) for (const side of [-1,1]) {
        strips.push(spot.x+.34*spot.size*Math.sin(way),spot.y+(2.8+.6*k)*spot.size,spot.z+.34*spot.size*Math.cos(way));
        roots.push(i/cells,long,way,s*3+k);
        sides.push(side*.2*(1-.7*i/cells));
      }
      for (let i=0;i<cells;i++) faces.push(base+2*i,base+2*i+1,base+2*i+2, base+2*i+1,base+2*i+3,base+2*i+2);
    }
  });
  const shape=new THREE.BufferGeometry();
  shape.setAttribute("position",new THREE.Float32BufferAttribute(strips,3));
  shape.setAttribute("root",new THREE.Float32BufferAttribute(roots,4));
  shape.setAttribute("side",new THREE.Float32BufferAttribute(sides,1));
  shape.setIndex(faces);
  const uniforms=THREE.UniformsUtils.merge([THREE.UniformsLib.fog,{lift:{value:0},time:{value:0},light:{value:1}}]);
  const ribbons=new THREE.Mesh(shape,new THREE.ShaderMaterial({
    uniforms,side:THREE.DoubleSide,fog:true,
    vertexShader:`uniform float lift,time;attribute vec4 root;attribute float side;varying vec3 shade;
      #include <fog_pars_vertex>
      void main(){
        float along=root.x*root.y,wave=sin(time*2.6*(.4+abs(lift))+root.w*1.7-along*1.5)*.2*root.x*root.y*.5;
        // Up with the air, down with it, and out to the side when it stands still.
        float up=along*lift,out_=along*sqrt(max(.03,1.-lift*lift))*.8+wave;
        vec3 w=position+vec3(sin(root.z)*out_+cos(root.z)*(side+wave*.5),up,cos(root.z)*out_-sin(root.z)*(side+wave*.5));
        shade=mix(vec3(.5,.55,.12),vec3(1.,.62,.12),root.x);
        vec4 mvPosition=viewMatrix*vec4(w,1.);
        gl_Position=projectionMatrix*mvPosition;
        #include <fog_vertex>
      }`,
    fragmentShader:`uniform float light;varying vec3 shade;
      #include <fog_pars_fragment>
      void main(){
        gl_FragColor=vec4(shade*light,1.);
        #include <tonemapping_fragment>
        #include <colorspace_fragment>
        #include <fog_fragment>
      }`,
  }));
  ribbons.frustumCulled=false;
  group.add(ribbons);
  let lift=0;
  return (now: Now)=>{
    lift+=(climbs(now)*.94-lift)*Math.min(1,now.dt);
    uniforms.lift!.value=lift;
    uniforms.time!.value=now.time;
    uniforms.light!.value=.25+.6*daylight(now);
    const near=columns.some(([x,z])=>Math.hypot(x-now.focus.x,z-now.focus.z)<150);
    ribbons.visible=near;
    if (near) sort(now);
    for (const many of [...fine,...plain]) many.visible=near && many.count>0;
  };
}

/** Where great leaves come down, one after another. The last one is still there. */
function fallen({group,height,phone}: Stage,leaves: NonNullable<Realm["loft"]>["leaves"]) {
  const {object,beat}=greatLeaf();
  beat(.12);
  const count=leaves.length*2, PLAIN=phone ? 16 : 34, [fine,plain]=[object,plainLeaf(.12)].map(whole=>(weld(whole).children as THREE.Mesh[]).map(({geometry,material})=>{
    const many=new THREE.InstancedMesh(geometry,material,count);
    many.castShadow=many.receiveShadow=true;
    many.frustumCulled=false;
    group.add(many);
    return many;
  })) as [THREE.InstancedMesh[], THREE.InstancedMesh[]];
  const place=new THREE.Matrix4(), turn=new THREE.Quaternion(), way=new THREE.Euler(0,0,0,"YXZ"), at=new THREE.Vector3(), size=new THREE.Vector3(), HIGH=22;
  const add=(meshes: THREE.InstancedMesh[],x: number,y: number,z: number,pitch: number,yaw: number,roll: number,scale=1)=>{
    place.compose(at.set(x,y,z),turn.setFromEuler(way.set(pitch,yaw,roll)),size.setScalar(scale));
    for (const many of meshes) many.setMatrixAt(many.count++,place);
  };
  return (now: Now)=>{
    for (const many of [...fine,...plain]) many.count=0;
    leaves.forEach(([x,z],i)=>{
      const away=Math.hypot(x-now.focus.x,z-now.focus.z), meshes=away<PLAIN ? fine : plain, y=height(x,z)+.34, rock=.04*Math.sin(now.time*1.3+i);
      if (away>110) return;
      add(meshes,x,y,z,.05+rock,i*1.9,.08-rock);
      if (now.still) return;
      // Eleven seconds down, a rest, and then the wind has it.
      const age=(now.time+i*5.3)%19, down=Math.min(1,age/11), sway=(1-down)*Math.sin(age*1.7), px=x+1.9+2.2*sway, pz=z+1.4+.8*(1-down)*Math.cos(age*1.1);
      add(meshes,px,height(px,pz)+.3+HIGH*(1-down),pz,.4*(1-down)*Math.cos(age*1.3),i+age*.12*(1-down),-.7*(1-down)*Math.cos(age*1.7),1-rise(17.6,19,age));
    });
    for (const many of [...fine,...plain]) { many.visible=many.count>0; many.instanceMatrix.needsUpdate=true; }
  };
}

/** Each column has a tune: up the scale while it climbs, and down while it sinks. */
function whistles({sound}: Stage,columns: Columns) {
  const notes=[587.3,698.5,784,880,1046.5];
  let wait=0, step=0;
  return (now: Now)=>{
    const up=climbs(now);
    wait-=now.dt;
    if (wait>0 || Math.abs(up)<.2) return;
    const away=Math.min(...columns.map(([x,z])=>Math.hypot(now.focus.x-x,now.focus.z-z)));
    if (away>42) { wait=.5; return; }
    step=(step+1)%notes.length;
    wait=step===4 ? 3.6 : .34;
    sound.tone(notes[up>0 ? step : 4-step]!,.5,.016*(1-away/42),"sine");
  };
}
