// Copyright 2026 James Trefry
// SPDX-License-Identifier: MIT

// The blank stone in Sail Wood, and the door on it. The door is a drawing that
// shows wherever a shadow lies. On the back of the stone, which the sun never
// reaches, there is always a little of it. On the front it waits for somebody
// to stand in the light. `shadow.rt` says whose shadow is the right one.
import * as THREE from "three";
import { rework } from "../../rework.ts";
import { stony } from "../clad.ts";
import { dots } from "../dots.ts";
import { picture } from "../ink.ts";
import { noise, phone, rise, speck } from "../painter.ts";
import type { Model, Now, Stage } from "../painter.ts";
import { put, rock } from "../props.ts";
import { cues, playing } from "../scene.ts";
import { starlit } from "../thin.ts";
import { creak, knock } from "./creaks.ts";
import type { Samples } from "./hold.ts";
import { ROOM, shadowRoom } from "./shadow-room.ts";

/** Where the stone stands, how thick and wide and high it is, and the door on it: half its width, and how high its sides and its middle are. */
const STONE={x:5908,z:52}, DEEP=.25, WIDE=.75, HIGH=2.62, DOOR={half:.36,side:.92,high:1.28};
const FACE=STONE.x-DEEP;

/** What is in the stone: a sea floor, laid down in good days and bad ones, that looks like the country behind it at sunset. */
const evening=()=>{
  const shades=[0x33172a,0x54283a,0x8a4642,0xc2744c,0xe3aa6c,0xf4dcae,0xecc199,0xc98f82,0x9a8096,0xb8a6b2].map(one=>new THREE.Color(one)), tone=new THREE.Color();
  return picture(phone ? 192 : 384,phone ? 384 : 768,pen=>{
    const {width,height}=pen.canvas, sheet=pen.createImageData(width,height), gold=new THREE.Color(0xffd88c);
    for (let j=0;j<height;j++) for (let i=0;i<width;i++) {
      const x=i/width*1.5, up=(1-j/height)*2.9;
      // All of it was folded once, long after it was laid down.
      const y=up+.13*noise(x*.9+3,up*.8)+.05*Math.sin(x*2.6+up*1.3)+.022*noise(x*3.1,up*3.3)+.006*noise(x*11,up*13);
      const at=Math.max(0,Math.min(shades.length-1.001,(y+.05)/2.95*(shades.length-1))), k=Math.floor(at), blend=rise(.12,.88,at-k);
      const layer=.5*noise(y*21,1.5)+.32*noise(y*57,4.5)+.2*noise(y*131,x*.7);
      tone.copy(shades[k]!).lerp(shades[k+1]!,blend).multiplyScalar(1+.3*layer+.05*noise(i*.6,j*.6));
      // Two veins went in afterward, and never quite meet.
      const vein=Math.min(Math.abs(up-1.72+.36*x-.09*noise(x*4,7)-.02*noise(x*19,2)),x>.55 ? Math.abs(up-.98-.3*x+.07*noise(x*5,17)-.02*noise(x*21,5)) : 9);
      tone.lerp(gold,.85*(1-rise(.004,.013,vein))).convertLinearToSRGB();
      sheet.data.set([255*tone.r,255*tone.g,255*tone.b,255],4*(j*width+i));
    }
    pen.putImageData(sheet,0,0);
  });
};
const FULL=HIGH+.3;

/** Somebody cut it square, polished it until the evening showed in it, and then could not think of anything to write. */
export const blankStone: Model=()=>{
  const one=new THREE.Group(), shape=new THREE.BoxGeometry(2*DEEP,HIGH+.3,2*WIDE,2,phone ? 26 : 44,phone ? 12 : 22), at=shape.attributes.position!, uv=shape.attributes.uv!, shades=new Float32Array(3*at.count), tone=new THREE.Color();
  shape.translate(0,HIGH/2-.15,0);
  for (let i=0;i<at.count;i++) {
    const x=at.getX(i), y=at.getY(i), z=at.getZ(i);
    // The layers go right through it, so its sides have them too.
    uv.setXY(i,(z+WIDE)/(2*WIDE)+x*.4,(y+.15)/FULL);
    const side=rise(.9,1,Math.abs(z)/WIDE), top=rise(HIGH-.55,HIGH+.1,y)**2;
    // Both faces are quite flat. Its sides are as they were broken, and its top is as round as a loaf.
    const rough=side*(.05*noise(y*2.7,x*4+3*Math.sign(z))+.035*noise(y*7,x*9));
    at.setXYZ(i,x*(1-.12*side*rise(.7,1,Math.abs(x)/DEEP)-.3*top*rise(.7,1,Math.abs(x)/DEEP)),y+.17*top*(1-(z/WIDE)**2)-.04*top*Math.abs(noise(z*5,x*6)),z*(1-.045*y/HIGH-.05*top)-Math.sign(z)*rough);
    tone.setScalar(.74*(.62+.38*rise(-.05,.5,y))*(1-.4*side)).toArray(shades,3*i);
  }
  shape.setAttribute("color",new THREE.BufferAttribute(shades,3));
  shape.computeVertexNormals();
  put(one,shape,starlit(new THREE.MeshStandardMaterial({map:evening(),vertexColors:true,roughness:.36,envMapIntensity:.9}),.3));
  // Pebbles, two and two, as if somebody had counted them out.
  for (let i=0;i<12;i++) {
    const turn=.5+i*.5236, out=.98+.1*speck(i,4);
    for (const by of [-.075,.075]) put(one,rock(.062+.02*speck(i,by>0 ? 5 : 6),i+(by>0 ? 40 : 80),{color:0xb8a8a0,top:0xffffff,cut:.2,detail:1}),stony("vesper-rock",{size:.5,color:0xf4e6d2,deep:.4}),(out+.1)*Math.cos(turn)*.8+by*Math.sin(turn),.02,out*Math.sin(turn)*1.12+by*Math.cos(turn)).scale.y=.7;
  }
  one.userData.fixed=true;
  return one;
};

/** The outline of the door, from its middle at the bottom. */
function arch(pen: { moveTo(x: number, y: number): void; lineTo(x: number, y: number): void; bezierCurveTo(...at: [number, number, number, number, number, number]): void },half: number,side: number,high: number,up=1) {
  pen.moveTo(-half,0);
  pen.lineTo(-half,up*side);
  pen.bezierCurveTo(-half,up*(side+(high-side)*.62),-half*.52,up*high,0,up*high);
  pen.bezierCurveTo(half*.52,up*high,half,up*(side+(high-side)*.62),half,up*side);
  pen.lineTo(half,0);
}

/** How many dots a meter of the drawing has. It is as wide and as high as the stone's face. */
const SCALE=phone ? 280 : 400, SHEET={wide:1.4,high:2.4};
/** The drawing: red is the lines, green the glow round them, and blue is the door itself. */
function drawing() {
  return picture(Math.round(SHEET.wide*SCALE),Math.round(SHEET.high*SCALE),pen=>{
    const {width,height}=pen.canvas;
    pen.fillStyle="#000";
    pen.fillRect(0,0,width,height);
    pen.globalCompositeOperation="lighter";
    pen.setTransform(SCALE,0,0,-SCALE,width/2,height);
    pen.fillStyle="#00f";
    pen.beginPath(); arch(pen,DOOR.half,DOOR.side,DOOR.high); pen.fill();
    pen.lineCap=pen.lineJoin="round";
    const lines=(color: string,wide: number,blur: number)=>{
      pen.strokeStyle=pen.fillStyle=color;
      pen.shadowColor=color; pen.shadowBlur=blur;
      const line=(thick: number,draw: () => void)=>{ pen.lineWidth=thick*wide; pen.beginPath(); draw(); pen.stroke(); };
      // Three bands round the door, and small stones between two of them.
      line(.017,()=>arch(pen,DOOR.half,DOOR.side,DOOR.high));
      line(.008,()=>arch(pen,DOOR.half+.035,DOOR.side,DOOR.high+.035));
      line(.012,()=>arch(pen,DOOR.half+.105,DOOR.side,DOOR.high+.105));
      for (let i=0;i<=26;i++) {
        const t=i/26*Math.PI, half=DOOR.half+.07, x=-half*Math.cos(t), y=DOOR.side+(DOOR.high-DOOR.side+.07)*Math.sin(t)**.92;
        pen.beginPath(); pen.arc(x,y,.0085*wide,0,7); pen.fill();
        if (i<14) for (const s of [-1,1]) { pen.beginPath(); pen.arc(s*half,DOOR.side*(i+.4)/14,.0085*wide,0,7); pen.fill(); }
      }
      // The sun on one side, and the stars on the other. They share the lintel.
      line(.012,()=>pen.arc(0,DOOR.high+.36,.12,Math.PI/2,Math.PI*1.5));
      line(.012,()=>{ pen.moveTo(0,DOOR.high+.48); pen.bezierCurveTo(.05,DOOR.high+.42,.05,DOOR.high+.3,0,DOOR.high+.24); });
      for (let i=0;i<7;i++) {
        const t=Math.PI/2+(i+.5)/7*Math.PI;
        line(.011,()=>{ pen.moveTo(.155*Math.cos(t),DOOR.high+.36+.155*Math.sin(t)); pen.lineTo((i%2 ? .2 : .235)*Math.cos(t),DOOR.high+.36+(i%2 ? .2 : .235)*Math.sin(t)); });
      }
      for (const [x,y,r] of [[.13,.44,.028],[.22,.36,.017],[.12,.27,.015],[.29,.47,.013],[.32,.29,.021],[.4,.38,.011]] as const) line(.008,()=>{
        for (const t of [0,Math.PI/2]) { pen.moveTo(x-r*Math.cos(t),DOOR.high+y-r*Math.sin(t)); pen.lineTo(x+r*Math.cos(t),DOOR.high+y+r*Math.sin(t)); }
      });
      // A rattlesnake goes up each side, with its rattle at the bottom and its chin on the arch. They look away from each other, and lean in.
      for (const s of [-1,1]) {
        const along=(t: number): [number, number]=>[s*(DOOR.half+.2+.045*Math.sin(t*15+.6)*(1-.55*t)-.14*rise(.8,1,t)),.12+1.24*t];
        line(.026,()=>{ for (let i=0;i<=60;i++) { const [x,y]=along(i/60); if (i) pen.lineTo(x,y); else pen.moveTo(x,y); } });
        const [hx,hy]=along(1);
        pen.beginPath(); pen.ellipse(hx+s*.012,hy+.03,.024*wide,.04*wide,-s*.35,0,7); pen.fill();
        line(.005,()=>{ pen.moveTo(hx+s*.03,hy+.07); pen.lineTo(hx+s*.048,hy+.11); pen.moveTo(hx+s*.04,hy+.092); pen.lineTo(hx+s*.034,hy+.115); });
        for (let i=0;i<5;i++) { const [x]=along(0); pen.beginPath(); pen.ellipse(x-s*.006*i,.1-.021*i,(.017-.0018*i)*wide,.009*wide,0,0,7); pen.fill(); }
      }
      // Two handles, one for each of them, both too low for anybody with hands.
      for (const s of [-1,1]) { line(.009,()=>pen.arc(s*.055,.5,.028,0,7)); }
      line(.007,()=>{ pen.moveTo(0,0); pen.lineTo(0,DOOR.high); });
      for (const s of [-1,1]) for (const [low,high] of [[.1,.4],[.62,.94]] as const) line(.006,()=>{ pen.rect(Math.min(s*.07,s*.29),low,.22,high-low); });
    };
    lines("#0f0",1.5,SCALE*.05);
    lines("#0f0",1,SCALE*.02);
    lines("#f00",1,0);
  });
}

const GOLD="vec3(1.,.5,.1)";

export function shadowDoor(stage: Stage) {
  const {group,height,sound,glance}=stage, all=new THREE.Group(), y=height(STONE.x,STONE.z), ink=drawing();
  ink.colorSpace=THREE.NoColorSpace;
  group.add(all);
  /** How much of the drawing is lit from below, how brightly, and how dark it is here without any shadow. */
  const drawn={grown:{value:0},bright:{value:0},dark:{value:0},open:{value:0}};
  // The drawing lies on both faces. It asks the sun whether it can see it.
  const shows=(back: boolean)=>rework(new THREE.MeshStandardMaterial({map:ink,transparent:true,depthWrite:false,roughness:1,polygonOffset:true,polygonOffsetFactor:-2}),"in-shadow"+back,shader=>{
    Object.assign(shader.uniforms,drawn);
    shader.fragmentShader="uniform float grown,bright,dark,open;\n"+shader.fragmentShader
      .replace("#include <map_fragment>","vec3 lines=texture2D(map,vMapUv).rgb;")
      .replace("#include <opaque_fragment>",`float sunlit=0.;
        #if defined(USE_SHADOWMAP) && NUM_DIR_LIGHT_SHADOWS > 0
          sunlit=getShadow(directionalShadowMap[0],directionalLightShadows[0].shadowMapSize,directionalLightShadows[0].shadowIntensity,directionalLightShadows[0].shadowBias,directionalLightShadows[0].shadowRadius,vDirectionalShadowCoord[0]);
        #endif
        float shade=${back ? "1." : "max(1.-sunlit,dark)"},up=vMapUv.y*${SHEET.high.toFixed(2)};
        float come=smoothstep(0.,.12,grown*2.05-up);
        float glows=${back ? ".5*(1.-.7*dark)" : "mix(.3,.95,come)*(1.-.45*dark)+bright"};
        // Where the shadow is, it is darker than a shadow.
        vec2 rim=smoothstep(vec2(0.),vec2(.12,.05),min(vMapUv,1.-vMapUv));
        float deep=${back ? "0." : "shade*rim.x*(.42+lines.b*(.16+.36*come))*(1.-dark)*(1.-open*lines.b)"};
        float line=clamp(lines.r+.38*lines.g,0.,1.)*shade${back ? "*.55" : ""};
        outgoingLight=mix(vec3(.004,.002,.008),(${GOLD}*glows+vec3(.35,.3,.18)*lines.r*glows),line/max(.001,line+deep*(1.-line)));
        diffuseColor.a=line+deep*(1.-line);
        #include <opaque_fragment>`);
  });
  const sheet=new THREE.PlaneGeometry(SHEET.wide,SHEET.high), front=new THREE.Mesh(sheet,shows(false)), back=new THREE.Mesh(sheet,shows(true));
  front.position.set(FACE-.004,y+SHEET.high/2,STONE.z); front.rotation.y=-Math.PI/2;
  back.position.set(STONE.x+DEEP+.004,y+SHEET.high/2,STONE.z); back.rotation.y=Math.PI/2;
  for (const one of [front,back]) { one.receiveShadow=true; one.renderOrder=2; all.add(one); }

  // ---- What is behind it ----

  const shape=new THREE.Shape();
  arch(shape,DOOR.half,DOOR.side,DOOR.high);
  const outline=new THREE.ShapeGeometry(shape,phone ? 10 : 20), light={value:0}, time={value:0};
  /** A stair that goes down, seen through the doorway from wherever somebody stands. There is nothing behind the stone. */
  const stair=new THREE.Mesh(outline,new THREE.ShaderMaterial({
    uniforms:{light,time,eye:{value:new THREE.Vector3()}},side:THREE.DoubleSide,
    vertexShader:"varying vec3 at;void main(){at=position;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}",
    fragmentShader:`uniform float light,time;uniform vec3 eye;varying vec3 at;
      float speckle(vec2 p){return fract(sin(dot(p,vec2(12.9898,78.233)))*43758.5453);}
      void main(){
        vec3 way=normalize(at-eye),from=at;float best=1e3;vec3 color=vec3(0.),hit=from;float kind=0.;
        way.z=min(way.z,-.0001);
        // The walls.
        float t=(way.x>0. ? ${(DOOR.half+.02).toFixed(2)}-from.x : -${(DOOR.half+.02).toFixed(2)}-from.x)/way.x;
        if (t>0. && t<best) { best=t;kind=1.; }
        // The steps: what one sees of them are the tops.
        for (int i=0;i<11;i++) {
          float n=float(i),high=-.19*(n+.0),u=(high-from.y)/way.y;vec3 p=from+way*u;
          if (u>0. && u<best && -p.z>=.24*n && -p.z<.24*(n+1.)) { best=u;kind=2.;hit=p; }
        }
        // The room at the end of them.
        float e=(-2.64-from.z)/way.z;
        if (e<best) { best=e;kind=3.; }
        vec3 p=from+way*best;float deep=clamp(-p.z/2.64,0.,1.),lamp=(.12+.95*pow(deep,1.6))*(1.+.05*sin(time*9.)+.04*sin(time*23.));
        // Above the stair the ceiling comes down with it.
        float roof=${DOOR.high.toFixed(2)}-.62*-p.z;
        if (kind<1.5) { vec2 brick=vec2(-p.z*3.1+.5*floor(mod(p.y*4.2,2.)),p.y*4.2);float joint=smoothstep(0.,.09,min(fract(brick.x),1.-fract(brick.x)))*smoothstep(0.,.09,min(fract(brick.y),1.-fract(brick.y)));
          color=vec3(.52,.27,.13)*(.75+.35*speckle(floor(brick)))*(.45+.55*joint); }
        else if (kind<2.5) { float edge=fract(-p.z/.24);color=vec3(.78,.45,.23)*(.62+.3*smoothstep(.75,.98,edge))*(.85+.15*speckle(floor(p.xz*90.))); }
        else color=vec3(1.5,.78,.3)*(1.1-.5*length((p.xy-vec2(-.12,-1.35))*vec2(.9,.7)));
        if (p.y>roof && kind<2.5) color*=.25;
        color*=lamp*light;
        gl_FragColor=vec4(max(color,vec3(0.)),1.);
        #include <tonemapping_fragment>
        #include <colorspace_fragment>
      }`,
  }));
  const way=new THREE.Group();
  way.position.set(FACE-.008,y,STONE.z);
  way.rotation.y=-Math.PI/2;
  way.add(stair);
  // The leaf of the door is a piece of the shadow. It has no thickness, and it still creaks.
  const hinge=new THREE.Group(), leaf=new THREE.Mesh(outline.clone().translate(DOOR.half,0,0),new THREE.ShaderMaterial({
    uniforms:{map:{value:ink},seen:{value:0}},side:THREE.DoubleSide,transparent:true,
    vertexShader:"varying vec2 v;void main(){v=vec2(position.x-"+DOOR.half.toFixed(3)+",position.y);gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}",
    fragmentShader:`uniform sampler2D map;uniform float seen;varying vec2 v;
      void main(){vec3 lines=texture2D(map,vec2(v.x/${SHEET.wide.toFixed(2)}+.5,v.y/${SHEET.high.toFixed(2)})).rgb;
        gl_FragColor=vec4(vec3(.012,.007,.02)+${GOLD}*(lines.r+.3*lines.g)*.7,.95*seen);
        #include <tonemapping_fragment>
        #include <colorspace_fragment>
      }`,
  }));
  hinge.position.set(-DOOR.half,0,.004);
  hinge.add(leaf);
  way.add(hinge);
  // The lamp below throws its light out over the ground.
  const fan=new THREE.Mesh(new THREE.PlaneGeometry(3,3).rotateX(-Math.PI/2),new THREE.ShaderMaterial({
    transparent:true,depthWrite:false,blending:THREE.AdditiveBlending,polygonOffset:true,polygonOffsetFactor:-3,uniforms:{light},
    vertexShader:"varying vec2 v;void main(){v=vec2(1.5-position.x,position.z);gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}",
    fragmentShader:`uniform float light;varying vec2 v;
      void main(){float wide=.36+.42*v.x,edge=1.-smoothstep(wide*.72,wide,abs(v.y));gl_FragColor=vec4(vec3(1.,.55,.2)*.55*light*edge*pow(max(0.,1.-v.x/2.9),1.5),1.);}`,
  }));
  fan.position.set(FACE-1.51,y+.025,STONE.z);
  const COUNT=phone ? 24 : 60, seeds=Array.from({length:COUNT},(_,i)=>[speck(i,1),speck(i,2),speck(i,3)] as const), spots=new Float32Array(3*COUNT), field=new THREE.BufferGeometry().setAttribute("position",new THREE.BufferAttribute(spots,3));
  const motes=new THREE.Points(field,dots({color:0xffc070,size:.035,blending:THREE.AdditiveBlending,opacity:0}));
  motes.frustumCulled=false;
  all.add(way,fan,motes);
  // Whoever is below has left their shadow here, to hold the door.
  const holder=new THREE.Mesh(shadowOf(),new THREE.MeshBasicMaterial({color:0x07040b,transparent:true,opacity:0,depthWrite:false,polygonOffset:true,polygonOffsetFactor:-4}));
  holder.position.set(FACE-.62,y+.03,STONE.z+1.02);
  all.add(holder);

  // ---- The room, and the way there ----

  const room=shadowRoom(stage), black=new THREE.Mesh(new THREE.PlaneGeometry(2,2),new THREE.ShaderMaterial({
    transparent:true,depthTest:false,depthWrite:false,uniforms:{much:{value:0}},
    vertexShader:"void main(){gl_Position=vec4(position.xy,0.,1.);}",
    fragmentShader:"uniform float much;void main(){gl_FragColor=vec4(0.,0.,0.,much);}",
  }));
  black.frustumCulled=false;
  black.renderOrder=9000;
  group.add(black);
  const once=cues(), made=new Map<string, Samples>(), sample=(name: string,make: () => Samples)=>{ let one=made.get(name); if (!one) made.set(name,one=make()); return one; };
  const eye=new THREE.Vector3();
  let much=0, was=0, note=-1, held=0, before=0;
  const looks=new THREE.Vector3(), stands=new THREE.Vector3();
  const last=new THREE.Vector2(), stood=new THREE.Vector2();
  let aside=0, rests=0;
  const going=new Map<string, { x: number; z: number; since: number }>();

  return (now: Now)=>{
    const {you,view,focus,dt,there,camera,time:clock}=now, away=Math.hypot(focus.x-STONE.x,focus.z-STONE.z), up=you.up ?? 0, inside=you.climb?.ledge===ROOM.id, below=inside && up<ROOM.high+.4;
    // ---- Down there ----
    const between=inside ? up>ROOM.high+.05 : up<-.05 && away<8;
    much+=((between ? 1.25 : 0)-much)*(1-Math.exp(-dt/(between ? .13 : .3)));
    black.material.uniforms.much!.value=Math.min(1,much);
    black.visible=much>.004;
    room.show(now,below || up<-1.7 && away<8);
    if (inside && !before) { sound.play(sample("knock",knock),.12); sound.rustle(.5,.03,500,.1); }
    // The look turns while it is dark, so that the first thing anybody sees is the lamp.
    if (inside && much>.95 && before<2) { before=2; glance(Math.PI/2,-.04,.3); }
    if (inside && !before) before=1;
    if (!inside && before) { before=0; if (away<8) { glance(Math.PI/2,-.02); sound.rustle(.5,.03,900,.3); } }
    all.visible=away<70 && !below;
    if (!all.visible) { drawn.grown.value=0; note=-1; return; }
    // ---- The stone ----
    time.value=clock;
    const scene=playing(now,"shadow-door"), shade=there.marks.find(one=>one.kind==="shade"), sun=(there.dials[0] ?? 0)-(STONE.x-6000), night=1-rise(-40,-6,sun);
    drawn.dark.value+=(night-drawn.dark.value)*Math.min(1,dt*2);
    was=shade ? Math.min(1,shade.value/2.6) : was>0 ? Math.max(0,was-dt*1.6) : 0;
    const grown=scene ? 1 : was, near=1-rise(6,30,away);
    drawn.grown.value+=(grown-drawn.grown.value)*Math.min(1,dt*9);
    // It says how far it has come, and when somebody has moved away.
    const step=shade ? Math.floor(shade.value/.52) : -1;
    if (shade && step!==note && !scene) { note=step; const hz=[196,233.1,293.7,349.2,392,466.2][Math.max(0,Math.min(5,step))]!; sound.tone(hz,1.5,.03*near,"sine",hz); sound.tone(hz*2.01,.9,.01*near,"triangle",hz*2); }
    if (!shade && note>=0 && !scene) { note=-1; sound.tone(196,.7,.02*near,"sine",147); }
    if (scene) note=-1;
    const opens=scene ? scene.since("opens") : -1, shuts=scene ? scene.since("shuts") : -1, open=scene ? rise(0,1.9,opens)*(1-rise(0,1.1,shuts)) : 0;
    drawn.bright.value=scene ? .9*Math.exp(-2.2*Math.max(0,scene.age))+.2*open : 0;
    drawn.open.value=open>0 ? 1 : 0;
    way.visible=Boolean(scene) && opens>-.02 && shuts<1.1;
    light.value=rise(.02,.6,open);
    fan.visible=motes.visible=way.visible;
    if (scene) {
      once(scene,"line",()=>{ sound.tone(392,2.2,.035*near,"sine",392); sound.tone(587.3,2,.02*near,"sine",587.3,.12); if (scene.mine) glance(Math.atan2(you.x-STONE.x,you.z-STONE.z),-.08,.34); });
      once(scene,"opens",()=>{ sound.play(sample("knock",knock),.2*near); sound.play(sample("creak",creak),.24*near,0,.12); });
      once(scene,"shuts",()=>{ sound.play(sample("creak",creak),.14*near,0,0,1.25); sound.play(sample("knock",knock),.24*near,0,1.05); });
      hinge.rotation.y=-1.98*open*(1+.03*Math.sin(opens*7)*Math.exp(-opens));
      (leaf.material.uniforms.seen!).value=1;
      way.worldToLocal(eye.copy(camera.position));
      stair.material.uniforms.eye!.value.copy(eye);
      motes.material.opacity=.8*light.value;
      seeds.forEach(([a,b,c],i)=>{ const part=(clock*(.05+.07*a)+b)%1; spots.set([FACE-.15-1.6*part*(.4+c),y+.25+1.5*part*a+.1*Math.sin(clock+i),STONE.z+(c-.5)*(.6+part)],3*i); });
      field.attributes.position!.needsUpdate=true;
    } else once(null,"",()=>{});
    // Whoever has the right shadow stands in front of it, and so in front of the door. The view goes round them.
    // It stays there while they try to stand right.
    const gap=FACE-you.x, falls=you.z+gap*.101-STONE.z, poised=you.role==="hiker" && gap>.3 && gap<2.9 && Math.abs(falls)<1.05 && night<.5;
    rests=poised ? rests+(Math.hypot(you.x-last.x,you.z-last.y)>.02 ? 0 : dt) : 0;
    if (last.distanceTo(stood.set(you.x,you.z))>.02) last.copy(stood);
    const own=poised && (scene ? scene.mine && opens<3.6 : rests>.5);
    aside+=((own && !now.still && !inside ? 1 : 0)-aside)*(1-Math.exp(-dt/.5));
    if (aside>.01) stage.close(looks.set(FACE,y+1.02,STONE.z),stands.set(FACE-3.3,y+1.7,STONE.z-2.5),aside);
    // ---- Whoever goes in ----
    const others=view.hikers.filter(one=>one.climb?.ledge===ROOM.id), rising=view.hikers.filter(one=>!one.climb && (one.up ?? 0)<-.05 && Math.hypot(one.x-STONE.x,one.z-STONE.z)<6);
    held+=((others.length ? 1 : 0)-held)*Math.min(1,dt*3);
    holder.material.opacity=.62*held*(1-night);
    holder.visible=held>.01;
    for (const id of going.keys()) if (!others.some(one=>one.id===id)) going.delete(id);
    for (const one of [...others,...rising]) stage.cast.push({id:one.id,gone:true});
    for (const one of others) {
      const goes=going.get(one.id) ?? {x:one.x,z:one.z,since:one.up!==undefined && (one.up ?? 0)<-1 ? 9 : 0};
      going.set(one.id,goes);
      goes.since+=dt;
      // They step over the sill, and down. The door hides the rest of them.
      const part=goes.since/.9;
      if (part<1 && one.look) stage.cast.push({id:"goes-"+one.id,extra:{look:one.look,x:goes.x+(STONE.x+.5-goes.x)*part,z:goes.z+(STONE.z-goes.z)*Math.min(1,part*1.6)},height:y-.5*rise(.6,1,part)});
    }
  };
}

/** Somebody's shadow on the ground, without them: it has one hand on the door. */
function shadowOf() {
  const shape=new THREE.Shape();
  // Feet at the front, the head away from the sun, and an arm to the side.
  const side: [number, number][]=[[.06,.0],[.2,.02],[.17,.5],[.16,.86],[.23,1],[.2,1.36],[.12,1.46],[.07,1.5],[.13,1.6],[.14,1.72],[.07,1.84],[0,1.86]];
  shape.moveTo(0,.42);
  for (const [x,z] of side) shape.lineTo(x,z);
  for (const [x,z] of side.slice(0,-1).reverse()) {
    if (z===1.36) { shape.lineTo(-x,z); shape.lineTo(-.62,1.62); shape.lineTo(-.66,1.55); shape.lineTo(-.2,1.18); continue; }
    if (z!==1) shape.lineTo(-x,z);
  }
  shape.closePath();
  return new THREE.ShapeGeometry(shape).rotateX(Math.PI/2).rotateY(-Math.PI/2).scale(.8,1,.8);
}
