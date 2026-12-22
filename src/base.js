// Copyright 2026 James Trefry
// SPDX-License-Identifier: MIT

import { keccak_256 } from "@noble/hashes/sha3";
import { trailEnv } from "./env.js";

const TOKEN_SELECTOR = {
  snake: "0x" + selector("tokenForNewborn(bytes32)"),
  gem: "0x" + selector("tokenForGem(bytes32)"),
};

// Who holds the token minted for this find: an address, "" when it is not
// minted, or null when the chain could not be read. A pass names one wallet
// and one id, so a minted token is proof of payment by itself.
export async function mintOwner(env, kind, id) {
  const contract = kind === "gem" ? env.GEM_CONTRACT : env.SNAKE_CONTRACT;
  if (!contract) return null;
  const rpc = trailEnv(env).rpc;
  try {
    const token = await rpcCall(rpc, "eth_call", [
      { to: contract, data: TOKEN_SELECTOR[kind === "gem" ? "gem" : "snake"] + idWord(id) },
      "latest",
    ]);
    if (!/^0x[0-9a-f]{64}$/i.test(token || "")) return null;
    if (BigInt(token) === 0n) return "";
    const owner = await rpcCall(rpc, "eth_call", [
      { to: contract, data: "0x" + selector("ownerOf(uint256)") + token.slice(2) },
      "latest",
    ]);
    if (!/^0x0{24}[0-9a-f]{40}$/i.test(owner || "") || BigInt(owner) === 0n) return null;
    return `0x${owner.slice(-40)}`.toLowerCase();
  } catch {
    return null;
  }
}

export async function readSnakeBalance(env, wallet) {
  if (!env.SNAKE_CONTRACT) return 0;
  const rpc = trailEnv(env).rpc;
  const data = "0x" + selector("balanceOf(address)") + wallet.replace(/^0x/, "").toLowerCase().padStart(64, "0");
  const value = await rpcCall(rpc, "eth_call", [{ to: env.SNAKE_CONTRACT, data }, "latest"]);
  return value ? Number(BigInt(value)) : 0;
}

export function idWord(id) {
  return [...keccak_256(new TextEncoder().encode(String(id)))].map((b) => b.toString(16).padStart(2, "0")).join("");
}

async function rpcCall(rpc, method, params) {
  const response = await fetch(rpc, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ jsonrpc: "2.0", id: 1, method, params }),
  });
  if (!response.ok) return null;
  const body = await response.json();
  return body.result || null;
}

function selector(sig) {
  return [...keccak_256(new TextEncoder().encode(sig)).slice(0, 4)].map((b) => b.toString(16).padStart(2, "0")).join("");
}
