// Copyright 2026 James Trefry
// SPDX-License-Identifier: MIT

import { secp256k1 } from "@noble/curves/secp256k1";
import { keccak_256 } from "@noble/hashes/sha3";
import { fastMode } from "./env.js";

const COOKIE = "__Host-trail";

export async function readSession(request, env) {
  if (!env.SESSION_SECRET && !fastMode(env)) return null;
  const cookie = parseCookie(request.headers.get("Cookie") || "")[COOKIE];
  if (!cookie) return null;
  const [wallet, exp, mac] = cookie.split(".");
  if (!wallet || !exp || !mac) return null;
  if (Number(exp) < Date.now()) return null;
  const expect = await signValue(`${wallet}.${exp}`, env);
  if (!sameText(expect, mac)) return null;
  return { wallet: wallet.toLowerCase() };
}

export async function makeSessionCookie(rawWallet, env, secure) {
  const wallet = String(rawWallet).toLowerCase();
  const exp = String(Date.now() + 12 * 60 * 60 * 1000);
  const mac = await signValue(`${wallet}.${exp}`, env);
  const parts = [`${COOKIE}=${wallet}.${exp}.${mac}`, "Path=/", "HttpOnly", "SameSite=Lax", "Max-Age=43200"];
  if (secure) parts.push("Secure");
  return parts.join("; ");
}

export function recoverWallet(message, signature) {
  const bytes = hexToBytes(signature);
  if (bytes.length !== 65) return "";
  const sig = bytes.slice(0, 64);
  const recovery = bytes[64] >= 27 ? bytes[64] - 27 : bytes[64];
  const hash = keccak_256(ethMessage(message));
  const point = secp256k1.Signature.fromCompact(sig).addRecoveryBit(recovery).recoverPublicKey(hash);
  const pub = point.toRawBytes(false).slice(1);
  const addr = keccak_256(pub).slice(-20);
  return `0x${[...addr].map((b) => b.toString(16).padStart(2, "0")).join("")}`;
}

function ethMessage(message) {
  const text = new TextEncoder().encode(message);
  const prefix = new TextEncoder().encode(`\x19Ethereum Signed Message:\n${text.length}`);
  const out = new Uint8Array(prefix.length + text.length);
  out.set(prefix, 0);
  out.set(text, prefix.length);
  return out;
}

// Without SESSION_SECRET only local fast mode may use a fixed key. Anywhere
// else, a missing secret would let anyone forge a session, so fail closed.
async function signValue(value, env) {
  const secret = env.SESSION_SECRET || (fastMode(env) ? "local-trail-session" : "");
  if (!secret) throw new Error("SESSION_SECRET is not set");
  const key = await crypto.subtle.importKey(
    "raw",
    new TextEncoder().encode(secret),
    { name: "HMAC", hash: "SHA-256" },
    false,
    ["sign"],
  );
  const mac = await crypto.subtle.sign("HMAC", key, new TextEncoder().encode(value));
  return [...new Uint8Array(mac)].map((b) => b.toString(16).padStart(2, "0")).join("");
}

function sameText(left, right) {
  if (left.length !== right.length) return false;
  let diff = 0;
  for (let i = 0; i < left.length; i += 1) diff |= left.charCodeAt(i) ^ right.charCodeAt(i);
  return diff === 0;
}

function parseCookie(header) {
  const out = {};
  for (const part of header.split(";")) {
    const [key, ...rest] = part.trim().split("=");
    if (key) out[key] = rest.join("=");
  }
  return out;
}

function hexToBytes(value) {
  const hex = String(value || "").replace(/^0x/, "");
  const out = new Uint8Array(hex.length / 2);
  for (let i = 0; i < out.length; i += 1) out[i] = parseInt(hex.slice(i * 2, i * 2 + 2), 16);
  return out;
}
