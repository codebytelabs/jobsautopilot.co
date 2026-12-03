# PMO status

Updated: 2026-12-04 00:03. Nothing is running.

## Done (parent re-ran the gate)

12 tickets plus the Stripe checkout session path: JA-016, JA-020 through JA-030.
Inbound lookup is live when `INBOUND_WEBHOOK_DATABASE_URL` is set. Proof user `bffe7692-2c42-44fc-85ef-4a843afb4607` was resolved and then deleted.

## In progress

None.

## Stopped

| Item | Why |
|---|---|
| promptfoo CLI | Not installed. The fabrication rate is from `verify_bullet` on 26 local rows. |
| Razorpay charge | Checkout for Razorpay still returns `live: false`. |
| R2 object delete | Purge deletes the Postgres user. It records the `users/{id}/` prefix and does not call object storage. |
| HTTP purge default | `/internal/privacy/purge/execute` stays off until `PURGE_EXECUTE=true` and `PURGE_DATABASE_URL` are set. |
