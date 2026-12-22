#!/bin/sh
# Copyright 2026 James Trefry
# SPDX-License-Identifier: MIT
#
# Put back the binary that deploy.sh replaced, and restart the service.
#
#   deploy/rollback.sh service-name
set -eu

service=$1
host=${DEPLOY_HOST:-root@104.200.16.239}
key=${DEPLOY_KEY:-$HOME/.ssh/rattle_linode}

ssh -i "$key" "$host" sh -s "$service" <<'REMOTE'
set -eu
cd /opt/rattle
[ -f "$1.prev" ] || { echo "no previous binary for $1" >&2; exit 1; }
mv "$1" "$1.bad"
mv "$1.prev" "$1"
systemctl restart "$1"
echo "rolled back $1"
REMOTE
