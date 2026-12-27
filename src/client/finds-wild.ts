// SPDX-License-Identifier: MIT

// The finds that something alive has left behind, or is still using: feathers,
// a wing, shed skins, and the two that shine at night.
import * as THREE from "three";
import { around, ball, box, glow, horn, lit, paint, painted, path, put, rod, TAU, turned } from "./find-shapes.ts";
import type { Build, Place3, Point } from "./find-shapes.ts";

const wave = (n: number,seed: number) => Math.sin(n*12.9898+seed*78.233)*43758.5453%1;

// ---- Feathers ----

/** A feather: its vane, its tip, and how many bars cross it. It bends a little, one side is wider, and it has split here and there. */
export function feather(vane: number,tip: number,{ bars = 0, bar = 0x1b1a1c, wide = .055, long = .36, shaft = 0xf1e6cf } = {}): Build {
  return group => {
    const bend = (t: number) => .11*long*Math.sin(Math.PI*t*.8), up = (t: number) => (t-.36)*long;
    const width = (t: number,side: number) => wide*(side<0 ? .68 : 1.08)*Math.sin(Math.PI*Math.min(1,.14+t*.86))**.6;
    // Where the barbs have let go of each other.
    const split = (t: number,side: number) => [.24,.47,.71].reduce((open,at,i) => {
      const past = t-at-.05*wave(i+side,3);
      return past>0 && past<.045 ? Math.max(open,1-past/.045) : open;
    },0);
    const colors: number[] = [], points: number[] = [], faces: number[] = [], color = new THREE.Color(), rows = 90, across = 5;
    for (let i = 0; i<=rows; i++) {
      const t = i/rows;
      for (let k = -across; k<=across; k++) {
        const side = Math.sign(k), share = Math.abs(k)/across, out = width(t,side)*share*(1-.42*split(t,side)*share);
        // The barbs run upward, so every bar on them is a chevron.
        const on = Math.min(1,t+.09*share), barred = bars>0 && t>.1 && on<.8 && ((on-.1)*bars/.7)%1<.4;
        points.push(bend(t)+side*out,up(t)+.09*share*long*.8,.012*share*share);
        color.set(on>.8 ? tip : barred ? bar : vane).multiplyScalar(on>.8 ? 1 : 1-.12*share).toArray(colors,colors.length);
        if (i<rows && k<across) { const n = i*(2*across+1)+k+across, m = n+2*across+1; faces.push(n,n+1,m,n+1,m+1,m); }
      }
    }
    const blade = new THREE.BufferGeometry();
    blade.setAttribute("position",new THREE.Float32BufferAttribute(points,3));
    blade.setAttribute("color",new THREE.Float32BufferAttribute(colors,3));
    blade.setIndex(faces);
    blade.computeVertexNormals();
    put(group,blade,painted());
    const quill = path(...[-.2,0,.3,.6,.97].map((t): Place3 => [bend(Math.max(0,t)),up(t),.007]));
    put(group,horn(quill,t => .0062*(1-.78*t),24),lit(shaft));
    group.rotation.z = -.42;
  };
}

// ---- A wing ----

/** The wing of a luna moth, with the long tail that a bat bites instead. */
export const moth: Build = group => {
  const curve = (...points: Point[]) => new THREE.Shape(new THREE.SplineCurve([...points,points[0]!].map(([x,y]) => new THREE.Vector2(x,y))).getPoints(110));
  const pale = lit(0xb4eab9,{ emissiveIntensity: .4 }), vein = lit(0x7fbf8c), rim = lit(0x8a3f63);
  const hind = curve([-.05,-.01],[.02,.03],[.075,.0],[.085,-.045],[.068,-.09],[.07,-.135],[.1,-.18],[.085,-.2],[.048,-.18],[.03,-.13],[.012,-.09],[-.025,-.06]);
  const fore = curve([-.075,.01],[-.055,.055],[.0,.105],[.075,.142],[.135,.138],[.13,.105],[.115,.07],[.1,.03],[.05,.005],[-.02,-.01]);
  put(group,new THREE.ExtrudeGeometry(hind,{ depth: .004, bevelEnabled: false }),pale,[0,0,-.006]);
  put(group,new THREE.ExtrudeGeometry(fore,{ depth: .005, bevelEnabled: false }),pale);
  put(group,horn(path([-.08,.005,.004],[-.06,.055,.004],[0,.109,.004],[.078,.146,.004],[.138,.141,.004]),t => .0075*(1-.55*t)),rim);
  // The veins all begin at the shoulder.
  for (const [x,y] of [[.095,.128],[.122,.1],[.112,.066],[.088,.032],[.04,.008]] as Point[]) put(group,horn(path([-.066,.012,.006],[x*.35-.02,y*.5+.012,.007],[x,y,.006]),t => .0021*(1-.5*t),12),vein);
  for (const [x,y] of [[.078,-.03],[.066,-.085],[.086,-.186]] as Point[]) put(group,horn(path([-.04,-.012,.0],[x*.55,y*.5-.012,.0],[x,y,.0]),t => .002*(1-.5*t),12),vein);
  // Two eyes that see nothing. They are for whoever looks at them.
  for (const [x,y,size] of [[.032,.077,1],[.03,-.034,.8]] as Place3[]) {
    put(group,rod(.0155,.0155,.004,20).scale(size,1,size*.8),lit(0x5a2745),[x,y,.007],[Math.PI/2,0,0]);
    put(group,rod(.0115,.0115,.007,20).scale(size,1,size*.8),lit(0xf6e7a4),[x,y,.007],[Math.PI/2,0,0]);
    put(group,rod(.0048,.0048,.01,12).scale(size,1,size),lit(0x3a1d33),[x,y,.007],[Math.PI/2,0,0]);
  }
  group.rotation.z = .12;
};

// ---- Shed skins ----

interface Skin { base: number; marks: number; kind: "stripes" | "bands" | "blotches" | "three" | "diamonds"; long: number; thick: number; curves: number; sway: number; also?: number }
/**
 * A skin that somebody has crawled out of, and is done with: thin, full of
 * folds, torn at the tail, and open at the mouth, where whoever wore it left.
 * The rattle is not on it. Nobody ever leaves that behind.
 */
function skin(group: THREE.Object3D,points: Place3[],{ base, marks, kind, thick, also = marks }: Skin,rows: number) {
  const curve = path(...points), across = 18, at = new THREE.Vector3(), along = new THREE.Vector3(), side = new THREE.Vector3(), up = new THREE.Vector3(0,1,0), color = new THREE.Color();
  const long = curve.getLength(), scales = Math.round(long/(thick*.42));
  /** Its outside, or its inside: the same, a little smaller, and in the dark. */
  const layer = (inside: boolean) => {
    const spots: number[] = [], colors: number[] = [], faces: number[] = [];
    for (let i = 0; i<=rows; i++) {
      const t = i/rows;
      curve.getPointAt(t,at);
      curve.getTangentAt(t,along);
      side.crossVectors(along,up).normalize();
      // The thin end, the body, a neck, and then a head that has been pushed wide open.
      const neck = Math.max(0,1-Math.abs(t-.86)/.06), head = Math.min(1,Math.max(0,(t-.87)/.06));
      const wide = thick*(.2+.8*Math.min(1,t/.4)**.75)*(1-.3*neck)*(1+.42*head)*(inside ? .93 : 1), high = wide*(.62+.1*Math.sin(t*34)+.2*head);
      for (let k = 0; k<=across; k++) {
        const a = TAU*k/across, c = Math.cos(a), s = Math.sin(a), fold = 1+.055*Math.sin(t*88+c*2)+.045*Math.sin(t*57+s*3);
        const torn = i===0 ? thick*.7*wave(k%across,5) : i===rows ? thick*(.9*Math.max(0,-s)-.25*Math.max(0,s)+.16*wave(k%across,7)) : 0;
        spots.push(at.x+side.x*c*wide*fold-along.x*torn,at.y+s*high*fold,at.z+side.z*c*wide*fold-along.z*torn);
        const near = Math.abs((t*scales*.085)%1-.5)*2, flank = Math.abs(c);
        const on = kind==="stripes" ? flank<.24 && s>0 || Math.abs(flank-.86)<.1 : kind==="bands" ? near>.55 : kind==="three" ? near>.42 : kind==="diamonds" ? s>-.1 && near+flank*.9<.8 && near+flank*.9>.36 : s>.05 && near+flank*.8<.62;
        color.set(inside ? 0x5b4a38 : on && t<.87 ? (kind==="three" && near>.72 ? also : marks) : base).lerp(new THREE.Color(0xfff6e2),inside ? 0 : .26).toArray(colors,colors.length);
        if (i<rows && k<across) { const n = i*(across+1)+k, m = n+across+1; faces.push(n,m,n+1,n+1,m,m+1); }
      }
    }
    const shape = new THREE.BufferGeometry();
    shape.setAttribute("position",new THREE.Float32BufferAttribute(spots,3));
    shape.setAttribute("color",new THREE.Float32BufferAttribute(colors,3));
    shape.setIndex(faces);
    shape.computeVertexNormals();
    return shape;
  };
  put(group,layer(false),painted({ roughness: .4 }));
  put(group,layer(true),painted({ emissiveIntensity: .1 }));
  // The wide scales of its belly, as rings that go nearly all the way round. A giant lies on its own.
  const line = lit(new THREE.Color(base).multiplyScalar(.66).getHex());
  if (kind!=="diamonds") for (let i = 1; i<scales*.86; i += 2) {
    const t = i/scales, wide = thick*(.2+.8*Math.min(1,t/.4)**.75)*(1-.3*Math.max(0,1-Math.abs(t-.86)/.06));
    const ring = put(group,new THREE.TorusGeometry(wide*1.02,thick*.022,4,14,Math.PI*.9),line);
    ring.position.copy(curve.getPointAt(t));
    curve.getTangentAt(t,along);
    ring.rotation.set(0,Math.atan2(along.x,along.z),0);
    ring.rotateZ(Math.PI*1.05);
    ring.scale.y = .64;
  }
  // A clear scale over each eye comes off with the rest.
  curve.getPointAt(.95,at);
  curve.getTangentAt(.95,along);
  side.crossVectors(along,up).normalize();
  for (const way of [-1,1]) put(group,ball(thick*.3,thick*.3,thick*.3),lit(0xf4f8f6,{ roughness: .05, emissiveIntensity: .3 })).position.copy(at).addScaledVector(side,way*thick*1.12).add(new THREE.Vector3(0,thick*.5,0));
}
export const shed = (base: number,marks: number,kind: Skin["kind"],more: Partial<Skin> = {}): Build => group => {
  const own: Skin = { base, marks, kind, long: .36, thick: .027, curves: 1.6, sway: .055, ...more }, points: Place3[] = [], lying = new THREE.Group();
  for (let i = 0; i<=24; i++) {
    const t = i/24, out = Math.max(0,(t-.8)/.2);
    // Its mouth has turned to whoever looks.
    points.push([(t-.5)*own.long-.035*out*out,.01*Math.sin(t*9)+.012*out,own.sway*Math.sin(TAU*own.curves*t+.4)*(1-.35*t)*(1-out)+.085*out*out]);
  }
  skin(lying,points,own,130);
  // So that whoever looks from the side sees its back.
  lying.rotation.x = .62;
  group.add(lying);
};
/** Whoever this belonged to needs more room now. */
export const giantshed: Build = group => {
  const points: Place3[] = [];
  for (let i = 0; i<=28; i++) { const a = -i*.55-.4, r = .066+i*.0028; points.push([r*Math.cos(a),-.075+i*.0036,r*Math.sin(a)]); }
  // The way out is the last thing that anybody sees of them.
  points.push([-.135,.045,.075],[-.092,.075,.13],[-.03,.105,.152],[.04,.115,.185]);
  skin(group,points,{ base: 0xf1e2bb, marks: 0x9c6f38, kind: "diamonds", long: 1, thick: .034, curves: 0, sway: 0 },300);
  group.rotation.x = .42;
};

// ---- What shines at night ----

/** Rotten wood with a light on. The caps are the only part that anybody ever writes home about. */
export const foxfire: Build = group => {
  const log = new THREE.CylinderGeometry(.052,.058,.27,26,16,true).rotateZ(Math.PI/2), at = log.attributes.position!;
  for (let i = 0; i<at.count; i++) {
    const x = at.getX(i), a = Math.atan2(at.getZ(i),at.getY(i)), end = Math.abs(x)/.135, ridge = 1+.1*Math.abs(Math.sin(a*6.5+Math.sin(x*22)*.6))+.05*Math.sin(x*40+a*3);
    // Both ends have broken off, and not in one piece.
    at.setXYZ(i,end>.99 ? x+Math.sign(x)*.018*(wave(Math.round(a*4),2)-.3) : x,at.getY(i)*ridge,at.getZ(i)*ridge);
  }
  log.computeVertexNormals();
  const lying = new THREE.Group();
  put(lying,paint(log,(x,y,z) => Math.sin(Math.atan2(z,y)*13+Math.sin(x*22)*1.2)>.55 ? 0x4a3524 : 0x7a5b3d),painted({ roughness: .95 }));
  for (const side of [-1,1]) {
    put(lying,rod(.05,.05,.006,22).rotateZ(Math.PI/2),lit(0xb98d5c),[side*.118,0,0]);
    for (const r of [.016,.032]) put(lying,new THREE.TorusGeometry(r,.0022,5,22).rotateY(Math.PI/2),lit(0x6b4a2d),[side*.122,0,0]);
  }
  const cap = lit(0x7dffb0,{ emissiveIntensity: .85, roughness: .4 }), under = glow(0xd6ffe0), stem = lit(0xc9f5cf,{ emissiveIntensity: .5 }), spot = glow(0xeafff0);
  for (const [x,z,tall,size,lean] of [[-.078,.012,.07,.034,.35],[-.03,.03,.115,.05,.12],[.03,.0,.085,.04,-.2],[.076,.026,.055,.03,-.5],[-.005,.05,.045,.026,.0],[.1,-.012,.04,.022,-.6]] as [number, number, number, number, number][]) {
    const one = new THREE.Group();
    one.position.set(x,.042,z);
    one.rotation.set(z*5,0,lean);
    put(one,horn(path([0,-.01,0],[.004,tall*.5,.002],[0,tall,0]),t => size*(.2-.06*t),10),stem);
    // A cap with its rim turned in, and gills under it.
    put(one,turned([0,size*.72],[size*.38,size*.64],[size*.74,size*.36],[size*.98,size*.02],[size,-size*.1],[size*.9,-size*.13]),cap,[0,tall,0]);
    put(one,new THREE.CylinderGeometry(size*.92,size*.18,size*.1,20,1,true),under,[0,tall-size*.09,0]);
    around(16,angle => put(one,box(size*.72,size*.12,.0012),lit(0x5fbf86),[size*.52*Math.cos(angle),tall-size*.1,size*.52*Math.sin(angle)],[0,-angle,0]));
    around(5,(angle,i) => put(one,ball(size*.1,size*.05,size*.1),spot,[size*.5*Math.cos(angle+i),tall+size*.55,size*.5*Math.sin(angle+i)],[.5*Math.sin(angle+i),0,-.5*Math.cos(angle+i)]));
    lying.add(one);
  }
  lying.position.y = -.05;
  lying.rotation.set(.12,-.25,.06);
  group.add(lying);
};

/** It opens once, in the dark, for a moth. It is as wide as a hand, and so thin that the star in it is mostly folds. */
export const moonflower: Build = group => {
  const flower = new THREE.Group(), rings = 22, sides = 80, points: number[] = [], colors: number[] = [], faces: number[] = [], color = new THREE.Color(), WHITE = new THREE.Color(0xfbf9ff), CREAM = new THREE.Color(0xdfe6b4), DEEP = new THREE.Color(0xe9ecc0);
  for (let i = 0; i<=rings; i++) for (let k = 0; k<=sides; k++) {
    const t = i/rings, a = TAU*k/sides, five = Math.cos(5*a), ray = Math.max(0,five)**3, open = Math.max(0,(t-.38)/.62);
    const r = t<.38 ? .012+.012*(t/.38)**3 : .024+.108*open**.8*(1+open*(.075*five+.018*Math.sin(15*a+1)));
    // Its folds stand up a little, and its edge rolls back.
    const y = t<.38 ? -.115+.115*t/.38 : .052*Math.sin(open*2.1)+.006*ray*open-.004*Math.cos(10*a)*open;
    points.push(r*Math.sin(a),y,r*Math.cos(a));
    color.copy(WHITE).lerp(CREAM,open>0 ? Math.min(1,ray*2.2)*(1-.72*open) : 0).lerp(DEEP,Math.max(0,1-open*4)).toArray(colors,colors.length);
    if (i<rings && k<sides) { const n = i*(sides+1)+k, m = n+sides+1; faces.push(n,n+1,m,n+1,m+1,m); }
  }
  const trumpet = new THREE.BufferGeometry();
  trumpet.setAttribute("position",new THREE.Float32BufferAttribute(points,3));
  trumpet.setAttribute("color",new THREE.Float32BufferAttribute(colors,3));
  trumpet.setIndex(faces);
  trumpet.computeVertexNormals();
  put(flower,trumpet,painted({ emissive: 0x8f8fb0, emissiveIntensity: .7 }));
  // The five creases, from its throat to its edge.
  around(5,angle => put(flower,horn(path([.024*Math.sin(angle),.006,.024*Math.cos(angle)],[.07*Math.sin(angle),.05,.07*Math.cos(angle)],[.137*Math.sin(angle),.05,.137*Math.cos(angle)]),t => .0032*(1-.75*t),12),lit(0xb9c78a)));
  around(5,(angle,i) => { put(flower,rod(.0014,.0014,.05,5),lit(0xf4efd2),[.006*Math.cos(angle),.02,.006*Math.sin(angle)]); put(flower,ball(.0042,.0066,.0042),lit(0xf2cf5a),[.006*Math.cos(angle)+.002*i-.004,.047,.006*Math.sin(angle)]); });
  around(5,angle => put(flower,ball(.008,.026,.004),lit(0x5f8f45),[.014*Math.cos(angle),-.1,.014*Math.sin(angle)],[0,-angle,0]));
  flower.position.set(-.012,.045,.03);
  flower.rotation.set(1.02,0,.16);
  group.add(flower);
  // It climbs, and has another one ready for tomorrow night.
  const green = lit(0x5b8f42);
  put(group,horn(path([.06,-.17,-.02],[.035,-.12,-.045],[.075,-.07,-.05],[.06,-.02,-.055],[.105,.03,-.05],[.095,.09,-.045]),() => .0052,40),lit(0x6f8f4a));
  put(group,horn(path([.047,-.1,-.05],[-.0,-.1,-.05],[-.02,-.07,-.03]),() => .0044,12),green);
  const curl: Place3[] = [];
  for (let i = 0; i<=22; i++) { const a = i*.62; curl.push([.1+.012*i/3+.014*Math.cos(a)*(1-i/40),-.06+.0045*i*.4+.014*Math.sin(a)*(1-i/40),-.04]); }
  put(group,horn(path([.07,-.06,-.05],...curl),t => .0024*(1-.5*t),60),green);
  const bud = put(group,new THREE.LatheGeometry([[.001,-.03],[.008,-.024],[.0135,0],[.012,.03],[.004,.058],[.0005,.066]].map(([x,y]) => new THREE.Vector2(x,y)),14),painted({ emissiveIntensity: .8 }),[.094,.115,-.045],[0,0,-.25]);
  paint(bud.geometry,(x,y,z) => Math.sin(3*Math.atan2(z,x)+y*110)>.2 ? 0xf8f6f0 : 0xc8d39a);
  // Leaves like hearts, folded along the middle.
  for (const [x,y,z,size,turn] of [[-.105,-.095,-.03,1,.75],[.125,-.125,-.03,.78,-.85],[.13,.02,-.06,.62,-1.5]] as [number, number, number, number, number][]) {
    const heart = new THREE.Shape();
    heart.moveTo(0,0); heart.bezierCurveTo(.012,.034,.062,.03,.056,-.012); heart.bezierCurveTo(.05,-.05,.018,-.075,0,-.11); heart.bezierCurveTo(-.018,-.075,-.05,-.05,-.056,-.012); heart.bezierCurveTo(-.062,.03,-.012,.034,0,0);
    const leaf = new THREE.Group();
    put(leaf,new THREE.ExtrudeGeometry(heart,{ depth: .003, bevelEnabled: false, curveSegments: 10 }),lit(0x4f8a3e));
    put(leaf,horn(path([0,.004,.005],[.001,-.05,.006],[0,-.104,.004]),t => .0026*(1-.7*t),10),lit(0x9cc07a));
    for (const side of [-1,1]) for (const [from,to] of [[-.012,.012],[-.032,-.022],[-.052,-.05]] as Point[]) put(leaf,horn(path([0,from,.005],[side*.02,(from+to)/2-.004,.005],[side*(.044+to*.35),to,.004]),t => .0016*(1-.6*t),8),lit(0x9cc07a));
    leaf.position.set(x,y,z);
    leaf.rotation.set(-.35,turn*.25,turn);
    leaf.scale.setScalar(size);
    group.add(leaf);
  }
};
