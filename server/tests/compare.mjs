// Copyright 2026 James Trefry
// SPDX-License-Identifier: MIT

// `undefined`, null, false, and zero all read the same to the browser.
const blank=v=>v===undefined || v===null || v===false || v===0;
// Paths that already differed by a rounding unit. JavaScript and Rattle round
// sin and cos differently, and a collision can turn that into a real step.
export const drift=new Set();
export function difference(a,b,path="") {
  if (blank(a) && blank(b)) return null;
  if (typeof a==="number" && typeof b==="number")
  {
    if (a!==b) drift.add(path);
    return Math.abs(a-b)<=1e-6*Math.max(1,Math.abs(a)) ? null : `${path}: ${a} became ${b}`;
  }
  if (a && b && typeof a==="object" && typeof b==="object") {
    if (Array.isArray(a)!==Array.isArray(b) || (Array.isArray(a) && a.length!==b.length))
      return `${path}: ${JSON.stringify(a).slice(0,300)} became ${JSON.stringify(b).slice(0,300)}`;
    for (const key of new Set([...Object.keys(a),...Object.keys(b)])) {
      const before=new Set(drift);
    const found=difference(a[key],b[key],path+"."+key);
      if (found) return found;
    }
    return null;
  }
  return a===b ? null : `${path}: ${JSON.stringify(a)?.slice(0,300)} became ${JSON.stringify(b)?.slice(0,300)}`;
}


// Most of a view repeats the last one, so recordings keep only the fields
// that changed since then.
export function pack(lines) {
  const last=new Map();
  return lines.map(line=>Object.fromEntries(Object.entries(line).map(([id,part])=>{
    if (!part?.view) return [id,part];
    const old=last.get(id) || {}, view={};
    last.set(id,part.view);
    for (const key of ["you","view"]) {
      const now=key==="you" ? part.view.you : part.view, was=(key==="you" ? old.you : old) || {};
      const changed=Object.fromEntries(Object.entries(now).filter(([k,v])=>k!=="you" && JSON.stringify(v)!==JSON.stringify(was[k])));
      const gone=Object.keys(was).filter(k=>k!=="you" && !(k in now));
      view[key]=[changed,...gone];
    }
    return [id,{...part,view}];
  })));
}

export function unpack(lines) {
  const last=new Map();
  return lines.map(line=>Object.fromEntries(Object.entries(line).map(([id,part])=>{
    if (!part?.view) return [id,part];
    const old=last.get(id) || {you:{}};
    const apply=(was,[changed,...gone])=>{
      const next={...was,...changed};
      for (const key of gone) delete next[key];
      return next;
    };
    const view={...apply(old,part.view.view),you:apply(old.you,part.view.you)};
    last.set(id,view);
    return [id,{...part,view}];
  })));
}
