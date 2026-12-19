#!/usr/bin/env bash
# Prepare otla.space (public) and admin.otla.space (cabinet) on the Pi.
# Does not create tournaments.otla.space.
# Enables pairly.space 410 and tournaments.pairly.space → otla.space only after
# the apex HTTPS vhost answers.
#
# Usage (on Pi as root, after DNS A records point here):
#   sudo bash deploy/configure-otla-space.sh
set -euo pipefail

PROJECT_DIR="${PROJECT_DIR:-/home/dima/mr-pushkin-league}"
EXPECTED_IP="${EXPECTED_IP:-91.223.89.199}"
NGINX_DIR="$PROJECT_DIR/deploy/nginx"

need_root() {
  if [[ "$(id -u)" -ne 0 ]]; then
    echo "Run as root (sudo)." >&2
    exit 1
  fi
}

resolve_a() {
  local host="$1"
  getent ahostsv4 "$host" 2>/dev/null | awk '{print $1; exit}'
}

require_a() {
  local host="$1"
  local ip
  ip="$(resolve_a "$host" || true)"
  if [[ "$ip" != "$EXPECTED_IP" ]]; then
    echo "DNS A for $host is missing or not $EXPECTED_IP (got '${ip:-none}')." >&2
    return 1
  fi
  echo "DNS A $host → $ip"
}

issue_cert() {
  local domain="$1"
  shift
  if [[ -f "/etc/letsencrypt/live/$domain/fullchain.pem" ]]; then
    echo "Certificate already exists for $domain"
    return 0
  fi
  certbot certonly --webroot -w /var/www/html --key-type rsa \
    --non-interactive --agree-tos --register-unsafely-without-email \
    -d "$domain" "$@"
}

need_root

echo "== DNS"
require_a otla.space
WWW_OK=0
ADMIN_OK=0
if require_a www.otla.space; then WWW_OK=1; else echo "www.otla.space A is still missing"; fi
if require_a admin.otla.space; then ADMIN_OK=1; else echo "admin.otla.space A is still missing"; fi

echo "== HTTP ACME vhosts"
install -m 644 "$NGINX_DIR/otla-space-http.conf" /etc/nginx/sites-available/otla-space
ln -sfn /etc/nginx/sites-available/otla-space /etc/nginx/sites-enabled/otla-space
if [[ "$ADMIN_OK" -eq 1 ]]; then
  install -m 644 "$NGINX_DIR/admin-otla-space-http.conf" /etc/nginx/sites-available/admin-otla-space
  ln -sfn /etc/nginx/sites-available/admin-otla-space /etc/nginx/sites-enabled/admin-otla-space
fi
nginx -t
systemctl reload nginx

echo "== Certificates"
if [[ "$WWW_OK" -eq 1 ]]; then
  issue_cert otla.space -d www.otla.space
else
  issue_cert otla.space
fi
if [[ "$ADMIN_OK" -eq 1 ]]; then
  issue_cert admin.otla.space
fi

if [[ ! -f /etc/letsencrypt/live/otla.space/fullchain.pem ]]; then
  echo "No otla.space certificate yet — left HTTP ACME only." >&2
  exit 2
fi

echo "== HTTPS vhosts"
install -m 644 "$NGINX_DIR/otla-space.conf.template" /etc/nginx/sites-available/otla-space
if [[ "$ADMIN_OK" -eq 1 && -f /etc/letsencrypt/live/admin.otla.space/fullchain.pem ]]; then
  install -m 644 "$NGINX_DIR/admin-otla-space.conf.template" /etc/nginx/sites-available/admin-otla-space
fi
nginx -t
systemctl reload nginx

echo "== Stop serving pairly.space"
install -m 644 "$NGINX_DIR/pairly-space-gone.conf" /etc/nginx/sites-available/pairly-space
nginx -t
systemctl reload nginx

if curl -fsS --max-time 15 https://otla.space/ >/dev/null; then
  echo "== Redirect tournaments.pairly.space → otla.space"
  install -m 644 "$NGINX_DIR/tournaments-pairly-space-redirect.conf" /etc/nginx/sites-available/tournaments-pairly-space
  nginx -t
  systemctl reload nginx
else
  echo "otla.space HTTPS is not answering yet — left tournaments.pairly.space serving the league site." >&2
  exit 3
fi

echo "Public site: https://otla.space/"
if [[ "$ADMIN_OK" -eq 1 ]]; then
  echo "Cabinet: https://admin.otla.space/"
else
  echo "Cabinet host waits on A admin.otla.space → $EXPECTED_IP"
fi
