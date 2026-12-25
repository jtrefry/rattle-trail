// Copyright 2026 James Trefry
// SPDX-License-Identifier: MIT

// What is left of a very old tree: roots that hold on to the ground, bark
// with moss on it, and the splinters of the night that it came down.
import * as THREE from "three";
import type { Ledge } from "../api.ts";
import type { LedgeLook } from "./ledge.ts";
import { between, rings, WAY } from "./ledge-rocks.ts";
import { noise, phone, rise, speck } from "./painter.ts";

const MOSS=new THREE.Color(0x6d8a35);

export function stump({wide,high}: Ledge,look: LedgeLook,seed: number,side: number) {
  const colors=look.layers.map(one=>new THREE.Color(one)), wood=new THREE.Color(look.top), around=phone ? 132 : 210;
  const roots=Array.from({length:8},(_,i)=>({turn:side+.6+(2*Math.PI-1.2)*(i+.25+.5*speck(i,seed))/8,wide:.13+.09*speck(i,seed+1),long:.38+.34*speck(i,seed+2)}));
  const near=(turn: number)=>1-rise(.13,.3,Math.abs(between(turn,side)));
  const root=(turn: number,y: number)=>{
    let most=0;
    // A root is narrow at the ground, and gets lost in the trunk above.
    for (const one of roots) most=Math.max(most,one.long*Math.exp(-((between(turn,one.turn+.05*noise(y*2,one.turn))/(one.wide*(1+.5*y)))**2))*Math.max(0,1-y/2.7)**1.8);
    return most;
  };
  /** Ridges of bark, that split and meet again on their way up. */
  const bark=(turn: number,y: number)=>Math.abs(Math.sin(turn*17+1.5*noise(turn*5+seed,y*.55)+.7*noise(turn*11,y*1.3)));
  /** How high the wood is torn here. It fell away from the side where people climb. */
  const torn=(turn: number)=>{
    const back=rise(1.15,2.5,Math.abs(between(turn,side)));
    return .05+back*(.3+1.35*speck(Math.floor(turn*9.5),seed+4)*Math.abs(Math.sin(turn*9.5*Math.PI))**.7+.25*Math.max(0,noise(turn*21,seed)));
  };
  const many=Math.round(high*(phone ? 3 : 4)), reach=(turn: number,y: number)=>{
    const worn=near(turn);
    return wide+(.2+root(turn,y)+.11*bark(turn,y)+.12*noise(2*Math.sin(turn)+seed,2*Math.cos(turn)+y*.3)+.1*Math.max(0,1-y/1.4)**2)*(1-worn)+worn*WAY;
  };
  const wall=rings(many+3,around,(turn,row)=>{
    // Over the torn edge, and down on the inside of it.
    if (row===many+1) return [wide+.09,high+torn(turn)*.96];
    if (row===many+2) return [wide-.02,high+torn(turn)*.35];
    if (row>many) return [wide-.24,high-.2];
    const y=high*(row/many)**1.12;
    return row===many ? [reach(turn,high),high+torn(turn)] : [reach(turn,y),y];
  },(shade,turn,y,out,row)=>{
    if (row>many) { shade.copy(wood).multiplyScalar(.62+.3*speck(Math.floor(turn*40),seed)-(row===many+2 ? .2 : 0)); return; }
    const worn=near(turn), ridge=bark(turn,y);
    shade.copy(colors[Math.floor(3*speck(Math.floor(turn*17/Math.PI),seed+6))%colors.length]!).multiplyScalar((.5+.62*ridge)*(1-.35*Math.max(0,1-y/.8)));
    // Moss likes the tops of roots, the damp foot, and the side away from the light.
    const damp=(.55*Math.max(0,1-y/2.6)+.32*Math.max(0,Math.cos(turn-side-2.4))+.6*root(turn,y))*(1-worn);
    shade.lerp(MOSS,Math.min(.85,1.5*damp*rise(-.25,.35,noise(turn*8,y*1.7+seed))));
    shade.lerp(wood,.42*worn*(.5+.5*noise(turn*30,y*1.4)));
  },{crease:.9});
  // Years, from the first one in the middle. A few of them were hard.
  const years=phone ? 14 : 26, splits=Array.from({length:7},(_,i)=>({turn:6.28*speck(i,seed+8),wide:.03+.03*speck(i,seed+9),from:.25+.4*speck(i,seed+10)}));
  const floor=rings(years,phone ? 72 : 110,(turn,row)=>{
    const part=1-row/years, out=(wide+.05)*part;
    return [out*(1+.02*noise(3*Math.sin(turn),3*Math.cos(turn)+seed)),high+.012*(row%2)+.02*noise(turn*7,part*5)];
  },(shade,turn,_,__,row)=>{
    const part=1-row/years;
    shade.copy(wood).multiplyScalar((row%2 ? .92 : .68)+.14*speck(row,seed+7)-.25*Math.max(0,1-part/.2));
    for (const one of splits) if (part>one.from) shade.multiplyScalar(1-.55*Math.max(0,1-Math.abs(between(turn,one.turn))/one.wide)*(part-one.from)/(1-one.from));
    shade.lerp(MOSS,.7*rise(.05,.4,noise(turn*3+seed,part*4))*rise(.55,1,part)*(1-near(turn)));
  },{flat:true});
  return [wall,floor];
}

/** Shelves of fungus, the largest of them level with the top. */
export function brackets({wide,high}: Ledge,look: LedgeLook,seed: number,side: number): THREE.BufferGeometry {
  const spots: number[]=[], shades: number[]=[], faces: number[]=[], color=new THREE.Color(), pale=new THREE.Color(0xf0dcb4), dark=new THREE.Color(look.layers[0]!).multiplyScalar(.75), rust=new THREE.Color(0xb56a33);
  const across=phone ? 16 : 26;
  // From the wall over the top to the edge, and back to the wall below: how far out, how high, and how pale.
  const over: [out: number, up: number, pale: number][]=[[0,.26,0],[.3,.25,.12],[.32,.22,.3],[.56,.2,.2],[.58,.165,.45],[.8,.13,.3],[.82,.1,.6],[.95,.045,.9],[1,0,1],[.96,-.035,1],[.7,-.05,.8],[0,-.2,.55]];
  for (let i=0;i<13;i++) {
    const large=i%4===0, turn=side+.75+(2*Math.PI-1.5)*(i+.5*speck(i,seed+3))/13, y=large ? high-.22-.5*speck(i,seed+5) : high*(.18+.62*speck(i,seed)), size=large ? 1.05+.3*speck(i,seed+6) : .28+.5*speck(i,seed+4)**1.5;
    const first=spots.length/3, sin=Math.sin(turn), cos=Math.cos(turn), from=wide+.16;
    for (const [out,up,light] of over) for (let k=0;k<=across;k++) {
      const a=Math.PI*(k/across-.5), wave=1+(.07*Math.sin(k*.9+i)+.04*Math.sin(k*2.1+i*3))*out, x=size*1.2*out*Math.sin(a)*wave, z=size*out*Math.cos(a)*wave;
      spots.push((from+z)*sin+x*cos,y+up*size-.1*size*out*(1-Math.cos(a)),(from+z)*cos-x*sin);
      color.copy(dark).lerp(rust,.7*Math.sin(Math.PI*Math.min(1,light*1.4))).lerp(pale,light*light).multiplyScalar(up<-.04 ? .62 : 1);
      shades.push(color.r,color.g,color.b);
    }
    for (let r=0;r<over.length-1;r++) for (let k=0;k<across;k++) { const p=first+r*(across+1)+k, q=p+across+1; faces.push(p,q,p+1, p+1,q,q+1); }
  }
  const shape=new THREE.BufferGeometry();
  shape.setAttribute("position",new THREE.Float32BufferAttribute(spots,3));
  shape.setAttribute("color",new THREE.Float32BufferAttribute(shades,3));
  shape.setIndex(faces);
  shape.computeVertexNormals();
  return shape;
}
