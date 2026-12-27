// SPDX-License-Identifier: MIT

// What each find looks like, on the trail and in the journal. All are made of
// the shapes in `find-shapes.ts`, about as wide as a hand is long, in their
// natural colors. The ring under a find shows how rare it is.
import * as THREE from "three";
import { around, ball, box, clear, cone, cut, glow, hoop, horn, joined, lit, metal, path, pebble, put, rod, TAU, turned } from "./find-shapes.ts";
import type { Build, Place3, Point } from "./find-shapes.ts";
import { jasper, moonstone, mossopal, motherlode, riverglass, skipper } from "./finds-stones.ts";
import { feather, foxfire, giantshed, moonflower, moth, shed } from "./finds-wild.ts";
import { FAR_FINDS } from "./worlds/index.ts";

interface Petals { count: number; color: number; long: number; wide: number; lift?: number; from?: number; y?: number; turn?: number }
/** A ring of petals. `lift` is how far they rise from flat. */
function petals(group: THREE.Object3D,{ count, color, long, wide, lift = .3, from = .015, y = .06, turn = 0 }: Petals) {
  const shape = cut([[0,0],[wide*.7,long*.35],[wide,long*.65],[wide*.45,long*.93],[0,long],[-wide*.45,long*.93],[-wide,long*.65],[-wide*.7,long*.35]],.005).translate(0,from,0);
  around(count,angle => {
    const hinge = new THREE.Group();
    hinge.position.y = y;
    hinge.rotation.y = angle+turn;
    put(hinge,shape,lit(color),[0,0,0],[Math.PI/2-lift,0,0]);
    group.add(hinge);
  });
}
function stalk(group: THREE.Object3D,top = .05,leaves = true) {
  put(group,rod(.006,.008,top+.16),lit(0x4f7d3a),[0,(top-.16)/2,0]);
  if (leaves) for (const side of [-1,1]) put(group,ball(.045,.006,.016),lit(0x5b8f42),[.035*side,-.07+.02*side,0],[0,0,.6*side]);
}
/** Look at a flower from the side and a little above. */
const tipped = (build: Build): Build => group => {
  const flower = new THREE.Group();
  build(flower);
  flower.rotation.x = .75;
  group.add(flower);
};

const FINDS: Record<string, Build> = {
  // Wings of the Valley
  jay: feather(0x3f7fd0,0xf2f4f8,{ bars: 7, bar: 0x14213f }),
  flicker: feather(0xe8922f,0x1f1a18,{ shaft: 0xffb43d, wide: .042 }),
  grouse: feather(0x8d6a49,0xd9c6a3,{ bars: 4, bar: 0x3c2a1e, wide: .09, long: .27 }),
  heron: feather(0x7d8fa3,0x3d4a5b,{ wide: .034, long: .44 }),
  hawk: feather(0xb5532c,0xf0dfc4,{ bars: 1, bar: 0x2a1712, wide: .068 }),
  eagle: feather(0x4a2f1e,0xe0a63a,{ wide: .075, long: .46, shaft: 0xf6e3b0 }),

  // Wildflower Press
  aster: tipped(group => {
    stalk(group);
    petals(group,{ count: 18, color: 0x8b5cc9, long: .1, wide: .011, lift: .2, from: .02 });
    put(group,ball(.03,.018),lit(0xf2c230),[0,.066,0]);
  }),
  paintbrush: group => {
    stalk(group,-.02);
    for (let row = 0; row<5; row++) around(6,angle => {
      const y = -.03+row*.034, r = .036-row*.0055;
      put(group,cone(.012,.062,6),lit(row<1 ? 0x8a5a2c : 0xe23a22),[r*Math.cos(angle+row*.5),y,r*Math.sin(angle+row*.5)],[.45*Math.sin(angle+row*.5),0,-.45*Math.cos(angle+row*.5)]);
    });
  },
  columbine: tipped(group => {
    stalk(group);
    petals(group,{ count: 5, color: 0x5b6fd6, long: .115, wide: .032, lift: .15 });
    petals(group,{ count: 5, color: 0xf7f3ea, long: .062, wide: .026, lift: .75, turn: .63, y: .066 });
    around(5,angle => put(group,cone(.008,.1,7),lit(0x4a55b8),[.045*Math.cos(angle),.015,.045*Math.sin(angle)],[Math.PI,0,0]));
    put(group,ball(.014),lit(0xf5cf3f),[0,.09,0]);
  }),
  lily: tipped(group => {
    put(group,new THREE.CylinderGeometry(.15,.15,.008,30,1,false,.25,TAU-.5),lit(0x3f8a4c),[0,.02,0]);
    petals(group,{ count: 9, color: 0xfdf6f0, long: .1, wide: .024, lift: .45, y: .03 });
    petals(group,{ count: 7, color: 0xf6d3dc, long: .076, wide: .022, lift: .95, turn: .3, y: .035 });
    put(group,ball(.022),lit(0xf7c531),[0,.055,0]);
  }),
  bitterroot: tipped(group => {
    petals(group,{ count: 13, color: 0xf08fb4, long: .125, wide: .022, lift: .22, y: .03 });
    petals(group,{ count: 9, color: 0xf9c4d6, long: .085, wide: .018, lift: .5, turn: .2, y: .034 });
    put(group,ball(.02),lit(0xe5647f),[0,.05,0]);
    around(6,angle => put(group,ball(.05,.005,.007),lit(0x5b8f42),[.04*Math.cos(angle),.012,.04*Math.sin(angle)],[0,-angle,0]));
  }),
  ghostpipe: group => {
    for (const [x,z,tall] of [[-.05,0,.2],[.01,.03,.26],[.055,-.02,.17]] as Place3[]) {
      const curve = path([x,-.13,z],[x,tall-.17,z],[x+.02,tall-.12,z],[x+.05,tall-.14,z],[x+.055,tall-.17,z]);
      put(group,horn(curve,() => .0085),lit(0xf3f0f2,{ emissiveIntensity: .35 }));
      put(group,turned([.026,-.045],[.024,-.015],[.014,.008],[.001,.014]),lit(0xfdf9fb,{ emissiveIntensity: .35 }),[x+.056,tall-.18,z]);
    }
  },

  // Mushrooms
  puffball: group => {
    put(group,pebble(.13,.12,.13,1),lit(0xf4efe4),[0,.02,0]);
    put(group,rod(.03,.045,.05),lit(0xcfc3aa),[0,-.1,0]);
  },
  chanterelle: group => {
    for (const [x,y,size] of [[0,0,1],[-.085,-.045,.62],[.08,-.055,.52]] as Place3[]) {
      const cup = put(group,turned([.018,-.12],[.02,-.04],[.045,.02],[.1,.062],[.112,.052],[.09,.05],[.03,.012],[.001,-.01]),lit(0xf5a623),[x,y,0],[.18,0,x*2]);
      cup.scale.setScalar(size);
    }
  },
  morel: group => {
    put(group,rod(.03,.038,.13),lit(0xe8dcc0),[0,-.08,0]);
    put(group,ball(.058,.1,.058),lit(0x4b3626),[0,.055,0]);
    for (let row = 0; row<6; row++) around(9,angle => {
      const y = -.025+row*.032, r = .06*Math.sqrt(Math.max(.05,1-((y)/.1)**2)), a = angle+row*.35;
      put(group,ball(.0125,.017,.009),lit(0x1d130d),[r*Math.cos(a),.055+y,r*Math.sin(a)],[0,Math.PI/2-a,0]);
    });
  },
  inkcap: group => {
    put(group,rod(.011,.014,.24),lit(0xf2ece0),[0,-.03,0]);
    put(group,turned([.001,.15],[.03,.135],[.05,.08],[.06,-.005]),lit(0xb9b2a8));
    put(group,turned([.06,-.004],[.067,-.03],[.06,-.034]),lit(0x17141a));
    around(7,angle => put(group,ball(.007,.018,.007),lit(0x100e14),[.062*Math.cos(angle),-.045,.062*Math.sin(angle)]));
  },
  lionsmane: group => {
    put(group,ball(.085,.075),lit(0xf6eedd),[0,.055,0]);
    for (let row = 0; row<4; row++) around(13,angle => {
      const r = .083-row*.021, a = angle+row*.24;
      put(group,cone(.011,.13,6),lit(0xfffaf0),[r*Math.cos(a),-.03-row*.008,r*Math.sin(a)],[Math.PI,0,0]);
    });
  },
  foxfire,

  // Stones of the river
  skipper,
  jasper,
  riverglass,
  agate: group => {
    [0x8a4b2d,0xf0d9bd,0xc96f3b,0xf7ecdc,0x9c5a7a,0xf4e4f0].forEach((color,i) => put(group,rod(.13-i*.021,.13-i*.021,.024+i*.004,26).scale(1,1,.82),lit(color,{ roughness: .2 }),[0,0,0],[Math.PI/2-.2,0,0]));
  },
  mossopal,
  moonstone,

  // Fossils
  fernprint: group => {
    const slab = put(group,cut([[-.13,-.15],[.1,-.16],[.14,-.04],[.12,.13],[-.02,.17],[-.13,.1]],.035),lit(0x9a8f7f));
    slab.rotation.x = -.15;
    const frond = new THREE.Group();
    frond.rotation.x = -.15;
    put(frond,rod(.003,.005,.27),lit(0x2e251d),[0,0,.02]);
    for (let i = 0; i<9; i++) for (const side of [-1,1]) {
      const long = .062*(1-i/11);
      put(frond,ball(long,.0085,.004),lit(0x2e251d),[side*long*.85,-.09+i*.026,.02],[0,0,side*.55]);
    }
    group.add(frond);
  },
  crinoid: group => {
    // A stem of stacked rings, with the arms it fed with.
    const lily = new THREE.Group();
    for (let i = 0; i<13; i++) put(lily,rod(i%2 ? .021 : .027,i%2 ? .021 : .027,.0165,16),lit(i%2 ? 0xb9a98d : 0xe0d2b4),[0,-.15+i*.0165,0]);
    put(lily,turned([.02,.06],[.038,.08],[.044,.1],[.001,.1]),lit(0xd3c3a2));
    around(8,angle => {
      const c = Math.cos(angle), s = Math.sin(angle);
      put(lily,horn(path([.036*c,.095,.036*s],[.06*c,.14,.06*s],[.056*c,.185,.056*s],[.036*c,.21,.036*s]),t => .0085*(1-.6*t),12),lit(0xe0d2b4));
    });
    lily.rotation.z = -.4;
    group.add(lily);
  },
  ammonite: group => {
    for (let i = 0; i<46; i++) {
      const a = i*.3, r = .012+i*.0021;
      put(group,ball(.012+i*.00062,.012+i*.00062,.011+i*.0006),lit(i%2 ? 0xb98a55 : 0xe2bd86),[r*Math.cos(a),r*Math.sin(a),0]);
    }
  },
  sharktooth: group => {
    // A saw-edged blade under a dark, two-lobed root.
    const edge: Point[] = [];
    for (let i = 0; i<=10; i++) edge.push([.088*(1-i/10)**.85+(i%2 ? .004 : 0),.045-.2*i/10]);
    put(group,cut([...edge.map(([x,y]): Point => [-x,y]),...edge.reverse()],.026),lit(0xe9e4d6,{ roughness: .22 }));
    put(group,cut([[-.108,.05],[-.1,.115],[-.045,.128],[0,.098],[.045,.128],[.1,.115],[.108,.05],[0,.026]],.042),lit(0x4a4038));
  },
  amberant: group => {
    put(group,pebble(.115,.13,.08,4),clear(0xff9a1f,.55));
    for (const [y,size] of [[.045,.018],[.012,.015],[-.034,.026]] as Point[]) put(group,ball(size,size*1.25,size),lit(0x1c0d05),[0,y,0]);
    for (let i = 0; i<3; i++) for (const side of [-1,1]) put(group,rod(.003,.003,.062,5),lit(0x1c0d05),[side*.03,.022-i*.014,0],[0,0,side*(1.05+i*.35)]);
    for (const side of [-1,1]) put(group,rod(.002,.002,.035,5),lit(0x1c0d05),[side*.012,.075,0],[0,0,-side*.5]);
  },
  raptorclaw: group => {
    put(group,horn(path([-.085,.09,0],[.005,.12,0],[.085,.06,0],[.1,-.045,0],[.055,-.135,0]),t => .046*(1-t)**.75+.0015),lit(0x2c2622,{ roughness: .2 }));
    put(group,ball(.042,.05,.036),lit(0xb7a88c),[-.092,.085,0]);
  },

  // The old mines
  lampwick: group => {
    put(group,rod(.085,.085,.07,26),metal(0xa9b0ac),[0,-.035,0]);
    put(group,rod(.09,.09,.022,26),metal(0x7d8683),[0,.012,0]);
    put(group,rod(.087,.087,.034,26),lit(0xb8402c),[0,-.04,0]);
    put(group,horn(path([0,.02,0],[.02,.07,0],[-.02,.1,.01],[.015,.14,0]),() => .0105),lit(0xf1e4c5));
  },
  railspike: group => {
    const spike = new THREE.Group();
    put(spike,box(.032,.25,.032),metal(0x8a4d33));
    put(spike,cone(.0225,.06,4),metal(0x8a4d33),[0,-.155,0],[Math.PI,Math.PI/4,0]);
    put(spike,box(.078,.026,.056),metal(0x9c5b3d),[.014,.135,0],[0,0,-.12]);
    spike.rotation.z = -.5;
    group.add(spike);
  },
  scrip: group => {
    // Good for one breakfast, at the company's own store, at the company's own price.
    const coin = new THREE.Shape();
    for (let i = 0; i<=96; i++) { const a = i*TAU/96, r = .115+.0035*Math.cos(a*24); if (i) coin.lineTo(r*Math.cos(a),r*Math.sin(a)); else coin.moveTo(r,0); }
    coin.holes.push(new THREE.Path().absarc(0,.074,.0125,0,TAU));
    put(group,new THREE.ExtrudeGeometry(coin,{ depth: .014, bevelEnabled: false }),metal(0xc08a3e),[0,0,-.007]);
    for (const z of [-.008,.008]) {
      put(group,hoop(.1,.0045),metal(0xe2b566),[0,0,z]);
      for (const side of [-1,1]) {
        const tool = new THREE.Group();
        put(tool,rod(.0055,.0068,.125,8),metal(0x6d4a1f));
        put(tool,horn(path([-.046,.043,0],[-.022,.059,0],[0,.063,0],[.022,.059,0],[.046,.043,0]),t => .0095*(1-Math.abs(2*t-1))+.0016,16),metal(0x6d4a1f));
        tool.position.set(0,-.022,z);
        tool.rotation.z = side*.72;
        group.add(tool);
      }
    }
  },
  goldflake: group => {
    put(group,turned([.001,-.13],[.045,-.13],[.048,-.1],[.048,.05],[.022,.085],[.022,.11]),clear(0xd8f1f4,.4));
    put(group,rod(.021,.018,.04),lit(0xa9764a),[0,.122,0]);
    for (let i = 0; i<20; i++) put(group,new THREE.OctahedronGeometry(.0125).scale(1,.4,1),metal(0xffc93c),[.03*Math.cos(i*2.4)*Math.sqrt(i/20),-.118+(i%5)*.013,.03*Math.sin(i*2.4)*Math.sqrt(i/20)],[i,i*2,0]);
  },
  geode: group => {
    put(group,new THREE.SphereGeometry(.13,20,12,0,TAU,Math.PI/2,Math.PI/2),lit(0x7c736a),[0,0,0],[1.05,0,0]);
    const heart = new THREE.Group();
    heart.rotation.x = 1.05;
    put(heart,rod(.128,.128,.01,24),lit(0xe9e2ee));
    for (let i = 0; i<30; i++) {
      const r = .112*Math.sqrt((i+.5)/30), a = i*2.4;
      put(heart,cone(.018,.05+.03*(i%3)/2,6),lit(i%3 ? 0x8d46d8 : 0xc08bff,{ roughness: .12 }),[r*Math.cos(a),.02,r*Math.sin(a)],[.3*Math.sin(a),0,-.3*Math.cos(a)]);
    }
    group.add(heart);
  },
  motherlode,

  // Shed skins
  garter: shed(0x9aa66c,0xf3e07a,"stripes",{ thick: .021, long: .4, curves: 1.9 }),
  gopher: shed(0xe6cf9c,0x8a5a33,"blotches",{ thick: .03 }),
  kingsnake: shed(0x3a342f,0xf6efdd,"bands",{ curves: 1.4 }),
  sidewinder: shed(0xeccfa6,0xb98556,"blotches",{ curves: 2.4, sway: .075, thick: .025 }),
  coral: shed(0xdf3b2c,0xf8da52,"three",{ also: 0x1d1612, thick: .022, curves: 1.3 }),
  giantshed,

  // Lost things
  tincup: group => {
    put(group,turned([.001,-.08],[.07,-.08],[.082,.08],[.076,.08],[.066,-.07],[.001,-.07]),metal(0xaeb7ba));
    put(group,hoop(.046,.008,Math.PI),metal(0x8b9599),[.074,0,0],[0,0,-Math.PI/2]);
    put(group,ball(.026,.03,.012),metal(0x6f787b),[-.028,-.01,.068]);
  },
  button: group => {
    put(group,rod(.1,.1,.016,30),metal(0xd0a045),[0,0,0],[Math.PI/2,0,0]);
    for (const z of [-.009,.009]) {
      put(group,hoop(.088,.011),metal(0xe8c06a),[0,0,z]);
      for (const x of [-1,1]) for (const y of [-1,1]) put(group,rod(.0125,.0125,.008,12),lit(0x2a1d0d),[.026*x,.026*y,z],[Math.PI/2,0,0]);
    }
  },
  compass: group => {
    put(group,rod(.115,.115,.032,30),metal(0xb98238),[0,0,0],[Math.PI/2,0,0]);
    put(group,rod(.098,.098,.036,30),lit(0xf3ead6),[0,0,0],[Math.PI/2,0,0]);
    for (const [side,color] of [[1,0xd2301f],[-1,0x2b3440]] as Point[]) put(group,cut([[-.016,0],[.016,0],[0,side*.078]],.008),lit(color),[0,0,.021],[0,0,-.6]);
    around(4,angle => put(group,box(.006,.016,.006),lit(0x3a2c1c),[.085*Math.sin(angle),.085*Math.cos(angle),.019],[0,0,-angle]));
    for (const [x,y,turn] of [[.04,.045,.5],[.062,.012,-.5],[.02,.02,1.2]] as Place3[]) put(group,box(.0035,.052,.004),lit(0x6b6f70),[x,y,.026],[0,0,turn]);
    put(group,hoop(.024,.006),metal(0xb98238),[0,.137,0]);
  },
  letter: group => {
    put(group,box(.25,.16,.012),lit(0xefe0bd));
    put(group,cut([[-.125,.08],[.125,.08],[0,-.012]],.005),lit(0xdcc797),[0,0,.009]);
    put(group,rod(.024,.024,.01,18),lit(0xa3201c),[0,-.008,.013],[Math.PI/2,0,0]);
    group.rotation.z = .12;
  },
  watch: group => {
    put(group,rod(.1,.1,.03,30),metal(0xd9a93f),[0,-.03,0],[Math.PI/2,0,0]);
    put(group,rod(.084,.084,.034,30),lit(0xfbf6e8),[0,-.03,0],[Math.PI/2,0,0]);
    around(12,angle => put(group,box(.004,.012,.004),lit(0x2a2420),[.072*Math.sin(angle),-.03+.072*Math.cos(angle),.019],[0,0,-angle]));
    put(group,box(.007,.045,.005),lit(0x17130f),[-.014,-.014,.02],[0,0,.75]);
    put(group,box(.005,.064,.005),lit(0x17130f),[.018,-.006,.021],[0,0,-.65]);
    put(group,rod(.012,.012,.026),metal(0xd9a93f),[0,.082,0]);
    for (let i = 0; i<5; i++) put(group,hoop(.0165,.004),metal(0xe9c15e),[.012*i,.108+.022*i,0],[0,i%2 ? 1.2 : .2,.4]);
  },
  treasuremap: group => {
    // Torn down the right side.
    put(group,cut([[-.14,-.12],[.05,-.12],[.075,-.085],[.045,-.05],[.085,-.01],[.05,.03],[.08,.07],[.055,.12],[-.14,.12]],.007),lit(0xd9b877));
    for (let i = 0; i<6; i++) put(group,box(.02,.006,.005),lit(0x6b4322),[-.11+i*.024,-.075+i*.02+.012*Math.sin(i*2),.006],[0,0,.7]);
    for (const turn of [-.8,.8]) put(group,box(.056,.012,.006),lit(0xc1261b),[.025,.065,.007],[0,0,turn]);
    for (const x of [-.09,-.055]) put(group,cone(.017,.036,3),lit(0x7a5a34),[x,.065,.006]);
  },

  // Night finds
  moth,
  owlfeather: feather(0xe9dcc2,0xfbf5e8,{ bars: 4, bar: 0x9b7b58, wide: .076, long: .33 }),
  moonflower,
  starmoss: group => {
    put(group,new THREE.SphereGeometry(.12,18,8,0,TAU,0,Math.PI/2).scale(1,.55,1),lit(0x2f6d3c),[0,-.05,0]);
    for (let i = 0; i<17; i++) {
      const r = .11*Math.sqrt((i+.3)/17), a = i*2.4, y = -.04+.066*Math.sqrt(1-(r/.125)**2);
      const star = new THREE.Group();
      star.position.set(r*Math.cos(a),y,r*Math.sin(a));
      around(6,angle => put(star,cone(.006,.034,4),lit(0x8fe36a,{ emissiveIntensity: .45 }),[.014*Math.cos(angle),.01,.014*Math.sin(angle)],[Math.sin(angle)*1.1,0,-Math.cos(angle)*1.1]));
      group.add(star);
    }
  },
  nightglass: group => {
    const shard = lit(0x3a3358,{ roughness: .05, metalness: .2, flatShading: true, emissive: 0x6a55c8, emissiveIntensity: .35 });
    put(group,cone(.06,.27,5),shard,[0,.03,0],[0,.3,-.15]);
    put(group,cone(.034,.15,5),shard,[.066,-.04,.02],[0,0,-.5]);
    put(group,cone(.03,.12,4),shard,[-.055,-.05,.02],[0,.5,.45]);
  },
  moonshadow: group => {
    const glass = new THREE.SplineCurve([[.001,-.125],[.06,-.122],[.088,-.095],[.095,-.045],[.078,.012],[.04,.044],[.027,.062],[.026,.1],[.034,.106],[.033,.114]].map(([x,y]) => new THREE.Vector2(x,y))).getPoints(44).map(({ x, y }): Point => [Math.max(.001,x),y]);
    put(group,turned(...glass),clear(0xb9c7ff,.38));
    put(group,rod(.025,.021,.04),lit(0x7a5236),[0,.128,0]);
    // It was the shadow of a pine, on the brightest night of the year.
    const shadow = glow(0x2b2360);
    for (const [y,wide,high] of [[-.062,.05,.05],[-.034,.04,.045],[-.008,.028,.04]] as Place3[]) put(group,cut([[-wide,y-high/2],[-wide*.3,y-high*.38],[0,y-high*.5],[wide*.35,y-high*.36],[wide,y-high/2],[wide*.25,y+high*.1],[0,y+high/2],[-wide*.25,y+high*.1]],.004),shadow,[-.018,0,.01]);
    put(group,cut([[-.007,-.115],[.007,-.115],[.005,-.08],[-.005,-.08]],.004),shadow,[-.018,0,.01]);
    put(group,ball(.06,.004,.022),shadow,[-.012,-.112,.01]);
    put(group,rod(.0185,.0185,.004,26),glow(0xfbf8ff),[.042,-.0,.02],[Math.PI/2,0,0]);
  },

  // From the great events
  cinder: group => {
    put(group,pebble(.105,.09,.095,9),lit(0x2a1c18));
    around(13,(angle,i) => {
      const up = Math.sin(i*2.1)*.8, flat = Math.sqrt(1-up*up);
      put(group,ball(.024,.0085,.013),glow(i%2 ? 0xff7a1c : 0xffc24a),[.1*flat*Math.cos(angle),.086*up,.091*flat*Math.sin(angle)],[0,-angle,i]);
    });
  },
  stardust: group => {
    put(group,turned([.001,.01],[.03,-.005],[.075,-.045],[.115,-.06]),lit(0xf3dd9a,{ emissiveIntensity: .45 }));
    for (let i = 0; i<22; i++) put(group,new THREE.OctahedronGeometry(.007+.006*(i%3)/2),glow(i%3 ? 0xffe9a3 : 0xffffff),[.1*Math.cos(i*2.4)*Math.sqrt(i/22),-.03+.15*((i*7)%22)/22,.1*Math.sin(i*2.4)*Math.sqrt(i/22)]);
  },
  spiritfur: group => {
    for (let i = 0; i<19; i++) {
      const a = i*2.4, r = .038*Math.sqrt(i/19), out = .05+r*1.9;
      put(group,horn(path([r*Math.cos(a),-.1,r*Math.sin(a)],[r*1.3*Math.cos(a),-.01,r*1.3*Math.sin(a)],[out*Math.cos(a),.085+.02*(i%3),out*Math.sin(a)]),t => .0105*(1-t)+.001,10),lit(i%3 ? 0xcfe9ff : 0x9fc8ff,{ emissiveIntensity: .6 }));
    }
    put(group,rod(.043,.043,.02),lit(0x6f86b8),[0,-.085,0]);
  },
  thunderscale: group => {
    put(group,cut([[0,-.16],[.085,-.08],[.11,.03],[.075,.12],[0,.15],[-.075,.12],[-.11,.03],[-.085,-.08]],.024),lit(0x3d4a8f,{ metalness: .4, roughness: .25 }));
    put(group,cut([[0,-.115],[.055,-.055],[.072,.025],[.05,.085],[0,.106],[-.05,.085],[-.072,.025],[-.055,-.055]],.032),lit(0x5b6cc4,{ metalness: .4, roughness: .25 }));
    put(group,cut([[.02,.09],[-.032,.0],[-.002,.0],[-.022,-.085],[.036,.02],[.006,.02],[.04,.09]],.04),glow(0xfff08a));
  },
  comet: group => {
    put(group,ball(.055),glow(0xf5fdff),[.07,-.06,0]);
    put(group,pebble(.075,.075,.075,3),clear(0x8fdcff,.5),[.07,-.06,0]);
    for (const [turn,long,color] of [[.8,.3,0x7cc8ff],[.66,.24,0xbfe9ff],[.95,.22,0x9b8bff]] as Place3[])
      put(group,cone(.032,long,10),clear(color,.45),[.07-Math.sin(turn)*long/2,-.06+Math.cos(turn)*long/2,0],[0,0,turn]);
  },
  antler: group => {
    const look = lit(0xdfe8ff,{ emissiveIntensity: .5, roughness: .3 });
    put(group,horn(path([-.06,-.16,0],[-.075,-.06,0],[-.03,.04,.01],[.05,.11,.015],[.1,.19,.01]),t => .02*(1-.75*t)),look);
    for (const [from,to] of [[[-.074,-.06,0],[-.13,.02,.01]],[[-.045,.02,.01],[-.06,.14,.02]],[[.02,.085,.012],[.01,.19,.02]],[[.05,.11,.015],[.13,.1,.03]]] as [Place3, Place3][]) {
      const bend: Place3 = [(from[0]+to[0])/2+(to[0]<from[0] ? -.015 : .015),(from[1]+to[1])/2-.01,(from[2]+to[2])/2];
      put(group,horn(path(from,bend,to),t => .0125*(1-.8*t),12),look);
    }
    put(group,rod(.028,.025,.016),look,[-.06,-.155,0]);
  },
};

export const FOUND = Object.keys(FINDS);
const made = new Map<string, THREE.Group>();

/** Everything that may lie on a trail, in the valley and far away. */
export const FIND_IDS = [...FOUND,...Object.keys(FAR_FINDS)];

/** A find, by its id. */
export function findModel(id: string) {
  let model = made.get(id);
  if (!model) {
    const far = FAR_FINDS[id], parts = new THREE.Group();
    if (!far) (FINDS[id] || FINDS.skipper!)(parts);
    model = new THREE.Group();
    model.add(far ? far() : joined(parts));
    made.set(id,model);
  }
  return model.clone();
}
