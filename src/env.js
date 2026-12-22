// Copyright 2026 James Trefry
// SPDX-License-Identifier: MIT

const SEPOLIA_USDC = "0x036CbD53842c5426634e7929541eC2318f3dCF7e";
const SEPOLIA_ETH_USD = "0x4aDC67696bA383F43DD60A9e78F2C97Fbbfc7cb1";
// Base mainnet: Circle native USDC and the Chainlink ETH/USD feed.
const BASE_USDC = "0x833589fCD6eDb6E08f4c7C32D4f71b54bdA02913";
const BASE_ETH_USD = "0x71041dddad3595F9CEd3DcCFBe3D1F4b0a16Bb70";

const PROFILES = {
  local: {
    name: "local",
    chainId: "84532",
    rpc: "https://sepolia.base.org",
    usdc: SEPOLIA_USDC,
    ethUsdFeed: SEPOLIA_ETH_USD,
    arweaveUpload: "https://upload.services.ar-io.dev",
    arweaveGateway: "https://ar-io.dev",
  },
  test: {
    name: "test",
    chainId: "84532",
    rpc: "https://sepolia.base.org",
    usdc: SEPOLIA_USDC,
    ethUsdFeed: SEPOLIA_ETH_USD,
    arweaveUpload: "https://upload.services.ar-io.dev",
    arweaveGateway: "https://ar-io.dev",
  },
  production: {
    name: "production",
    chainId: "8453",
    rpc: "https://mainnet.base.org",
    usdc: BASE_USDC,
    ethUsdFeed: BASE_ETH_USD,
    arweaveUpload: "https://upload.ardrive.io",
    arweaveGateway: "https://arweave.net",
  },
};

export function trailEnv(env) {
  const name = String((env && env.RATTLE_ENV) || "local");
  return PROFILES[name] || PROFILES.local;
}

// Fast mode skips wallet signatures and payments. It only turns on for the
// local profile, so a stray TRAIL_FAST on a deployed Worker does nothing.
export function fastMode(env) {
  return Boolean(env && env.TRAIL_FAST === "1" && trailEnv(env).name === "local");
}
