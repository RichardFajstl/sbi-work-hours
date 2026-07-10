# SBI AG — Work Hours

Real, database-backed version of the app: login, employee time entry, admin
dashboard, ledger, and reporting. Data persists between sessions and is
shared between everyone who logs in — unlike the single-file prototype.

## Stack

- Next.js 14 (App Router)
- Prisma + PostgreSQL
- Custom cookie-based auth (bcrypt password hashing, HMAC-signed session cookie — no third-party auth library)

## 1. Get a free Postgres database (Supabase)

1. Go to https://supabase.com and create a free account and a new project.
2. Wait for the project to finish provisioning (~2 minutes).
3. Go to **Project settings → Database → Connection string**.
4. Copy the **URI** under "Connection pooling" (port `6543`) — this is your `DATABASE_URL`.
5. Copy the **URI** under "Direct connection" (port `5432`) — this is your `DIRECT_URL`.
6. Both contain `[YOUR-PASSWORD]` — replace it with the database password you set when creating the project.

## 2. Configure locally

```bash
cp .env.example .env
```

Fill in `DATABASE_URL`, `DIRECT_URL`, and generate a `SESSION_SECRET`:

```bash
openssl rand -base64 32
```

## 3. Install and set up the database

```bash
npm install
npx prisma migrate dev --name init
npm run seed
```

This creates the tables and seeds the 4 real users with their exact
categories and locations. Demo logins (change these passwords before
sharing the link with anyone):

- `admin@sbi-ag.ch` / `admin123`
- `antunes@sbi-ag.ch` / `pass123`
- `natascia@sbi-ag.ch` / `pass123`
- `tetiana@sbi-ag.ch` / `pass123`

## 4. Run it locally

```bash
npm run dev
```

Open http://localhost:3000

## 5. Deploy for free (Vercel)

1. Push this folder to a new GitHub repository.
2. Go to https://vercel.com, sign in with GitHub, and import the repository.
3. In the project's **Environment Variables** settings, add `DATABASE_URL`,
   `DIRECT_URL`, and `SESSION_SECRET` (same values as your local `.env`).
4. Deploy. Vercel gives you a URL like `https://your-app.vercel.app` that
   works for everyone, on any device, and data is now shared and permanent.

## What's not wired up yet

- **Email sending** (the "Send table to email" button on the Reports tab
  shows a confirmation but doesn't send a real email). To make it real:
  create an account at https://resend.com (free tier), add `RESEND_API_KEY`
  to your environment variables, and add an API route that calls their
  `emails.send()` with the report table as HTML.
- **Changing categories/locations** currently requires editing
  `prisma/seed.ts` and re-running `npm run seed`. If this needs to change
  often, an admin settings screen could manage it instead.
- **Password reset / account creation UI** — right now new users are only
  added via the seed script.
