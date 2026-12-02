# Live verification record

## 2026-10-08 — gateway deployment

The gateway was deployed to the existing Netcup production stack after a
read-only inspection found that the VPS was still running the pre-gateway
compose layout. During deployment, two runtime issues were found and fixed:

1. The remote compose root expected runtime contexts at `/opt/legafetch/gateway`
   and `/opt/legafetch/web`, while the first sync only populated the API
   context.
2. The gateway image entrypoint was pointing at `dist/server.js`; the strict
   TypeScript build emits `dist/src/server.js`.

The gateway was then rebuilt and started without publishing host port 3001,
because that port is already used by another service on the VPS. Caddy reaches
the gateway over the Docker network at `gateway:3001`.

### Verified commands and results

- `docker compose ps`: API, Qdrant, gateway and web healthy/running.
- Gateway readiness: `{"status":"ready","dependency":"legafetch-api"}`.
- `./scripts/smoke-production.sh https://api.legafetch.com`: passed.
- Unauthenticated public `/api/chat`: `401`.
- `node scripts/latency-smoke.mjs https://api.legafetch.com 20 5`:
  - requests: 20
  - concurrency: 5
  - failures: 0
  - p50 readiness: 8.27s
  - p95 readiness: 10.37s
  - max readiness: 10.44s

The latency measurement covers the readiness dependency chain, not a full
authenticated AI query. No Qdrant data or snapshots were modified during this
verification.
