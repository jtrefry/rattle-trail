#!/usr/bin/env python3
# Copyright 2026 James Trefry
# SPDX-License-Identifier: MIT
"""Report who and what used the traffic, from Caddy's visitor log.

traffic-guard.sh starts this when it stops the site. The report is a file of
its own, so later traffic cannot push it out. Run it by hand at any time:

    traffic-report.py          save a report and print where it is
    traffic-report.py show     print the report instead

It names visitors by IP address, so reports are deleted after 90 days.
"""

import glob
import gzip
import json
import os
import sys
import time
from collections import Counter

LOGS = os.environ.get("LOG_DIR", "/var/log/caddy")
STATE = os.environ.get("STATE_DIR", "/var/lib/rattle-traffic")
TOP = 20
# A flood can come from millions of addresses. Drop the smallest past this.
MOST = 200_000


class Tally:
    """Bytes and requests for each name."""

    def __init__(self):
        self.bytes, self.requests, self.dropped = Counter(), Counter(), 0

    def add(self, name, size):
        self.bytes[name] += size
        self.requests[name] += 1
        if len(self.bytes) > MOST:
            keep = {n for n, _ in self.bytes.most_common(MOST // 4)}
            keep |= {n for n, _ in self.requests.most_common(MOST // 4)}
            self.dropped += len(self.bytes) - len(keep)
            self.bytes = Counter({n: self.bytes[n] for n in keep})
            self.requests = Counter({n: self.requests[n] for n in keep})

    def lines(self, title, by="bytes"):
        ranked = (self.bytes if by == "bytes" else self.requests).most_common(TOP)
        out = [f"{title}, by {'data sent' if by == 'bytes' else 'requests'}:"]
        out += [f"  {self.bytes[n] / 1e6:12.1f} MB  {self.requests[n]:10d} requests  {n}" for n, _ in ranked]
        if self.dropped:
            out.append(f"  ({self.dropped} small ones left out)")
        return out + [""]


def plain(text, most=120):
    """Visitors choose this text, so keep it to one line of plain ASCII."""
    return ascii(str(text))[1:-1][:most]


def entries():
    for name in sorted(glob.glob(os.path.join(LOGS, "access*"))):
        opener = gzip.open if name.endswith(".gz") else open
        try:
            with opener(name, "rt", encoding="utf-8", errors="replace") as file:
                for line in file:
                    try:
                        entry = json.loads(line)
                        request = entry["request"]
                        yield (float(entry["ts"]), int(entry["size"]), int(entry["status"]),
                               entry.get("visitor") or request["remote_ip"], request["uri"],
                               request["host"], entry.get("agent") or "none given")
                    except (ValueError, KeyError, TypeError):
                        continue
        except (OSError, EOFError) as error:
            print(f"could not read all of {name}: {error}", file=sys.stderr)


def hours():
    """Outgoing traffic by hour, from traffic-guard.sh's own count."""
    rows = []
    try:
        with open(os.path.join(STATE, "hours"), encoding="ascii", errors="replace") as file:
            for line in file:
                hour, used = line.split()
                rows.append((hour, int(used)))
    except (OSError, ValueError):
        pass
    out = ["Everything the server sent, in the busiest hours (UTC):"]
    sent = [(b[1] - a[1], a[0]) for a, b in zip(rows, rows[1:]) if b[1] >= a[1] and a[0][:7] == b[0][:7]]
    out += [f"  {size / 1e6:12.1f} MB  {hour}:00" for size, hour in sorted(sent, reverse=True)[:TOP]]
    return out + [""]


def report():
    visitors, files, agents, hosts, statuses = Tally(), Tally(), Tally(), Tally(), Tally()
    first = last = None
    for when, size, status, visitor, uri, host, agent in entries():
        first = when if first is None else min(first, when)
        last = when if last is None else max(last, when)
        visitors.add(plain(visitor), size)
        files.add(plain(uri.split("?")[0]), size)
        agents.add(plain(agent), size)
        hosts.add(plain(host), size)
        statuses.add(str(status), size)
    stamp = lambda t: time.strftime("%Y-%m-%d %H:%M UTC", time.gmtime(t))
    out = [f"Traffic report, {stamp(time.time())}", ""]
    if first is None:
        out += ["The visitor log is empty.", ""]
    else:
        total = sum(statuses.requests.values())
        out += [f"The visitor log covers {stamp(first)} to {stamp(last)}: {total} requests, "
                f"{sum(statuses.bytes.values()) / 1e6:.1f} MB.",
                "Live game messages are counted by the hour below, but may not be in a visitor's total.", ""]
    out += hours()
    out += visitors.lines("Visitors") + visitors.lines("Visitors", "requests")
    out += files.lines("Files") + agents.lines("Browsers and programs")
    out += hosts.lines("Hostnames") + statuses.lines("Answers", "requests")
    return "\n".join(out)


def main():
    text = report()
    if sys.argv[1:] == ["show"]:
        print(text)
        return
    os.umask(0o077)
    folder = os.path.join(STATE, "reports")
    os.makedirs(folder, exist_ok=True)
    for old in glob.glob(os.path.join(folder, "*.txt")):
        if os.path.getmtime(old) < time.time() - 90 * 86400:
            os.remove(old)
    path = os.path.join(folder, time.strftime("%Y-%m-%dT%H%M%SZ.txt", time.gmtime()))
    with open(path, "w", encoding="ascii") as file:
        file.write(text)
    print(f"saved {path}")


if __name__ == "__main__":
    main()
