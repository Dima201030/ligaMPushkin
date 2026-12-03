#!/usr/bin/env bash
# Stage A leftover + Stage B gate: inspect host nginx OpenSSL linkage for hybrid PQC.
# Safe to run on Pi or via SSH. Does not change config.
#
# Usage:
#   bash deploy/check-nginx-pqc.sh
#   bash deploy/check-nginx-pqc.sh --remote dima@91.223.89.199
set -euo pipefail

REMOTE=""
if [[ "${1:-}" == "--remote" ]]; then
  REMOTE="${2:?usage: $0 --remote user@host}"
fi

run() {
  if [[ -n "$REMOTE" ]]; then
    ssh -o BatchMode=yes -o ConnectTimeout=10 "$REMOTE" "$@"
  else
    bash -lc "$*"
  fi
}

echo "== nginx -V (OpenSSL build linkage)"
NGINX_V="$(run 'nginx -V 2>&1' || true)"
if [[ -z "$NGINX_V" ]]; then
  echo "FAIL: nginx not available (or SSH failed)." >&2
  exit 2
fi
echo "$NGINX_V" | tr ' ' '\n' | grep -E 'nginx version|built with|openssl' || echo "$NGINX_V" | head -n 5

OPENSSL_LINE="$(echo "$NGINX_V" | grep -i 'built with OpenSSL' || true)"
echo
echo "Linkage: ${OPENSSL_LINE:-unknown}"

# Extract dotted version after "OpenSSL "
VER="$(echo "$OPENSSL_LINE" | sed -n 's/.*OpenSSL \([0-9][0-9.]*\).*/\1/p' | head -n1)"
if [[ -z "$VER" ]]; then
  echo "RESULT: UNKNOWN — parse OpenSSL version manually from nginx -V"
  exit 3
fi

major="${VER%%.*}"
rest="${VER#*.}"
minor="${rest%%.*}"
echo "Parsed OpenSSL: $VER (major=$major minor=$minor)"

if [[ "$major" -gt 3 ]] || { [[ "$major" -eq 3 ]] && [[ "$minor" -ge 5 ]]; }; then
  echo "RESULT: OK — OpenSSL ≥ 3.5; hybrid group X25519MLKEM768 is eligible"
  exit 0
fi

echo "RESULT: BLOCKED — OpenSSL < 3.5; package nginx cannot offer ML-KEM hybrid groups"
echo "Next: upgrade OS/nginx package with OpenSSL 3.5+, or document blocker (do not invent ML-DSA/JWT)."
exit 1
