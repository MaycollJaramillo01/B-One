#!/bin/sh
set -eu
umask 077
while true
do
  target="/backups/bone-$(date -u +%Y%m%d-%H%M%S).dump"
  pg_dump -h db -U bone -d bone -Fc -f "$target.tmp"
  pg_restore --list "$target.tmp" >/dev/null
  mv "$target.tmp" "$target"
  echo "Respaldo $target"
  find /backups -type f -name 'bone-*.dump' -mtime +13 -delete
  sleep 86400
done
