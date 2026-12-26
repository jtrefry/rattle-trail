// Copyright 2026 James Trefry
// SPDX-License-Identifier: MIT

// What Vesper is covered in. The light there is red, and there is never much of
// it, so whatever lives on it is black, to waste none. What does not live is
// pale: sand, frost, and the bark that sails have climbed on.

/** Gray for the height of a scan. */
const high=(scan,more="")=>`vec4 paint(vec2 at){float h=texture(${scan}_high,at).r;${more}return vec4(vec3(h),1.);}`;
const GROUND=[1024,1024], BUMP=[512,512];

/** Which part of the scan each sail is on, and what it is like there. */
const SAIL=`
  /** Three leaves side by side. The rib of each stands straight in the middle of its third, because it is tied to a pole. */
  vec2 sail(vec2 at){
    float n=floor(at.x*3.),x=fract(at.x*3.)-.5,y;
    if(n<1.){y=mix(.092,.975,at.y);return vec2(.166-.014*y+x*.304,y);}
    if(n<2.){y=mix(.135,.945,at.y);return vec2(.496-.014*y+x*.258,y);}
    y=mix(.118,.995,at.y);return vec2(.866-.09*y+x*.35,y);
  }
  float within(vec2 at){float x=fract(at.x*3.);return step(.006,x)*step(x,.994)*step(.003,at.y)*step(at.y,.997);}
  /** 1 at the edge of the leaf, and 0 well inside it. */
  float thin(vec2 p){
    float m=0.;
    for(int k=1;k<=5;k++)for(int i=0;i<16;i++){float a=(float(i)+.37*float(k))*.3927;m+=textureLod(leaf_mask,p+.0135*float(k)*vec2(cos(a),sin(a)),3.).r;}
    return rise(1.,.42,m/80.);
  }
  /** The great veins, which run along it, and the small ones between them. */
  vec2 veins(vec2 p){
    float near=light(textureLod(leaf,p,.6).rgb),wide=light(textureLod(leaf,p,4.6).rgb);
    return vec2(rise(.018,.085,wide-near),rise(.014,.07,near-wide));
  }`;

/** The skin of a Pacer: old leather with folds, and with creases where the folds cross. */
const HIDE=`
  /** How far a point is from the nearest line between two cells. */
  float crease(vec2 at,vec2 cells,float seed){
    vec2 p=at*cells,i=floor(p),f=fract(p),best=vec2(9.);
    for(int y=-1;y<=1;y++)for(int x=-1;x<=1;x++){
      vec2 o=vec2(x,y),c=mod(i+o,cells)+seed*13.7;float d=length(o+hash2(c)-f);
      if(d<best.x){best.y=best.x;best.x=d;}else if(d<best.y)best.y=d;
    }
    return best.y-best.x;
  }
  /** How high the skin is, without its grain: 0 at the bottom of a fold. */
  float skin(vec2 at){
    vec2 bent=at+.03*vec2(soft(at,vec2(5.),1.),soft(at,vec2(5.),2.))+.012*vec2(soft(at,vec2(17.),3.),soft(at,vec2(17.),4.));
    // Long folds that run across it, each deep for a while and then gone.
    float fold=1.;
    for(int k=0;k<3;k++){float s=float(k);fold-=(.75-.15*s)*rise(.2,.0,abs(soft(bent,vec2(3.+2.*s,11.+9.*s),11.+s)))*rise(.3,.56,cloudy(at,vec2(4.+s,5.),21.+s));}
    float wide=mix(1.,rise(.0,.34,crease(bent,vec2(17.,25.),1.)),.15+.85*rise(.36,.58,cloudy(at,vec2(4.),31.)));
    float fine=mix(1.,rise(.0,.5,crease(bent,vec2(47.,66.),2.)),.45+.5*rise(.35,.6,cloudy(at,vec2(6.),32.)));
    return clamp(.5*fold+.28*wide+.22*fine,0.,1.);
  }`;

export default {
  // ---- Ground. Each is a square that fits beside itself. ----

  // The floor of the Band: ash and thin black roots, with old pale straw.
  crust:{size:GROUND,good:.68,scans:{ground:"burned_ground_01"},paint:`vec4 paint(vec2 at){
    vec3 c=texture(ground,at).rgb;float l=light(c),warm=clamp((c.r-c.b)*2.6,0.,1.),ash=cloudy(at,vec2(4.),2.);
    vec3 soil=ramp(rise(.08,.62,l),hex(0x2b2024),hex(0x7c5f5b),hex(0xc6ab9e));
    soil=mix(soil,soil*vec3(.78,.86,1.02),rise(.45,.7,ash)*.6);
    vec3 straw=ramp(rise(.2,.85,l),hex(0x5a3a30),hex(0xc08a64),hex(0xffe4bc));
    return vec4(mix(soil,straw,warm*.75)*(.55+.45*texture(ground_shade,at).r),1.);}`},
  "crust-bump":{size:BUMP,good:.88,scans:{ground:"burned_ground_01"},paint:high("ground")},

  // Scraps of fallen sails: black, wine where they are thin, and gray once they are old.
  litter:{size:GROUND,good:.66,scans:{leaves:"forest_leaves_03",old:"dry_decay_leaves"},paint:`vec4 paint(vec2 at){
    vec3 c=texture(leaves,at).rgb;float l=light(c),yellow=clamp((c.g-c.b)*3.4-.25,0.,1.);
    float patch_=cloudy(at,vec2(5.),4.);
    vec3 fresh=ramp(rise(.03,.6,l),hex(0x150e12),hex(0x4c282e),hex(0xac6450));
    vec3 dry=ramp(rise(.03,.6,l),hex(0x251c1e),hex(0x8a6f62),hex(0xdcc6b2));
    vec3 all=mix(fresh,dry,rise(.42,.62,patch_)*.8+.2*rise(.3,.5,l));
    all=mix(all,hex(0xb0472c)*(l*2.4),yellow*.8);
    return vec4(all*(.4+.6*texture(leaves_shade,at).r),1.);}`},
  "litter-bump":{size:BUMP,good:.88,scans:{leaves:"forest_leaves_03"},paint:high("leaves")},

  // Dust that the wind has carried from the cold side. It is almost white, and takes the color of whatever light there is.
  sand:{size:GROUND,good:.6,scans:{ground:"gravelly_sand"},paint:`vec4 paint(vec2 at){
    vec3 c=texture(ground,at).rgb;float l=light(c);
    vec3 wide=textureLod(ground,at,6.).rgb;float fine=l/max(.01,light(wide));
    vec3 sand_=mix(hex(0x9a8176),hex(0xc6ab98),cloudy(at,vec2(4.),1.))*(.1+.9*pow(fine,1.7));
    float grit=rise(.03,.12,c.b-c.r+.27)*rise(1.05,1.25,fine);
    return vec4(mix(sand_,hex(0xe2d6cc),grit*.4)*(.6+.4*texture(ground_shade,at).r),1.);}`},
  // The wind combs it, always the same way.
  "sand-bump":{size:BUMP,good:.88,scans:{ground:"gravelly_sand"},paint:`vec4 paint(vec2 at){
    float bent=1.9*soft(at,vec2(3.,2.),3.)+1.1*soft(at,vec2(7.,5.),8.)+.35*soft(at,vec2(19.,13.),4.);
    float comb=.5+.5*sin(6.28318*(at.x*24.+bent+.2*soft(at,vec2(41.,37.),2.))),there=.25+.75*rise(.35,.65,cloudy(at,vec2(4.),6.));
    return vec4(vec3(.2+.75*texture(ground_high,at).r+.075*(pow(comb,1.5)-.4)*there),1.);}`},

  // Frost, in clumps on frozen earth.
  frost:{size:GROUND,good:.62,scans:{ground:"snow_03"},paint:`vec4 paint(vec2 at){
    vec3 c=texture(ground,at).rgb;float l=light(c),snow=rise(.42,.66,l);
    vec3 earth=ramp(rise(.05,.5,l),hex(0x14141f),hex(0x3c3a4c),hex(0x77758c));
    return vec4(mix(earth,ramp(rise(.5,.95,l),hex(0x6f83ab),hex(0xb9c9e4),hex(0xf6fbff)),snow)*(.55+.45*texture(ground_shade,at).r),1.);}`},
  "frost-bump":{size:BUMP,good:.88,scans:{ground:"snow_03"},paint:high("ground")},

  // Where everybody has always walked: grit, trodden flat.
  trail:{size:GROUND,good:.64,scans:{stones:"rocky_trail",ground:"gravelly_sand"},paint:`vec4 paint(vec2 at){
    vec3 c=texture(stones,at).rgb;float l=light(c),wide=light(textureLod(stones,at,6.).rgb),fine=l/wide;
    float gray=rise(.02,.1,c.b-c.r+.17);
    vec3 grit=mix(hex(0xccb09c),hex(0x9a8e98),gray)*pow(fine,1.35);
    float sunk=rise(.35,.6,cloudy(at,vec2(4.),7.));
    vec3 dust=hex(0xdcc2ae)*pow(light(texture(ground,at).rgb)/light(textureLod(ground,at,6.).rgb),1.6);
    return vec4(mix(grit,dust,sunk*.7)*(.5+.5*texture(stones_shade,at).r),1.);}`},
  "trail-bump":{size:BUMP,good:.88,scans:{stones:"rocky_trail"},paint:high("stones")},

  // ---- What stands ----

  // Silver, and it comes off in plates.
  bark:{size:[768,1024],good:.72,scans:{bark:"japanese_sycamore"},paint:`vec4 paint(vec2 at){
    vec3 c=texture(bark,at).rgb;float l=light(c),wide=light(textureLod(bark,at,5.).rgb),plate=rise(.02,.2,l-wide);
    vec3 silver=ramp(rise(.18,.92,l),hex(0x3e3a40),hex(0x9b979c),hex(0xf4f1ee));
    // New bark is pale. Old bark has a little rust in it, and black lines where it is about to split.
    float red=clamp((c.r-c.g)*5.,0.,1.);
    silver=mix(silver,hex(0x7a4c40)*(l*2.),red*.55);
    // Small scars, where a branch once thought about it.
    vec3 scar=grains(at+.02*soft(at,vec2(12.,20.),2.),vec2(9.,30.),4.);
    silver*=1.-.6*rise(.16,.05,scar.x)*step(.9,scar.z);
    return vec4(silver*(1.+.14*plate)*(.5+.5*texture(bark_shade,at).r),1.);}`},
  "bark-bump":{size:[384,512],good:.88,scans:{bark:"japanese_sycamore"},paint:`vec4 paint(vec2 at){
    vec3 scar=grains(at+.02*soft(at,vec2(12.,20.),2.),vec2(9.,30.),4.);
    return vec4(vec3(texture(bark_high,at).r*.8+.25*light(texture(bark,at).rgb)-.15*rise(.16,.05,scar.x)*step(.9,scar.z)),1.);}`},

  // The hide of a Pacer. The creature brings its own colors, and this is what age has done to them.
  hide:{size:[640,640],good:.7,scans:{grain:"brown_leather"},paint:`${HIDE}
    vec4 paint(vec2 at){
      float h=skin(at),patch_=cloudy(at,vec2(4.),7.),fine=light(texture(grain,at*2.).rgb)/max(.02,light(textureLod(grain,at*2.,6.).rgb));
      vec3 c=mix(vec3(.36,.27,.29),vec3(.93,.9,.88),rise(.1,.95,h));
      c*=mix(vec3(.86,.83,.86),vec3(1.04,1.02,.99),rise(.25,.7,patch_));
      return vec4(c*(.45+.55*pow(fine,1.4)),1.);}`},
  "hide-bump":{size:[512,512],good:.72,scans:{grain:"brown_leather"},paint:`${HIDE}
    vec4 paint(vec2 at){return vec4(vec3(.1+.62*skin(at)+.22*texture(grain_high,at*2.).r),1.);}`},

  // Dark stone, with the gray-green that lives on it where the light never falls.
  rock:{size:[768,768],good:.68,scans:{stone:"lichen_rock"},paint:`vec4 paint(vec2 at){
    vec3 c=texture(stone,at).rgb;float l=light(c),green=rise(.30,.46,l)*rise(.36,.6,cloudy(at,vec2(4.),5.))*.85;
    vec3 bare=ramp(rise(.03,.45,l),hex(0x1c1518),hex(0x5b4744),hex(0xa68778));
    vec3 lichen=ramp(rise(.15,.7,l),hex(0x33423f),hex(0x7b948a),hex(0xcfe0d2));
    return vec4(mix(bare,lichen,green)*(.55+.45*texture(stone_shade,at).r),1.);}`},
  "rock-bump":{size:BUMP,good:.88,scans:{stone:"lichen_rock"},paint:high("stone")},

  // ---- What is cut out ----

  // Three sails. A leaf is a leaf, twenty centimeters long or seven meters.
  "sail-cut":{size:[1536,1024],good:.84,scans:{leaf:"LeafSet018@2k"},paint:`${SAIL}
    vec4 paint(vec2 at){
      vec2 p=sail(at);float edge=thin(p),age=cloudy(at*vec2(1.5,1.),vec2(6.),3.),worn=rise(.55,.8,cloudy(at*vec2(1.5,1.),vec2(26.,40.),6.));
      vec2 v=veins(p);
      vec3 c=mix(hex(0x171014),hex(0x3a262e),age*.75+.25*worn);
      c=mix(c,hex(0x46242a),edge*.7);
      c=mix(c,hex(0x9a5a56),v.y*.6);
      c=mix(c,hex(0x060405),v.x*.7);
      // The rib is the color of the pole that it is tied to.
      c=mix(c,hex(0x7d6f72),rise(.012,.003,abs(fract(at.x*3.)-.5))*rise(1.,.2,at.y)*.6);
      return vec4(c,rise(.35,.65,texture(leaf_mask,p).r)*within(at));}`},
  "sail-bump":{size:[768,512],good:.88,scans:{leaf:"LeafSet018@2k"},paint:`${SAIL}
    vec4 paint(vec2 at){
      vec2 p=sail(at),v=veins(p);
      return vec4(vec3(.5+1.4*(light(textureLod(leaf,p,1.).rgb)-light(textureLod(leaf,p,5.).rgb))+.14*(cloudy(at*vec2(1.5,1.),vec2(18.),2.)-.5)),1.);}`},
  // How much light comes through: hardly any in the middle, and most near the edge, between the veins.
  // The root of it, because it fades to nothing, and packing a picture loses the faintest shades first.
  "sail-share":{size:[1152,768],good:.93,scans:{leaf:"LeafSet018@2k"},paint:`${SAIL}
    vec4 paint(vec2 at){
      vec2 p=sail(at),v=veins(p);float age=cloudy(at*vec2(1.5,1.),vec2(9.),3.);
      float share=pow(thin(p),4.6)*(.35+1.3*age);
      return vec4(vec3(sqrt(clamp(share*(1.-.85*v.x)*(1.-.7*v.y),0.,1.))),1.);}`},

  // Small plants, black as the sails are, and what flowers in the dusk.
  "plants-cut":{size:[2048,1024],good:.8,cells:[
    {of:"fern_02",part:0,tilt:.42,at:[0,.5,.25,.5]},
    {of:"fern_02",part:2,tilt:.3,turn:.4,at:[.25,.5,.25,.5]},
    {of:"anthurium_botany_01",part:0,tilt:.16,at:[.5,.5,.25,.5]},
    {of:"calathea_orbifolia_01",part:1,turn:.2,at:[.75,.5,.25,.5]},
    {of:"wild_rooibos_bush",parts:[0,1,2],at:[0,0,.25,.5]},
    {of:"flower_heliophila",part:1,at:[.25,0,.25,.5]},
    {of:"grass_medium_02",part:4,at:[.5,0,.25,.5],light:1.2},
    {of:"flower_stinkkruid",part:0,at:[.75,0,.25,.5],light:1.2},
  ],paint:`vec4 paint(vec2 at){
    vec4 d=texture(drawn,at);vec3 c=d.rgb/max(d.a,.02);float l=light(c);
    vec2 cell=floor(at*vec2(4.,2.));float which=cell.x+4.*(1.-cell.y),up=fract(at.y*2.);
    float mess=soft(at,vec2(48.,24.),3.);
    vec3 low=hex(0x160b0f),mid=hex(0x6e2a33),top=hex(0xe07a5c);
    if(which==1.){mid=hex(0x7c3a38);top=hex(0xeea070);}
    if(which==2.){low=hex(0x140b11);mid=hex(0x4e2433);top=hex(0xc0686a);}
    if(which==3.){low=hex(0x140b12);mid=hex(0x47263a);top=hex(0xb4687a);}
    // The silver bush keeps its leaves pale. It is the only one that is never in a hurry.
    if(which==4.){low=hex(0x2a2428);mid=hex(0x8c8286);top=hex(0xe8dcd4);}
    if(which==5.||which==7.){low=hex(0x1c2024);mid=hex(0x6c7674);top=hex(0xc8d0c4);}
    if(which==6.){low=hex(0x4a2a22);mid=hex(0xb8764e);top=hex(0xffdca0);}
    vec3 leaf=ramp(rise(.04,.62,l)*(.85+.3*mess),low,mid,top);
    // Petals are the only thing that is not a leaf: pale, or yellow.
    float petal=which==5.?rise(.5,.72,l)*(1.-rise(.1,.25,c.g-c.b)):which==7.?rise(.12,.3,c.r-c.b)*rise(.3,.5,l):0.;
    leaf=mix(leaf,which==5.?hex(0xf4ead8)*(.4+.7*l):hex(0xffc864)*(.35+.9*l),petal);
    return vec4(leaf*(.45+.55*rise(0.,.5,up)),d.a);}`},
};

