// Copyright 2026 James Trefry
// SPDX-License-Identifier: MIT
//
// deploy/traffic-guard.sh stops the site at the monthly traffic limit.

import assert from "node:assert/strict";
import { execFileSync } from "node:child_process";
import { existsSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import test from "node:test";

const GB = 1e9;

function server(t) {
  const dir = mkdtempSync(join(tmpdir(), "traffic-"));
  t.after(() => rmSync(dir, { recursive: true, force: true }));
  const log = join(dir, "log"), ctl = join(dir, "ctl"), counter = join(dir, "tx");
  writeFileSync(ctl, `#!/bin/sh\necho "$*" >> "${log}"\n`, { mode: 0o755 });
  const state = join(dir, "state");
  const run = (sent, env = {}, args = []) => {
    writeFileSync(counter, `${sent}\n`);
    rmSync(log, { force: true });
    const out = execFileSync("sh", ["deploy/traffic-guard.sh", ...args], {
      encoding: "utf8",
      env: { PATH: process.env.PATH, STATE_DIR: state, COUNTER: counter, CTL: ctl, MONTH: "2027-01", LIMIT_GB: "100", ...env },
    });
    return { out, did: existsSync(log) ? readFileSync(log, "utf8").trim() : "" };
  };
  return { run, state };
}

test("the site runs under the limit and stops at it", t => {
  const { run } = server(t);
  assert.equal(run(99 * GB).did, "");
  assert.equal(run(100 * GB).did, "stop caddy");
  // Again each minute, in case the server restarted and brought Caddy back.
  assert.equal(run(100 * GB).did, "stop caddy");
});

test("a restart of the server does not reset the count", t => {
  const { run } = server(t);
  run(60 * GB);
  assert.equal(run(30 * GB).did, "");
  assert.equal(run(40 * GB).did, "stop caddy");
});

test("a new month starts the count and the site again", t => {
  const { run } = server(t);
  assert.equal(run(150 * GB).did, "stop caddy");
  assert.equal(run(151 * GB, { MONTH: "2027-02" }).did, "start caddy");
  assert.equal(run(249 * GB, { MONTH: "2027-02" }).did, "");
  assert.equal(run(250 * GB, { MONTH: "2027-02" }).did, "stop caddy");
});

test("raising the limit starts the site, once", t => {
  const { run } = server(t);
  run(100 * GB);
  assert.equal(run(101 * GB, { LIMIT_GB: "200" }).did, "start caddy");
  assert.equal(run(102 * GB, { LIMIT_GB: "200" }).did, "");
});

test("the first month has its own limit", t => {
  const { run } = server(t);
  const first = { FIRST_MONTH: "2027-01", FIRST_LIMIT_GB: "10" };
  assert.equal(run(10 * GB, first).did, "stop caddy");
  assert.equal(run(11 * GB, { ...first, MONTH: "2027-02" }).did, "start caddy");
});

test("a damaged record counts from the server's start", t => {
  const { run, state } = server(t);
  run(1 * GB);
  for (const bad of ["", "2027-01", "2027-01 junk 5", "2027-01 5 -5"]) {
    writeFileSync(join(state, "used"), bad);
    assert.equal(run(100 * GB).did, "stop caddy", JSON.stringify(bad));
  }
});

test("status changes nothing", t => {
  const { run } = server(t);
  run(1 * GB);
  const { out, did } = run(100 * GB, {}, ["status"]);
  assert.equal(did, "");
  assert.match(out, /^2027-01: 100000 MB sent of 100 GB$/m);
});
