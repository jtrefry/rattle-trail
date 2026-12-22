#!/bin/sh
# Copyright 2026 James Trefry
# SPDX-License-Identifier: MIT
#
# Save the trail's and the API's records under /var/backups/rattle, and keep
# two weeks of them. trail-backup.timer runs this every night on the server.
# Records are replaced whole, so a copy taken while playing is sound.
set -eu

umask 077
dir=/var/backups/rattle
mkdir -p "$dir"
file=$dir/records-$(date -u +%Y%m%dT%H%M%SZ).tar.gz
tar -czf "$file.part" -C /var/lib/private --exclude='*.part' --warning=no-file-changed \
  --ignore-failed-read rattle-trail rattle-trail-api
tar -tzf "$file.part" >/dev/null
mv "$file.part" "$file"
find "$dir" -name 'records-*.tar.gz' -mtime +14 -delete
echo "saved $file"
