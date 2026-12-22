#!/bin/sh
# Copyright 2026 James Trefry
# SPDX-License-Identifier: MIT
#
# Build and play the game in the container. dev/README.md has the commands.
set -eu

repo=/repo
build=/work/rattle-trail
mkdir -p "$HOME"

# Build a copy, so nothing is written among the repo's own files.
copy() {
  mkdir -p "$build"
  rsync -a --delete --exclude 'bazel-*' --exclude MODULE.bazel.lock --exclude /server/data \
    "$repo/server" "$repo/src" "$repo/public" "$build/"
}

bazel_() {
  (cd "$build/server" && bazel --output_user_root=/cache/bazel "$@")
}

# Skip the proofs, for a quick start. CI proves every pull request.
unproved() {
  sed -i -E 's/^(rattle_binary|rattle_test)\(/\1(\n    proved = False,/' "$build/server/BUILD.bazel"
}

# Joined with &&, because "if compile" turns off "set -e" in here.
compile() {
  copy &&
    unproved &&
    bazel_ build --noshow_progress --ui_event_filters=-info //:trail_server &&
    install -D "$build/server/bazel-bin/trail_server" /cache/trail_server.new &&
    mv /cache/trail_server.new /cache/trail_server
}

packages() {
  if ! cmp -s package-lock.json node_modules/.installed; then
    npm ci --ignore-scripts --no-audit --no-fund
    cp package-lock.json node_modules/.installed
  fi
}

newest() {
  find "$repo/server/src" "$repo/server/BUILD.bazel" "$repo/server/MODULE.bazel" -type f -printf '%T@ %p\n' | sort | sha256sum
}

# What the server is built from: its source, and the tools in this image.
contents() {
  (cd "$repo/server" && find src BUILD.bazel MODULE.bazel -type f -exec sha256sum {} + | sort; sha256sum /work/tools.yml) | sha256sum
}

play() {
  packages
  npm run build
  node_modules/.bin/esbuild src/client/main.js --bundle --format=iife --outfile=public/game.js --watch=forever --log-level=warning &
  export RATTLE_ENV=local TRAIL_FAST=1 BIND_ADDRESS=0.0.0.0 PORT=8787 PUBLIC_DIR="$repo/public" DATA_DIR=/cache/data
  mkdir -p "$DATA_DIR"
  server=
  while :; do
    built=$(newest)
    sources=$(contents)
    if [ -z "$server" ] && [ -x /cache/trail_server ] && [ "$(cat /cache/sources 2>/dev/null)" = "$sources" ]; then
      echo "the server has not changed since the last build"
      ready=yes
    else
      echo "building the server"
      ready=
      if compile; then
        echo "$sources" >/cache/sources
        ready=yes
      fi
    fi
    if [ -n "$ready" ]; then
      [ -z "$server" ] || { kill "$server" 2>/dev/null || true; wait "$server" 2>/dev/null || true; }
      /cache/trail_server &
      server=$!
      echo "play at http://localhost:8787"
    else
      echo "the build failed; fix it and save to try again"
    fi
    while [ "$(newest)" = "$built" ]; do
      if [ -n "$server" ] && ! kill -0 "$server" 2>/dev/null; then
        echo "the server stopped; save a server file to start it again"
        server=
      fi
      sleep 2
    done
  done
}

# What CI checks, except the proofs and the game played against the API.
check() {
  packages
  TZ=UTC npm test
  copy
  unproved
  bazel_ test --noshow_progress --ui_event_filters=-info --test_output=errors //:trail_server_test //:trail_replay
  cd "$build/server"
  node tests/golden.mjs bazel-bin/trail_replay
  parts=
  for part in 0 1 2 3; do
    node tests/map.mjs bazel-bin/trail_replay "$part" 4 &
    parts="$parts $!"
  done
  for part in $parts; do wait "$part"; done
  echo "all checks passed"
}

case ${1:-play} in
  play) play ;;
  check) check ;;
  *) exec "$@" ;;
esac
