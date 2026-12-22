// Copyright 2026 James Trefry
// SPDX-License-Identifier: MIT

import { keccak_256 } from "@noble/hashes/sha3";

const BASE_SEPOLIA = "0x14a34";
const BASE_MAINNET = "0x2105";

export async function sendMint(pass, pay) {
  if (!window.ethereum) throw new Error("A Base wallet is needed to mint.");
  if (!pass.contract) throw new Error("The Base collection is not deployed yet.");
  await ensureChain(pass.chainId);
  const from = await account();
  if (pay === "usdc") {
    await approveUsdc(pass.usdc, pass.contract, usdcAmount(pass.feeUsdCents || 100), from);
    const data = encodeMint("mintWithUsdc", pass);
    return sendAndWait({ from, to: pass.contract, data });
  }
  const fee = await ethFee(pass.contract, pass.feeUsdCents || 100);
  const data = encodeMint("mint", pass);
  return sendAndWait({ from, to: pass.contract, data, value: fee });
}

export async function sendAttest(contract, runId, pay, usdc) {
  if (!window.ethereum) throw new Error("A Base wallet is needed to attest.");
  if (!contract) throw new Error("The play contract is not deployed yet.");
  const config = await fetch("/config").then((response) => response.json());
  await ensureChain(config.chainId);
  const from = await account();
  const key = keccakHex(runId);
  if (pay === "usdc") {
    await approveUsdc(usdc || config.usdc, contract, usdcAmount(10), from);
    const data = "0x" + selector("attestWithUsdc(bytes32)") + key;
    return sendAndWait({ from, to: contract, data });
  }
  const fee = await ethFee(contract, 10);
  const data = "0x" + selector("attest(bytes32)") + key;
  return sendAndWait({ from, to: contract, data, value: fee });
}

async function ensureChain(chainId) {
  const want = String(chainId) === "8453" ? BASE_MAINNET : BASE_SEPOLIA;
  const current = await window.ethereum.request({ method: "eth_chainId" });
  if (current === want) return;
  await window.ethereum.request({ method: "wallet_switchEthereumChain", params: [{ chainId: want }] });
}

async function account() {
  const accounts = await window.ethereum.request({ method: "eth_requestAccounts" });
  if (!accounts || !accounts[0]) throw new Error("A Base wallet is needed.");
  return accounts[0];
}

async function approveUsdc(usdc, spender, amount, from) {
  if (!usdc) throw new Error("USDC is not configured.");
  const data = "0x095ea7b3" + spender.replace(/^0x/, "").toLowerCase().padStart(64, "0") + amount.toString(16).padStart(64, "0");
  await sendAndWait({ from, to: usdc, data });
}

async function ethFee(contract, usdCents) {
  // Quote the exact contract the player is paying, including its price feed scale.
  const data = "0x" + selector("ethFee(uint256)") + BigInt(usdCents).toString(16).padStart(64, "0");
  const quote = await window.ethereum.request({ method: "eth_call", params: [{ to: contract, data }, "latest"] });
  if (!/^0x[0-9a-f]{64}$/i.test(quote) || !BigInt(quote)) throw new Error("The ETH price is unavailable.");
  // Pay 2% over, in case the price moves first. The contract returns the rest.
  return "0x" + (BigInt(quote) * 102n / 100n).toString(16);
}

async function sendAndWait(tx) {
  const hash = await window.ethereum.request({ method: "eth_sendTransaction", params: [tx] });
  for (let i = 0; i < 40; i += 1) {
    const receipt = await window.ethereum.request({ method: "eth_getTransactionReceipt", params: [hash] });
    if (receipt) {
      if (receipt.status !== "0x1") throw new Error("The Base transaction failed.");
      return hash;
    }
    await new Promise((resolve) => setTimeout(resolve, 1500));
  }
  throw new Error("Still waiting on Base. The trail records your find when the transaction lands.");
}

function encodeMint(name, { id, traits, pictures, expiry, signature }) {
  // A snake's pass also names its traits and its three pictures.
  const sig = `${name}(bytes32,${traits ? "uint256,bytes32[3]," : ""}uint256,bytes)`;
  const head = keccakHex(id) + (traits ? BigInt(traits).toString(16).padStart(64, "0") + pictures.slice(2) : "")
    + BigInt(expiry).toString(16).padStart(64, "0");
  const sigHex = String(signature || "").replace(/^0x/, "");
  const offset = (head.length / 2 + 32).toString(16).padStart(64, "0");
  const len = (sigHex.length / 2).toString(16).padStart(64, "0");
  const padded = sigHex.padEnd(Math.ceil(sigHex.length / 64) * 64, "0");
  return `0x${selector(sig)}${head}${offset}${len}${padded}`;
}

function usdcAmount(usdCents) {
  return BigInt(usdCents) * 10_000n;
}

function selector(sig) {
  return [...keccak_256(new TextEncoder().encode(sig)).slice(0, 4)].map((b) => b.toString(16).padStart(2, "0")).join("");
}

function keccakHex(value) {
  return [...keccak_256(new TextEncoder().encode(String(value)))].map((b) => b.toString(16).padStart(2, "0")).join("");
}
