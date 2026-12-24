#!/bin/sh
# Copyright 2026 James Trefry
# SPDX-License-Identifier: MIT
#
# Tell the outside alarm that the game is well. trail-ping.timer runs this
# every minute. When the pings stop, for any reason, the alarm emails the
# owner. It sends nothing but the request, and ignores the answer.
#
# HEALTHCHECK_URL comes from /etc/rattle/ping.env. Whoever has it could send
# false pings, so it never goes in this repo, a log, or a program's arguments.
set -eu

site=${SITE:-rattletrail.com}
ask() { curl -fsS --max-time 10 -o /dev/null "$@"; }
# Caddy's certificate is one that only Cloudflare trusts. This never leaves
# the server, so it does not have to be checked.
ask -k --resolve "$site:443:127.0.0.1" "https://$site/health"
ask http://127.0.0.1:8082/ready
printf 'url = "%s"\n' "${HEALTHCHECK_URL:?set it in /etc/rattle/ping.env}" | ask --proto =https --retry 2 -K -
