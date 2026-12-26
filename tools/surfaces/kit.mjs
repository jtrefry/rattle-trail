// Copyright 2026 James Trefry
// SPDX-License-Identifier: MIT

// What the things in a pack are made of, and the ledges that a rope is for.
// Both are on every world, so they are almost gray: the page gives them their
// colors, a red rock here and a white one there.

/**
 * Sixteen squares, four in a row, from the top left. `src/client/gear/stuff.ts`
 * has the same list, in the same order.
 */
const CELLS=`
  /** Which square this is, and where in it, from its top left. */
  int which(vec2 at){return int(floor(at.x*4.))+4*int(floor((1.-at.y)*4.));}
  vec2 inside(vec2 at){return vec2(fract(at.x*4.),fract((1.-at.y)*4.));}
  /** The gray of a scan, without its large light and dark patches. */
  float even(sampler2D scan,vec2 p,float much){float l=light(texture(scan,p).rgb),w=light(textureLod(scan,p,7.).rgb);return pow(l/max(.02,w),much);}
  /** Scratches, all much the same way. */
  float scratched(vec2 p,float seed){
    float s=0.;
    for(int k=0;k<5;k++){float a=.25*(hash(vec2(float(k),seed))-.5);vec2 q=mat2(cos(a),-sin(a),sin(a),cos(a))*p;
      s+=rise(.62,.9,soft(q,vec2(3.,90.+30.*float(k)),seed+float(k)))*soft(q,vec2(5.,7.),seed+9.+float(k));}
    return s;
  }
  /** Strands that cross over each other, as in a rope: how high, and which strand. */
  vec2 braid(vec2 p,float across){
    vec2 q=vec2(p.x+p.y,p.x-p.y)*across,i=floor(q);vec2 f=fract(q)-.5;
    bool over=mod(i.x+i.y,2.)<1.;float d=over?f.x:f.y,l=over?f.y:f.x;
    return vec2(sqrt(max(0.,1.-4.*d*d))*(.72+.28*cos(l*3.14159)),hash(i));
  }
  /** Rows of knitted stitches. */
  float stitches(vec2 p,vec2 many){
    vec2 q=p*many;q.y+=abs(fract(q.x)-.5)*1.1;vec2 f=fract(q)-.5;float side=fract(q.x)<.5?-1.:1.;
    float bow=abs(abs(fract(q.x)-.5)-.25);
    return clamp(1.-bow*4.2,0.,1.)*(.55+.45*cos(f.y*6.28318+side*.4));
  }`;

const HIGH=`
  float height(int n,vec2 p){
    if(n==0||n==9)return .5+.5*(texture(linen_high,p).r-.5)*1.6;
    if(n==1)return .3+.6*texture(wool_high,p).r;
    if(n==2)return .25+.7*texture(hide_high,p*.7).r;
    if(n==3)return .5+.35*(even(oak,p*vec2(.55,.8),1.5)-1.);
    if(n==4||n==14)return .6-.16*scratched(p,3.)-.25*rise(.12,.05,grains(p,vec2(7.),4.).x)*step(.8,grains(p,vec2(7.),4.).z);
    if(n==5)return .7-.35*rise(.665,.69,.6*cloudy(p,vec2(5.),2.)+.45*cloudy(p,vec2(17.),4.)-.02)-.1*scratched(p,6.);
    if(n==6)return .15+.75*braid(p,7.).x*(.8+.2*soft(p,vec2(90.,20.),1.));
    if(n==7)return .15+.7*stitches(p,vec2(11.,14.))+.1*soft(p,vec2(70.),3.);
    if(n==8){vec2 q=vec2(p.x+p.y,p.x-p.y)*3.,f=abs(fract(q)-.5);float d=.5-max(f.x,f.y);return .15+.7*pow(clamp(d*3.4,0.,1.),.5)+.12*(texture(linen_high,p).r-.5);}
    if(n==10)return .6-.12*rise(.2,.1,grains(p,vec2(34.),2.).x);
    if(n==11)return .3+.5*(.5+.5*sin(p.y*6.28318*18.));
    if(n==12)return .1+.85*texture(fur_high,p*.8).r;
    if(n==13)return .5+.6*(light(textureLod(leaf,vec2(.11+p.x*.11,.2+p.y*.5),1.).rgb)-light(textureLod(leaf,vec2(.11+p.x*.11,.2+p.y*.5),5.).rgb));
    return .5+.12*(soft(p,vec2(60.),2.)-.5);
  }`;
const GEAR={linen:"rough_linen",wool:"caban",hide:"brown_leather",oak:"oak_veneer_01",fur:"curly_teddy_natural",leaf:"LeafSet018@2k"};

export default {
  gear:{size:[1024,1024],good:.8,scans:GEAR,paint:`${CELLS}${HIGH}
    vec3 cell(int n,vec2 p){
      float worn=cloudy(p,vec2(4.),float(n));
      if(n==0)return vec3(.74*even(linen,p,1.3)*(.84+.3*worn));
      if(n==1)return vec3(.66*even(wool,p,1.2)*(.86+.25*worn));
      if(n==2){float l=even(hide,p*.7,1.4);return vec3(.7*l*(.72+.55*worn));}
      if(n==3)return vec3(.72*even(oak,p*vec2(.55,.8),1.7)*(.82+.32*worn));
      // Metal that has been in a pack: scratches shine, and corners are dark.
      if(n==4){vec3 g=grains(p,vec2(7.),4.);return vec3((.66+.34*scratched(p,3.))*(.8+.35*worn)*(1.-.45*rise(.13,.05,g.x)*step(.8,g.z)));}
      if(n==5){float chip=rise(.665,.69,.6*cloudy(p,vec2(5.),2.)+.45*cloudy(p,vec2(17.),4.)-.02);return mix(vec3(.82*(.86+.25*worn)*(1.-.12*scratched(p,6.))),vec3(.3,.25,.22)*(.7+.6*worn),chip);}
      if(n==6){vec2 b=braid(p,7.);return vec3((.36+.52*b.x)*(.84+.32*b.y)*(.86+.28*soft(p,vec2(90.,20.),1.)));}
      if(n==7)return vec3((.36+.56*stitches(p,vec2(11.,14.)))*(.86+.28*soft(p,vec2(70.),3.)));
      if(n==8)return vec3(.74*even(linen,p,1.2)*(.55+.55*height(8,p)));
      // Patches: what was at hand, sewn on where it was needed.
      if(n==9){
        vec2 many=vec2(4.),q=p*many;q+=.10*vec2(soft(p,vec2(8.),5.),soft(p,vec2(8.),6.));vec2 i=mod(floor(q),many),f=fract(q);float h=hash(i+7.),k=hash(i+19.);
        vec3 one=h<.3?hex(0xc98f5c):h<.52?hex(0x6f8b9c):h<.72?hex(0xb2604c):h<.88?hex(0xd9c9a2):hex(0x71805a);
        // Every other scrap has checks or stripes of its own.
        if(k<.3)one*=.78+.3*step(.5,fract(q.x*5.))*step(.5,fract(q.y*5.));else if(k<.55)one*=.8+.28*step(.5,fract((q.x+q.y)*4.));
        float edge=min(min(f.x,1.-f.x),min(f.y,1.-f.y)),along=min(f.x,1.-f.x)<min(f.y,1.-f.y)?f.y:f.x;
        float sewn=rise(.11,.095,edge)*rise(.06,.075,edge)*rise(.4,.5,abs(fract(along*9.)-.5)+.2);
        return mix(one*.98*even(linen,p,1.3)*(.8+.3*worn)*(.5+.5*rise(0.,.05,edge)),vec3(.96,.92,.82),sewn);}
      if(n==10){vec3 g=grains(p,vec2(34.),2.);return mix(vec3(.93),vec3(.16,.2,.26),rise(.23,.1,g.x)*step(.45,g.z))*(.93+.12*worn);}
      if(n==11)return vec3(.52*(.72+.4*(.5+.5*sin(p.y*6.28318*18.)))*(.86+.25*worn));
      if(n==12)return vec3(.84*(.35+.75*texture(fur_high,p*.8).r)*even(fur,p*.8,1.6)*(.86+.25*worn));
      // A piece of a sail from Vesper. It is black, and it was never very black at its edges.
      if(n==13){vec2 q=vec2(.11+p.x*.11,.2+p.y*.5);float near=light(textureLod(leaf,q,.6).rgb),wide=light(textureLod(leaf,q,4.6).rgb);
        vec3 c=mix(hex(0x241a20),hex(0x4a3038),worn);return mix(mix(c,hex(0xa86a60),rise(.01,.06,near-wide)*.55),hex(0x0b0709),rise(.012,.07,wide-near)*.7);}
      if(n==14){vec3 g=grains(p,vec2(7.),4.);return vec3((.6+.3*scratched(p,3.))*(.8+.35*worn));}
      // Paper, with a line of writing that has been in the rain.
      float ink=0.;for(int k=0;k<5;k++){float y=.2+.15*float(k);ink=max(ink,rise(.012,.004,abs(p.y-y-.012*sin(p.x*70.+9.*soft(p,vec2(30.,1.),float(k)))))*step(.12,p.x)*step(p.x,.88-.2*hash(vec2(float(k),4.))));}
      return mix(vec3(.9,.84,.7)*(.86+.2*worn),vec3(.25,.22,.28),ink*.75);
    }
    vec4 paint(vec2 at){return vec4(clamp(cell(which(at),inside(at)),0.,1.),1.);}`},
  "gear-bump":{size:[512,512],good:.88,scans:GEAR,paint:`${CELLS}${HIGH}
    vec4 paint(vec2 at){return vec4(vec3(clamp(height(which(at),inside(at)),0.,1.)),1.);}`},

  // Rock, from any world at all.
  rock:{size:[1024,1024],good:.7,scans:{stone:"rock_face"},paint:`vec4 paint(vec2 at){
    vec3 c=texture(stone,at).rgb;float l=light(c),wide=light(textureLod(stone,at,7.).rgb);
    return vec4(mix(vec3(l),c,.25)/max(.05,wide)*.6*(.45+.55*texture(stone_shade,at).r),1.);}`},
  "rock-bump":{size:[512,512],good:.88,scans:{stone:"rock_face"},paint:"vec4 paint(vec2 at){return vec4(vec3(texture(stone_high,at).r),1.);}"},

  // Bark, for a tree so old that nobody remembers the rest of it.
  bark:{size:[768,768],good:.7,scans:{bark:"pine_bark"},paint:`vec4 paint(vec2 at){
    vec3 c=texture(bark,at).rgb;float l=light(c),wide=light(textureLod(bark,at,7.).rgb);
    return vec4(mix(vec3(l),c,.5)/max(.05,wide)*.56*(.4+.6*texture(bark_shade,at).r),1.);}`},
  "bark-bump":{size:[512,512],good:.88,scans:{bark:"pine_bark"},paint:"vec4 paint(vec2 at){return vec4(vec3(texture(bark_high,at).r),1.);}"},

  // Old ice, all the way down: cracks that have closed, and layers of long winters.
  ice:{size:[1024,1024],good:.72,scans:{ice:"Ice003"},paint:`vec4 paint(vec2 at){
    float l=light(texture(ice,at).rgb),wide=light(textureLod(ice,at,7.).rgb),bed=soft(at,vec2(2.,11.),7.);
    vec3 c=ramp(clamp(.5+(l-wide)*2.4+.3*(bed-.5),0.,1.),hex(0x3f7fa6),hex(0x9fcbe0),hex(0xf8feff));
    vec3 air=grains(at,vec2(46.,60.),4.);
    return vec4(mix(c,vec3(1.),rise(.16,.08,air.x)*step(.8,air.z)*rise(.45,.65,soft(at,vec2(4.,9.),5.))*.6),1.);}`},
  "ice-bump":{size:[512,512],good:.88,scans:{ice:"Ice003"},paint:"vec4 paint(vec2 at){return vec4(vec3(texture(ice_high,at).r),1.);}"},
};
