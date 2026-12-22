// Copyright 2026 James Trefry
// SPDX-License-Identifier: MIT
//
// deploy/traffic-guard.sh stops the site at the monthly traffic limit, and
// deploy/traffic-report.py says who and what used the traffic.

import assert from "node:assert/strict";
import { execFileSync } from "node:child_process";
import { existsSync, mkdirSync, mkdtempSync, readdirSync, readFileSync, rmSync, statSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import test from "node:test";
import { gzipSync } from "node:zlib";

const GB = 1e9;
// The first stop also saves the report.
const STOPPED = "stop caddy\nstart --no-block trail-traffic-report";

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
      env: { PATH: process.env.PATH, STATE_DIR: state, COUNTER: counter, CTL: ctl, HOUR: "2027-01-05T10", LIMIT_GB: "100", ...env },
    });
    return { out, did: existsSync(log) ? readFileSync(log, "utf8").trim() : "" };
  };
  return { run, state, dir };
}

test("the site runs under the limit and stops at it", t => {
  const { run } = server(t);
  assert.equal(run(99 * GB).did, "");
  assert.equal(run(100 * GB).did, STOPPED);
  // Again each minute, in case the server restarted and brought Caddy back.
  assert.equal(run(100 * GB).did, "stop caddy");
});

test("a restart of the server does not reset the count", t => {
  const { run } = server(t);
  run(60 * GB);
  assert.equal(run(30 * GB).did, "");
  assert.equal(run(40 * GB).did, STOPPED);
});

test("a new month starts the count and the site again", t => {
  const { run } = server(t);
  assert.equal(run(150 * GB).did, STOPPED);
  assert.equal(run(151 * GB, { HOUR: "2027-02-01T00" }).did, "start caddy");
  assert.equal(run(249 * GB, { HOUR: "2027-02-01T00" }).did, "");
  assert.equal(run(250 * GB, { HOUR: "2027-02-01T00" }).did, STOPPED);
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
  assert.equal(run(10 * GB, first).did, STOPPED);
  assert.equal(run(11 * GB, { ...first, HOUR: "2027-02-01T00" }).did, "start caddy");
});

test("a damaged record counts from the server's start", t => {
  const { run, state } = server(t);
  run(1 * GB);
  for (const bad of ["", "2027-01", "2027-01 junk 5", "2027-01 5 -5"]) {
    writeFileSync(join(state, "used"), bad);
    assert.match(run(100 * GB).did, /^stop caddy/, JSON.stringify(bad));
  }
});

test("status changes nothing", t => {
  const { run } = server(t);
  run(1 * GB);
  const { out, did } = run(100 * GB, {}, ["status"]);
  assert.equal(did, "");
  assert.match(out, /^2027-01: 100000 MB sent of 100 GB$/m);
});

test("the report names the visitors, files, and hours", t => {
  const { run, state, dir } = server(t);
  run(1 * GB);
  run(2 * GB, { HOUR: "2027-01-05T11" });
  run(9 * GB, { HOUR: "2027-01-05T12" });
  const logs = join(dir, "logs");
  mkdirSync(logs);
  const line = (visitor, uri, size, agent = "Browser") => JSON.stringify({
    ts: 1799143200, size, status: 200, visitor, agent, request: { remote_ip: "192.0.2.1", uri, host: "trail" },
  }) + "\n";
  writeFileSync(join(logs, "access-old.log.gz"), gzipSync(line("203.0.113.7", "/game.js?x=1", 5e6).repeat(3)));
  writeFileSync(join(logs, "access.log"), line("203.0.113.8", "/look", 100, "bad\u001b[31m\nagent") + "{broken\n");
  const env = { PATH: process.env.PATH, STATE_DIR: state, LOG_DIR: logs };
  const out = execFileSync("python3", ["-I", "deploy/traffic-report.py"], { encoding: "utf8", env });
  const reports = readdirSync(join(state, "reports"));
  assert.equal(reports.length, 1);
  const path = join(state, "reports", reports[0]);
  assert.equal(out, `saved ${path}\n`);
  assert.equal(statSync(path).mode & 0o077, 0);
  const text = readFileSync(path, "utf8");
  assert.match(text, /4 requests, 15\.0 MB/);
  assert.match(text, /15\.0 MB +3 requests +203\.0\.113\.7\n/);
  assert.match(text, /15\.0 MB +3 requests +\/game\.js\n/);
  assert.match(text, /7000\.0 MB +2027-01-05T11:00\n/);
  // Text a visitor chose cannot add lines or control the terminal.
  assert.match(text, /bad\\x1b\[31m\\nagent/);
  assert.ok(!text.includes("\u001b"));
});
