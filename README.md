# Strawhats Cyber Security — Client & Admin Portal

Web app for **Strawhats Cyber Security**, helping small businesses in India test their websites, checkouts, booking forms, and online tools (strictly with owner permission) and fix what breaks.

Built with **Next.js (App Router, TypeScript, Tailwind CSS)** and **Supabase (Auth, Postgres, Realtime, Storage, Edge Functions)**, ready to deploy to **Vercel**.

---

## Features

- **Public marketing pages** (`/`, `/how-it-works`, `/about`, `/services`, `/privacy`, `/terms`) matching `strawhats-cyber-security.html` (light + dark theme with manual toggle).
- **OAuth-only login** (`/login`) with Google, GitHub, and Facebook via Supabase Auth. Auto-creates `profiles` on first login and promotes `ADMIN_EMAIL` via `admins`.
- **Route protection** (`src/proxy.ts` — Next.js 16 middleware) protecting `/dashboard`, `/requests/*`, `/chat`, and `/admin/*`.
- **Client portal**:
  - `/dashboard`: list of requests with live status badges (`New`, `In review`, `Testing`, `Report ready`, `Fixing`, `Done`) and unread reply badges.
  - `/requests/new`: validated request form with required owner-permission checkbox. Never scans or visits any submitted URL.
  - `/requests/[id]`: live status timeline, real-time chat, and private screenshot/report uploads & signed downloads (PDF/PNG/JPG/WEBP up to 10 MB).
  - `/chat`: general **"Talk to us"** pre-request real-time chat.
- **Admin panel (`/admin`)**:
  - Real-time toast notifications, unread badges, and new requests prepended to the top of the table automatically.
  - Search, status/test-type filters, status updates, and admin-only **internal notes** (never readable by clients).
  - Per-request chat, general `"Talk to us"` inbox with unread counts, and official report PDF attachments.
  - Optional email alerts to `ADMIN_EMAIL` via Supabase Edge Function (`notify-admin`) + Resend.

---

## 1. Create the Supabase Project

1. Go to [https://supabase.com/dashboard](https://supabase.com/dashboard) and click **New project**.
2. Choose an organization, name your project (e.g. `strawhats-cyber-security`), select a region (e.g. **Mumbai `ap-south-1`**), and set a strong database password.
3. Once provisioned, open **Project Settings -> API** and note:
   - **Project URL** (`NEXT_PUBLIC_SUPABASE_URL`)
   - **anon public** key (`NEXT_PUBLIC_SUPABASE_ANON_KEY`)
   - **service_role** key (`SUPABASE_SERVICE_ROLE_KEY` — keep strictly server-side!)

---

## 2. Run the SQL Migration & Optional Demo Seed

1. Open **SQL Editor** in your Supabase Dashboard.
2. Copy the entire contents of [`supabase/migrations/001_initial_schema.sql`](./supabase/migrations/001_initial_schema.sql) and run it.
   - This creates `profiles`, `admins`, `requests`, `messages`, `attachments`, column-level & RLS policies, DB-level rate-limit triggers, the private `request-files` storage bucket, storage policies, and Realtime publications.
3. *(Optional)* To load realistic Indian small-business demo requests and chats for inspecting `/admin`, copy and run [`supabase/seed.sql`](./supabase/seed.sql) in the SQL Editor.

---

## 3. Enable Google, GitHub, and Facebook OAuth

First, in Supabase Dashboard go to **Authentication -> URL Configuration**:
- **Site URL**: `http://localhost:3000` (update to your Vercel production URL after deploying, e.g. `https://strawhats.vercel.app`)
- **Redirect URLs**: add BOTH:
  - `http://localhost:3000/auth/callback`
  - `https://your-vercel-domain.vercel.app/auth/callback` (add your real Vercel URL once created)

Your Supabase OAuth callback URL (used in Google, GitHub, and Facebook developer consoles) is:
`https://<YOUR_PROJECT_REF>.supabase.co/auth/v1/callback`

### Google
1. Open [Google Cloud Console -> APIs & Services -> Credentials](https://console.cloud.google.com/apis/credentials).
2. Configure the OAuth consent screen, then create an **OAuth client ID** (**Web application**).
3. Under **Authorized redirect URIs**, add:
   `https://<YOUR_PROJECT_REF>.supabase.co/auth/v1/callback`
4. Copy the **Client ID** and **Client Secret** into **Supabase -> Authentication -> Providers -> Google** and enable it.

### GitHub
1. Open [GitHub -> Settings -> Developer settings -> OAuth Apps -> New OAuth App](https://github.com/settings/developers).
2. Set **Homepage URL** to `http://localhost:3000` (or your production URL).
3. Set **Authorization callback URL** to:
   `https://<YOUR_PROJECT_REF>.supabase.co/auth/v1/callback`
4. Copy the **Client ID** and generate a **Client Secret**, then paste both into **Supabase -> Authentication -> Providers -> GitHub** and enable it.

### Facebook
1. Open [Meta for Developers -> My Apps -> Create App](https://developers.facebook.com/apps/) (Consumer / Authenticate and request data from users).
2. Add **Facebook Login**, open **Facebook Login -> Settings**, and add to **Valid OAuth Redirect URIs**:
   `https://<YOUR_PROJECT_REF>.supabase.co/auth/v1/callback`
3. Copy **App ID** and **App Secret** (from **App Settings -> Basic**) into **Supabase -> Authentication -> Providers -> Facebook** and enable it.

---

## 4. Deploy the Edge Function (`notify-admin`) & Optional Resend Email

Email notifications are completely optional: if `RESEND_API_KEY` is not set, the Edge Function safely skips sending without errors.

1. Install the [Supabase CLI](https://supabase.com/docs/guides/cli) and log in:
   ```bash
   supabase login
   supabase link --project-ref <YOUR_PROJECT_REF>
   ```
2. Deploy the `notify-admin` function:
   ```bash
   supabase functions deploy notify-admin
   ```
3. *(Optional, for email alerts)* Create an API key at [Resend](https://resend.com) and set the Edge Function secrets:
   ```bash
   supabase secrets set RESEND_API_KEY=re_xxxxxxxxxxxxx ADMIN_EMAIL=your-admin@example.com
   # Optional custom sender after verifying your domain in Resend:
   supabase secrets set RESEND_FROM_EMAIL="Strawhats Cyber Security <notifications@yourdomain.in>"
   ```

---

## 5. Run Locally

1. Copy `.env.example` to `.env.local`:
   ```bash
   cp .env.example .env.local
   ```
2. Fill in `.env.local`:
   - `NEXT_PUBLIC_SUPABASE_URL`
   - `NEXT_PUBLIC_SUPABASE_ANON_KEY`
   - `SUPABASE_SERVICE_ROLE_KEY`
   - `ADMIN_EMAIL` (sign in with this exact email via Google/GitHub/Facebook to become admin)
   - `NEXT_PUBLIC_SITE_URL=http://localhost:3000`
   - `NEXT_PUBLIC_CONTACT_EMAIL=hello@strawhatscyber.in`
3. Install dependencies and start the dev server:
   ```bash
   npm install
   npm run dev
   ```
4. Open [http://localhost:3000](http://localhost:3000).

---

## 6. Deploy to Vercel

1. Push this repository to GitHub/GitLab/Bitbucket.
2. Import the project in [Vercel](https://vercel.com/new).
3. Add all environment variables from `.env.local` in **Vercel -> Project Settings -> Environment Variables** (updating `NEXT_PUBLIC_SITE_URL` to your `https://...vercel.app` URL).
4. Deploy!
5. Copy your live Vercel URL (`https://your-app.vercel.app`), update **Site URL** and add `https://your-app.vercel.app/auth/callback` in **Supabase -> Authentication -> URL Configuration**.

---

## Scripts

- `npm run dev` — Start local development server
- `npm run build` — Production build
- `npm run lint` — ESLint check
- `npm test` — Run unit tests (`vitest`)
