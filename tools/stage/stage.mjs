// SPDX-License-Identifier: MIT

// Stand anywhere in a far world, at any hour, and take a picture of it. It is
// for whoever paints a world, and for the tests that look at one.
//   node tools/stage/stage.mjs SERVER WORLD FOLDER NAME:X,Z,YAW[,PITCH[,PHASE[,UP[,BACK]]]]...
// SERVER is a practice server that runs, such as http://localhost:8787, and is
// asked only what stands where. `--phone` draws what a phone does, and `--costs`
// says which things have the most triangles. `--dials=1,.4,1` sets the numbers of
// the server's clock by hand: the first of Umbra's is how dark an eclipse is.
import {mkdirSync,writeFileSync} from "node:fs";
import {join} from "node:path";
import {fileURLToPath} from "node:url";
import {build} from "esbuild";
import {ourSnake} from "../../build.mjs";
import {flare} from "../../src/client/worlds/vesper/flare.ts";
import {from,openPage,patience,serve} from "../chrome.mjs";
import {QUIET} from "../quiet.mjs";

const root=fileURLToPath(new URL("../..",import.meta.url));

/** The page still asks for every triangle, and three.js counts them, but nobody paints them. */
const BLIND=`<script>for (const name of ["drawArrays","drawElements","drawRangeElements","drawArraysInstanced","drawElementsInstanced"]) WebGL2RenderingContext.prototype[name]=()=>{};</script>`;

const ramp=(from,to,at)=>Math.min(1,Math.max(0,(at-from)/(to-from)));
/** How far apart the two suns of the twins are, in degrees. */
const apart=phase=>{ const swing=Math.cos(6*Math.PI*phase); return 15*Math.sign(swing)*Math.max(0,Math.abs(swing)-0.25)/0.75; };
/** Numbers that the server works out from its clock. A picture needs them too, or it shows a light that nobody ever sees. */
export const DIALS={
  vesper(phase) { const line=240*Math.sin(2*Math.PI*phase); return [line,.4*line-220,.4*line+220,flare(phase*25*60_000)]; },
  hither:phase=>[Math.sin(2*Math.PI*phase),apart(phase)],
  yon:phase=>[-Math.sin(2*Math.PI*phase),apart(phase)],
  // How high the fog may be, the wind, and whether warm air climbs. The forest breathes four times a day.
  plume:phase=>[14.5+7.5*Math.cos(8*Math.PI*phase),Math.sin(8*Math.PI*phase),Math.max(-1,Math.min(1,6*Math.sin(2*Math.PI*phase)))],
  // Snow, bloom, and sunlight, in the minutes of a year.
  thaw(phase) {
    const minute=47*(phase%1), mean=2*Math.PI*(minute-35)/47;
    let turn=mean;
    for (let i=0;i<8;i++) turn=mean+.25*Math.sin(turn);
    return [1-ramp(23,27,minute)+ramp(42,45,minute),ramp(24,29,minute)-ramp(41,45,minute),.905/(1-.25*Math.cos(turn))**2];
  },
  // It is dark for six of its 26 minutes.
  umbra:phase=>[Math.max(0,Math.min(1,(180-Math.abs(1560*(phase%1)-936))/8)),.4,1],
};

/** Ask a practice server what stands in a world. It only tells somebody who has signed in. */
export async function asking(server) {
  const [cookie]=(await fetch(server+"/session",{method:"POST",headers:{Origin:server}})).headers.getSetCookie().map(one=>one.split(";")[0]);
  return async id=>(await fetch(`${server}/worlds/${id}`,{headers:{cookie}})).json();
}

/**
 * Open a stage. `realm(id)` says what stands in a world, as `GET /worlds/{id}`
 * does. `lost` names files that must not be found, and `before(path)` may keep
 * a file waiting. Whoever compares pictures wants no `smooth` edges, because
 * a busy card may lose something for one picture: `plain.mjs` tells whether
 * this one does. `company` opens the game's own picture instead, for hikers:
 * see `company.ts`. Whoever is only `counting` what is drawn needs no pixels,
 * and nothing is painted for them: without a graphics card that would take hours.
 */
export async function openStage({realm,phone=false,width=phone ? 390 : 1440,height=phone ? 844 : 900,lost=[],before=()=>{},smooth=true,args=[],company=false,counting=false}) {
  const {outputFiles:[script]}=await build({entryPoints:[join(root,`tools/stage/${company ? "company" : "stage"}.ts`)],bundle:true,format:"esm",write:false,logLevel:"warning",plugins:[ourSnake]});
  const files=await serve(async path=>(await before(path),path==="/") ? (counting ? BLIND : "")+QUIET+'<meta name="viewport" content="width=device-width"><style>body{margin:0}canvas{display:block;width:100vw;height:100vh}</style><canvas></canvas><script type="module" src="/stage.js"></script>'
    : path==="/stage.js" ? script.contents : path.startsWith("/worlds/") ? JSON.stringify(await realm(path.slice(8)))
    : lost.includes(path) ? null : from(join(root,"public"),path));
  const page=await openPage(files.url,{width,height,phone,smooth,args});
  while (!await page.run("Boolean(window.stage || window.company)")) await new Promise(resolve=>setTimeout(resolve,50));
  return {...page,
    close() { page.close(); files.close(); },
    /** Go there, and wait until it can be seen. While the computer is busy, that takes a minute and more. If it never can, say what went wrong, and leave no browser behind: that would keep a test waiting for ever. */
    async enter(id) {
      const late=Date.now()+patience(60000);
      while (!await page.run(`stage.enter(${JSON.stringify(id)})`)) {
        if (Date.now()>late) { page.close(); files.close(); throw new Error(["no way to "+id,...page.errors.slice(0,2)].join("\n")); }
        await new Promise(resolve=>setTimeout(resolve,50));
      }
    },
    /** Twice, because on a busy graphics card the first picture of something new can miss a part of it. */
    async draw(id,look,frames=60) { for (const many of [frames,1]) await page.run(`stage.draw(${JSON.stringify(id)},${JSON.stringify({...look,dials:look.dials ?? DIALS[id]?.(look.phase ?? 0)})},${many})`); }};
}

if (process.argv[1]===fileURLToPath(import.meta.url)) {
  const has=word=>process.argv.includes(word), [server,world,folder,...spots]=process.argv.slice(2).filter(word=>!word.startsWith("--"));
  const dials=process.argv.find(word=>word.startsWith("--dials="))?.slice(8).split(",").map(Number);
  const stage=await openStage({phone:has("--phone"),realm:await asking(server)});
  mkdirSync(folder,{recursive:true});
  await stage.enter(world);
  for (const spot of spots) {
    const [name,rest]=spot.split(":"), [x,z,yaw=0,pitch=0,phase=0,up=1.62,back=0]=rest.split(",").map(Number);
    await stage.draw(world,{x,z,yaw,pitch,phase,up,back,...dials && {dials}});
    writeFileSync(join(folder,name+".png"),await stage.picture());
    const {calls,triangles,pictures}=await stage.run("stage.cost()");
    console.log(`${name}: ${calls} calls, ${triangles} triangles, ${pictures} pictures`);
    if (has("--costs")) console.log((await stage.run("stage.costly()")).join("\n"));
  }
  if (stage.errors.length) console.log([...new Set(stage.errors)].join("\n"));
  stage.close();
  process.exit(0);
}
