# Putting Sterling online

This is the simple path: your whole app runs as **one service on Render**, with a
**permanent free Neon database** holding your data. After this you'll have a web
link you can open on any device, log in, and check or update your finances.

Total cost: £0. No credit card. Three free accounts: GitHub, Neon, Render.

> **Why Neon and not Render's own database?** Render's free PostgreSQL is deleted
> after 30 days. Neon's free database is permanent, so your data stays safe.

---

## Step 1 — Put the code on GitHub

1. Make a free account at <https://github.com>.
2. Click **New** to create an empty repository (no README, no licence). Name it `sterling`.
3. In your terminal, inside the `sterling` folder:

```bash
git init
git add .
git commit -m "Sterling"
git branch -M main
git remote add origin https://github.com/YOUR_USERNAME/sterling.git
git push -u origin main
```

(If you don't have Git yet, install it from <https://git-scm.com> first, then reopen the terminal.)

---

## Step 2 — Create the free database on Neon

1. Go to <https://neon.com> and sign up (you can use your GitHub account).
2. Click **Create project**. Accept the defaults and pick the region closest to you.
3. When it's created, find the **connection string** (the **Postgres connection URL**
   starting with `postgresql://`). Copy it for the next step.

That's the whole database. It's free forever and needs no maintenance.

---

## Step 3 — Deploy on Render

1. Go to <https://render.com> and sign up with GitHub.
2. Click **New -> Blueprint**, then choose your `sterling` repository.
3. Render reads the included `render.yaml` and sets everything up automatically.
   It will ask you for one value:
   - **DATABASE_URL** -> paste the Neon connection string from Step 2.
   - (The login secret, `JWT_SECRET`, is generated for you - leave it alone.)
4. Click **Apply** / **Create**. Render installs, builds, and launches Sterling.
   The first build takes a few minutes - watch the logs until it says it's live.

You'll get a web address like `https://sterling.onrender.com`.

---

## Step 4 — Use it

1. Open your Render web address in any browser, on any device.
2. Click **Sign in -> Create an account** (top-right). Use any email and a password
   of 8+ characters.
3. Add your finances. Everything saves to your Neon database, so signing in from
   your phone, laptop, or work computer shows the same data.

That's the "proper deployed system" you wanted - bookmark the link.

---

## Good to know about the free tiers

- **First visit may be slow.** Render's free service sleeps after about 15 minutes
  with no use and takes ~30-60 seconds to wake on the next visit. After that it's
  fast. To remove the wait, Render's paid tier is about $7/month - optional.
- **Your data is safe.** It lives in Neon (permanent free), not in the sleeping
  service, so sleeping never affects your records.
- **Backups.** You can still use Settings -> Backup (JSON) in the app any time.

---

## Updating it later

Any time you change the code, just push again and Render rebuilds automatically:

```bash
git add .
git commit -m "what I changed"
git push
```

---

## Optional — a custom domain

In Render -> your service -> **Settings -> Custom Domains**, add a domain you own and
follow the DNS instructions. HTTPS is automatic.

---

## Troubleshooting

| Problem | Fix |
|--------|-----|
| Build fails mentioning the database | Re-check the `DATABASE_URL` in Render -> Environment matches the Neon string exactly. |
| "Session expired" right after logging in | Don't change `JWT_SECRET` between deploys; set it once and leave it. |
| First load is slow | Normal on the free tier - the service is waking up. |
| Page loads but login fails | Open Render -> Logs, find the error, and paste it to get help. |

---

## Note on local use

None of this changes how you run Sterling on your own PC. Locally it still uses the
simple built-in database (`npm run dev`, then `localhost:5173`). The online copy and
the local copy are independent - sign in on both to keep them in sync.
