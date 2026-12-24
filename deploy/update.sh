#!/bin/sh
# Copyright 2026 James Trefry
# SPDX-License-Identifier: MIT
#
# Install the newest release that the "Deploy to production" workflow signed.
# trail-update.timer runs this every minute on the server. The server asks
# GitHub, so nothing outside needs a way in.
#
# It installs only what the key in /etc/rattle/release-signers signed, and only
# a higher number than the last one, so an old release cannot be played back.
# When the new programs are not healthy it puts the old ones back. It replaces
# the two game programs and the page's files, and never itself or a service.
#
# /var/lib/rattle-release/public/release.json says what is live. Caddy serves
# it, and the workflow reads it there.
set -eu
umask 022

from=${RELEASES:-https://github.com/jtrefry/rattle-trail/releases}
live=${LIVE_DIR:-/opt/rattle}
state=${STATE_DIR:-/var/lib/rattle-release}
signers=${SIGNERS:-/etc/rattle/release-signers}
tries=${TRIES:-15}

mkdir -p "$state/public"
rm -rf "$state"/work.*
work=$(mktemp -d "$state/work.XXXXXX")
trap 'rm -rf "$work"' EXIT
trap 'exit 1' HUP INT TERM

# fetch BYTES URL FILE
fetch() {
  curl -fsSL --proto =https --max-time 120 --max-filesize "$1" -o "$3" "$2"
}

# Before the first release, or while GitHub is down, there is nothing to do.
fetch 4096 "$from/latest/download/release.json" "$work/release.json" 2>/dev/null || exit 0
if cmp -s "$work/release.json" "$state/seen.json"; then exit 0; fi
fetch 4096 "$from/latest/download/release.json.sig" "$work/release.json.sig"
ssh-keygen -Y verify -f "$signers" -I deploy -n rattle-trail-release \
  -s "$work/release.json.sig" <"$work/release.json" >/dev/null 2>&1 ||
  { echo "refused: the newest release is not signed by the deploy key" >&2; exit 1; }

field() { jq -er "$1" "$work/release.json"; }
number=$(field '.number | select(type == "number" and . == floor and . > 0)')
commit=$(field '.commit | select(test("^[0-9a-f]{40}$"))')
sum=$(field '.sha256 | select(test("^[0-9a-f]{64}$"))')
last=$(cat "$state/number" 2>/dev/null || echo 0)
[ "$number" -gt "$last" ] || { echo "refused: release $number is not newer than $last" >&2; exit 1; }

fetch 100000000 "$from/download/live-$number/release.tar.gz" "$work/release.tar.gz"
echo "$sum  $work/release.tar.gz" | sha256sum -c --quiet
mkdir "$work/new"
tar -xzf "$work/release.tar.gz" --no-same-owner --no-same-permissions -C "$work/new"
[ -z "$(find "$work/new" ! -type f ! -type d)" ] || { echo "refused: release $number holds a link" >&2; exit 1; }
for file in trail-api trail-server public/game.js public/style.css; do
  [ -s "$work/new/$file" ] || { echo "refused: release $number has no $file" >&2; exit 1; }
done

# From here this release is tried once. To try again, deploy again.
echo "$number" >"$state/number.new"
mv "$state/number.new" "$state/number"
cp "$work/release.json" "$state/seen.json"

say() {
  said=yes
  jq -n --argjson number "$number" --arg commit "$commit" --arg state "$1" --arg at "$(date -u +%Y-%m-%dT%H:%M:%SZ)" \
    '{number: $number, commit: $commit, state: $state, at: $at}' >"$state/public/release.new"
  mv "$state/public/release.new" "$state/public/release.json"
  echo "release $number ($commit): $1"
}
said=no
trap 'rm -rf "$work"; [ "$said" = yes ] || say failed' EXIT

# well PORT PATH: wait for a program to be healthy.
well() {
  n=0
  while [ "$n" -lt "$tries" ]; do
    sleep 1
    if curl -fs --max-time 5 -o /dev/null "http://127.0.0.1:$1$2"; then return 0; fi
    n=$((n + 1))
  done
  return 1
}

put() {
  # Without its usual powers, root cannot write over a read-only file.
  rm -f "$live/$1.new" "$live/$1.prev"
  cp "$work/new/$1" "$live/$1.new"
  chmod 755 "$live/$1.new"
  if [ -f "$live/$1" ]; then cp -p "$live/$1" "$live/$1.prev"; fi
  mv "$live/$1.new" "$live/$1"
}

put_page() {
  rm -rf "$live/public.new" "$live/public.prev"
  cp -R "$work/new/public" "$live/public.new"
  chmod -R a+rX "$live/public.new"
  if [ -d "$live/public" ]; then mv "$live/public" "$live/public.prev"; fi
  mv "$live/public.new" "$live/public"
}

back() {
  if [ -f "$live/$1.prev" ]; then mv "$live/$1.prev" "$live/$1"; fi
}

failed() {
  echo "$1 is not healthy: putting the last release back" >&2
  if [ "$1" = trail-server ]; then
    back trail-server
    if [ -d "$live/public.prev" ]; then
      rm -rf "$live/public"
      mv "$live/public.prev" "$live/public"
    fi
  fi
  if [ "$new_api" = yes ]; then
    back trail-api
    systemctl restart trail-api || true
    well 8082 /ready || echo "trail-api is still not healthy" >&2
  fi
  systemctl restart trail-server || true
  if well 8080 /health; then say "rolled back"; else say "down"; fi
  exit 1
}

# A program that did not change keeps running.
new_api=no
if ! cmp -s "$work/new/trail-api" "$live/trail-api"; then
  new_api=yes
  put trail-api
  systemctl restart trail-api && well 8082 /ready || failed trail-api
fi
put trail-server
put_page
systemctl restart trail-server && well 8080 /health || failed trail-server
say live
