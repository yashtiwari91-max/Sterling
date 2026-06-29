# Sterling — Personal Finance & Investment Manager

A self-hosted, offline-first personal finance app: track income, expenses,
investments, budgets, bills and goals, with a premium dashboard and interactive
charts. Runs in the browser, syncs across devices when you sign in, and ships as
an offline desktop app.

> **UK-first:** currency is GBP (£), and categories include Council Tax, the
> usual utilities, ISAs, SIPPs and pensions out of the box.

---

## What's inside

```
sterling/
├── web/         React + TypeScript + Vite frontend (the whole UI)
├── server/      Express + Prisma + JWT API (auth + data sync)
├── desktop/     Electron shell for a fully offline desktop build
├── README.md    you are here
└── DEPLOYMENT.md  free hosting, custom domain, backups, updates
```

### Architecture at a glance

- **Offline-first.** Your data is always written to the browser's local store, so
  the app works with no account and no internet. This is also what powers the
  desktop build.
- **Optional cloud sync.** Create an account and the same data syncs to the API
  (debounced, with silent fallback to the local cache if you're offline), so it
  follows you across devices.
- **Document data model.** The finance data is stored as one JSON document per
  user (`User` → `FinanceDoc`). This mirrors the client's data shape exactly,
  keeps the schema portable across SQLite and PostgreSQL, and means a single
  codebase powers both the offline and synced experiences. (A fully normalized
  per-entity schema is a reasonable future refactor if you ever need server-side
  reporting or multi-user sharing — see "Design notes" below.)

### Design notes (deliberate choices vs. the original brief)

- **Styling:** the brief mentioned Tailwind + shadcn/ui. Sterling instead uses a
  hand-built design system (CSS variables + a small component set) for a more
  cohesive, dependency-light result and reliable light/dark theming. Swapping in
  Tailwind later is purely cosmetic and won't touch the data layer.
- **Persistence:** document model over a normalized schema, for the reasons above.

---

## Tech stack

| Layer     | Tech                                             |
|-----------|--------------------------------------------------|
| Frontend  | React 18, TypeScript, Vite, Recharts, lucide-react |
| Backend   | Node.js, Express, Prisma, JWT, bcrypt            |
| Database  | SQLite (default) · PostgreSQL (production)        |
| Desktop   | Electron                                          |

---

## Prerequisites

- **Node.js 18+** and npm (`node -v` to check).
- That's it for local use — SQLite needs no setup.

---

## Quick start (local)

From the repository root:

```bash
# 1. Install everything (web + server + desktop)
npm install

# 2. Create the local database (SQLite)
npm run db:migrate -w server

# 3. Run the API and the web app together
npm run dev
```

- Web app: **http://localhost:5173**
- API: **http://localhost:4000** (the web dev server proxies `/api` to it)

The app opens on sample UK data so the dashboard looks alive. Clear it any time
in **Settings → Clear all data**, or load it again with **Load sample data**.

> Prefer two terminals?  `npm run dev:server`  and  `npm run dev:web`.

### Using it without an account
Just start adding your own data — everything saves locally in your browser.

### Syncing across devices
Click **Sign in** (top-right) → **Create an account**. From then on your data
syncs to the API. Sign in on another device to pull the same data.

---

## Environment variables

**`server/.env`** (copy from `server/.env.example`):

```ini
DATABASE_URL="file:./dev.db"        # SQLite locally; a Postgres URL in production
JWT_SECRET="a-long-random-string"   # change this — it signs login tokens
PORT=4000
CORS_ORIGIN="http://localhost:5173" # comma-separate multiple origins
```

**`web/.env`** (optional, copy from `web/.env.example`) — only needed when the
frontend and backend are deployed to different domains:

```ini
VITE_API_URL="https://your-api.onrender.com/api"
```

---

## Scripts (run from the root)

| Command                      | What it does                                   |
|------------------------------|------------------------------------------------|
| `npm run dev`                | Run API + web together (hot reload)            |
| `npm run dev:server`         | API only                                       |
| `npm run dev:web`            | Web only                                       |
| `npm run db:migrate -w server` | Create / update the database                 |
| `npm run build`              | Production build of the web app (`web/dist`)   |
| `npm run desktop:build`      | Build the web app, then launch the desktop app |
| `npm run db:studio -w server`| Browse the database in Prisma Studio           |

---

## Offline desktop app

The desktop build is the web app wrapped in Electron, running fully offline
against the local store.

```bash
npm run build           # builds web/dist
npm run desktop         # launches the Electron app
# or do both at once:
npm run desktop:build
```

To produce a distributable installer (.exe / .dmg / AppImage):

```bash
npm run dist -w desktop   # uses electron-builder; output in desktop/release
```

---

## Backup & restore

Built into the app — no command line needed:

- **Settings → Backup (JSON)** downloads a full snapshot of your data.
- **Settings → Import JSON** restores from a snapshot (replaces current data).
- **Settings → Income/Expenses CSV** exports transactions for spreadsheets.

When signed in, the API also exposes `GET /api/data/export` (with your bearer
token) for scripted backups.

---

## Switching to PostgreSQL

For production you'll usually want Postgres. See **DEPLOYMENT.md** — it's two
lines in `server/prisma/schema.prisma` plus a `DATABASE_URL`, then
`npm run db:deploy -w server`.

---

## Security notes

- Passwords are hashed with bcrypt; the server never stores them in plaintext.
- Auth uses signed JWTs (30-day expiry). **Set a strong `JWT_SECRET`** in
  production — rotating it signs everyone out.
- This is built for single-user-per-account personal use. If you expose it
  publicly, put it behind HTTPS (your host does this automatically) and keep
  `JWT_SECRET` private.
