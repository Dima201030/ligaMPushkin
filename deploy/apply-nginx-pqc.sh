#!/usr/bin/env bash
# Apply hybrid PQC TLS groups to Pairly nginx vhosts on the Pi.
# Does NOT renew or replace Let's Encrypt certificates.
#
# Usage (on Pi as root, after git pull of ligaMPushkin):
#   sudo bash deploy/apply-nginx-pqc.sh
#   sudo bash deploy/apply-nginx-pqc.sh --skip-smoke
set -euo pipefail

PROJECT_DIR="${PROJECT_DIR:-/home/dima/mr-pushkin-league}"
SNIPPET_SRC="$PROJECT_DIR/deploy/nginx/ssl-pqc-groups.conf"
SNIPPET_DST="/etc/nginx/snippets/pairly-ssl-pqc-groups.conf"
TOURNAMENTS_TMPL="$PROJECT_DIR/deploy/nginx/tournaments-pairly-space.conf.template"
PAIRLY_TMPL="$PROJECT_DIR/deploy/nginx/mrpushkin.conf.template"
TOURNAMENTS_DST="/etc/nginx/sites-available/tournaments-pairly-space"
PAIRLY_DST="/etc/nginx/sites-available/pairly"
BACKUP_DIR="/etc/nginx/pairly-pqc-backup-$(date +%Y%m%d-%H%M%S)"
BASE_PATH="${NEXT_BASE_PATH:-/mp-7f3a9c2e5b8d4106}"
SKIP_SMOKE=0
[[ "${1:-}" == "--skip-smoke" ]] && SKIP_SMOKE=1

if [[ "$(id -u)" -ne 0 ]]; then
  echo "Run as root (sudo)." >&2
  exit 1
fi

echo "== 0/5 check OpenSSL linkage"
bash "$PROJECT_DIR/deploy/check-nginx-pqc.sh"

for f in "$SNIPPET_SRC" "$TOURNAMENTS_TMPL" "$PAIRLY_TMPL"; do
  [[ -f "$f" ]] || { echo "Missing $f" >&2; exit 1; }
done

echo "== 1/5 backup live configs → $BACKUP_DIR"
install -d -m 755 "$BACKUP_DIR"
[[ -f "$TOURNAMENTS_DST" ]] && cp -a "$TOURNAMENTS_DST" "$BACKUP_DIR/"
[[ -f "$PAIRLY_DST" ]] && cp -a "$PAIRLY_DST" "$BACKUP_DIR/"
[[ -f "$SNIPPET_DST" ]] && cp -a "$SNIPPET_DST" "$BACKUP_DIR/"
echo "$BACKUP_DIR" > /etc/nginx/pairly-pqc-last-backup.path

echo "== 2/5 install PQC groups snippet"
install -d -m 755 /etc/nginx/snippets
install -m 644 "$SNIPPET_SRC" "$SNIPPET_DST"

echo "== 3/5 install HTTPS vhosts (LE cert paths unchanged)"
if [[ -f "$TOURNAMENTS_DST" ]] || [[ -L /etc/nginx/sites-enabled/tournaments-pairly-space ]]; then
  install -m 644 "$TOURNAMENTS_TMPL" "$TOURNAMENTS_DST"
  echo "Updated tournaments.pairly.space"
fi
if [[ -f "$PAIRLY_DST" ]] || [[ -L /etc/nginx/sites-enabled/pairly ]]; then
  sed "s#__BASE_PATH__#${BASE_PATH}#g" "$PAIRLY_TMPL" > "$PAIRLY_DST"
  chmod 644 "$PAIRLY_DST"
  echo "Updated pairly.space"
fi

echo "== 4/5 nginx -t && reload"
nginx -t
systemctl reload nginx

if [[ "$SKIP_SMOKE" -eq 0 ]]; then
  echo "== 5/5 smoke"
  bash "$PROJECT_DIR/deploy/smoke-tls-pqc.sh" tournaments.pairly.space || true
  bash "$PROJECT_DIR/deploy/smoke-tls-pqc.sh" pairly.space || true
else
  echo "== 5/5 smoke skipped"
fi

echo "Done. Rollback: sudo bash $PROJECT_DIR/deploy/rollback-nginx-pqc.sh"
echo "Backup: $BACKUP_DIR"
