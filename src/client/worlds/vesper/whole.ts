// Copyright 2026 James Trefry
// SPDX-License-Identifier: MIT

// All of Vesper at once, for whoever stands high enough: from the hot side to
// the ice, with the line of light somewhere across it. Down in the haze only
// what is near is ever built, so this is the rest of it. The land is one picture
// drawn from above, laid over a coarse shape of the hills, and every tree and
// stone that the server put there is one small sign of itself, with a shadow as
// long as the hour makes it.
//
// Each strip of land from north to south has light of its own, because the hour
// here is a place. `strip` holds that light, worked out again for each frame.
import * as THREE from "three";
import { drawOn } from "../../draw-on.ts";
import { AIR, HEAVEN } from "../haze.ts";
import { phone, rise, speck } from "../painter.ts";
import type { Now, Stage } from "../painter.ts";
import { flare, WHITE } from "./flare.ts";
import { fallsOn } from "./light.ts";
import { dayAt, weather } from "./sunrise.ts";
import { ALONG, END, LONG } from "./trodden.ts";

/** The server's middle of Vesper. */
const X=6000;
/** How far the picture of the land reaches to each side of the middle, in meters, how much of it one end of the world has for itself, and how many dots it has. */
const EAST=760, SOUTH=300, OWN=540, WIDE=phone ? 768 : 1216, HIGH=phone ? 304 : 480;
/** The strips of light, from the west end of the land to the east end. */
const STRIPS=192;
/** From how far away, and until where, the haze takes everything, for whoever stands above it. */
export const THIN=[120,1700] as const;
/** The middle of the Sunstair. */
const STAIR={x:X-420,z:-66};
/** What is nearer than this is built by the world itself. */
const NEAR=126;

/** The middle color of each picture that lies on the ground, as `surfaces/` has them, and of the trail. So the far land is of the very same color as the near one. */
const SKINS=[[.419,.302,.24],[.132,.085,.074],[.062,.028,.025],[.2,.232,.305]] as const, TRAIL=[.422,.32,.257] as const;
/** What the world says about its ground. */
export interface Lay {
  shares(x: number,z: number,steep: number,share: number[]): void;
  soil(x: number,z: number,color: THREE.Color): void;
  /** How much water or ice there is, from 0 to 1. */
  wet(x: number,z: number): number;
}

/** Draw the land from above, a few rows at a time, or whoever climbs up there would feel it. `next()` says whether there is more to do. */
function picture({shares,soil,wet}: Lay,trails: readonly (readonly number[])[]) {
  const canvas=document.createElement("canvas"), pen=drawOn(canvas), share=[0,0,0,0], color=new THREE.Color(), rowsAtOnce=phone ? 4 : 8;
  canvas.width=WIDE; canvas.height=HIGH;
  const map=new THREE.CanvasTexture(canvas), image=pen.createImageData(WIDE,rowsAtOnce);
  map.anisotropy=8;
  map.colorSpace=THREE.SRGBColorSpace;
  let row=0;
  const at=(east: number,z: number): [number, number]=>[(east/EAST+1)/2*WIDE,(z/SOUTH+1)/2*HIGH];
  return {map,next() {
    if (row>=HIGH) return false;
    for (let j=0;j<rowsAtOnce;j++) for (let i=0;i<WIDE;i++) {
      const x=X+((i+.5)/WIDE*2-1)*EAST, z=((row+j+.5)/HIGH*2-1)*SOUTH;
      share.fill(0);
      shares(x,z,.08,share);
      const sum=share[0]!+share[1]!+share[2]!+share[3]! || 1, rough=.9+.2*speck(i,row+j);
      color.setScalar(1);
      soil(x,z,color);
      const mixed=[0,1,2].map(k=>SKINS.reduce((all,skin,n)=>all+skin[k]!*share[n]!/sum,0));
      color.setRGB(color.r*mixed[0]!*rough,color.g*mixed[1]!*rough,color.b*mixed[2]!*rough).convertLinearToSRGB();
      image.data.set([255*color.r,255*color.g,255*color.b,255-200*wet(x,z)],4*(j*WIDE+i));
    }
    pen.putImageData(image,0,row);
    row+=rowsAtOnce;
    if (row<HIGH) return true;
    // It is as wide as it is worn, and its edge is no line.
    pen.lineCap=pen.lineJoin="round";
    color.setRGB(...TRAIL).convertLinearToSRGB();
    for (const [wide,much] of [[4.4,.35],[2.6,1]] as const) {
      pen.strokeStyle=`rgba(${[color.r,color.g,color.b].map(one=>Math.round(255*one)).join(",")},${much})`;
      pen.lineWidth=wide*WIDE/2/EAST;
      pen.beginPath();
      for (const [a,b,c,d] of trails) { pen.moveTo(...at(a!-X,b!)); pen.lineTo(...at(c!-X,d!)); }
      pen.stroke();
    }
    map.needsUpdate=true;
    return false;
  }};
}

/** Evenly spaced in the middle, and farther and farther apart outside of it. */
function lines(half: number,apart: number,end: number) {
  const out: number[]=[], many=Math.round(half/apart);
  for (let i=0;i<=many;i++) out.push(half*i/many);
  for (let step=apart*1.6;out.at(-1)!<end;step*=1.6) out.push(Math.min(end,out.at(-1)!+step));
  return [...out.slice(1).reverse().map(one=>-one),...out];
}

const LIT=`uniform sampler2D strip;uniform float middle;
  vec4 falls(float x,float shade){return texture2D(strip,vec2((x-middle)/${(2*EAST).toFixed(1)}+.5,shade));}`;
/** The haze of a high place: thin, and only far away. Near the player it is as `fromAbove` makes it. */
const FAR=`${HEAVEN}uniform vec2 haze;
  vec3 hazed(vec3 color,vec3 way,float clear){float away=length(way),lost=1.-.9*(1.-smoothstep(haze.x,haze.y,away));
    return mix(color,heaven(way/away),mix(1.,lost,clear));}`;
const FINISH="#include <tonemapping_fragment>\n#include <colorspace_fragment>";

export function whole({realm,group,height}: Stage,lay: Lay) {
  const all=new THREE.Group(), light=new Float32Array(4*2*STRIPS), strip=new THREE.DataTexture(light,STRIPS,2,THREE.RGBAFormat,THREE.FloatType);
  strip.minFilter=strip.magFilter=THREE.LinearFilter;
  const uniforms: Record<string, THREE.IUniform>={...AIR,strip:{value:strip},middle:{value:X},clear:{value:0},haze:{value:new THREE.Vector2(...THIN)},beside:{value:new THREE.Vector2()},front:{value:-1e4},time:{value:0}};
  /** Seconds since every bell opened, or 0 while they are shut. */
  const opens={value:0}, fades={value:1};
  let drawn: ReturnType<typeof picture> | null=null, built=false;
  function build(map: THREE.Texture) {
    built=true;
    const xs=lines(EAST-60,phone ? 20 : 12,2600), zs=lines(230,phone ? 20 : 12,2600), spots: number[]=[], faces: number[]=[];
    for (const z of zs) for (const x of xs) spots.push(x,Math.abs(x)<EAST && Math.abs(z)<SOUTH ? height(X+x,z)-.4 : -.4,z);
    for (let j=0;j<zs.length-1;j++) for (let i=0;i<xs.length-1;i++) { const a=j*xs.length+i, b=a+xs.length; faces.push(a,b,a+1,a+1,b,b+1); }
    const land=new THREE.BufferGeometry().setAttribute("position",new THREE.Float32BufferAttribute(spots,3)).setIndex(faces);
    land.computeVertexNormals();
    const ground=new THREE.Mesh(land,new THREE.ShaderMaterial({uniforms:{...uniforms,map:{value:map}},
      vertexShader:"varying vec3 at,facing;void main(){facing=normal;vec4 w=modelMatrix*vec4(position,1.);at=w.xyz;gl_Position=projectionMatrix*viewMatrix*w;}",
      fragmentShader:`uniform sampler2D map;uniform float clear,time;uniform vec2 beside;varying vec3 at,facing;${LIT}${FAR}
        void main(){
          if(distance(at.xz,beside)<${NEAR.toFixed(1)})discard;
          // Beyond the end of the world, where the ground is already that of the other side, its last part comes again and again, to and fro. It is far away.
          vec2 on=vec2(at.x-middle,-at.z),past=vec2(${OWN.toFixed(1)},${SOUTH.toFixed(1)}),part=vec2(150.,110.);
          vec2 over=max(vec2(0.),abs(on)-past+2.),fold=abs(mod(over+part,2.*part)-part);
          vec4 skin=texture2D(map,sign(on)*(min(abs(on),past-2.)-fold)/vec2(${(2*EAST).toFixed(1)},${(2*SOUTH).toFixed(1)})+.5);
          // In the west the light has been on it for ever, and there is no color left. Farther out it is only far away.
          skin.rgb=mix(skin.rgb,vec3(1.,.69,.49),smoothstep(548.,640.,-on.x)*(1.-smoothstep(700.,1500.,-on.x)));
          vec3 way=at-cameraPosition,sun=falls(at.x,.25).rgb,shade=falls(at.x,.75).rgb;
          // A slope toward the sun gets more of it, and one that looks away gets less.
          float leans=clamp(1.-1.6*facing.x*step(.0,1.),.35,1.6);
          vec3 color=skin.rgb*(shade+(sun-shade)*leans);
          // The two tracks, a little farther apart than they are, and never thinner than the picture can show.
          vec2 lies=at.xz-vec2(${END.x.toFixed(1)},${END.z.toFixed(1)});
          float along=dot(lies,vec2(${ALONG.x},${ALONG.z})),aside=abs(dot(lies,vec2(${ALONG.z},${-ALONG.x}))),thin=max(.3,.6*fwidth(aside));
          color*=1.-.7*step(0.,along)*step(along,${LONG})*(1.-smoothstep(thin*.6,thin*1.5,abs(aside-1.3)));
          // Water has the sky in it, and the sun.
          float wet=1.-skin.a;
          vec3 look=normalize(way),back=normalize(vec3(look.x,-look.y,look.z)+.03*vec3(sin(at.z*.7+time),0.,sin(at.x*.6-time)));
          vec3 sky=heaven(back)+airGlow*3.*pow(max(0.,dot(back,normalize(airSun))),90.);
          color=mix(color,mix(color*.5,sky,.35+.65*pow(1.-max(0.,-look.y),4.)),wet);
          gl_FragColor=vec4(hazed(color,way,clear),1.);
          ${FINISH}
        }`}));
    ground.position.x=X;
    ground.frustumCulled=false;
    all.add(ground);
    // ---- One sign for each tree and stone ----
    const kinds: Record<string, { shape: THREE.BufferGeometry; tall: number; wide: number; color: number }>={
      "sail-tree":{shape:leaf(),tall:8.4,wide:5.8,color:0x3c222a},
      "ice-tree":{shape:pole(),tall:3.4,wide:1.6,color:0xbfe0f4},
      "red-rock":{shape:block(),tall:2.2,wide:3,color:0x7c3d2c},
      stone:{shape:block(),tall:1.2,wide:1.9,color:0x8a6a60},
      ice:{shape:shard(),tall:2.4,wide:1.7,color:0xc4e6fa},
      "glass-wave":{shape:shard(),tall:1,wide:1.1,color:0x3a9a5a},
    };
    const matrix=new THREE.Matrix4(), turn=new THREE.Quaternion(), up=new THREE.Vector3(0,1,0), tone=new THREE.Color(), dark: { x: number; y: number; z: number; tall: number; wide: number }[]=[];
    const look=new THREE.ShaderMaterial({side:THREE.DoubleSide,uniforms,vertexShader:`uniform vec2 beside;varying vec3 at,facing,tone;varying float up;
      void main(){vec4 w=instanceMatrix*vec4(position,1.);facing=mat3(instanceMatrix)*normal;tone=instanceColor;up=position.y;
        w=modelMatrix*w;at=w.xyz;vec2 root=(modelMatrix*instanceMatrix[3]).xz;
        if(distance(root,beside)<136.)w.y=-1e4;
        gl_Position=projectionMatrix*viewMatrix*w;}`,
      fragmentShader:`uniform float clear;varying vec3 at,facing,tone;varying float up;${LIT}${FAR}
        void main(){vec3 n=normalize(facing)*(gl_FrontFacing ? 1. : -1.),sun=falls(at.x,.25).rgb,shade=falls(at.x,.75).rgb;
          float lit=max(0.,dot(n,normalize(vec3(-.9,.55,-.09))));
          // Leaves have ribs, and stones have cracks.
          vec3 color=tone*(.72+.42*fract(up*4.7+at.z*.21))*(shade*(.65+.35*n.y)+(sun-shade)*lit*1.5);
          gl_FragColor=vec4(hazed(color,at-cameraPosition,clear),1.);
          ${FINISH}
        }`});
    for (const {kind,at} of realm.things) {
      const own=kinds[kind];
      if (!own) continue;
      const signs=new THREE.InstancedMesh(own.shape,look,at.length);
      at.forEach(([x,z,,size,way],i)=>{
        const tall=own.tall*size, wide=own.wide*size, y=height(x,z)-.4;
        signs.setMatrixAt(i,matrix.compose(new THREE.Vector3(x-X,y,z),turn.setFromAxisAngle(up,kind==="sail-tree" || kind==="ice-tree" ? 0 : way),new THREE.Vector3(wide,tall,wide)));
        signs.setColorAt(i,tone.setHex(own.color).multiplyScalar(.8+.4*speck(i,5)));
        if (tall>.9) dark.push({x:x-X,y:y+.25,z,tall,wide:kind==="ice-tree" ? .5*wide : .9*wide});
      });
      signs.position.x=X;
      signs.frustumCulled=false;
      all.add(signs);
    }
    // ---- And their shadows ----
    const flat=new THREE.PlaneGeometry(1,1,1,1).rotateX(-Math.PI/2).translate(.5,0,0), shadows=new THREE.InstancedMesh(flat,new THREE.ShaderMaterial({transparent:true,depthWrite:false,uniforms,
      vertexShader:`uniform vec2 beside;varying vec3 at;varying vec2 on;varying float dark;${LIT}
        void main(){vec4 foot=modelMatrix*instanceMatrix[3];float tall=instanceMatrix[1].y,wide=instanceMatrix[2].z,rises=falls(foot.x,.25).a;
          // Away from the sun, and as long as the hour makes it.
          float runs=min(110.,tall/max(.02,tan(max(.008,rises))));
          vec3 w=foot.xyz+vec3(position.x*runs+.1,.0,position.x*runs*.1+position.z*wide);
          at=w;on=vec2(position.x,position.z*2.);dark=smoothstep(.0,.05,rises)*(1.-smoothstep(70.,110.,runs)*.6);
          if(distance(foot.xz,beside)<136.)dark=0.;
          gl_Position=projectionMatrix*viewMatrix*vec4(w,1.);}`,
      fragmentShader:`uniform float clear;varying vec3 at;varying vec2 on;varying float dark;
        void main(){float edge=1.-smoothstep(.55,1.,abs(on.y)),away=length(at-cameraPosition);
          gl_FragColor=vec4(.05,.03,.07,.62*dark*edge*(1.-.55*on.x)*(1.-smoothstep(300.,1400.,away)*.8)*clear);}`}),dark.length);
    dark.forEach(({x,y,z,tall,wide},i)=>shadows.setMatrixAt(i,matrix.makeScale(1,tall,wide).setPosition(x,y,z)));
    shadows.position.x=X;
    shadows.frustumCulled=false;
    shadows.renderOrder=1;
    all.add(shadows);
    // ---- The bells: from up here each is one small light, when it has one ----
    const small=realm.things.filter(({kind})=>kind==="bell").flatMap(({at})=>at);
    // Where hundreds stand together, each is a smaller light, or all of them would be one white spot.
    const beside=small.map(([x,z])=>small.filter(([a,b])=>Math.abs(a-x)<9 && Math.abs(b-z)<9).length);
    const lamps=[...small.map(([x,z],i)=>[x,z,beside[i]!**-.42] as const),...realm.sources.map(([x,z])=>[x,z,2.2] as const)];
    const dots=new THREE.BufferGeometry().setAttribute("position",new THREE.Float32BufferAttribute(lamps.flatMap(([x,z])=>[x-X,height(x,z)+.5,z]),3)).setAttribute("size",new THREE.Float32BufferAttribute(lamps.map(([,,size])=>size),1));
    const bells=new THREE.Points(dots,new THREE.ShaderMaterial({transparent:true,depthWrite:false,blending:THREE.AdditiveBlending,uniforms:{...uniforms,open:opens,fades},
      vertexShader:`attribute float size;uniform vec2 beside;uniform float open,time,fades;varying float glow;
        void main(){vec4 w=modelMatrix*vec4(position,1.);float own=fract(w.x*.317+w.z*.713),away=distance(w.xyz,cameraPosition);
          // All at once, but for as long as it takes to be surprised. Then each breathes.
          float up=clamp(open*2.2-own*.5,0.,1.);
          glow=fades*up*(.72+.28*sin(time*1.7+own*40.)+1.6*exp(-open*1.6))*step(${NEAR.toFixed(1)},distance(w.xz,beside));
          gl_Position=projectionMatrix*viewMatrix*w;glow*=min(1.,size*1.3);gl_PointSize=max(1.6,size*clamp(2600./away,5.,18.)*(.6+.4*up+1.1*up*exp(-open*.9)))*float(${phone ? 1.5 : 1});}`,
      fragmentShader:`uniform float clear;varying float glow;void main(){float out_=length(gl_PointCoord-.5)*2.;
        float light=exp(-out_*out_*9.)*1.5+.32*exp(-out_*out_*2.4)*(1.-smoothstep(.75,1.,out_));
        gl_FragColor=vec4(mix(vec3(1.,.62,.24),vec3(.32,1.,.82),smoothstep(.1,.7,out_))*light*glow*clear,1.);}`}));
    bells.position.x=X;
    bells.frustumCulled=false;
    bells.renderOrder=2;
    all.add(bells);
    group.add(all);
  }
  const open=new THREE.Color(), shade=new THREE.Color();
  /** `clear` is how much of it can be seen, from 0 to 1. */
  return (now: Now,clear: number)=>{
    // It is drawn on the way up, long before anybody sees it.
    if (!built && (clear>0 || Math.hypot(now.focus.x-STAIR.x,now.focus.z-STAIR.z)<110)) {
      drawn??=picture(lay,realm.trails);
      if (!drawn.next()) build(drawn.map);
    }
    all.visible=built && clear>.004;
    if (!all.visible) return;
    uniforms.clear!.value=clear;
    uniforms.time!.value=now.time;
    const since=flare()-WHITE;
    opens.value=since>0 ? since : 0;
    fades.value=1-rise(95,120,since);
    (uniforms.beside!.value as THREE.Vector2).set(now.focus.x,now.focus.z);
    // Near the player it is lit as everything there is, or a seam would show where the world ends and this begins.
    const own=now.focus.x-X, day=dayAt(now);
    for (let i=0;i<STRIPS;i++) {
      const east=((i+.5)/STRIPS*2-1)*EAST, at=own+(east-own)*rise(NEAR,NEAR+170,Math.abs(east-own)), here=weather(now,at);
      const high=fallsOn(here,now.still,open,shade);
      open.multiplyScalar(Math.sin(high)).add(shade);
      // The day has a bright edge, where it touches the ground for the first time.
      const edge=day===null ? 0 : (1.5*Math.exp(-(((east-day)/22)**2))+.5*rise(-150,0,east-day)*rise(-30,0,day-east))*rise(-600,-300,day);
      light.set([open.r+edge*1.1,open.g+edge*.86,open.b+edge*.5,high*rise(-60,20,here.sun)],4*i);
      light.set([shade.r+.3*edge,shade.g+.24*edge,shade.b+.16*edge,0],4*(STRIPS+i));
    }
    strip.needsUpdate=true;
  };
}

/** A shape from points and faces, one unit tall, with its foot at 0. */
function shape(spots: number[],faces: number[]) {
  const one=new THREE.BufferGeometry().setAttribute("position",new THREE.Float32BufferAttribute(spots,3)).setIndex(faces).toNonIndexed();
  one.computeVertexNormals();
  return one;
}
/** A sail on its pole, with its face to the sun. */
const leaf=()=>shape([0,.12,0, 0,.3,.34, 0,.55,.5, 0,.8,.36, 0,1.06,0, 0,.8,-.36, 0,.55,-.5, 0,.3,-.34, .08,.55,0, -.03,0,-.03, -.03,0,.03, -.03,.5,0],[8,0,1,8,1,2,8,2,3,8,3,4,8,4,5,8,5,6,8,6,7,8,7,0,9,10,11]);
const pole=()=>shape([.1,0,-.08, .1,0,.08, -.25,1,0, -.05,.55,-.5, -.05,.55,.5, -.3,.75,0],[0,1,2,3,4,5]);
const block=()=>{
  const one=new THREE.IcosahedronGeometry(.62,1), at=one.attributes.position!;
  for (let i=0;i<at.count;i++) {
    const [x,y,z]=[at.getX(i),at.getY(i),at.getZ(i)], rough=.8+.45*speck(Math.round(9*x)*7+Math.round(9*z),Math.round(9*y));
    at.setXYZ(i,x*rough,Math.min(.72,y*rough)+.3,z*rough);
  }
  one.computeVertexNormals();
  return one;
};
const shard=()=>shape([-.5,0,-.3, .5,0,-.2, .0,0,.5, .12,1,0, -.6,.0,.2, -.2,0,.4, -.62,.6,.4],[0,3,1,1,3,2,2,3,0,4,6,5,5,6,4]);
