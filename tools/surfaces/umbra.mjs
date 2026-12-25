// Copyright 2026 James Trefry
// SPDX-License-Identifier: MIT

// What grows on Umbra wears these. The light there is pale by day, and gone in
// the evening, so nothing has needed a strong color. What it has is ribs, nets
// and edges: all of it is made to catch a sound.

/** Gray for the height of a scan. */
const high=scan=>`vec4 paint(vec2 at){return vec4(vec3(texture(${scan}_high,at).r),1.);}`;

/** Threads that hang from the top, and never quite straight. */
const THREADS=`
  /** One layer of threads: how much of one is here, and how light it is. */
  vec2 threads(vec2 at,float many,float reach,float wide,float seed){
    float down=1.-at.y,bend=.030*(soft(at,vec2(5.,3.),seed)-.5)+.016*(soft(at,vec2(13.,7.),seed+3.)-.5);
    float x=(at.x+bend*rise(0.,.3,down))*many,here=0.,pale=0.;
    for(int k=-1;k<=1;k++){
      float i=mod(floor(x)+float(k),many),off=x-floor(x)-float(k)-.5-.55*(hash(vec2(i,seed))-.5);
      float ends=reach*(.42+.58*hash(vec2(i,seed+7.))),t=down/ends;
      if(t>1.)continue;
      float thick=wide*many*(1.-.75*t*t)*(.6+.8*hash(vec2(i,seed+11.)));
      // Short hairs stand out on both sides, and point down.
      float d=abs(off),run=at.y*(70.+30.*hash(vec2(i,seed+2.)))+d*(5.+3.*hash(vec2(i,seed+4.)))+2.*soft(at,vec2(40.,24.),seed)+(off<0.?.5:0.),comb=abs(fract(run)-.5);
      // No two of them are as long, and many are missing.
      float hair=step(d,(.05+.5*hash(vec2(floor(run)+(off<0.?.5:0.),i+seed)))*(1.-.7*t))*rise(.24,.08,comb);
      float one=max(rise(thick,thick*.55,d),hair*.9);
      if(one>here){here=one;pale=.35+.5*t+.3*(hash(vec2(i,seed+5.))-.5)-.25*rise(0.,thick,d)*step(d,thick);}
    }
    return vec2(here,pale);
  }`;

export default {
  // ---- The lamplighter, all on one picture ----

  // On the left the husk of a lantern, unrolled: five leaves that have grown
  // together, with their tips at the bottom. Then the leaf that it all grows
  // from, a stalk, and below that a seed.
  "lamp-cut":{size:[1024,512],good:.86,scans:{leaf:"LeafSet015@2k"},paint:`
    vec4 husk(vec2 p){
      p+=.006*vec2(soft(p,vec2(17.,11.),1.)-.5,soft(p,vec2(13.,15.),2.)-.5);
      float five=p.x*5.,n=floor(five),s=fract(five)-.5,v=p.y,aside=abs(s);
      float half_=.5*pow(clamp(v/.36,0.,1.),.72)*(1.+.05*sin(v*90.+n*2.));
      if(v>.36)half_=.51;
      // The ribs: one down the middle of each leaf, and one where two of them meet.
      float rib=rise(.075,.03,aside/(.35+.65*v));
      if(v>.33)rib=max(rib,rise(.05,.015,.5-aside));
      float along=(v+aside*.36)*8.5+.3*soft(p,vec2(9.,5.),5.),side=rise(.13,.04,abs(fract(along)-.5))*(1.-.35*aside);
      vec3 net=grains(vec2(p.x,p.y+aside*.1),vec2(60.,17.),6.);float mesh=rise(.16,.04,net.y-net.x);
      float rim=v<.36?rise(.06,.015,half_-aside):0.,vein=max(max(rib,rim),max(side*.85,mesh*.62));
      // Between the veins it is as thin as paper, and here and there it has gone.
      float old=soft(p,vec2(7.,4.),9.),gone=step(.8-.22*old*rise(.7,.1,v),net.z)*(1.-rise(.1,.3,vein))*rise(.86,.7,v);
      vec3 paper=mix(mix(hex(0xf6dcae),hex(0xe0a89c),rise(.05,.6,v)),hex(0x9a8aa6),rise(.72,1.,v));
      paper*=.86+.22*cloudy(p,vec2(12.,8.),4.);
      vec3 c=mix(paper,mix(hex(0x8a5a5c),hex(0x54405e),rise(.3,.95,v)),vein);
      return vec4(c,step(aside,half_)*(1.-gone));
    }
    vec4 paint(vec2 at){
      if(at.x<.5)return husk(vec2(at.x*2.,at.y));
      if(at.x<.86){
        vec2 p=vec2((at.x-.52)/.32,at.y),q=vec2(mix(.022,.328,p.x),mix(.548,.982,p.y));
        vec3 l=texture(leaf,q).rgb;float g=light(l),wide=light(textureLod(leaf,q,4.6).rgb),vein=rise(.015,.09,wide-g);
        // Dark, as deep as a cup, and the veins pale: what an ear is on the inside.
        vec3 c=ramp(rise(.3,.72,g),hex(0x3a3a5a),hex(0x76729a),hex(0xb0a4bc));
        c=mix(c,hex(0xd8b4ac),vein*.85);
        c=mix(c,hex(0xc08a86),.5*rise(.32,.5,abs(p.x-.5))*rise(.05,.3,p.y));
        return vec4(c,texture(leaf_mask,q).r*step(0.,p.x)*step(p.x,1.));
      }
      vec2 p=vec2(clamp((at.x-.88)/.12,0.,1.),at.y);
      if(p.y>.5){
        float line=soft(vec2(p.x,p.y*.25),vec2(9.,6.),3.),dots_=grains(p,vec2(9.,34.),4.).x;
        return vec4(mix(hex(0x66586e),hex(0xc8b0b6),line*.75+.25*rise(.3,.1,dots_)),1.);
      }
      // The seed. It is wrinkled, and it is all light.
      vec3 w=grains(vec2(p.x,p.y*2.),vec2(6.,7.),8.);
      return vec4(mix(hex(0xb8763c),hex(0xffe9b4),rise(.02,.3,w.y-w.x)*(.75+.25*soft(p,vec2(20.),2.))),1.);
    }`},

  // ---- The moss of the Quiet ----

  // Cushions of small stars. Whatever is said to them, they keep.
  moss:{size:[768,768],good:.66,scans:{moss:"Moss003"},paint:`vec4 paint(vec2 at){
    float l=light(texture(moss,at).rgb),wide=light(textureLod(moss,at,6.).rgb),fine=l/max(.02,wide);
    float patch_=cloudy(at,vec2(4.),2.);
    vec3 c=ramp(rise(.35,1.75,fine),hex(0x20303a),hex(0x6d8a82),hex(0xd4dcc0));
    // Some of it is older, and has gone the color of ash.
    c=mix(c,vec3(light(c))*vec3(1.08,1.,1.1),rise(.42,.8,patch_)*.6);
    return vec4(c*(.62+.38*texture(moss_shade,at).r),1.);}`},
  "moss-bump":{size:[512,512],good:.86,scans:{moss:"Moss003"},paint:high("moss")},

  // What hangs from it. The left edge fits the right one, so it can go all the way round.
  "strands-cut":{size:[1024,512],good:.8,paint:`${THREADS}
    vec4 paint(vec2 at){
      vec3 c=vec3(0.);float a=0.;
      for(int k=0;k<4;k++){
        float n=float(k);
        vec2 one=threads(at,mix(46.,22.,n/3.),mix(.55,1.,n/3.),mix(.0030,.0042,n/3.),20.+n*9.);
        vec3 tint=ramp(clamp(one.y*(.45+.2*n),0.,1.),hex(0x1c2c34),hex(0x64827a),hex(0xc6cfb4));
        if(one.x>.3){c=mix(c,tint,rise(.3,.6,one.x));a=max(a,rise(.3,.6,one.x));}
      }
      // At the very top it is still a cushion, and not yet threads.
      float top=rise(.93,.985,at.y+.05*(soft(at,vec2(40.,4.),4.)-.5));
      return vec4(mix(c,hex(0x3c545a)*(.6+.8*soft(at,vec2(120.,60.),2.)),top),max(a,top));}`},

  // An old trunk, furrowed, with moss in every furrow.
  bark:{size:[512,768],good:.68,scans:{bark:"pine_bark"},paint:`vec4 paint(vec2 at){
    float l=light(texture(bark,at).rgb),deep=texture(bark_high,at).r,low=rise(.55,.25,deep)*rise(.35,.6,cloudy(at,vec2(5.,7.),3.));
    vec3 c=ramp(rise(.05,.62,l),hex(0x241f30),hex(0x685a6e),hex(0xb8a6b0));
    c=mix(c,ramp(rise(.05,.4,l),hex(0x22363a),hex(0x57766e),hex(0x9cae94)),low*.8);
    return vec4(c*(.5+.5*texture(bark_shade,at).r),1.);}`},
  "bark-bump":{size:[384,576],good:.86,scans:{bark:"pine_bark"},paint:high("bark")},
};
