#!/bin/sh
# Copyright 2026 James Trefry
# SPDX-License-Identifier: MIT
#
# Keep outgoing traffic inside the server's monthly allowance, so a flood
# can take the site offline but cannot run up the hosting bill.
# trail-traffic.timer runs this every minute. At the limit it stops Caddy,
# and traffic-report.py saves who and what used the traffic.
# It starts Caddy again in the next month, or when the limit is raised.
#
#   traffic-guard.sh          count, and stop or start the site
#   traffic-guard.sh status   show this month's use
#
# /etc/rattle/traffic.env sets LIMIT_GB. FIRST_MONTH and FIRST_LIMIT_GB give
# a new server's first month its smaller allowance.
set -eu
umask 077

dir=${STATE_DIR:-/var/lib/rattle-traffic}
counter=${COUNTER:-/sys/class/net/eth0/statistics/tx_bytes}
ctl=${CTL:-systemctl}
hour=${HOUR:-$(date -u +%Y-%m-%dT%H)}
month=${hour%-*}

settings=/etc/rattle/traffic.env
if [ -z "${LIMIT_GB:-}" ] && [ -f "$settings" ]; then . "$settings"; fi
limit=${LIMIT_GB:-3500}
if [ "$month" = "${FIRST_MONTH:-}" ]; then limit=${FIRST_LIMIT_GB:-$limit}; fi
case $limit in '' | *[!0-9]*) echo "LIMIT_GB must be a whole number" >&2; exit 1 ;; esac

mkdir -p "$dir"
now=$(cat "$counter")
was=$month used=0 last=0
if [ -f "$dir/used" ]; then read -r was used last <"$dir/used" || true; fi
# With no usable record, count everything sent since the server started.
case "${used:-x}${last:-x}" in *[!0-9]*) was=$month used=0 last=0 ;; esac

# The counter starts again at zero when the server restarts.
if [ "$now" -ge "$last" ]; then sent=$((now - last)); else sent=$now; fi
if [ "$was" = "$month" ]; then used=$((used + sent)); else used=$sent; fi

if [ "${1:-}" = status ]; then
  echo "$month: $((used / 1000000)) MB sent of $limit GB$([ -f "$dir/stopped" ] && echo ', site stopped' || true)"
  exit 0
fi

echo "$month $used $now" >"$dir/used.new"
mv "$dir/used.new" "$dir/used"

# The count at the start of each hour, for the report. Two months of them.
if [ "$(tail -n 1 "$dir/hours" 2>/dev/null | cut -d' ' -f1)" != "$hour" ]; then
  echo "$hour $used" >>"$dir/hours"
  tail -n 1500 "$dir/hours" >"$dir/hours.new"
  mv "$dir/hours.new" "$dir/hours"
fi

if [ "$used" -ge $((limit * 1000000000)) ]; then
  if [ ! -f "$dir/stopped" ]; then
    echo "sent $((used / 1000000000)) GB in $month, limit $limit GB: stopping the site"
    touch "$dir/stopped"
    "$ctl" stop caddy
    "$ctl" start --no-block trail-traffic-report
  else
    # Every time, since a restart of the server starts Caddy again.
    "$ctl" stop caddy
  fi
elif [ -f "$dir/stopped" ]; then
  echo "under the limit again: starting the site"
  "$ctl" start caddy
  rm "$dir/stopped"
fi
