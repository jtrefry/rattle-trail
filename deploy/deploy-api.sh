#!/bin/sh
# Copyright 2026 James Trefry
# SPDX-License-Identifier: MIT
#
# Install the game API on this machine and restart it. Run it on the build
# VM, from merged main. Keeps the previous binary, and puts it back when the
# new one fails its readiness check.
#
#   deploy/deploy-api.sh path/to/trail_api
set -eu

binary=$1
target=/opt/rattle/trail-api
unit=$(dirname "$0")/trail-api.service

sudo test -s /etc/rattle/trail-api.env || { echo "write API_KEYS to /etc/rattle/trail-api.env first" >&2; exit 1; }
sudo mkdir -p /opt/rattle
sudo install -m 755 "$binary" "$target.new"
sudo install -m 644 "$unit" /etc/systemd/system/trail-api.service
if [ -f "$target" ]; then sudo cp -p "$target" "$target.prev"; fi
sudo mv "$target.new" "$target"
sudo systemctl daemon-reload
sudo systemctl enable --quiet trail-api
sudo systemctl restart trail-api
for i in 1 2 3 4 5 6 7 8 9 10; do
  if curl -fs http://127.0.0.1:8082/ready >/dev/null; then
    echo "ready after ${i}s: $(sha256sum "$target" | cut -d' ' -f1)"
    exit 0
  fi
  sleep 1
done
echo "not ready; rolling back" >&2
if [ -f "$target.prev" ]; then
  sudo mv "$target.prev" "$target"
  sudo systemctl restart trail-api
fi
exit 1
