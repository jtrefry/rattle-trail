#!/bin/sh
# Copyright 2026 James Trefry
# SPDX-License-Identifier: MIT
#
# Install a Rattle binary on the Linode and restart its service. Keeps the
# previous binary for rollback.sh, and rolls back on its own when the new
# one fails its health check.
#
#   DEPLOY_HOST=user@server deploy/deploy.sh path/to/binary service-name [health-path]
#
# PUBLIC=public also replaces the page's files, in the same step. The trail
# server reads them when it starts, so the page and the server always match.
#
# Build the binary on the build VM from merged main, never from a branch.
set -eu

binary=$1
service=$2
health=${3:-/health}
host=${DEPLOY_HOST:?set DEPLOY_HOST to user@server}
key=${DEPLOY_KEY:-$HOME/.ssh/rattle_linode}
port=${DEPLOY_PORT:-8080}

[ -f "$binary" ] || { echo "no binary at $binary" >&2; exit 1; }
sum=$(shasum -a 256 "$binary" | cut -d' ' -f1)
echo "deploying $service $sum"

public=${PUBLIC:-}
if [ -n "$public" ]; then
  COPYFILE_DISABLE=1 tar -czf - -C "$public" . | ssh -i "$key" "$host" \
    'rm -rf /opt/rattle/public.new && mkdir -p /opt/rattle/public.new && tar -xzf - --no-same-owner -C /opt/rattle/public.new'
fi
scp -q -i "$key" "$binary" "$host:/opt/rattle/$service.new"
ssh -i "$key" "$host" sh -s "$service" "$sum" "$health" "$port" "${public:+yes}" <<'REMOTE'
set -eu
service=$1 sum=$2 health=$3 port=$4 public=${5:-}
cd /opt/rattle
[ "$(sha256sum "$service.new" | cut -d' ' -f1)" = "$sum" ] || { echo "checksum mismatch" >&2; exit 1; }
chmod 755 "$service.new"
[ -f "$service" ] && cp -p "$service" "$service.prev"
mv "$service.new" "$service"
if [ "$public" = yes ]; then
  chmod -R a+rX public.new
  rm -rf public.prev
  if [ -d public ]; then mv public public.prev; fi
  mv public.new public
fi
systemctl restart "$service"
for i in 1 2 3 4 5 6 7 8 9 10; do
  if curl -fs "http://127.0.0.1:$port$health" >/dev/null; then
    echo "healthy after ${i}s"
    exit 0
  fi
  sleep 1
done
echo "health check failed; rolling back" >&2
if [ -f "$service.prev" ]; then
  mv "$service.prev" "$service"
  if [ "$public" = yes ] && [ -d public.prev ]; then
    rm -rf public
    mv public.prev public
  fi
  systemctl restart "$service"
fi
exit 1
REMOTE
