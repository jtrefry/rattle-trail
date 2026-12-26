#!/bin/sh
# Copyright 2026 James Trefry
# SPDX-License-Identifier: MIT
#
# Put Rattle, its compiler, the libraries, and Bazel where the builds look for
# them: beside this repo. Everything comes from CI's own list, so the two never
# differ. Run it again after the list changes.
#
#   sh dev/setup.sh
#
# The development container names its own places:
#   setup.sh path/to/action.yml folder-for-libraries folder-for-bazel
set -eu

fail() {
  echo "$*" >&2
  exit 1
}

if [ $# -eq 0 ]; then
  repo=$(cd "$(dirname "$0")/.." && pwd -P)
  set -- "$repo/.github/actions/rattle/action.yml" "$(dirname "$repo")" "$HOME/.local/bin"
fi
[ $# -eq 3 ] || fail "usage: setup.sh [list libraries-folder bazel-folder]"
list=$1
work=$2
bin=$3

[ "$(uname -s) $(uname -m)" = "Linux x86_64" ] ||
  fail "Rattle needs x86-64 Linux. On any other computer, use Docker: docker compose up"
for tool in git curl g++ python3; do
  command -v "$tool" >/dev/null || fail "install $tool first"
done

mkdir -p "$work" "$bin"
temp=$(mktemp -d "$work/.rattle-setup.XXXXXX")
trap 'rm -rf "$temp"' EXIT
trap 'exit 1' HUP INT TERM

# One line for each checkout: repository, commit, folder.
awk '$1 == "repository:" { repo = $2 } $1 == "ref:" { ref = $2 } $1 == "path:" && repo { sub(/^rattle-src$/, "rattle", $2); print repo, ref, $2; repo = "" }' "$list" >"$temp/pins"
[ "$(wc -l <"$temp/pins")" -ge 9 ] || fail "could not read the commits in $list"

head_of() { git -C "$1" rev-parse --verify -q HEAD 2>/dev/null || true; }

# This script made the checkout, and nobody has changed or moved it since.
ours() {
  [ -e "$1/.git" ] &&
    [ "$(git -C "$1" config --local --get rattle.setup || true)" = "$(head_of "$1")" ] &&
    [ -z "$(git -C "$1" status --porcelain --untracked-files=no)" ]
}

# Look at every folder before changing any. Someone's own work is never touched.
blocked=
while read -r name ref folder; do
  at=$work/$folder
  [ -e "$at" ] || continue
  if [ -e "$at/.git" ] && [ "$(head_of "$at")" = "$ref" ]; then continue; fi
  if ours "$at"; then continue; fi
  echo "$at is not at the commit this game needs: $ref" >&2
  blocked=yes
done <"$temp/pins"
[ -z "$blocked" ] || fail "Nothing was changed. Check out those commits, or clone this repo into an empty folder and run this again."

while read -r name ref folder; do
  at=$work/$folder
  [ "$(head_of "$at")" != "$ref" ] || [ ! -e "$at/.git" ] || continue
  echo "$name $ref"
  if [ -e "$at" ]; then
    git -C "$at" fetch -q --depth 1 "https://github.com/$name" "$ref"
    git -C "$at" checkout -q --detach FETCH_HEAD
    git -C "$at" config rattle.setup "$ref"
  else
    git init -q "$temp/$folder"
    git -C "$temp/$folder" fetch -q --depth 1 "https://github.com/$name" "$ref"
    git -C "$temp/$folder" checkout -q --detach FETCH_HEAD
    git -C "$temp/$folder" config rattle.setup "$ref"
    mv "$temp/$folder" "$at"
  fi
done <"$temp/pins"

# Download a file named in the list, and check it against the list's hash.
fetch() {
  url=$(grep -oE "https://github.com/$1" "$list" | head -n 1)
  sum=$(awk -v name="$2:" '$1 == name { print $2 }' "$list")
  [ -n "$url" ] && [ -n "$sum" ] || fail "no $2 in $list"
  if [ -f "$3" ] && echo "$sum  $3" | sha256sum -c --status; then return; fi
  curl -fsSL -o "$temp/download" "$url"
  echo "$sum  $temp/download" | sha256sum -c --status || fail "$url does not match its hash in $list"
  chmod 755 "$temp/download"
  mv "$temp/download" "$3"
  echo "$3"
}

compiler=$work/rattle/rattle/build/rattle
if [ -e "$compiler" ] && ! ours "$work/rattle"; then
  echo "keeping your own compiler: $compiler"
else
  mkdir -p "$work/rattle/rattle/build"
  fetch 'jtrefry/rattle-framework-api/releases/[^ ]+/rattle' COMPILER_SHA256 "$compiler"
fi

if ! command -v bazel >/dev/null; then
  fetch 'bazelbuild/bazelisk/releases/[^ ]+' BAZELISK_SHA256 "$bin/bazel"
  command -v bazel >/dev/null || echo "Now add Bazel to your PATH: export PATH=\"$bin:\$PATH\""
fi
echo "Rattle is ready in $work"
