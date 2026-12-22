// Copyright 2026 James Trefry
// SPDX-License-Identifier: MIT

export function apiReady(env) {
  return Boolean(env.API_KEY && (env.API_URL || env.API));
}

export async function apiFetch(env, path, init) {
  if (!apiReady(env)) return null;
  const headers = new Headers((init && init.headers) || {});
  headers.set("Authorization", `Bearer ${env.API_KEY}`);
  const requestInit = { ...(init || {}), headers };
  if (env.API_URL) {
    return fetch(new URL(path, env.API_URL), requestInit);
  }
  return env.API.fetch(new Request(`http://127.0.0.1:8080${path}`, requestInit));
}
