// Copyright 2026 James Trefry
// SPDX-License-Identifier: MIT

// What the snakes of Umbra write, they draw, with a white stone on a black
// one. Nobody has to read to understand what they think of a boot.
import * as THREE from "three";
import { speck } from "../painter.ts";
import { put } from "../props.ts";
import { echoes, heard } from "./waves.ts";
import { drawOn } from "../../draw-on.ts";

/** Dots to the meter. */
const FINE=420;
type Spot=readonly [x: number, y: number];

/** A chalk in a mouth: never quite straight, and never twice as thick. Everything is in meters, from the middle of the slate, and up is up. */
export interface Chalk {
  line(spots: readonly Spot[],wide?: number,round?: boolean): void;
  ring(x: number,y: number,r: number,wide?: number,from?: number,to?: number): void;
  /** Rub it on until it is white. */
  fill(spots: readonly Spot[]): void;
  /** So many out of five: a rattle, with that many of its rings filled in. */
  rattles(x: number,y: number,many: number): void;
  boot(x: number,y: number,size: number,flip?: boolean): void;
}

function chalkOn(ink: CanvasRenderingContext2D,wide: number,tall: number,seed: number): Chalk {
  let n=0;
  const shake=(by: number)=>(speck(++n,seed)-.5)*by, at=([x,y]: Spot): [number, number]=>[(x+wide/2)*FINE,(tall/2-y)*FINE];
  function stroke(spots: readonly Spot[],thick: number) {
    // Many short, faint strokes: the stone shows through.
    for (let pass=0;pass<3;pass++) {
      ink.lineWidth=thick*FINE*(.55+.3*pass);
      ink.globalAlpha=[.95,.45,.22][pass]!;
      ink.setLineDash(pass ? [3+4*speck(pass,seed),2,9*speck(seed,pass)+2,3] : []);
      ink.beginPath();
      spots.forEach((spot,i)=>{ const [x,y]=at(spot); if (i) ink.lineTo(x+shake(1.6),y+shake(1.6)); else ink.moveTo(x,y); });
      ink.stroke();
    }
    ink.globalAlpha=1;
  }
  const chalk: Chalk={
    line(spots,thick=.011,round=false) {
      const fine: Spot[]=[];
      const curve=round ? new THREE.CatmullRomCurve3(spots.map(([x,y])=>new THREE.Vector3(x,y,0))) : null;
      if (curve) for (const {x,y} of curve.getPoints(spots.length*7)) fine.push([x,y]);
      else spots.forEach(([x,y],i)=>{
        const [px,py]=spots[i-1] ?? [x,y];
        for (let k=i ? 1 : 5;k<=5;k++) fine.push([px+(x-px)*k/5,py+(y-py)*k/5]);
      });
      stroke(fine,thick);
    },
    ring(x,y,r,thick=.011,from=0,to=2*Math.PI) {
      const wobbly=.035*r;
      stroke(Array.from({length:29},(_,i): Spot=>{ const turn=from+(to-from)*i/28; return [x+(r+wobbly*Math.sin(turn*3+n))*Math.cos(turn),y+(r+wobbly*Math.cos(turn*2+n))*Math.sin(turn)]; }),thick);
    },
    fill(spots) {
      ink.save();
      ink.beginPath();
      spots.forEach((spot,i)=>{ const [x,y]=at(spot); if (i) ink.lineTo(x,y); else ink.moveTo(x,y); });
      ink.closePath();
      ink.clip();
      const xs=spots.map(([x])=>x), ys=spots.map(([,y])=>y), low=Math.min(...ys), high=Math.max(...ys), left=Math.min(...xs), right=Math.max(...xs);
      for (let y=low-.02;y<high+.02;y+=.008) stroke([[left-.01,y],[(left+right)/2,y+.012+shake(.004)],[right+.01,y+.02]],.009);
      ink.restore();
    },
    rattles(x,y,many) {
      for (let i=0;i<5;i++) {
        const w=.026+.005*i, h=.021, cx=x+(i-2)*.05, oval=Array.from({length:12},(_,k): Spot=>[cx+h*Math.cos(k*Math.PI/6),y+w*Math.sin(k*Math.PI/6)]);
        if (i<many) chalk.fill(oval);
        chalk.line([...oval,oval[0]!],.007);
      }
    },
    boot(x,y,s,flip=false) {
      const f=flip ? -1 : 1, all: Spot[]=[[-.1,.2],[-.105,-.02],[-.13,-.09],[-.125,-.13],[.17,-.13],[.175,-.075],[.12,-.035],[.03,0],[.005,.05],[.005,.2],[-.1,.2]];
      chalk.line(all.map(([a,b])=>[x+f*a*s,y+b*s]),.012);
      chalk.line([[-.13,-.1],[.17,-.1]].map(([a,b])=>[x+f*a!*s,y+b!*s]),.008);
      for (let i=0;i<4;i++) chalk.line([[x+f*.005*s,y+(.06+.035*i)*s],[x-f*.045*s,y+(.075+.035*i)*s]],.007);
    },
  };
  return chalk;
}

/** Every slate's face. They stand with their backs to the sun, so by day `index.ts` lends them some of the sky's light. */
export const slates: THREE.MeshStandardMaterial[]=[];

/** A slate with a drawing on it. It stands on its lower edge, and is looked at from +z. */
export function slate(wide: number,tall: number,seed: number,draw: (chalk: Chalk) => void): THREE.Group {
  const canvas=document.createElement("canvas"), one=new THREE.Group();
  canvas.width=Math.round(wide*FINE); canvas.height=Math.round(tall*FINE);
  const ink=drawOn(canvas);
  ink.fillStyle="#35313f";
  ink.fillRect(0,0,canvas.width,canvas.height);
  // Old chalk, wiped off with a belly.
  for (let i=0;i<26;i++) {
    ink.fillStyle=i%2 ? "rgba(210,205,225,.028)" : "rgba(10,8,18,.09)";
    ink.beginPath();
    ink.ellipse(canvas.width*speck(i,seed),canvas.height*speck(i,seed+1),canvas.width*(.1+.3*speck(i,seed+2)),canvas.height*.07,.5-speck(i,seed+3),0,7);
    ink.fill();
  }
  ink.strokeStyle="#f3ecda";
  ink.lineCap=ink.lineJoin="round";
  draw(chalkOn(ink,wide,tall,seed));
  const map=new THREE.CanvasTexture(canvas);
  map.colorSpace=THREE.SRGBColorSpace;
  map.anisotropy=8;
  const face=new THREE.MeshStandardMaterial({map,roughness:.85,emissive:0xffffff,emissiveMap:map,emissiveIntensity:0});
  slates.push(face);
  face.onBeforeCompile=echoes(2.2);
  face.customProgramCacheKey=()=>"slate";
  // Split stone, so its edge is not even.
  const edge: THREE.Vector2[]=[];
  for (let i=0;i<40;i++) {
    const turn=i/40*4, side=Math.floor(turn), along=turn-side, by=(speck(i,seed+5)-.5)*.03;
    const [x,y]=([[along-.5,-.5],[.5,along-.5],[.5-along,.5],[-.5,.5-along]] as const)[side]!;
    edge.push(new THREE.Vector2(x*wide*(1+by),(y+.5)*tall*(1+(side===0 ? 0 : by))));
  }
  const body=new THREE.ExtrudeGeometry(new THREE.Shape(edge),{depth:.05,bevelEnabled:true,bevelSize:.012,bevelThickness:.012,bevelSegments:1});
  put(one,body.translate(0,0,-.075),heard(0x3d3947,{},1.2));
  const front=new THREE.ShapeGeometry(new THREE.Shape(edge)), at=front.attributes.position!, uv=front.attributes.uv!;
  for (let i=0;i<at.count;i++) uv.setXY(i,at.getX(i)/wide+.5,at.getY(i)/tall);
  put(one,front,face,0,0,-.009).castShadow=false;
  return one;
}

/** Two reviews of the same hiker, and one of a stone. */
export function reviews(): THREE.Group {
  const one=new THREE.Group();
  const add=(x: number,lean: number,tall: number,seed: number,draw: (chalk: Chalk) => void)=>{
    const slab=slate(.82,tall,seed,draw);
    slab.position.set(x,-.04,.05*Math.abs(x));
    slab.rotation.set(-.13,-.22*x,lean);
    one.add(slab);
  };
  add(-.95,.05,1.16,3,chalk=>{
    // The left foot: heavy. The ground did not care for it.
    chalk.boot(-.02,.2,1.25);
    chalk.line([[-.34,-.06],[-.16,-.05],[-.08,-.13],[.02,-.07],[.1,-.16],[.2,-.06],[.34,-.05]],.013);
    chalk.line([[-.08,-.13],[-.12,-.24],[-.06,-.3]],.01);
    chalk.line([[.1,-.16],[.08,-.26],[.15,-.33]],.01);
    for (const [x,y,to,up] of [[-.27,.02,-.35,.12],[.27,.02,.35,.12],[-.31,-.02,-.38,.0],[.31,-.02,.38,0]] as const) chalk.line([[x,y],[to,up]],.012);
    chalk.rattles(0,-.44,1);
  });
  add(0,-.02,1.32,8,chalk=>{
    // The right foot: late. Four beats, and it comes down between two of them.
    chalk.boot(.18,.33,1,true);
    chalk.line([[-.36,.02],[.36,.02]],.009);
    for (let i=0;i<4;i++) { const x=-.27+.18*i; chalk.line([[x,-.05],[x,.09]],.015); chalk.ring(x,-.12,.03,.009); if (i<3) chalk.fill([[x-.02,-.14],[x+.02,-.14],[x+.02,-.1],[x-.02,-.1]]); }
    // Where it should have been, and where it was.
    chalk.line([[.09,.19],[.09,.13]],.014);
    chalk.line([[.2,.18],[.2,.12],[.17,.15],[.2,.12],[.23,.15]],.014);
    chalk.line([[.1,-.24],[.15,-.28],[.2,-.24]],.012,true);
    chalk.rattles(0,-.5,2);
  });
  add(.95,-.06,1.08,14,chalk=>{
    // A stone fell in the night.
    const stone: Spot[]=[[-.13,.02],[-.09,.12],[.02,.15],[.12,.09],[.14,-.01],[.05,-.08],[-.07,-.07],[-.13,.02]];
    chalk.line(stone.map(([x,y])=>[x-.02,y+.1]),.014);
    for (const x of [-.12,-.02,.08]) chalk.line([[x,.3],[x+.01,.38+.05*speck(Math.round(x*50),4)]],.01);
    // Everybody was moved. This one wept.
    for (const [x,r] of [[0,.2],[0,.27],[0,.34]] as const) chalk.ring(x,-.1,r,.009,Math.PI*1.17,Math.PI*1.83);
    chalk.line([[.26,.2],[.215,.25],[.225,.29],[.26,.275],[.295,.29],[.305,.25],[.26,.2]],.011);
    chalk.rattles(0,-.42,4);
  });
  return one;
}

/** What the Regular follows. There is only one piece on it, and the last picture is of a rock with nobody on it. */
export function program(): THREE.Group {
  return slate(.62,.76,21,chalk=>{
    // Four lines of music. They look like rattles because they are.
    const tune=[[2,4,3,2,3,2,1],[0,2,3,2,2,2],[3,4,5,4,3,2],[5,3,3,4,3]];
    tune.forEach((line,row)=>{
      const y=.3-.115*row;
      chalk.line([[-.26,y-.035],[.26,y-.035]],.005);
      line.forEach((up,i)=>{ const x=-.23+.46*i/6, high=y-.025+.014*up; chalk.fill([[x-.013,high-.01],[x+.013,high-.01],[x+.013,high+.01],[x-.013,high+.01]]); chalk.line([[x+.012,high],[x+.012,high+.045]],.005); });
    });
    // Two notes are only outlines.
    for (const x of [.16,.225]) chalk.ring(x,-.052,.014,.005);
    chalk.line([[-.17,-.31],[-.14,-.23],[.1,-.21],[.15,-.25],[.13,-.31],[-.17,-.31]],.011);
    // Somebody should sit here. A line of small strokes has been waiting for them.
    const sits: Spot[]=[[-.05,-.2],[-.08,-.13],[-.05,-.1],[-.055,-.065],[-.02,-.045],[.015,-.065],[.01,-.1],[.04,-.13],[.02,-.2]];
    for (let i=0;i+1<sits.length;i++) { const [a,b]=[sits[i]!,sits[i+1]!]; chalk.line([a,[a[0]+(b[0]-a[0])*.55,a[1]+(b[1]-a[1])*.55]],.006); }
    chalk.line([[.17,-.18],[.19,-.155],[.225,-.165],[.22,-.195],[.195,-.215],[.195,-.235]],.007,true);
    chalk.fill([[.19,-.265],[.202,-.265],[.202,-.253],[.19,-.253]]);
  });
}

/** The label on the only lamp for miles: put it out, jump, and see. It is signed with a rattle. */
export function label(): THREE.Group {
  return slate(.6,.84,33,chalk=>{
    // The sun, and the giant half over it.
    chalk.ring(-.19,.27,.065,.009);
    for (let i=0;i<8;i++) { const turn=i*Math.PI/4+.2; if (i>1 && i<7) chalk.line([[-.19+.085*Math.cos(turn),.27+.085*Math.sin(turn)],[-.19+.115*Math.cos(turn),.27+.115*Math.sin(turn)]],.008); }
    chalk.fill(Array.from({length:14},(_,i): Spot=>[-.135+.066*Math.cos(i*Math.PI/7),.285+.066*Math.sin(i*Math.PI/7)]));
    chalk.line([[-.02,.27],[.04,.27],[.02,.29],[.04,.27],[.02,.25]],.009);
    // Somebody in the air, with both arms up.
    chalk.ring(.18,.33,.03,.009);
    chalk.line([[.18,.3],[.18,.21]],.011);
    chalk.line([[.1,.32],[.18,.28],[.26,.32]],.01);
    chalk.line([[.12,.17],[.14,.21],[.18,.21],[.22,.21],[.24,.17]],.01);
    for (const x of [.13,.18,.23]) chalk.line([[x,.135],[x,.105]],.007);
    // Where they come down, the ground answers.
    for (const r of [.07,.14,.21,.28]) chalk.ring(0,-.07,r,.009,Math.PI*.04,Math.PI*.96);
    chalk.line([[-.28,-.07],[.28,-.07]],.009);
    chalk.boot(-.03,-.03,.26); chalk.boot(.05,-.03,.26);
    // An eye, wide open.
    chalk.line([[-.13,-.22],[-.05,-.165],[.05,-.165],[.13,-.22],[.05,-.27],[-.05,-.27],[-.13,-.22]],.01,true);
    chalk.ring(0,-.218,.034,.008); chalk.fill([[-.016,-.234],[.016,-.234],[.016,-.202],[-.016,-.202]]);
    chalk.rattles(.12,-.355,5);
  });
}

/** How the moons go across the giant, one behind the other, and a boot on each of them. Whoever drew it has played the Organ, and has a very small belly for it. */
export function moonsCross(): THREE.Group {
  const one=slate(1.7,1.12,47,chalk=>{
    // The giant, with its stripes.
    chalk.ring(0,.02,.47,.013);
    for (const y of [-.3,-.17,-.04,.1,.22,.35]) { const half=Math.sqrt(.47*.47-(y-.02)*(y-.02)); chalk.line([[-half,y],[-.4*half,y+.012],[.4*half,y-.01],[half,y]],.006,true); }
    // The small one is in front, and has already crossed. The great one is still on its way.
    const row=[[-.62,.12,.06],[-.1,.05,.095],[.6,-.03,.15]] as const;
    row.forEach(([x,y,r],i)=>{
      const disc=Array.from({length:18},(_,k): Spot=>[x+r*Math.cos(k*Math.PI/9),y+r*Math.sin(k*Math.PI/9)]);
      chalk.fill(disc);
      chalk.ring(x,y,r,.011);
      // Each of them hums.
      for (const wide of [1.35,1.7]) chalk.ring(x,y,r*wide,.006);
      // The way that it has come.
      for (const up of [-.45,0,.45]) chalk.line([[x+r*1.9,y+up*r],[x+r*(2.5+.5*i),y+up*r]],.007);
      // A boot, for each.
      chalk.boot(x,-.36,.2,i%2===1);
    });
    chalk.rattles(.68,.44,5);
  });
  one.rotation.x=-.12;
  return one;
}
