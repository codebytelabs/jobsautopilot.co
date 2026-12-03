# Gates: product ready on this machine

Scope: live Postgres 16, object storage, offline PDF, mail catcher, and the tested product loop. Vendor accounts that do not exist here are abandoned, not skipped in silence.

- [x] G1: Live PG16 RLS and export-guard tests pass
  CHECK: LIVE_PG16_URL='postgresql://postgres:postgres_dev_only@127.0.0.1:5433/jobsautopilot' pnpm --filter @ja/db test
  EXPECT: 16 passed
  EVIDENCE: Start at  23:32:26 | Duration  686ms (transform 130ms, setup 0ms, collect 1.06s, tests 194ms, environment 0ms, prepare 210ms)

- [x] G2: Engine unit suite passes
  CHECK: uv run pytest services/engine/tests -q
  EXPECT: passed
  EVIDENCE: -- Docs: https://docs.pytest.org/en/stable/how-to/capture-warnings.html | 116 passed, 1 warning in 1.90s

- [x] G3: Offline sandbox still rejects Typst injection and has no DNS
  CHECK: sh infra/scripts/check-sandbox-offline.sh
  EXPECT: NET_CLOSED
  EVIDENCE: INJECT 400 typst_injection | NET_CLOSED

- [x] G4: MinIO accepts a resume upload and a signed download
  CHECK: LIVE_MINIO_URL=http://127.0.0.1:9000 R2_ACCESS_KEY_ID=ja_minio_dev R2_SECRET_ACCESS_KEY=ja_minio_dev_secret_123 pnpm --filter @ja/core test -- __tests__/r2.test.ts
  EXPECT: passed
  EVIDENCE: Start at  23:32:31 | Duration  389ms (transform 76ms, setup 0ms, collect 137ms, tests 70ms, environment 0ms, prepare 32ms)

- [x] G5: Mailpit accepts one SMTP message
  CHECK: python3 -c 'import smtplib; s=smtplib.SMTP("127.0.0.1",1025,timeout=5); s.sendmail("ledger@jobsautopilot.co",["ada@example.com"],"Subject: JA ready\n\nverified\n"); s.quit(); print("MAILPIT_OK")'
  EXPECT: MAILPIT_OK
  EVIDENCE: MAILPIT_OK

- [x] G6: Invariants and banned-deps stay clean
  CHECK: node infra/scripts/check-invariants.mjs && node infra/scripts/check-banned-deps.mjs
  EXPECT: INVARIANTS: PASS
  EVIDENCE: INVARIANTS: PASS | BANNED_DEPS: 0 (scanned 16 dependency/container manifests)
