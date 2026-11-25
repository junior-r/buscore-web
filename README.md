# buscore-web

Next.js 16 App Router + Feature-Sliced Design + TanStack Query. Rules: `CLAUDE.md`.

```
app/          Next.js routes only (thin re-exports from src/pages)
pages/        intentionally empty (keeps Next.js away from src/pages)
src/app       FSD app layer: providers (query/), global styles
src/pages     FSD pages            src/widgets   FSD widgets
src/entities  FSD entities         src/shared    api (generated client), config
contracts/    pinned copy of the backend OpenAPI (contracts.lock has tag + sha256)
```

```bash
pnpm install
pnpm dev                 # http://localhost:3001, proxies /api to BACKEND_INTERNAL_URL (default :3010)
pnpm check               # typecheck + eslint + steiger (FSD) + vitest
CONTRACTS_TAG=v0.1.0 pnpm contracts:pull && pnpm contracts:generate
docker build -t buscore-web:local .   # image used by the backend compose stack
```
