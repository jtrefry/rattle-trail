// Copyright 2026 James Trefry
// SPDX-License-Identifier: MIT

// The brush that paints suns, planets and moons, in ink and wash. A shader does
// it, so each is as sharp from close by as from far away. It mixes paint and not
// light, so all colors here are used just as they are written.
import type { Body } from "../api.ts";
import { CONTINENTS, HOME, KINDS, OWN, landOf, reachOf } from "./planets.ts";
import type { Seen } from "./planets.ts";

const PLACE=`#version 300 es
  in vec2 corner;
  out vec2 at;
  void main(){at=corner;gl_Position=vec4(corner,0.,1.);}`;
const DRAW=`#version 300 es
  precision highp float;
  uniform float across,radius,seed,kind,own,wet,cold,clouds,craters,cracks,size,bands,storms,ringed,warm;
  uniform vec3 low,high,sea,ice,storm,rings,suns[2],lights[2],noon,pole;
  uniform vec4 places[${CONTINENTS.length}];
  uniform float turns[${CONTINENTS.length}];
  uniform mat3 ground;
  in vec2 at;
  out vec4 drawn;
  const vec3 INK=vec3(.169,.137,.09),PAPER=vec3(.953,.918,.835);
  float speck(vec3 p){p=fract(p*vec3(.1031,.1030,.0973));p+=dot(p,p.yzx+33.33);return fract((p.x+p.y)*p.z);}
  float soft(vec3 p){vec3 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);
    return mix(mix(mix(speck(i),speck(i+vec3(1,0,0)),f.x),mix(speck(i+vec3(0,1,0)),speck(i+vec3(1,1,0)),f.x),f.y),
      mix(mix(speck(i+vec3(0,0,1)),speck(i+vec3(1,0,1)),f.x),mix(speck(i+vec3(0,1,1)),speck(i+vec3(1,1,1)),f.x),f.y),f.z);}
  float hills(vec3 p){float sum=0.,part=.5;for(int i=0;i<5;i++){sum+=part*soft(p);p=p*2.03+7.1;part*=.5;}return sum/.97;}
  /** A line where a value passes a height, as wide everywhere as a pen. */
  float line(float value,float height,float wide){float d=abs(value-height)/max(1e-5,fwidth(value));return 1.-smoothstep(wide*.45,wide*.45+1.,d);}
  /** Long cracks run where two kinds of noise agree. */
  float cracked(vec3 p,float wide){float a=hills(p*1.7+3.)-.5,b=hills(p*4.1+11.)-.5;return max(line(a,0.,wide),.6*line(b,0.,wide*.7)*step(.02,a));}
  /** Round holes, a few large and many small: how much is in shadow here, how much is floor, and where the rim is. */
  vec3 holes(vec3 p,vec3 sun,float wide){
    vec3 found=vec3(0.);
    for(int k=0;k<4;k++){
      // Each has a box of its own, and never leaves it.
      float every=2.3*pow(1.75,float(k));vec3 q=p*every+float(k)*5.3+seed,cell=floor(q),from=q-cell-.34-.32*vec3(speck(cell),speck(cell+1.7),speck(cell+4.2));
      float r=.14+.2*speck(cell+9.),d=length(from),fine=length(fwidth(p))*every*.62;
      if(speck(cell+3.)<.34)continue;
      float inside=smoothstep(r+fine,r-fine,d);
      found.x=max(found.x,inside*smoothstep(.1,.8,dot(from,sun)/r+.35));
      found.y=max(found.y,inside);
      found.z=max(found.z,(1.-smoothstep(wide*.5,wide*.5+1.,abs(d-r)/fine))*(.45+.55*smoothstep(-.6,.5,dot(from,sun)/r)));
    }
    return found;
  }
  /** Above zero on land, by the table of continents. */
  float continents(vec3 g){
    float east=degrees(atan(-g.z,g.x))+${HOME.toFixed(1)},north=degrees(asin(clamp(g.y,-1.,1.))),sum=0.;
    // No coast is as round as the table says.
    east+=15.*(hills(g*3.1+2.)-.5)+7.*(hills(g*9.)-.5);north+=13.*(hills(g*3.3+8.)-.5)+6.*(hills(g*8.+4.)-.5);
    for(int i=0;i<${CONTINENTS.length};i++){
      vec4 one=places[i];float x=mod(east-one.x+540.,360.)-180.,y=north-one.y,t=turns[i];
      x*=cos(radians(clamp(north,-80.,80.)))/max(.3,cos(radians(one.y)));
      vec2 q=vec2(x*cos(t)+y*sin(t),y*cos(t)-x*sin(t))/one.zw;
      sum+=exp(9.*clamp((1.-length(q))*min(one.z,one.w)/12.,-2.,1.5));
    }
    return max(log(sum)/9.,(-north-72.)/12.);
  }
  float hatch(vec2 p,vec2 way,float every,float thick,float n){
    float over=abs(fract(dot(p,way)/every+.4*n)-.5)*every;
    return smoothstep(thick,thick*.35,over);
  }
  void main(){
    vec2 dots=at*across*.5,p=dots/radius;
    float px=1./radius,n0=soft(vec3(dots*.045,seed)),n1=soft(vec3(dots*.35,seed+5.)),pen=clamp(radius/95.,.75,1.9),close=smoothstep(9.,42.,radius);
    // The rim is drawn by hand, and not by a compass.
    float turn=atan(p.y,p.x),wob=1.+.006*sin(3.*turn+seed*7.)+.004*sin(5.*turn+seed*3.),r=length(p)*wob;
    vec4 paint=vec4(0.);
      // ---- Its rings ----
    float over=0.,ringShade=0.;vec4 band=vec4(0.);
    if(ringed>.5){
      float z=-(pole.x*p.x+pole.y*p.y)/max(.05,pole.z),far=length(vec3(p,z));
      float inside=smoothstep(1.24,1.24+px*2.,far)*smoothstep(2.12,2.12-px*2.,far);
      float gap=smoothstep(.028,.018,abs(far-1.8)),tone=.55+.45*sin(far*34.)*sin(far*13.+1.);
      // The planet stands in the light of its own rings.
      vec3 here=vec3(p,z);float along=dot(here,suns[0]);
      float shade=step(along,0.)*smoothstep(1.02,.96,length(here-along*suns[0]));
      band.rgb=mix(PAPER,mix(rings,rings*.62,tone*.55+.25*n0),.8);
      band.rgb=mix(band.rgb,vec3(.2,.19,.3),.55*shade);
      float edge=max(max(line(far,1.24,pen),line(far,2.12,pen)),max(line(far,1.77,pen*.7),line(far,1.83,pen*.7)));
      edge=max(edge,close*.45*max(line(far,1.42,pen*.5),max(line(far,1.55,pen*.5),line(far,1.98,pen*.5))));
      band.a=max(inside*(1.-gap),edge*step(far,2.2)*step(1.2,far));
      band.rgb=mix(band.rgb,INK,edge*.85);
      over=z>(r<1. ? sqrt(max(0.,1.-r*r)) : -9.) ? 1. : 0.;
      if(r>1.)over=1.;
    }
    if(r<1.+px*pen*2.){
      float z=sqrt(max(.0004,1.-min(r*r,.9996)));
      vec3 n=normalize(vec3(p,z)),g=ground*n;
      float north=g.y,h,ink=0.,pool=0.,glow=0.;
      vec3 color,noise=g*size+seed*3.7;
      // ---- What it is made of ----
      if(kind<.5){
        h=hills(noise*1.6);
        float patchy=smoothstep(.42,.6,h+.05*(n1-.5));
        color=mix(low,high,.25+.75*patchy);
        ink=max(ink,.55*close*line(h,.51,pen*.8));
        pool=.5*smoothstep(.05,0.,abs(h-.51));
        if(craters>0.){vec3 hole=holes(g,ground*suns[0],pen);color=mix(color,color*.9,hole.y);color=mix(color,low*.62,hole.x*.75);ink=max(ink,close*hole.z*(.35+.55*craters));}
        if(cracks>0.)ink=max(ink,close*cracks*.8*cracked(noise,pen));
        if(cracks>.85)color=mix(color,low*.75,.35*smoothstep(.06,0.,abs(hills(noise*1.7+3.)-.5)));
        if(cold>0.){float cap=abs(north)+.09*(hills(g*5.)-.5);color=mix(color,ice,smoothstep(1.-cold-.008,1.-cold+.008,cap));ink=max(ink,close*.7*line(cap,1.-cold,pen));}
      }else if(kind<1.5){
        // Nothing to see but weather, drawn out along the winds.
        vec3 w=vec3(g.x,g.y*3.2+.9*abs(g.y)*g.y,g.z)*1.5+seed;w+=.8*(hills(w)-.5);
        h=hills(w*1.4);color=mix(low,high,smoothstep(.33,.62,h));
        ink=close*.4*max(line(h,.47,pen*.8),line(h,.58,pen*.6));pool=.4*smoothstep(.04,0.,abs(h-.47));
      }else if(kind<2.5){
        float bend=(hills(vec3(g.x*2.2,g.y*7.,g.z*2.2)+seed)-.5),lat=asin(clamp(north,-1.,1.))/1.5708+.035*bend*smoothstep(1.,.75,abs(north))+.012*sin(atan(g.z,g.x)*7.+seed);
        float s=sin(lat*3.1416*bands+seed)+clouds*.9*sin(lat*3.1416*bands*.57+seed*3.);h=smoothstep(-.35,.35,s+.5*(hills(vec3(g.x*1.5,g.y*16.,g.z*1.5)+seed)-.5));
        color=mix(low,high,h);
        color=mix(color,mix(low,high,.5),smoothstep(.7,.95,abs(lat))*.7);
        ink=close*.5*line(s+.5*bend,-.1,pen*.8)*smoothstep(.25,.6,hills(g*3.+2.)+.1);
        pool=.35*smoothstep(.3,0.,abs(s));
        if(storms>.5){
          float east=atan(-g.z,g.x)-.55,wide=asin(clamp(north,-1.,1.))+.36;vec2 q=vec2(atan(sin(east),cos(east))/.3,wide/.15);float d=length(q);
          color=mix(color,storm,smoothstep(1.05,.9,d)*(.75+.25*sin(d*9.+atan(q.y,q.x))));
          ink=max(ink,close*max(line(d,1.,pen),.6*line(d+.08*atan(q.y,q.x),.6,pen*.7)));
          color=mix(color,high,smoothstep(1.5,1.2,d)*smoothstep(1.,1.15,d)*.8);
        }
      }else if(kind<3.5){
        float rough=hills(noise*1.7),fine=hills(noise*5.+3.),level=.36+.26*wet;
        // How high the ground is over the water, about 0 at the shore.
        h=own==1. ? continents(g)+.25*(fine-.5) : (rough-level)*5.;
        float dry=smoothstep(-.012,.012,h),tall=smoothstep(.35,1.05,h+1.6*(fine-.5));
        vec3 land=mix(low,high,tall),water=mix(sea,mix(sea,PAPER,.45),smoothstep(-.45,-.02,h)*.8);
        float shore=line(h,0.,pen*1.15),frost=0.;
        if(own==1.){
          // Green where it rains, sand where it does not, and dark woods up north.
          float lat=abs(degrees(asin(north))),sand=smoothstep(9.,16.,lat)*smoothstep(37.,27.,lat)*smoothstep(.36,.6,rough+.12);
          land=mix(mix(low,low*.78,smoothstep(42.,58.,lat)),high,max(sand*.95,.35*tall));
        }else if(own==2.){
          // One side has burned for ever, and the other has never been warm. Everybody lives between.
          float day=dot(g,noon)+.12*(rough-.5);
          float burn=smoothstep(.16,.34,day),freeze=smoothstep(-.14,-.3,day);
          float dunes=close*line(sin(day*46.+5.*(rough-.5)),0.,pen*.7)*burn*.55;
          land=mix(low*vec3(.72,.95,.8),low,tall);
          land=mix(land,mix(high,vec3(.93,.72,.42),fine),burn);
          land=mix(land,mix(ice,vec3(.66,.79,.88),smoothstep(.45,.6,rough)),freeze);
          dry=max(dry,max(burn,0.));shore*=1.-burn;
          water=mix(water,ice,freeze);
          frost=freeze;ink=max(ink,max(dunes,close*freeze*.7*cracked(noise,pen*.9)));
          ink=max(ink,close*.7*max(line(day,.25,pen),line(day,-.22,pen)));
          pool=max(pool,.6*max(smoothstep(.05,0.,abs(day-.25)),smoothstep(.05,0.,abs(day+.22))));
        }else if(own==3.){
          // All of it freezes, and all of it flowers.
          float lie=smoothstep(.1,-.1,warm-1.1*rough+.1*(fine-.5)-.0);
          vec3 meadow=mix(low,high,smoothstep(.52,.6,fine));
          land=mix(meadow,ice,lie);water=mix(water,mix(ice,vec3(.62,.78,.88),.55),lie);
          frost=lie;ink=max(ink,close*lie*(1.-dry)*.7*cracked(noise,pen*.8));
          ink=max(ink,close*.5*line(warm-1.1*rough+.1*(fine-.5),0.,pen*.8));
        }else if(own==4.){
          land=mix(low,high,smoothstep(.4,.62,fine));
          // Moss, and what the moss does when the light goes.
          float moss=smoothstep(.5,.6,hills(noise*3.+9.));land=mix(land,vec3(.27,.45,.45),moss*.7);
          glow=close*moss*smoothstep(.62,.8,soft(g*radius*.34+4.))+.5*close*line(h,0.,pen);
        }else if(own==5.){
          // Woods from shore to shore, on top of other woods.
          land=mix(low,high,smoothstep(.36,.66,fine));
          vec3 q=g*13.;float crowns=soft(q)*.6+soft(q*2.1)*.4;ink=max(ink,close*dry*.5*line(crowns,.56,pen*.7)*smoothstep(.35,.55,rough));
        }else if(own==6.){
          land=mix(low,high,smoothstep(.3,.62,rough+.35*(fine-.5)));
          ink=max(ink,close*dry*.75*max(cracked(noise*1.3,pen),.5*line(fine,.56,pen*.6)));
        }else land=mix(low,high,tall);
        color=mix(water,land,dry);
        ink=max(ink,shore*mix(.6,.95,close));
        // The brush leaves more paint at the shore, on the wet side.
        pool=max(pool,.8*(1.-dry)*smoothstep(.22,0.,-h));
        // Mountains are a few short strokes.
        ink=max(ink,close*dry*(1.-frost)*smoothstep(.62,.8,tall)*.55*line(fine,.6,pen*.7)*float(own!=2.));
        if(own!=2. && own!=3.){
          // Water shows its swell.
          float swell=line(sin(asin(clamp(north,-1.,1.))*52.+4.*(rough-.5)),0.,pen*.45)*smoothstep(.46,.62,soft(g*6.+2.));
          ink=max(ink,close*(1.-dry)*.32*swell*smoothstep(-.12,-.3,h));
        }
        if(cold>0.){float cap=abs(north)+.13*(rough-.5)+(north<0. ? .02 : -.01);float on=smoothstep(1.-cold*.55-.01,1.-cold*.55+.01,cap);color=mix(color,ice,on);ink=max(ink*(1.-on),close*.75*line(cap,1.-cold*.55,pen));pool*=1.-on;}
        if(clouds>0.){
          vec3 w=vec3(g.x,g.y*2.1,g.z)*2.1+seed*2.+4.;w+=.9*(hills(w*.8)-.5);float puff=hills(w),from=.72-.26*clouds;
          float cover=smoothstep(from,from+.05,puff);
          color=mix(color,vec3(.985,.975,.95),cover*.93);
          ink=mix(ink,ink*.12,cover);pool*=1.-cover;
          ink=max(ink,close*.55*line(puff,from+.02,pen*.8)*smoothstep(.3,.55,n0+.15));
          color=mix(color,color*.86,.5*smoothstep(from-.035,from,puff)*(1.-cover));
          glow*=1.-cover;
        }
      }else{
        // A sun boils, and has spots.
        vec3 q=noise*3.2;q+=2.6*(vec3(hills(q),hills(q+7.),hills(q+13.))-.5);
        h=hills(q*2.2);
        color=mix(mix(high,low,.34),high,smoothstep(.3,.56,h));
        color=mix(color,vec3(1.,.97,.86),.6*smoothstep(.56,.72,h)+.3*smoothstep(.75,.1,r));
        float spot=hills(g*2.3+seed*5.)-.09*abs(north);
        color=mix(color,low*.7,smoothstep(.655,.7,spot));
        color=mix(color,mix(high,low,.7),.6*smoothstep(.62,.655,spot)*(1.-smoothstep(.655,.7,spot)));
        // Its fire is short strokes, and no shore.
        ink=close*max(.2*line(h,.42,pen*.6)*smoothstep(.5,.62,soft(g*17.)),.6*line(spot,.665,pen*.8));
        pool=.3*smoothstep(.06,0.,abs(h-.42));
      }
      // ---- A brush, on paper ----
      color=mix(color,color*color*.92,pool*.75);
      color=mix(color,PAPER,.13+.16*n0*(1.-pool));
      color*=.97+.06*n1;
      // ---- Its light, and its dark ----
      float lit=0.;vec3 tint=vec3(0.);
      for(int i=0;i<2;i++){
        float strong=lights[i].r+lights[i].g+lights[i].b;
        if(strong<.01)continue;
        float s=smoothstep(-.1,.14,dot(n,suns[i])+.07*(n0-.5));
        lit+=s;tint+=s*lights[i];
      }
      if(kind>3.5)lit=1.,tint=vec3(1.);
      float dark=1.-min(1.,lit);
      if(lit>.01)color*=mix(vec3(1.),tint/lit,.5);
      // Rounder toward the rim, and a bright place that the brush went round.
      color*=1.-.28*smoothstep(.55,1.,r);
      color=mix(color,vec3(1.,.985,.95),.3*min(1.,lit)*pow(max(0.,dot(n,normalize(suns[0]+vec3(0.,.1,.9)))),9.));
      vec3 night=mix(color*vec3(.3,.32,.5),vec3(.115,.12,.235),.45);
      color=mix(color,night,dark*.8);
      vec2 way=normalize(suns[0].xy+vec2(.001,.0012));
      float strokes=hatch(dots+3.*n0,normalize(vec2(1.,1.25)),clamp(radius/22.,3.6,7.5),clamp(radius/150.,.7,1.15),n0);
      float crossed=hatch(dots+3.*n0,normalize(vec2(1.,-.9)),clamp(radius/22.,3.6,7.5),clamp(radius/170.,.6,1.05),n0);
      float most=smoothstep(.25,.6,dark);
      ink=max(ink*(1.-.35*dark),close*(.42*most*strokes+.26*smoothstep(.8,1.,dark)*crossed*smoothstep(.3,-.5,dot(n.xy,way))));
      color=mix(color,INK,clamp(ink,0.,1.)*.88);
      color=mix(color,vec3(.55,.98,.86),glow*dark*.85);
      if(ringed>.5){
        // Its rings throw a thin shadow on it.
        float t=-dot(n,pole)/dot(suns[0],pole);float far=length(n+t*suns[0]);
        color*=1.-.42*step(0.,t)*smoothstep(1.24,1.28,far)*smoothstep(2.12,2.06,far)*(1.-dark);
      }
      float rim=smoothstep(1.+px*.8,1.-px*.8,r);
      paint=vec4(color,rim);
      float edge=1.-smoothstep(pen*.55,pen*.55+1.1,abs(r-1.)*radius/(.75+.6*n0));
      paint=mix(paint,vec4(INK,1.),edge*.92);
    }
    if(ringed>.5)paint=over>.5 || paint.a<.5 ? mix(paint,vec4(band.rgb,1.),band.a) : paint;
    drawn=vec4(paint.rgb*paint.a,paint.a);
  }`;

/** A color as three numbers from 0 to 1. */
const mixed=(color: string)=>[1,3,5].map(i=>Number.parseInt(color.slice(i,i+2),16)/255);
const radians=(degrees: number)=>degrees*Math.PI/180;

type Sheet=OffscreenCanvas | HTMLCanvasElement;

/**
 * Somebody who paints one body after the other, each on the same sheet. When
 * the graphics card has started again, they take a new one. The answer is null
 * where a browser has nothing to paint with.
 */
export function createPainter<Paper extends Sheet>(take: () => Paper) {
  let sheet=take(), brush=createBrush(sheet);
  return (body: Body,seen: Seen): Paper | null=>{
    if (brush && !brush(body,seen)) {
      sheet=take();
      brush=createBrush(sheet);
      brush?.(body,seen);
    }
    return brush && sheet;
  };
}

/** What a body is painted with. It says whether anything came of it. */
function createBrush(canvas: Sheet) {
  const gl=canvas.getContext("webgl2",{premultipliedAlpha:true}) as WebGL2RenderingContext | null;
  if (!gl) return null;
  const program=gl.createProgram();
  for (const [type,source] of [[gl.VERTEX_SHADER,PLACE],[gl.FRAGMENT_SHADER,DRAW]] as const) {
    const shader=gl.createShader(type)!;
    gl.shaderSource(shader,source);
    gl.compileShader(shader);
    gl.attachShader(program,shader);
  }
  gl.linkProgram(program);
  if (!gl.getProgramParameter(program,gl.LINK_STATUS)) return null;
  gl.useProgram(program);
  gl.bindBuffer(gl.ARRAY_BUFFER,gl.createBuffer());
  // One triangle that is larger than the sheet.
  gl.bufferData(gl.ARRAY_BUFFER,new Float32Array([-1,-1,3,-1,-1,3]),gl.STATIC_DRAW);
  const corner=gl.getAttribLocation(program,"corner"), places=new Map<string, WebGLUniformLocation | null>();
  gl.enableVertexAttribArray(corner);
  gl.vertexAttribPointer(corner,2,gl.FLOAT,false,0,0);
  const find=(name: string)=>{ if (!places.has(name)) places.set(name,gl.getUniformLocation(program,name)); return places.get(name)!; };
  const number=(name: string,value: number)=>gl.uniform1f(find(name),value), vectors=(name: string,values: number[])=>gl.uniform3fv(find(name),values);
  gl.uniform4fv(find("places"),CONTINENTS.flatMap(([east,north,wide,high])=>[east,north,wide,high]));
  gl.uniform1fv(find("turns"),CONTINENTS.map(one=>radians(one[4])));

  const dot=new Uint8Array(4);

  return (body: Body,{radius,yaw,tilt,turned,suns,warm}: Seen)=>{
    const land=landOf(body), across=2*Math.ceil(radius*reachOf(body)+3);
    if (canvas.width!==across) canvas.width=canvas.height=across;
    gl.viewport(0,0,across,across);
    let seed=0;
    for (const letter of body.id) seed=(seed*31+letter.charCodeAt(0))%97;
    for (const name of ["wet","cold","clouds","craters","cracks","bands"] as const) number(name,land[name] ?? 0);
    for (const name of ["low","high","sea","ice","storm","rings"] as const) vectors(name,mixed(land[name] ?? "#000000"));
    number("across",across); number("radius",radius); number("seed",seed/9.7); number("size",land.size ?? 1); number("warm",warm);
    number("kind",KINDS.indexOf(land.kind)); number("own",land.own ? OWN.indexOf(land.own)+1 : 0);
    number("storms",land.storm ? 1 : 0); number("ringed",land.rings ? 1 : 0);

    // The map lies flat, with y up out of it, and we look at it from above and in front.
    const cy=Math.cos(yaw), sy=Math.sin(yaw), ct=Math.cos(tilt), st=Math.sin(tilt), lean=radians(land.leans ?? 0), cl=Math.cos(lean), sl=Math.sin(lean), t=2*Math.PI*turned, cs=Math.cos(t), ss=Math.sin(t);
    /** From the map to the sheet: across, up, and toward us. */
    const seen=(x: number,y: number,z: number)=>{ const near=x*sy+z*cy; return [x*cy-z*sy,y*ct-near*st,y*st+near*ct]; };
    /** From the map to the ground, which leans over and has turned. */
    const ground=(x: number,y: number,z: number)=>{ const a=x*cl-y*sl; return [a*cs-z*ss,x*sl+y*cl,a*ss+z*cs]; };
    gl.uniformMatrix3fv(find("ground"),false,[[1,0,0],[0,1,0],[0,0,1]].flatMap(([x,y,z])=>{ const near=z!*ct-y!*st; return ground(x!*cy+near*sy,y!*ct+z!*st,near*cy-x!*sy); }));
    vectors("pole",seen(sl,cl,0));
    const ways=suns.slice(0,2).map(({x,z})=>{ const far=Math.hypot(x,z) || 1; return [x/far,0,z/far] as const; });
    // Two suns share the work, and each leaves some of its color.
    const lights=suns.slice(0,2).map(({light})=>mixed(light).map(part=>part+(1-part)*(suns.length>1 ? .35 : .7)));
    vectors("suns",[...ways.flatMap(way=>seen(...way)),0,0,0,0,0,0].slice(0,6));
    vectors("lights",[...lights.flat(),0,0,0,0,0,0].slice(0,6));
    // A world that never turns is made by where its sun stands.
    vectors("noon",ways[0] ? ground(...ways[0]) : [0,0,0]);
    gl.drawArrays(gl.TRIANGLES,0,3);
    // Looking at one dot waits until the paint is on the sheet. Without that, a sheet of a new size sometimes comes back empty.
    gl.readPixels(0,0,1,1,gl.RGBA,gl.UNSIGNED_BYTE,dot);
    return !gl.isContextLost();
  };
}
