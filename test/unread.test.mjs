// Copyright 2026 James Trefry
// SPDX-License-Identifier: MIT

// Nothing is in a picture until the graphics card can draw it, and nothing that was there goes away for it.
import assert from "node:assert/strict";
import test from "node:test";
import { fileURLToPath } from "node:url";
import { build } from "esbuild";
import { ourSnake } from "../build.mjs";

globalThis.window ??= {};
// Every picture has time enough, however busy this computer is. `slow` makes each program take so long to ask for.
let time=0, slow=0;
performance.now=()=>time;
// Node alone cannot find the files inside of the animal package.
const { outputFiles:[script] }=await build({
  stdin:{contents:`export * as THREE from "three"; export { keepPrograms } from "./src/client/programs.ts";`,resolveDir:fileURLToPath(new URL("..",import.meta.url))},
  bundle:true,format:"esm",write:false,logLevel:"warning",plugins:[ourSnake],
});
/** The files as one, once for each kind of machine. */
async function load(phone) {
  const {matchMedia}=globalThis;
  globalThis.matchMedia=()=>({matches:phone});
  try { return await import("data:text/javascript;base64,"+Buffer.from(script.text+`\n// ${phone}`).toString("base64")); }
  finally { globalThis.matchMedia=matchMedia; }
}
const { THREE, keepPrograms }=await load(false), { keepPrograms:onPhone }=await load(true);

const lampsIn=place=>{ let many=0; place.traverseVisible(one=>{ if (one.isPointLight && one.layers.mask) many++; }); return many; };
/** Every program that a thing needs. It is its own for each kind of thing, for each side of whatever is transparent and has two, and for every number of suns. */
function namesOf({material,isInstancedMesh,geometry},place) {
  let suns=0;
  place.traverseVisible(one=>{ if (one.isDirectionalLight) suns++; });
  const name=material.name+(isInstancedMesh ? " many" : "")+(geometry?.attributes.normal ? " smooth" : "")+(suns ? " in the sun".repeat(suns) : "");
  return material.transparent && material.side===THREE.DoubleSide ? [name+" back",name] : [name];
}
/** A card that reads a program when it is told to, and notes what is in each picture. */
function slowCard() {
  const read=new Map(), about=new Map(), hears=()=>assert.ok(!card.behind,"the page waits until the card has taken note of everything"), card={
    pictures:[],asked:[],read,
    /** Whether it has not yet taken note of what it was asked for. */
    behind:false,
    getContext:()=>({SIGNALED:1,fenceSync:()=>({}),flush() {},deleteSync() {},getSyncParameter:()=>card.behind ? 0 : 1}),
    domElement:new EventTarget(),
    properties:{get:material=>{ if (!about.has(material)) about.set(material,{programs:new Map()}); return about.get(material); }},
    getRenderTarget:()=>null,
    setRenderTarget() {},
    compile(thing,camera,place) {
      thing.traverse(one=>{
        if (!one.material) return;
        if (one.name) card.asked.push(one.name);
        time+=slow;
        assert.equal(lampsIn(place),20,"with another number of lamps, the card reads all of it again");
        const {programs}=card.properties.get(one.material);
        for (const name of namesOf(one,place)) {
          if (!read.has(name)) read.set(name,{cacheKey:name,usedTimes:0,ready:false,isReady() { hears(); return this.ready; },getAttributes() {},
            // This is what holds up the page as long as there is anything left to read.
            getUniforms() { for (const [other,{ready}] of read) assert.ok(ready,`the page waits for "${other}"`); }});
          const program=read.get(name);
          if (programs.has(name)) continue;
          programs.set(name,program);
          program.usedTimes++;
          one.material.addEventListener("dispose",()=>{ for (const {cacheKey} of programs.values()) if (!--read.get(cacheKey).usedTimes) read.delete(cacheKey); programs.clear(); });
        }
      });
    },
    render(scene,camera) {
      const seen=[];
      scene.traverseVisible(one=>{
        if (!one.material || !one.layers.test(camera.layers)) return;
        seen.push(one.name+(one.material.name===one.name || one.isInstancedMesh ? "" : " in "+one.material.name));
        for (const name of namesOf(one,scene)) assert.ok(card.properties.get(one.material).programs.get(name)?.ready,`the page waits for "${name}"`);
      });
      card.pictures.push(seen.join(" "));
    },
    /** It has read all of it by now. */
    done() { for (const program of read.values()) program.ready=true; },
  };
  return card;
}
const named=(name,material=new THREE.MeshBasicMaterial({name}))=>Object.assign(new THREE.Mesh(new THREE.BufferGeometry(),material),{name});
function world(keep=keepPrograms) {
  const card=slowCard(), scene=new THREE.Scene(), programs=keep(card,scene,new THREE.PerspectiveCamera());
  // A snake is read first, before there is any.
  programs.draw();
  assert.deepEqual(card.pictures.splice(0),[""]);
  card.done();
  return {card,scene,programs};
}

test("something new is missing until the card has read it, and what hangs on it is not",()=>{
  const {card,scene,programs}=world(), tree=named("tree"), nest=named("nest");
  scene.add(nest);
  programs.draw();
  card.done();
  programs.draw();
  scene.add(tree);
  tree.add(nest);
  assert.equal(programs.draw(),false);
  card.done();
  assert.equal(programs.draw(),true);
  assert.deepEqual(card.pictures,["","nest","nest","tree nest"]);
  // Each was asked for alone, and once.
  assert.deepEqual(card.asked,["nest","tree"]);
  assert.deepEqual(tree.children,[nest]);
  assert.equal(tree.layers.mask,1);
});

test("the card is asked in rounds, and no round begins before the last one is read",()=>{
  const {card,scene,programs}=world();
  scene.add(named("tree"));
  programs.draw();
  scene.add(named("rock"));
  programs.draw();
  assert.deepEqual(card.asked,["tree"]);
  card.done();
  // The tree is there while the rock is read, and the page never waits for the rock.
  programs.draw();
  assert.deepEqual(card.asked,["tree","rock"]);
  programs.draw();
  card.done();
  programs.draw();
  assert.deepEqual(card.pictures,["","","tree","tree","tree rock"]);
});

test("a thing waits for its shadow too, which three.js draws with a program of its own",()=>{
  const {card,scene,programs}=world(), leaf=named("leaf");
  leaf.castShadow=true;
  leaf.customDepthMaterial=new THREE.MeshDepthMaterial({name:"shade"});
  scene.add(leaf);
  programs.draw();
  card.read.get("leaf").ready=true;
  assert.equal(programs.draw(),false);
  card.read.get("shade").ready=true;
  assert.equal(programs.draw(),true);
  assert.deepEqual(card.pictures,["","","leaf"]);
  assert.equal(leaf.material.name,"leaf");
});

test("a new use of a material takes nothing out of the picture that is in it",()=>{
  const {card,scene,programs}=world(), stone=named("stone");
  scene.add(stone);
  programs.draw();
  card.done();
  programs.draw();
  scene.add(Object.assign(new THREE.InstancedMesh(stone.geometry,stone.material,3),{name:"stones"}));
  programs.draw();
  card.done();
  programs.draw();
  assert.deepEqual(card.pictures,["","stone","stone","stone stones"]);
});

test("whoever changes their look is seen in the old one until the new one is read",()=>{
  const {card,scene,programs}=world(), hiker=named("hiker"), coat=new THREE.MeshBasicMaterial({name:"coat"});
  scene.add(hiker);
  programs.draw();
  card.done();
  programs.draw();
  hiker.material=coat;
  assert.equal(programs.draw(),false);
  assert.equal(hiker.material,coat);
  card.done();
  assert.equal(programs.draw(),true);
  assert.deepEqual(card.pictures,["","hiker","hiker","hiker in coat"]);
});

test("no picture takes long to ask, however much is new, and it is still one round",async()=>{
  const {card,scene,programs}=world(), land=new THREE.Group();
  for (let i=0;i<9;i++) { scene.add(named("thing"+i)); land.add(named("stone"+i)); }
  slow=5;
  programs.draw();
  assert.deepEqual(card.asked,["thing0","thing1"]);
  land.visible=false;
  scene.add(land);
  const there=programs.land(land,"far");
  // The other pictures go on in between.
  for (let i=0;i<30;i++) { programs.draw(); await new Promise(done=>setTimeout(done,25)); }
  slow=0;
  assert.equal(card.asked.length,18);
  assert.equal(new Set(card.asked).size,18);
  assert.equal(programs.reading,true);
  card.done();
  await there;
  assert.equal(programs.draw(),false);
  assert.equal(programs.draw(),true);
  assert.equal(programs.reading,false);
});

test("many new things come in a few at a time, so that no picture takes long",()=>{
  const {card,scene,programs}=world();
  for (let i=0;i<20;i++) scene.add(named("thing"+i));
  while (!programs.draw()) card.done();
  assert.deepEqual(card.pictures.map(one=>one ? one.split(" ").length : 0),[0,8,16,20]);
});

test("whoever asked for a part of theirs and does not come back holds up nobody else for long",async()=>{
  const {card,scene,programs}=world(), cellar=new THREE.Scene();
  for (let i=0;i<9;i++) cellar.add(named("shelf"+i));
  slow=5;
  // It asks for two, and would come back for the rest. But the page draws one picture after the other, and lets nobody else do anything.
  const there=programs.ahead(cellar,named("hiker"));
  slow=0;
  scene.add(named("flower"));
  let pictures=0;
  while (!programs.draw() && pictures<1000) { card.done(); pictures++; }
  // When it does come back, it still gets all it needs.
  const drawing=setInterval(()=>{ card.done(); programs.draw(); },1);
  await there;
  clearInterval(drawing);
  assert.ok(pictures<100,`after ${pictures} pictures`);
  assert.equal(card.asked.length,11);
  assert.equal(new Set(card.asked).size,11);
});

test("the first picture is drawn when all of it can be",()=>{
  const {card,scene,programs}=world();
  scene.add(named("lake"),named("ground"));
  assert.equal(programs.draw(scene,true),false);
  card.read.get("lake").ready=true;
  assert.equal(programs.draw(scene,true),false);
  assert.deepEqual(card.pictures,[]);
  card.done();
  assert.equal(programs.draw(scene,true),true);
  assert.deepEqual(card.pictures,["lake ground"]);
});

test("the sky is read like everything else, though three.js draws it with a material of its own",()=>{
  const {card,scene,programs}=world(), sky=scene.background=new THREE.CubeTexture(), behind=[];
  const {render}=card;
  card.render=(place,camera)=>{ render(place,camera); behind.push(place.background); };
  assert.equal(programs.draw(),false);
  assert.equal(scene.background,sky);
  card.done();
  assert.equal(programs.draw(),true);
  assert.deepEqual(behind,[null,sky]);
});

test("one look needs more than one program, for every kind of shape and both sides of what is transparent",()=>{
  const {card,scene,programs}=world(), look=new THREE.MeshBasicMaterial({name:"glass",transparent:true,side:THREE.DoubleSide});
  scene.add(new THREE.Mesh(new THREE.BufferGeometry(),look));
  programs.draw();
  card.read.get("glass").ready=true;
  assert.equal(programs.draw(),false);
  card.done();
  assert.equal(programs.draw(),true);
  scene.add(new THREE.Mesh(new THREE.PlaneGeometry(),look));
  assert.equal(programs.draw(),false);
  card.done();
  assert.equal(programs.draw(),true);
  assert.equal(kept(card),"glass glass back glass smooth glass smooth back");
});

test("a world with two suns is asked for with both of them, and so is everybody who goes there",async()=>{
  const {card,scene,programs}=world(), sun=()=>new THREE.DirectionalLight(), hiker=named("hiker");
  scene.add(sun(),hiker);
  programs.draw();
  card.done();
  programs.draw();
  const go=async(name,...things)=>{
    const land=new THREE.Group().add(...things);
    land.visible=false;
    scene.add(land);
    const there=programs.land(land,name);
    card.done();
    await there;
    for (const one of scene.children) if (one.isGroup && one.children[0].name) one.visible=false;
    land.visible=true;
    // Nobody waits there.
    assert.equal(programs.draw(),true);
    return land;
  };
  const both=await go("both",named("dune"),sun());
  assert.equal(both.children[1].visible,true);
  // From there to a world with one sun, and home.
  const one=await go("one",named("moss"));
  one.visible=false;
  assert.equal(programs.draw(),true);
  assert.deepEqual(card.asked,["hiker","dune","hiker","moss"]);
});

test("the page has no question for a card that has not come to it yet, and asks for no more",()=>{
  const {card,scene,programs}=world();
  scene.add(named("tree"));
  programs.draw();
  assert.deepEqual(card.asked,["tree"]);
  card.behind=true;
  scene.add(named("rock"));
  // Nothing in the page stands still, and all that was there is still drawn.
  for (let i=0;i<9;i++) assert.equal(programs.draw(),false);
  assert.deepEqual(card.asked,["tree"]);
  card.behind=false;
  card.done();
  programs.draw();
  assert.deepEqual(card.asked,["tree","rock"]);
  assert.equal(card.pictures.at(-1),"tree");
});

test("every picture has as many lamps, and the card is only ever asked for so many",async()=>{
  const {card,scene,programs}=world(), lamp=()=>new THREE.PointLight(), camp=new THREE.Group().add(lamp(),lamp()), land=new THREE.Group().add(lamp(),named("stone")), {render}=card;
  let shine=[];
  card.render=(place,camera)=>{
    render(place,camera);
    const all=[];
    place.traverseVisible(one=>{ if (one.isPointLight && one.layers.mask) all.push(one.decay<0 ? "dark" : "lamp"); });
    assert.equal(all.length,20);
    // The card stops at the first dark one.
    assert.deepEqual(all,[...all].sort().reverse());
    shine.push(all.filter(one=>one==="lamp").length);
  };
  const look=()=>{ programs.draw(); card.done(); return shine.splice(0)[0]; };
  assert.equal(look(),0);
  scene.add(lamp(),camp,named("hat"));
  assert.equal(look(),3);
  camp.visible=land.visible=false;
  scene.add(land);
  assert.equal(look(),1);
  // This world is asked for before anybody is there.
  const there=programs.land(land,"far");
  card.done();
  await there;
  assert.equal(land.visible,false);
  land.visible=true;
  assert.equal(look(),2);
  // Nobody needs so many. Some of them stay dark.
  const many=Array.from({length:30},lamp);
  scene.add(...many);
  assert.equal(look(),20);
  assert.ok(many.every(one=>one.layers.mask===1));
  scene.remove(...many);
  assert.equal(look(),2);
  // Nothing was asked for twice.
  assert.deepEqual(card.asked,["hat","stone"]);
});

test("a cellar has a light of its own, and nobody waits at its door",async()=>{
  const {card,scene,programs}=world(), hiker=named("hiker"), cellar=new THREE.Scene().add(new THREE.PointLight(),named("shelf"));
  scene.add(hiker);
  programs.draw();
  card.done();
  assert.equal(programs.draw(),true);
  const there=programs.ahead(cellar,hiker);
  card.done();
  await there;
  cellar.add(hiker);
  assert.equal(programs.draw(cellar,true),true);
  assert.equal(lampsIn(cellar),20);
  scene.add(hiker);
  assert.equal(programs.draw(scene,true),true);
  assert.deepEqual(card.asked,["hiker","shelf","hiker"]);
});

/** Go to a new far world with these things in it, and leave it again, so that nothing of it is left on the page. */
async function visit({card,scene,programs},name,...things) {
  const land=new THREE.Group().add(...things);
  scene.add(land);
  const there=programs.land(land,name);
  card.done();
  await there;
  // Nobody has to wait for any of it now.
  assert.equal(programs.draw(),true);
  scene.remove(land);
  for (const {material} of things) material.dispose();
}
// What draws the spare snake has no name here.
const kept=card=>[...card.read.keys()].filter(name=>!/^( many| smooth)*$/.test(name)).sort().join(" ");

test("a computer reads nothing twice, however often somebody comes and goes",async()=>{
  const all=world(), {card,scene}=all;
  scene.add(named("hat"));
  for (let round=0;round<3;round++) for (const name of ["gray","blue","gray","red"]) await visit(all,name,named(name),named("stone"));
  assert.equal(kept(card),"blue gray hat red stone");
});

test("a phone keeps what draws the last two far worlds, and lets go of the rest",async()=>{
  const all=world(onPhone), {card,scene}=all;
  scene.add(named("hat"));
  for (const [name,left] of [["gray","gray hat stone"],["blue","blue gray hat stone"],["gray","blue gray hat stone"],["red","gray hat red stone"]]) {
    await visit(all,name,named(name),named("stone"));
    assert.equal(kept(card),left);
  }
});
