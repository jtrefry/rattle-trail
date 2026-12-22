// Copyright 2026 James Trefry
// SPDX-License-Identifier: MIT

const SIG_TYPE_ARWEAVE = 1;
const SIG_LENGTH = 512;
const OWNER_LENGTH = 512;

export async function signDataItem(jwk, data, tags) {
  const owner = b64ToBytes(jwk.n);
  if (owner.length !== OWNER_LENGTH) throw new Error("arweave owner key is the wrong size");
  const payload = data instanceof Uint8Array ? data : new TextEncoder().encode(String(data));
  const tagList = (tags || []).map((tag) => ({
    name: new TextEncoder().encode(tag.name),
    value: new TextEncoder().encode(tag.value),
  }));
  const rawTags = serializeTags(tagList);
  const message = await deepHash([
    utf8("dataitem"),
    utf8("1"),
    utf8("1"),
    owner,
    new Uint8Array(),
    new Uint8Array(),
    rawTags,
    payload,
  ]);
  const signature = await signMessage(jwk, message);
  const idBytes = await sha256(signature);
  const item = concat(
    u16(SIG_TYPE_ARWEAVE),
    signature,
    owner,
    Uint8Array.of(0),
    Uint8Array.of(0),
    u64(tagList.length),
    u64(rawTags.length),
    rawTags,
    payload,
  );
  return { id: bytesToB64Url(idBytes), bytes: item };
}

async function signMessage(jwk, message) {
  const key = await crypto.subtle.importKey(
    "jwk",
    {
      kty: "RSA",
      n: jwk.n,
      e: jwk.e,
      d: jwk.d,
      p: jwk.p,
      q: jwk.q,
      dp: jwk.dp,
      dq: jwk.dq,
      qi: jwk.qi,
      alg: "PS256",
      ext: true,
    },
    { name: "RSA-PSS", hash: "SHA-256" },
    false,
    ["sign"],
  );
  const signature = new Uint8Array(
    await crypto.subtle.sign({ name: "RSA-PSS", saltLength: 478 }, key, message),
  );
  if (signature.length !== SIG_LENGTH) throw new Error("arweave signature is the wrong size");
  return signature;
}

async function deepHash(data) {
  if (Array.isArray(data)) {
    let acc = await sha384(concat(utf8("list"), utf8(String(data.length))));
    for (const chunk of data) {
      acc = await sha384(concat(acc, await deepHash(chunk)));
    }
    return acc;
  }
  const blob = data instanceof Uint8Array ? data : utf8(String(data));
  return sha384(concat(await sha384(concat(utf8("blob"), utf8(String(blob.length)))), await sha384(blob)));
}

function serializeTags(tags) {
  if (tags.length === 0) return new Uint8Array();
  const parts = [zigzag(tags.length)];
  for (const tag of tags) {
    parts.push(zigzag(tag.name.length), tag.name, zigzag(tag.value.length), tag.value);
  }
  parts.push(zigzag(0));
  return concat(...parts);
}

function zigzag(value) {
  let n = value << 1;
  const out = [];
  while (n >= 0x80) {
    out.push((n & 0x7f) | 0x80);
    n >>>= 7;
  }
  out.push(n);
  return Uint8Array.from(out);
}

function u16(value) {
  return Uint8Array.of(value & 255, (value >> 8) & 255);
}

function u64(value) {
  const out = new Uint8Array(8);
  let n = BigInt(value);
  for (let i = 0; i < 8; i += 1) {
    out[i] = Number(n & 255n);
    n >>= 8n;
  }
  return out;
}

function concat(...parts) {
  const size = parts.reduce((sum, part) => sum + part.length, 0);
  const out = new Uint8Array(size);
  let offset = 0;
  for (const part of parts) {
    out.set(part, offset);
    offset += part.length;
  }
  return out;
}

function utf8(value) {
  return new TextEncoder().encode(value);
}

async function sha256(bytes) {
  return new Uint8Array(await crypto.subtle.digest("SHA-256", bytes));
}

async function sha384(bytes) {
  return new Uint8Array(await crypto.subtle.digest("SHA-384", bytes));
}

function b64ToBytes(value) {
  const padded = String(value || "").replaceAll("-", "+").replaceAll("_", "/");
  const pad = padded.length % 4 === 0 ? "" : "=".repeat(4 - (padded.length % 4));
  const binary = atob(padded + pad);
  const out = new Uint8Array(binary.length);
  for (let i = 0; i < binary.length; i += 1) out[i] = binary.charCodeAt(i);
  return out;
}

function bytesToB64Url(bytes) {
  let binary = "";
  for (const byte of bytes) binary += String.fromCharCode(byte);
  return btoa(binary).replaceAll("+", "-").replaceAll("/", "_").replaceAll("=", "");
}
