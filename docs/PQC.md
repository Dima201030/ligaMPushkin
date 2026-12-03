# NIST PQC в Pairly

**Дата:** 2026-12-03  
**Решение:** D-023  
**Оценка:** Agent Store `docs/pqc-nist-migration-estimate.md` (MP-137)

---

## Цель

Защита публичного TLS от harvest-now-decrypt-later через **hybrid key exchange**
`X25519MLKEM768` (NIST FIPS 203 ML-KEM + классический X25519) на edge-nginx.

Сертификаты Let's Encrypt **остаются классическими** (RSA/ECDSA). PQ-аутентификация
сертификатов (MTC) — отдельно, когда LE и браузеры будут готовы; это не блокер для KEM.

---

## Что не трогаем (Stage A)

| Механизм | Почему оставляем |
|---|---|
| Argon2id (пароли) | KDF; NIST PQC сюда не мапится |
| AES-256-GCM (`APP_ENCRYPTION_KEY`) | Симметрика устойчива к Shor; AES-256 ок против Grover |
| Opaque session tokens + SHA-256 в БД | Нет JWT/RSA/ECDSA на уровне приложения |
| HMAC-SHA256 derive для uploads | То же |
| Certbot / LE lineage | Hybrid KEM не требует смены сертификата |
| Генерация сеток и прочие фичи | Вне scope PQC |

**Не внедряем «для галочки»:** ML-DSA в приложении, PQ JWT, WebCrypto в UI,
переписывание сессий, полную re-encrypt миграцию uploads без инцидента.

---

## Что меняем (Stage B)

Публичный TLS только на host nginx (`pairly.space`, `tournaments.pairly.space`).
Go API и Next.js слушают localhost без TLS.

Файлы:

| Файл | Назначение |
|---|---|
| `deploy/nginx/ssl-pqc-groups.conf` | `ssl_protocols` + `ssl_conf_command Groups X25519MLKEM768:X25519:secp256r1` |
| `deploy/nginx/*.conf.template` | `include` сниппета (LE пути без изменений) |
| `deploy/nginx/*.conf.classic.template` | Rollback без hybrid groups |
| `deploy/check-nginx-pqc.sh` | `nginx -V` → OpenSSL ≥ 3.5? |
| `deploy/apply-nginx-pqc.sh` | Backup → install snippet/vhosts → reload → smoke |
| `deploy/rollback-nginx-pqc.sh` | Classic templates или last backup |
| `deploy/smoke-tls-pqc.sh` | `openssl s_client -groups X25519MLKEM768` |

Требование: nginx **собран с OpenSSL ≥ 3.5**. Версия CLI `openssl` на хосте
недостаточна — смотреть `nginx -V 2>&1 | grep -i 'built with OpenSSL'`.

---

## Применение на Pi

```bash
# на Mac (self-hosted worker) или на Pi после git pull ligaMPushkin main
cd /home/dima/mr-pushkin-league   # PROJECT_DIR на Pi
git fetch origin main && git checkout main && git pull --ff-only origin main

sudo bash deploy/check-nginx-pqc.sh
# если RESULT: OK —
sudo bash deploy/apply-nginx-pqc.sh
# если RESULT: BLOCKED — не форсировать; апгрейд nginx/OpenSSL или оставить classic
```

Rollback:

```bash
sudo bash deploy/rollback-nginx-pqc.sh
# или из бэкапа apply:
sudo bash deploy/rollback-nginx-pqc.sh --from-backup
```

Smoke с любой машины с OpenSSL ≥ 3.5:

```bash
bash deploy/smoke-tls-pqc.sh tournaments.pairly.space
bash deploy/smoke-tls-pqc.sh pairly.space
```

---

## Чеклист (Stage E–F)

- [ ] `deploy/check-nginx-pqc.sh` → OK (OpenSSL ≥ 3.5 у nginx)
- [ ] `sudo nginx -t` после apply
- [ ] Smoke: hybrid group видна в `openssl s_client -groups X25519MLKEM768`
- [ ] Classic fallback: handshake без forced group всё ещё работает
- [ ] Логин / cookie `mpl_session` или `__Host-mpl_session` на tournaments
- [ ] HTTPS UI и `/api/health` отвечают
- [ ] Certbot renew не ломается (пути fullchain/privkey те же)
- [ ] Rollback-скрипт проверен хотя бы один раз на стенде/Pi
- [ ] Документы: этот файл, D-023, ARCHITECTURE, DEPLOY

---

## Ротация APP_ENCRYPTION_KEY (Stage C–D)

Не NIST PQC, но hygiene. Полная dual-key re-encrypt миграция uploads **не
реализована** в коде — при инциденте см. runbook в ligaBackend
`docs/KEY-ROTATION.md` (краткая процедура: новый ключ → downtime re-encrypt или
wipe encrypted uploads + invalidate sessions).

---

## Вне scope

- Enterprise HSM / mTLS mesh / multi-CA
- Ожидание LE Merkle Tree Certificates как gate для hybrid KEM
- PQ на SMTP-провайдере
- `age` PQ-бэкапы (когда появятся в compose — отдельная задача)
