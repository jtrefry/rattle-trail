// Copyright 2026 James Trefry
// SPDX-License-Identifier: MIT

// What Plume is covered in, as far as it is done: the great leaves that carry
// people, the breath-pods, and what grows on something very old. Air is thick
// there, so everything is thin, wide, and full of veins, to hold on to it.

/**
 * One leaf from a scan, seen from below, where its veins stand out. Its parts,
 * in shares of the picture: a great leaf on the left half, then a strip for the
 * skin of a pod, and right of that a small leaf above a piece of stalk.
 */
const LEAF=`
  /** The middle rib leans a little. This stands it up straight. */
  vec2 leafy(vec2 q){return vec2(.2475+.0195*q.y*q.y+(q.x-.5)*.43,mix(.128,.912,q.y));}
  /** The skin of a pod, between two ribs. The veins from both sides meet in the middle, not quite tidily. */
  vec2 podded(vec2 q){float s=q.x<.5?q.x:q.x-1.;return vec2(.254+s*.235,mix(.265,.70,q.y)+(q.x<.5?0.:.011));}
  float edge(vec2 p){return rise(.35,.65,texture(leaf_mask,p).r);}
  /** 1 at the edge of the leaf, and 0 well inside it. */
  float thin(vec2 p){
    float m=0.;
    for(int k=1;k<=5;k++)for(int i=0;i<16;i++){float a=(float(i)+.37*float(k))*.3927;m+=textureLod(leaf_mask,p+.012*float(k)*vec2(cos(a),sin(a)),3.).r;}
    return rise(1.,.45,m/80.);
  }
  /** The great veins, and the net between them. */
  vec2 veins(vec2 p){
    float near=light(textureLod(leaf,p,.4).rgb),middle=light(textureLod(leaf,p,3.2).rgb),wide=light(textureLod(leaf,p,5.4).rgb);
    return vec2(rise(.05,.2,middle-wide),rise(.012,.085,near-middle));
  }
  /** Lines that run along a stalk. */
  float fibers(vec2 q){return cloudy(q*vec2(1.,.25)+vec2(.02*soft(q,vec2(3.,6.),2.),0.),vec2(14.,3.),4.);}
  const int GREAT=0,POD=1,SMALL=2,STALK=3;
  /** Which part this is, and where in it. */
  int part(vec2 at,out vec2 q){
    if(at.x<.5){q=vec2(at.x*2.,at.y);return GREAT;}
    if(at.x<.75){q=vec2(at.x*4.-2.,at.y);return POD;}
    q=vec2(at.x*4.-3.,fract(at.y*2.));
    return at.y>.5?SMALL:STALK;
  }
  float within(vec2 q){return step(.008,q.x)*step(q.x,.992)*step(.004,q.y)*step(q.y,.996);}`;

export default {
  "leaf-cut":{size:[1024,1024],good:.86,scans:{leaf:"Leaf001@2k"},paint:`${LEAF}
    vec4 paint(vec2 at){
      vec2 q;int which=part(at,q);
      if(which==STALK){float f=fibers(q);return vec4(ramp(f,hex(0x4a4a1e),hex(0x86843c),hex(0xc9c27c))*(.75+.35*rise(.0,.35,q.x)*rise(1.,.65,q.x)),1.);}
      vec2 p=which==POD?podded(q):leafy(q),v=veins(p);
      // Beside the edge there is only the edge, and no vein.
      if(which!=POD)v*=rise(1.,.8,thin(p));
      float grain_=light(textureLod(leaf,p,.4).rgb)/max(.05,light(textureLod(leaf,p,4.).rgb));
      if(which==POD){
        // Pale and nearly empty between the veins, and rosy at the top.
        vec3 c=mix(hex(0x9fcf9c),hex(0xe8dca6),rise(.3,.95,q.y+.25*(cloudy(at,vec2(9.),3.)-.5)));
        c=mix(c,hex(0xe39a86),rise(.8,1.,q.y)*.6);
        float rib=rise(.07,.02,min(q.x,1.-q.x)),line=max(max(v.x,v.y*.75),rib);
        c=mix(c*(.6+.4*grain_),hex(0x4f7a4a),line*.75);
        return vec4(c,clamp(.4+.55*line+.1*rise(.85,1.,q.y)+.12*rise(.2,0.,q.y),0.,1.));
      }
      float rim=thin(p),age=cloudy(at,vec2(7.),3.),spot=rise(.63,.75,cloudy(at,vec2(38.),6.));
      if(which==SMALL){
        vec3 c=mix(hex(0x2f6a34),hex(0x7fae48),.25+.6*age+.3*rim);
        c=mix(c*(.45+.55*grain_),hex(0xc6da88),v.x*.8+v.y*.3);
        return vec4(c,edge(p)*within(q));
      }
      // It has let go of the tree, so what was green is gone: gold inside, then red, then brown.
      float old=clamp(rim*.85+1.3*(age-.5),0.,1.);
      vec3 c=ramp(old,hex(0xd8a93c),hex(0xcf6a24),hex(0x7c2a1c));
      c=mix(c,hex(0x8ea03c),rise(.42,.2,age)*rise(.26,.0,abs(q.x-.5))*.55);
      c*=.38+.62*grain_;
      c=mix(c,hex(0x4e2415),spot*.55);
      c=mix(c,hex(0xf6dc9a),clamp(v.x*.9+v.y*.35,0.,1.));
      return vec4(c,edge(p)*within(q));
    }`},
  "leaf-bump":{size:[512,512],good:.88,scans:{leaf:"Leaf001@2k"},paint:`${LEAF}
    vec4 paint(vec2 at){
      vec2 q;int which=part(at,q);
      if(which==STALK)return vec4(vec3(.2+.6*fibers(q)),1.);
      vec2 p=which==POD?podded(q):leafy(q);
      float inside=which==POD?1.:rise(1.,.8,thin(p));
      return vec4(vec3(clamp(.45+1.5*inside*(light(textureLod(leaf,p,1.).rgb)-light(textureLod(leaf,p,5.5).rgb)),0.,1.)),1.);
    }`},
  // How much light comes through: most between the veins, and near the edge.
  "leaf-share":{size:[512,512],good:.8,scans:{leaf:"Leaf001@2k"},paint:`${LEAF}
    vec4 paint(vec2 at){
      vec2 q;int which=part(at,q);
      if(which==STALK)return vec4(0.,0.,0.,1.);
      vec2 p=which==POD?podded(q):leafy(q),v=veins(p);
      float age=cloudy(at,vec2(7.),3.),share=which==POD?.95:.45+.5*thin(p)-.3*rise(.55,.8,age);
      return vec4(vec3(clamp(share*(1.-.8*v.x)*(1.-.55*v.y),0.,1.)),1.);
    }`},

  // Small plants for places where nobody has trodden for a hundred years, and in the last square the moss that they stand in.
  "plants-cut":{size:[2048,1024],good:.8,cells:[
    {of:"fern_02",part:0,tilt:.42,at:[0,.5,.25,.5]},
    {of:"fern_02",part:2,tilt:.3,turn:.4,at:[.25,.5,.25,.5]},
    {of:"weed_plant_02",part:0,tilt:.7,at:[.5,.5,.25,.5]},
    {of:"flower_empodium",part:0,at:[0,0,.25,.5],light:1.2},
    {of:"flower_heliophila",part:1,at:[.25,0,.25,.5]},
    {of:"dandelion_01",part:1,tilt:.5,at:[.5,0,.25,.5]},
    {of:"nettle_plant",part:4,at:[.75,0,.25,.5]},
  ],scans:{moss:"Moss002"},paint:`vec4 paint(vec2 at){
    vec2 cell=floor(at*vec2(4.,2.)),q=fract(at*vec2(4.,2.));float which=cell.x+4.*(1.-cell.y),up=q.y;
    if(which==3.){
      vec3 m=texture(moss,q).rgb;float l=light(m)*(.5+.5*texture(moss_shade,q).r);
      return vec4(ramp(rise(.02,.55,l),hex(0x1c2c12),hex(0x5f8a2c),hex(0xcbe07a)),1.);
    }
    vec4 d=texture(drawn,at);vec3 c=d.rgb/max(d.a,.02);float l=light(c),mess=soft(at,vec2(48.,24.),3.);
    vec3 low=hex(0x14280f),mid=hex(0x4d8434),top=hex(0xc4e070);
    if(which==1.){mid=hex(0x3c7a4a);top=hex(0xa4e0a0);}
    if(which==2.){mid=hex(0x5c7c30);top=hex(0xd8dc78);}
    if(which==7.){mid=hex(0x3f7a5a);top=hex(0xb4e4c0);}
    vec3 leaf=ramp(rise(.03,.6,l)*(.85+.3*mess),low,mid,top);
    float petal=which==4.?rise(.12,.3,c.r-c.b)*rise(.25,.45,l):which==5.?rise(.5,.72,l)*(1.-rise(.1,.25,c.g-c.b)):which==6.?rise(.25,.45,c.r-c.b)*rise(.3,.5,l):0.;
    vec3 bloom=which==4.?hex(0xffd4e6):which==5.?hex(0xd8c4ff):hex(0xfff0a0);
    leaf=mix(leaf,bloom*(.35+.85*l),petal);
    return vec4(leaf*(.5+.5*rise(0.,.4,up)),d.a);}`},
};
