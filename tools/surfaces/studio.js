// Copyright 2026 James Trefry
// SPDX-License-Identifier: MIT

// Draws the surface pictures, in Chrome. `make.mjs` opens it. A recipe is a bit
// of GLSL that gives the color of each dot, and may read scans and models.
import * as THREE from "three";
import { GLTFLoader } from "three/addons/loaders/GLTFLoader.js";

const canvas=document.createElement("canvas");
const renderer=new THREE.WebGLRenderer({canvas,alpha:true,premultipliedAlpha:false,preserveDrawingBuffer:true,antialias:true});
renderer.setClearColor(0,0);
const quad=new THREE.Mesh(new THREE.PlaneGeometry(2,2)), flat=new THREE.Scene().add(quad), eye=new THREE.OrthographicCamera(-1,1,1,-1,0,2);
quad.frustumCulled=false;

/** What every recipe may use. Whatever says "tiled" is the same on opposite edges, if `cells` is a whole number. */
const HELP=`
float hash(vec2 p){p=fract(p*vec2(.1031,.1030));p+=dot(p,p.yx+33.33);return fract((p.x+p.y)*p.x*31.7);}
vec2 hash2(vec2 p){return vec2(hash(p),hash(p+57.31));}
/** Smooth noise from 0 to 1, tiled. */
float soft(vec2 at,vec2 cells,float seed){
  vec2 p=at*cells,i=floor(p),f=fract(p);f=f*f*f*(f*(f*6.-15.)+10.);
  #define N(o) hash(mod(i+o,cells)+seed*17.13)
  return mix(mix(N(vec2(0)),N(vec2(1,0)),f.x),mix(N(vec2(0,1)),N(vec2(1)),f.x),f.y);
}
/** Noise of several sizes at once, tiled. */
float cloudy(vec2 at,vec2 cells,float seed){
  float sum=0.,size=.5;
  for(int k=0;k<6;k++){sum+=size*soft(at,cells,seed+float(k));cells*=2.;size*=.5;}
  return sum/.984;
}
/** How far the nearest and the second nearest of many scattered points are, and a number for the nearest. Tiled. */
vec3 grains(vec2 at,vec2 cells,float seed){
  vec2 p=at*cells,i=floor(p),f=fract(p);vec3 best=vec3(9.,9.,0.);
  for(int y=-1;y<=1;y++)for(int x=-1;x<=1;x++){
    vec2 o=vec2(x,y),c=mod(i+o,cells)+seed*13.7;float d=length(o+hash2(c)-f);
    if(d<best.x)best=vec3(d,best.x,hash(c+3.1));else if(d<best.y)best.y=d;
  }
  return best;
}
float light(vec3 c){return dot(c,vec3(.299,.587,.114));}
/** 0 below a, 1 above b. */
float rise(float a,float b,float x){return smoothstep(a,b,x);}
/** A color for each level of gray: three colors at 0, .5 and 1. */
vec3 ramp(float x,vec3 a,vec3 b,vec3 c){return x<.5?mix(a,b,x*2.):mix(b,c,x*2.-1.);}
vec3 hex(int c){return vec3(c>>16&255,c>>8&255,c&255)/255.;}
/** More or less difference, round the middle. */
vec3 punch(vec3 c,float by){return clamp((c-.5)*by+.5,0.,1.);}
`;

const pictures=new THREE.TextureLoader(), known=new Map();
function picture(url) {
  if (!known.has(url)) known.set(url,pictures.loadAsync(url).then(map=>{
    map.wrapS=map.wrapT=THREE.RepeatWrapping;
    map.colorSpace=THREE.NoColorSpace;
    map.anisotropy=16;
    return map;
  }));
  return known.get(url);
}

/** Draw one picture, and give it as a WebP file in base64. */
async function draw({size:[width,height],good=.75,paint,scans={},cells,wraps=true}) {
  const uniforms={dots:{value:new THREE.Vector2(width,height)}}, names=[];
  for (const [name,files] of Object.entries(scans)) for (const [kind,url] of Object.entries(files)) if (kind!=="model") {
    const id=kind==="color" ? name : name+"_"+kind;
    names.push(id);
    uniforms[id]={value:await picture(url)};
  }
  if (cells) {
    // The models are drawn twice as large, so that their thin leaves have soft edges.
    names.push("drawn");
    uniforms.drawn={value:await sitting(cells,2*width,2*height)};
  }
  renderer.setSize(width,height,false);
  quad.material=new THREE.RawShaderMaterial({glslVersion:THREE.GLSL3,uniforms,depthTest:false,blending:THREE.NoBlending,
    vertexShader:"in vec3 position;in vec2 uv;out vec2 at;void main(){at=uv;gl_Position=vec4(position,1.);}",
    fragmentShader:`precision highp float;precision highp int;in vec2 at;out vec4 dot_;uniform vec2 dots;
      ${names.map(name=>`uniform sampler2D ${name};`).join("")}
      ${HELP}
      ${paint}
      void main(){dot_=paint(at);}`});
  renderer.outputColorSpace=THREE.LinearSRGBColorSpace;
  // On a busy graphics card the first try can come out empty.
  const gl=renderer.getContext(), dot=new Uint8Array(4*width);
  for (let tries=0;!dot.some(Boolean);tries++) {
    if (tries>5) throw new Error("Nothing was drawn");
    renderer.render(flat,eye);
    gl.readPixels(0,height>>1,width,1,gl.RGBA,gl.UNSIGNED_BYTE,dot);
  }
  const blob=await new Promise(done=>canvas.toBlob(done,"image/webp",good)), bytes=new Uint8Array(await blob.arrayBuffer());
  let text="";
  for (let i=0;i<bytes.length;i+=8192) text+=String.fromCharCode(...bytes.subarray(i,i+8192));
  return btoa(text);
}

// ---- Models that sit for their picture ----

const loader=new GLTFLoader(), models=new Map();
async function load({model,mask}) {
  if (!models.has(model)) models.set(model,(async()=>{
    const {scene}=await loader.loadAsync(model), alpha=mask && await picture(mask);
    if (alpha) alpha.flipY=false;
    scene.updateMatrixWorld(true);
    scene.traverse(one=>{
      if (!one.isMesh) return;
      const {map}=one.material;
      one.material=new THREE.MeshLambertMaterial({map,side:THREE.DoubleSide,...(alpha ? {alphaMap:alpha,alphaTest:.35} : {})});
    });
    return scene;
  })());
  return models.get(model);
}
const parts=scene=>{ const found=[]; scene.traverse(one=>{ if (one.isMesh) found.push(one); }); return found; };

/** The parts of a model, and how large each is, for whoever writes a recipe. */
const list=async files=>parts(await load(files)).map((one,i)=>{ const size=new THREE.Box3().setFromObject(one).getSize(new THREE.Vector3()); return `${i} ${one.name} ${size.toArray().map(x=>x.toFixed(2))}`; });

/**
 * Every model in a square of its own: `at` is [x, y, wide, high] in shares of
 * the whole, from the bottom left. The light is soft and from above, because
 * each world brings its own sun.
 */
async function sitting(cells,width,height) {
  renderer.setSize(width,height,false);
  renderer.outputColorSpace=THREE.SRGBColorSpace;
  renderer.setScissorTest(true);
  renderer.clear();
  for (const {files,part,parts: several,at:[x,y,w,h],turn=0,tilt=0,roll=0,fill=.96,foot=0,light=1} of cells) {
    const all=parts(await load(files)), room=new THREE.Scene(), above=new THREE.DirectionalLight(0xffffff,1.3*light), stand=new THREE.Group(), chosen=several ?? (part===undefined ? all.map((_,i)=>i) : [part]);
    for (const i of chosen) {
      const one=all[i].clone();
      all[i].matrixWorld.decompose(one.position,one.quaternion,one.scale);
      if (chosen.length===1) one.position.set(0,0,0);
      stand.add(one);
    }
    const mount=new THREE.Group().add(stand);
    stand.rotation.set(0,turn,0);
    mount.rotation.set(tilt,0,roll);
    room.add(mount,new THREE.HemisphereLight(0xffffff,0x6a6a6a,2.6*light),above);
    above.position.set(.35,1,.8);
    room.updateMatrixWorld(true);
    const box=new THREE.Box3().setFromObject(mount,true), size=box.getSize(new THREE.Vector3()), middle=box.getCenter(new THREE.Vector3());
    // As large as it can be, and standing on the lower edge.
    const wide=w*width, high=h*height, scale=Math.max(size.x/wide,size.y/high)/fill, view=new THREE.OrthographicCamera(-wide*scale/2,wide*scale/2,high*scale,0,.01,size.z+20);
    view.position.set(middle.x,box.min.y-foot*high*scale,box.max.z+10);
    renderer.setViewport(x*width,y*height,wide,high);
    renderer.setScissor(x*width,y*height,wide,high);
    renderer.render(room,view);
  }
  renderer.setScissorTest(false);
  renderer.setViewport(0,0,width,height);
  const copy=document.createElement("canvas");
  [copy.width,copy.height]=[width,height];
  copy.getContext("2d").drawImage(canvas,0,0);
  const map=new THREE.CanvasTexture(copy);
  map.colorSpace=THREE.NoColorSpace;
  map.generateMipmaps=true;
  return map;
}

Object.assign(window,{studio:{draw,list}});
