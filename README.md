# Portfolio

Book working photographers in New York. Photographers post a portfolio and set a starting rate. Clients message them, get a custom quote, and pay in full to book. The photographer is paid the day after the shoot.

**Stack:** Next.js 16 (App Router, Cache Components) · TypeScript · Tailwind v4 · Supabase (Postgres, Auth, Storage, Realtime) · Stripe Connect · Resend · dnd-kit

## Run it locally

Needs Node 20+ and Docker.

```bash
npm install
npx supabase start          # local Postgres/Auth/Storage on ports 554xx (applies migration + seed)
cp .env.example .env.local  # then paste the publishable + secret keys that `supabase start` printed
npm run dev -- -p 3100
```

Open http://localhost:3100. Every seed account's password is `password123`:

| Account | Who |
|---|---|
| `alex@example.com` | Client (has an inquiry, a ready quote, and an upcoming booking) |
| `margaret@example.com` | Wedding/event photographer |
| `daniel@`, `ines@`, `harriet@`, `theo@`, `priya@`, `marcus@`, `nadia@example.com` | Other photographers |

Without Stripe keys, the payment page shows a **Simulate payment** button so you can try the whole flow. That button is disabled in production. Emails print to the server console until `RESEND_API_KEY` is set.

`npx supabase db reset` wipes the local database and re-seeds it.

## How it works

- **One login, two modes.** Everyone has a `profiles` row. Becoming a photographer adds a `photographer_profiles` row, and the profile menu switches between client and photographer view.
- **Threads are booking requests.** "Request a quote" opens a thread whose subject is the event type, date and location. Photographers reply with a quote at whatever price they choose. The client's **Book** button is inactive until a quote arrives, then turns black and leads to the payment page.
- **Payments.** Stripe Checkout charges the full quote to the platform account. All sales are final. A daily cron (`/api/cron/payouts`, set up in `vercel.json`) marks past shoots completed, which unlocks reviews, then transfers `amount − platform fee` to the photographer's Stripe Express account one day after the shoot. The fee is `PLATFORM_FEE_PERCENT`.
- **Security.** Row-level security limits what each user can read. Money and status changes (quotes, bookings, payouts) are written only by server code, after it checks permissions.
- **Calendars.** Clients can't request dates a photographer has blocked or already booked. Every booking has Google Calendar and `.ics` links, and each user gets a private subscribable feed (Google, Apple or Notion Calendar).

## Going live

1. **Supabase:** create a project, run `npx supabase link` then `npx supabase db push`. Sign-in is Google only. Create an OAuth client in Google Cloud (Web application) with `https://<project-ref>.supabase.co/auth/v1/callback` as the redirect URI, then enable Google under **Authentication → Sign In / Providers** with its client ID and secret. Under **URL Configuration**, set the Site URL to your domain and add `https://yourdomain/**` to the redirect URLs.
2. **Stripe:** enable Connect (Express) and set `STRIPE_SECRET_KEY`. Add a webhook to `https://yourdomain/api/stripe/webhook` for `checkout.session.completed`, `checkout.session.async_payment_succeeded` and `account.updated`, and set `STRIPE_WEBHOOK_SECRET`.
3. **Resend:** verify your sending domain and set `RESEND_API_KEY` and `EMAIL_FROM`. Set `CONTACT_EMAIL` to the inbox that should receive the contact form; until then the form reports an error rather than losing messages.
4. **Vercel:** import the repo, set every variable from `.env.example` (`NEXT_PUBLIC_SITE_URL` = your domain, plus a long random `CRON_SECRET`), and deploy. The cron in `vercel.json` runs daily.
