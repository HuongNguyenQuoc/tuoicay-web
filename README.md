# tuoicay-web

Web app for "Trạm Vườn" (phase C): React 19 + Vite + TypeScript.
It talks to `tuoicay-api` (port 8080). The design comes from `prototype/` (same CSS class names).

## Run (dev)

Start the API first (it needs the database, and `AI_MODE=http` for real AI results):

```bash
# terminal 1: AI      → cd ../tuoicay-ai && .venv/bin/uvicorn app.main:app --port 8000
# terminal 2: API     → cd ../tuoicay-api && AI_MODE=http ./mvnw spring-boot:run
# terminal 3: web
npm install      # first time only
npm run dev      # http://localhost:5173
```

In dev, Vite forwards every `/api/...` request to `http://localhost:8080` (see `vite.config.ts`),
so the API needs no CORS.

## Check

```bash
npm run build    # type-check + production build into dist/
npm run lint
```

## Structure

| Path | What |
| --- | --- |
| `src/api/` | `client.ts` (fetch + Bearer token + error messages), `types.ts` (API JSON shapes) |
| `src/auth/` | login session (localStorage / sessionStorage), `AuthProvider`, `useAuth()` |
| `src/pages/` | one file per screen |
| `src/styles/prototype.css` | copy of `prototype/styles.css` |
| `prototype/` | the original HTML prototype (6 screens), not used by the app |
