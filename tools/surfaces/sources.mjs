// Copyright 2026 James Trefry
// SPDX-License-Identifier: MIT

// Fetches scans that are in the public domain (CC0) from Poly Haven and
// ambientCG. Each goes into a folder of its own, outside the repo, and only
// Chrome ever opens them.
import {existsSync,mkdirSync,readFileSync,readdirSync,writeFileSync} from "node:fs";
import {homedir} from "node:os";
import {basename,dirname,join,normalize} from "node:path";
import {inflateRawSync} from "node:zlib";

export const KEPT=join(process.env.XDG_CACHE_HOME || join(homedir(),".cache"),"trail-surfaces");
const get=async url=>{
  const answer=await fetch(url,{headers:{"User-Agent":"texture-script/1.0"}});
  if (!answer.ok) throw new Error(answer.status+" "+url);
  return Buffer.from(await answer.arrayBuffer());
};

/** Fetch one scan, such as `sand_01`, or `LeafSet018` from ambientCG. Gives its files by what they show, as paths below `KEPT`. */
export async function fetched(id,detail="1k") {
  if (!/^\w+$/.test(id)) throw new Error("what is "+id+"?");
  const name=`${id}-${detail}`, folder=join(KEPT,name), done=join(folder,"files.json");
  if (existsSync(done)) return JSON.parse(readFileSync(done,"utf8"));
  mkdirSync(folder,{recursive:true});
  const files=/^[A-Z]/.test(id) ? await ambient(id,detail,folder) : await haven(id,detail,folder);
  for (const [kind,file] of Object.entries(files)) files[kind]="/"+name+"/"+file;
  writeFileSync(done,JSON.stringify(files));
  return files;
}

async function haven(id,detail,folder) {
  const all=JSON.parse(await get("https://api.polyhaven.com/files/"+id)), files={};
  const keep=async(url,to)=>{
    // The names are somebody else's, so nothing may leave the folder.
    const safe=normalize("/"+to).slice(1);
    mkdirSync(dirname(join(folder,safe)),{recursive:true});
    writeFileSync(join(folder,safe),await get(url));
    return safe;
  };
  const model=all.gltf?.[detail]?.gltf, isModel=model?.url.includes("/Models/");
  if (isModel) {
    files.model=await keep(model.url,id+".gltf");
    for (const [to,{url}] of Object.entries(model.include)) await keep(url,to);
  }
  for (const [theirs,ours] of [["Diffuse","color"],["Displacement","high"],["AO","shade"],["Alpha","mask"]]) {
    const {jpg,png}=all[theirs]?.[detail] ?? {}, one=ours==="high" || ours==="mask" ? png ?? jpg : jpg ?? png;
    // Models have one of each for every part, with the part's name.
    if (one && !(isModel && ours!=="mask")) files[ours]=await keep(one.url,ours+one.url.slice(one.url.lastIndexOf(".")));
  }
  return files;
}

async function ambient(id,detail,folder) {
  const zip=await get(`https://ambientcg.com/get?file=${id}_${detail.toUpperCase()}-JPG.zip`), files={};
  for (const [name,data] of unzipped(zip)) {
    const kind={Color:"color",Displacement:"high",AmbientOcclusion:"shade",Opacity:"mask"}[/_([A-Za-z]+)\.jpg$/.exec(name)?.[1]];
    if (!kind) continue;
    files[kind]=kind+".jpg";
    writeFileSync(join(folder,kind+".jpg"),data);
  }
  return files;
}

/** The files in a zip archive, by the table at its end. */
function* unzipped(zip) {
  let at=zip.length-22;
  while (at>0 && zip.readUInt32LE(at)!==0x06054b50) at--;
  let entry=zip.readUInt32LE(at+16);
  for (let left=zip.readUInt16LE(at+10);left>0;left--) {
    const packed=zip.readUInt16LE(entry+10), size=zip.readUInt32LE(entry+20), long=zip.readUInt16LE(entry+28), start=zip.readUInt32LE(entry+42);
    const name=zip.toString("utf8",entry+46,entry+46+long), data=start+30+zip.readUInt16LE(start+26)+zip.readUInt16LE(start+28), raw=zip.subarray(data,data+size);
    yield [basename(name),packed ? inflateRawSync(raw) : raw];
    entry+=46+long+zip.readUInt16LE(entry+30)+zip.readUInt16LE(entry+32);
  }
}
/** What is already here. */
export const known=()=>existsSync(KEPT) ? readdirSync(KEPT) : [];
