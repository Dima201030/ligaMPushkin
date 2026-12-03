#!/usr/bin/env bash
# Rollback hybrid PQC TLS groups to classic nginx templates (or last backup).
# LE certificates are not touched.
#
# Usage (on Pi as root):
#   sudo bash deploy/rollback-nginx-pqc.sh
#   sudo bash deploy/rollback-nginx-pqc.sh --from-backup
set -euo pipefail

PROJECT_DIR="${PROJECT_DIR:-/home/dima/mr-pushkin-league}"
TOURNAMENTS_CLASSIC="$PROJECT_DIR/deploy/nginx/tournaments-pairly-space.conf.classic.template"
PAIRLY_CLASSIC="$PROJECT_DIR/deploy/nginx/mrpushkin.conf.classic.template"
TOURNAMENTS_DST="/etc/nginx/sites-available/tournaments-pairly-space"
PAIRLY_DST="/etc/nginx/sites-available/pairly"
SNIPPET_DST="/etc/nginx/snippets/pairly-ssl-pqc-groups.conf"
BASE_PATH="${NEXT_BASE_PATH:-/mp-7f3a9c2e5b8d4106}"
FROM_BACKUP=0
[[ "${1:-}" == "--from-backup" ]] && FROM_BACKUP=1

if [[ "$(id -u)" -ne 0 ]]; then
  echo "Run as root (sudo)." >&2
  exit 1
fi

if [[ "$FROM_BACKUP" -eq 1 ]]; then
  BACKUP_DIR="$(cat /etc/nginx/pairly-pqc-last-backup.path 2>/dev/null || true)"
  if [[ -z "$BACKUP_DIR" || ! -d "$BACKUP_DIR" ]]; then
    echo "No backup path in /etc/nginx/pairly-pqc-last-backup.path" >&2
    exit 1
  fi
  echo "== restore from $BACKUP_DIR"
  [[ -f "$BACKUP_DIR/tournaments-pairly-space" ]] && cp -a "$BACKUP_DIR/tournaments-pairly-space" "$TOURNAMENTS_DST"
  [[ -f "$BACKUP_DIR/pairly" ]] && cp -a "$BACKUP_DIR/pairly" "$PAIRLY_DST"
  if [[ -f "$BACKUP_DIR/pairly-ssl-pqc-groups.conf" ]]; then
    install -m 644 "$BACKUP_DIR/pairly-ssl-pqc-groups.conf" "$SNIPPET_DST"
  else
    rm -f "$SNIPPET_DST"
  fi
else
  echo "== install classic templates from repo"
  [[ -f "$TOURNAMENTS_CLASSIC" ]] || { echo "Missing $TOURNAMENTS_CLASSIC" >&2; exit 1; }
  [[ -f "$PAIRLY_CLASSIC" ]] || { echo "Missing $PAIRLY_CLASSIC" >&2; exit 1; }
  if [[ -f "$TOURNAMENTS_DST" ]] || [[ -L /etc/nginx/sites-enabled/tournaments-pairly-space ]]; then
    install -m 644 "$TOURNAMENTS_CLASSIC" "$TOURNAMENTS_DST"
  fi
  if [[ -f "$PAIRLY_DST" ]] || [[ -L /etc/nginx/sites-enabled/pairly ]]; then
    sed "s#__BASE_PATH__#${BASE_PATH}#g" "$PAIRLY_CLASSIC" > "$PAIRLY_DST"
    chmod 644 "$PAIRLY_DST"
  fi
  rm -f "$SNIPPET_DST"
fi

nginx -t
systemctl reload nginx
echo "Rolled back to classic TLS groups. Certs unchanged."
