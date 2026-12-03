#!/usr/bin/env bash
# Smoke hybrid TLS: ask for X25519MLKEM768 and print negotiated group.
# Client openssl must be ≥ 3.5. Server must advertise the group.
#
# Usage:
#   bash deploy/smoke-tls-pqc.sh
#   bash deploy/smoke-tls-pqc.sh tournaments.pairly.space
#   bash deploy/smoke-tls-pqc.sh pairly.space 443
set -euo pipefail

HOST="${1:-tournaments.pairly.space}"
PORT="${2:-443}"

echo "== client openssl"
openssl version || true
echo

echo "== hybrid probe (-groups X25519MLKEM768) → $HOST:$PORT"
HYBRID_OUT="$(
  echo | openssl s_client -connect "${HOST}:${PORT}" -servername "$HOST" \
    -tls1_3 -groups X25519MLKEM768 2>&1 || true
)"
echo "$HYBRID_OUT" | grep -Ei 'Protocol|Cipher|Negotiated|Group|Server Temp|VERIFY|error|unable|SSL_CONF' || true

# Success: handshake completed AND group name appears outside an SSL_CONF / "cannot be set" error.
if echo "$HYBRID_OUT" | grep -qiE 'SSL_CONF_cmd|cannot be set|unknown group|invalid argument'; then
  echo "HYBRID: client or server lacks X25519MLKEM768 (need OpenSSL ≥3.5 on both sides)"
elif echo "$HYBRID_OUT" | grep -qiE 'Server Temp Key:.*MLKEM|Negotiated .*X25519MLKEM768|Group +: *X25519MLKEM768'; then
  echo "HYBRID: negotiated ML-KEM hybrid group"
elif echo "$HYBRID_OUT" | grep -qi 'Verify return code: 0' && \
     echo "$HYBRID_OUT" | grep -qiE 'X25519MLKEM768'; then
  echo "HYBRID: handshake ok with X25519MLKEM768 present in output — confirm Server Temp Key manually"
else
  echo "HYBRID: NOT confirmed — check nginx OpenSSL ≥3.5 and ssl_conf_command Groups"
fi

echo
echo "== classic fallback probe (no forced group)"
CLASSIC_OUT="$(
  echo | openssl s_client -connect "${HOST}:${PORT}" -servername "$HOST" \
    -tls1_3 2>&1 || true
)"
echo "$CLASSIC_OUT" | grep -Ei 'Protocol|Cipher|Negotiated|Group|Server Temp|VERIFY' || true

echo
echo "Cert subject (classical LE is expected):"
echo "$CLASSIC_OUT" | openssl x509 -noout -subject -issuer 2>/dev/null || \
  echo "$CLASSIC_OUT" | grep -E 'subject=|issuer=' || true
