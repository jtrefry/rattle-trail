#!/bin/sh
# Copyright 2026 James Trefry
# SPDX-License-Identifier: MIT
#
# Install what CI installs, from CI's own list, so the two never differ:
#   setup.sh path/to/action.yml
set -eu

list=$1
work=/work
mkdir -p "$work"

# One line for each checkout: repository, commit, folder.
awk '$1 == "repository:" { repo = $2 } $1 == "ref:" { ref = $2 } $1 == "path:" && repo { print repo, ref, $2; repo = "" }' "$list" >/tmp/pins
[ "$(wc -l </tmp/pins)" -ge 9 ] || { echo "could not read the commits in $list" >&2; exit 1; }
while read -r repo ref folder; do
  [ "$folder" = rattle-src ] && folder=rattle
  echo "$repo $ref"
  git init -q "$work/$folder"
  git -C "$work/$folder" fetch -q --depth 1 "https://github.com/$repo" "$ref"
  git -C "$work/$folder" checkout -q FETCH_HEAD
  rm -rf "$work/$folder/.git"
done </tmp/pins

# Download a file named in the list, and check it against the list's hash.
fetch() {
  url=$(grep -oE "https://github.com/$1" "$list" | head -n 1)
  sum=$(awk -v name="$2:" '$1 == name { print $2 }' "$list")
  [ -n "$url" ] && [ -n "$sum" ] || { echo "no $2 in $list" >&2; exit 1; }
  curl -fsSL -o "$3" "$url"
  echo "$sum  $3" | sha256sum -c
  chmod 755 "$3"
}
fetch 'bazelbuild/bazelisk/releases/[^ ]+' BAZELISK_SHA256 /usr/local/bin/bazel
mkdir -p "$work/rattle/rattle/build"
fetch 'jtrefry/rattle-tiny-api/releases/[^ ]+/rattle' COMPILER_SHA256 "$work/rattle/rattle/build/rattle"
rm /tmp/pins
# dev/run.sh builds again when these change.
cp "$list" "$work/tools.yml"
