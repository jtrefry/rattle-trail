// Copyright 2026 James Trefry
// SPDX-License-Identifier: MIT

export { Trail } from "./trail.js";
import { makeSessionCookie, readSession, recoverWallet } from "./session.js";
import { claimKey, signClaim } from "./claim.js";
import { readSnakeBalance } from "./base.js";
import { apiFetch, apiReady } from "./api.js";
import { trailEnv } from "./env.js";
import { publicLook, validLook } from "./look.js";

export default {
  async fetch(request, env) {
    const url = new URL(request.url);
    if (url.pathname === "/config") {
      const profile = trailEnv(env);
      return json(env, {
        env: profile.name,
        practice: profile.name === "local" && env.TRAIL_FAST === "1" && !apiReady(env),
        chainId: profile.chainId,
        snake: env.SNAKE_CONTRACT || "",
        gem: env.GEM_CONTRACT || "",
        play: env.PLAY_CONTRACT || "",
        usdc: profile.usdc,
        ethUsdFeed: profile.ethUsdFeed,
        gemFeeUsdCents: Number(env.GEM_FEE_USD_CENTS || 0),
      });
    }
    if (url.pathname==="/practice-swap" && env.RATTLE_ENV==="local" && env.TRAIL_FAST==="1" && !apiReady(env)) {
      if (request.method!=="POST" || request.headers.get("Origin")!==url.origin ||
          request.headers.get("Content-Type")!=="application/json") return new Response(null,{status:403});
      const session=await readSession(request,env);
      if (!session) return json(env,{error:"Sign in first."},401);
      const trail=env.TRAIL.get(env.TRAIL.idFromName("live-trail"));
      return withHeaders(env,await trail.fetch("https://trail.local/practice-swap",{
        method:"POST",headers:{"X-Trail-Wallet":session.wallet},body:await request.text(),
      }));
    }
    if (url.pathname === "/wallet-status") {
      const session = await readSession(request, env);
      if (!session) return json(env, { error: "sign in" }, 401);
      if (env.RATTLE_ENV === "local" && env.TRAIL_FAST === "1" && !apiReady(env)) {
        const trail = env.TRAIL.get(env.TRAIL.idFromName("live-trail"));
        const saved = await trail.fetch("https://trail.local/practice-snakes", {
          headers: { "X-Trail-Wallet":session.wallet,"X-Role-Offer":request.headers.get("X-Role-Offer") || "" },
        });
        const status=await saved.json();
        return json(env,{wallet:session.wallet,local:true,snakes:status.collection.length,...status});
      }
      return json(env, {
        wallet: session.wallet,
        snakes: await readSnakeBalance(env, session.wallet),
        local: false,
      });
    }
    if (url.pathname === "/session" && request.method === "GET") {
      const session = await readSession(request, env);
      return json(env, session || { wallet: null });
    }
    if (url.pathname === "/session" && request.method === "POST") {
      return openSession(request, env);
    }
    if (url.pathname==="/spawn-proofs" && request.method==="GET") {
      const trail=env.TRAIL.get(env.TRAIL.idFromName("live-trail"));
      return withHeaders(env,await trail.fetch("https://trail.local/spawn-proofs"));
    }
    if (url.pathname === "/claim-pass" && request.method === "POST") {
      // Reserve the find on the live trail before signing. Either role can
      // claim a snake, while only hikers can mine a gem.
      const session = await readSession(request, env);
      if (!session) return json(env, { error: "sign in" }, 401);
      const body = await request.json().catch(()=>null);
      if (!["gem","snake"].includes(body?.kind) || typeof body.id!=="string") return json(env,{error:"Invalid find."},400);
      if (!claimKey(body.kind,env) || (body.kind==="gem" ? !env.GEM_CONTRACT || !Number(env.GEM_FEE_USD_CENTS) : !env.SNAKE_CONTRACT))
        return json(env,{error:"Minting is unavailable."},503);
      const trail=env.TRAIL.get(env.TRAIL.idFromName("live-trail"));
      const reservation=await trail.fetch("https://trail.local/reserve",{
        method:"POST",headers:{"X-Trail-Wallet":session.wallet},
        body:JSON.stringify({kind:body.kind,id:body.id}),
      });
      if (!reservation.ok) return json(env,{error:"Find unavailable. Get closer or check your mining progress."},403);
      const {expiry}=await reservation.json();
      const pass = await signClaim(body.kind,body.id,session.wallet,env,expiry);
      const profile = trailEnv(env);
      pass.contract = body.kind === "gem" ? env.GEM_CONTRACT || "" : env.SNAKE_CONTRACT || "";
      pass.chainId = profile.chainId;
      pass.usdc = profile.usdc;
      pass.feeUsdCents = body.kind === "gem" ? Number(env.GEM_FEE_USD_CENTS || 0) : 100;
      return json(env, pass);
    }
    if (url.pathname === "/look") {
      return hikerLook(request, env);
    }
    if (url.pathname === "/ws") {
      const origin = request.headers.get("Origin") || "";
      if (origin && origin !== url.origin) {
        return new Response("forbidden", { status: 403 });
      }
      const session = await readSession(request, env);
      if (!session) return new Response("sign in", { status: 401 });
      const headers = new Headers(request.headers);
      headers.set("X-Trail-Wallet", session.wallet);
      const id = env.TRAIL.idFromName("live-trail");
      return env.TRAIL.get(id).fetch(new Request(request, { headers }));
    }
    if (url.pathname.startsWith("/api/")) {
      return proxyApi(request, env, url);
    }
    const response = await env.ASSETS.fetch(request);
    // Revalidate the local bundle after a rebuild. Leave production asset
    // caching and large, unchanged models alone.
    if (env.RATTLE_ENV === "local" && ["/","/index.html","/game.js","/style.css"].includes(url.pathname)) {
      const fresh = new Response(response.body,response);
      fresh.headers.set("Cache-Control","no-cache");
      return withHeaders(env,fresh);
    }
    return withHeaders(env, response);
  },
};

async function hikerLook(request, env) {
  const session = await readSession(request, env);
  if (!session) return json(env, { error: "sign in" }, 401);
  if (env.RATTLE_ENV === "local" && env.TRAIL_FAST === "1" && !apiReady(env)) {
    const trail = env.TRAIL.get(env.TRAIL.idFromName("live-trail"));
    const headers = { "X-Trail-Wallet": session.wallet };
    const saved = await trail.fetch("https://trail.local/practice-look", {
      method: request.method, headers, body: request.method === "PUT" ? await request.text() : undefined,
    });
    return withHeaders(env, saved);
  }
  if (!apiReady(env)) return json(env, { error: "api offline" }, 503);
  const wallet = session.wallet.toLowerCase();
  if (request.method === "GET") {
    const upstream = await apiFetch(env, `/hikers/${wallet}`, { method: "GET" });
    if (!upstream) return json(env, { error: "api offline" }, 503);
    return json(env, await upstream.json(), upstream.status);
  }
  if (request.method === "PUT") {
    let body;
    try {
      body = await request.json();
    } catch {
      return json(env, { error: "bad look" }, 400);
    }
    if (!validLook(body)) return json(env, { error: "bad look" }, 400);
    const upstream = await apiFetch(env, `/hikers/${wallet}`, {
      method: "PUT",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(publicLook(body)),
    });
    if (!upstream) return json(env, { error: "api offline" }, 503);
    const saved = await upstream.json();
    if (upstream.ok) {
      const id = env.TRAIL.idFromName("live-trail");
      await env.TRAIL.get(id).fetch("https://trail.local/look", {
        method: "POST",
        headers: { "Content-Type": "application/json", "X-Trail-Wallet": wallet },
        body: JSON.stringify(saved),
      });
    }
    return json(env, saved, upstream.status);
  }
  return json(env, { error: "method" }, 405);
}

async function proxyApi(request, env, url) {
  if (request.method !== "GET") {
    return json(env, { error: "read only" }, 405);
  }
  if (!allowedApiPath(url.pathname)) {
    return json(env, { error: "not found" }, 404);
  }
  if (!apiReady(env)) {
    return json(
      env,
      {
        error: "api offline",
        season: localSeason(),
        apiMs: 0,
      },
      503,
    );
  }
  const started = Date.now();
  const upstream = await apiFetch(env, url.pathname.slice(4) + url.search, { method: "GET" });
  if (!upstream) {
    return json(
      env,
      {
        error: "api offline",
        season: localSeason(),
        apiMs: 0,
      },
      503,
    );
  }
  const apiMs = Date.now() - started;
  const body = await upstream.arrayBuffer();
  const response = new Response(body, {
    status: upstream.status,
    headers: {
      "Content-Type": "application/json",
      "X-Api-Ms": String(apiMs),
    },
  });
  return withHeaders(env, response);
}

function allowedApiPath(pathname) {
  if (pathname === "/api/season") return true;
  if (pathname === "/api/totals") return true;
  if (pathname === "/api/health") return true;
  return /^\/api\/snakes\/[A-Za-z0-9_-]+$/.test(pathname);
}

async function openSession(request, env) {
  let body;
  try {
    body = await request.json();
  } catch {
    return json(env, { error: "bad session" }, 400);
  }
  const wallet = String(body.wallet || "").trim().toLowerCase();
  if (!/^0x[0-9a-f]{40}$/.test(wallet)) return json(env, { error: "wallet required" }, 400);
  if (body.signature) {
    const message = `Rattle Trail sign-in ${wallet} ${body.issuedAt}`;
    if (!Number.isSafeInteger(body.issuedAt) || Math.abs(Date.now() - Number(body.issuedAt)) > 5 * 60 * 1000) {
      return json(env, { error: "sign-in expired" }, 401);
    }
    const recovered = recoverWallet(message, body.signature);
    if (recovered.toLowerCase() !== wallet.toLowerCase()) return json(env, { error: "signature mismatch" }, 401);
  } else if (env.RATTLE_ENV !== "local" || env.TRAIL_FAST !== "1" || apiReady(env)) {
    return json(env, { error: "signature required" }, 401);
  }
  const cookie = await makeSessionCookie(wallet, env, true);
  const response = await json(env, { wallet });
  response.headers.set("Set-Cookie", cookie);
  return response;
}

function localSeason() {
  const month = new Date().getUTCMonth() + 1;
  if (month >= 3 && month <= 5) return "spring";
  if (month >= 6 && month <= 8) return "summer";
  if (month >= 9 && month <= 11) return "autumn";
  return "winter";
}

function json(env, value, status) {
  return withHeaders(
    env,
    new Response(JSON.stringify(value), {
      status,
      headers: { "Content-Type": "application/json" },
    }),
  );
}

async function withHeaders(env, response) {
  const headers = new Headers(response.headers);
  headers.set("X-Content-Type-Options", "nosniff");
  headers.set("Referrer-Policy", "no-referrer");
  headers.set("X-Frame-Options", "DENY");
  headers.set("Content-Security-Policy", await contentSecurityPolicy(env));
  return new Response(response.body, { status: response.status, headers });
}

async function contentSecurityPolicy(env) {
  const hash = await scriptHash(env);
  const profile = trailEnv(env);
  return `default-src 'self'; script-src 'self' 'wasm-unsafe-eval' 'sha256-${hash}' 'report-sample'; worker-src 'self'; trusted-types rattle-animal; style-src 'self'; img-src 'self' data: blob: ${profile.arweaveGateway}; connect-src 'self' blob: ws: wss: ${profile.rpc}; object-src 'none'; base-uri 'none'; frame-ancestors 'none'; require-trusted-types-for 'script'`;
}

async function scriptHash(env) {
  if (!env || !env.ASSETS) return "";
  const asset = await env.ASSETS.fetch(new Request("https://assets.local/game.js"));
  const digest = await crypto.subtle.digest("SHA-256", await asset.arrayBuffer());
  let binary = "";
  for (const byte of new Uint8Array(digest)) binary += String.fromCharCode(byte);
  return btoa(binary);
}
