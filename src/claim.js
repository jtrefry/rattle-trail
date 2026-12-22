// Copyright 2026 James Trefry
// SPDX-License-Identifier: MIT

import { secp256k1 } from "@noble/curves/secp256k1";
import { trailEnv } from "./env.js";
import { keccak_256 } from "@noble/hashes/sha3";

// Keep separate authorities in addition to the chain and collection
// binding required by the contracts.
export function claimKey(kind,env) {
  const snake=env.CLAIM_SIGNER_KEY;
  const gem=env.GEM_CLAIM_SIGNER_KEY;
  if (env.GEM_CONTRACT && env.SNAKE_CONTRACT && (!snake || !gem ||
      snake.toLowerCase().replace(/^0x/,"")===gem.toLowerCase().replace(/^0x/,""))) return null;
  return kind==="gem" ? gem : snake;
}

export async function signClaim(kind, id, wallet, env, expiry) {
  if (!Number.isSafeInteger(expiry) || expiry <= Date.now()/1000) throw new Error("Reservation expired");
  const key = claimKey(kind,env);
  if (!key) throw new Error("Claim signer unavailable");
  const contract = kind === "gem" ? env.GEM_CONTRACT : env.SNAKE_CONTRACT;
  if (!/^0x[0-9a-f]{40}$/i.test(contract)) throw new Error("Claim contract unavailable");
  const digest = claimDigest(trailEnv(env).chainId, contract, id, wallet, expiry);
  const sig = secp256k1.sign(digest, hexToBytes(key));
  const compact = sig.toCompactRawBytes();
  const recovery = sig.recovery ?? 0;
  const signature = `0x${bytesToHex(compact)}${(recovery + 27).toString(16).padStart(2, "0")}`;
  return { kind, id, wallet, expiry, signature, local: false };
}

function claimDigest(chainId, contract, id, wallet, expiry) {
  const packed = concat(uintBytes(chainId), addrBytes(contract), idBytes(id), addrBytes(wallet), uintBytes(expiry));
  const inner = keccak_256(packed);
  const prefix = new TextEncoder().encode("\x19Ethereum Signed Message:\n32");
  const out = new Uint8Array(prefix.length + inner.length);
  out.set(prefix, 0);
  out.set(inner, prefix.length);
  return keccak_256(out);
}

function idBytes(id) {
  return keccak_256(new TextEncoder().encode(String(id)));
}

function addrBytes(wallet) {
  return hexToBytes(wallet);
}

function uintBytes(value) {
  const out = new Uint8Array(32);
  let n = BigInt(value);
  for (let i = 31; i >= 0; i -= 1) {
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

function hexToBytes(value) {
  const hex = String(value || "").replace(/^0x/, "");
  const out = new Uint8Array(hex.length / 2);
  for (let i = 0; i < out.length; i += 1) out[i] = parseInt(hex.slice(i * 2, i * 2 + 2), 16);
  return out;
}

function bytesToHex(bytes) {
  return [...bytes].map((b) => b.toString(16).padStart(2, "0")).join("");
}
