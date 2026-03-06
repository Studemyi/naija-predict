# Deploy Naija Predict to Vercel (Free Tier)

Follow these steps to get the app live on Vercel at no cost.

---

## 1. Prerequisites

- **Git**: Your code in a Git repo (GitHub, GitLab, or Bitbucket). Vercel deploys from Git.
- **Supabase**: A Supabase project with the schema applied (`supabase-schema.sql`).
- **Node 20+**: Only needed locally to verify build; Vercel uses its own runtime.

---

## 2. Push Your Code to GitHub (if not already)

```bash
# If you haven't created a repo yet:
git remote add origin https://github.com/YOUR_USERNAME/naija-predict.git
git add .
git commit -m "Initial commit - Naija Predict MVP"
git branch -M main
git push -u origin main
```

---

## 3. Create a Vercel Account and Import Project

1. Go to **[vercel.com](https://vercel.com)** and sign up (or log in) with your **GitHub** (or GitLab/Bitbucket) account.
2. Click **"Add New…"** → **"Project"**.
3. **Import** your `naija-predict` repository (or the repo where this code lives).
4. Vercel will detect **Next.js** automatically. Leave:
   - **Framework Preset**: Next.js  
   - **Build Command**: `next build` (default)  
   - **Output Directory**: (default)  
   - **Install Command**: `npm install` (default)

Do **not** click Deploy yet—set environment variables first.

---

## 4. Set Environment Variables in Vercel

In the project import screen, open **"Environment Variables"** and add these. Use the same values you have in `.env.local` locally.

### Required (app won’t work without these)

| Name | Value | Notes |
|------|--------|--------|
| `NEXT_PUBLIC_SUPABASE_URL` | Your Supabase project URL | From Supabase → Settings → API |
| `NEXT_PUBLIC_SUPABASE_ANON_KEY` | Your Supabase anon/public key | From Supabase → Settings → API |
| `SUPABASE_SERVICE_ROLE_KEY` | Your Supabase service role key | From Supabase → Settings → API (keep secret) |

### Required for production URL

| Name | Value |
|------|--------|
| `NEXT_PUBLIC_SITE_URL` | Your Vercel URL, e.g. `https://your-app.vercel.app` (you can change this after first deploy) |
| `NEXT_PUBLIC_APP_ENV` | `production` |

### Optional but recommended

| Name | Value |
|------|--------|
| `CRON_SECRET` | A long random string (e.g. from `openssl rand -hex 32`) so only Vercel Cron can call your cron routes |

### Optional (payments, news, etc.)

- `PAYSTACK_PUBLIC_KEY`, `PAYSTACK_SECRET_KEY`, `PAYSTACK_WEBHOOK_SECRET` – for Paystack.
- `OPENAI_API_KEY` or `ANTHROPIC_API_KEY` – for news summarization.
- `SPORTS_API_KEY`, `FINANCE_API_KEY` – for external data.

Add each for **Production** (and optionally Preview if you want). Then click **Deploy**.

---

## 5. Deploy

1. Click **Deploy**.
2. Wait for the build to finish (usually 1–2 minutes).
3. When it’s done, Vercel shows a **Visit** link, e.g. `https://naija-predict-xxx.vercel.app`.

---

## 6. Update `NEXT_PUBLIC_SITE_URL` (if needed)

If you didn’t set `NEXT_PUBLIC_SITE_URL` before the first deploy:

1. In Vercel dashboard: your project → **Settings** → **Environment Variables**.
2. Add or edit `NEXT_PUBLIC_SITE_URL` = `https://your-actual-domain.vercel.app`.
3. **Redeploy**: **Deployments** → ⋮ on latest → **Redeploy**.

---

## 7. Supabase: Allow your Vercel URL

1. In **Supabase** → **Authentication** → **URL Configuration**.
2. Add your Vercel URL to **Redirect URLs**, e.g.  
   `https://your-app.vercel.app/**`  
   and  
   `https://your-app.vercel.app/auth/callback`
3. Set **Site URL** to your Vercel URL if you want auth redirects to go there.

---

## 8. Verify It Works

1. Open your Vercel URL in a browser—you should see the Naija Predict home page.
2. Try **Sign up** / **Login** (Supabase Auth).
3. Check **Markets** and **Dashboard** to confirm data loads from Supabase.

---

## 9. Cron Jobs (scheduled tasks)

Your `vercel.json` defines two crons:

- `/api/cron/refresh-news` – runs daily at 06:00 UTC to refresh market news.
- `/api/cron/update-likelihood` – runs daily at 07:00 UTC to update likelihoods.

**Hobby (free) limit:** Vercel only allows **one run per cron per day** on the free plan. The schedules are set to once daily; more frequent runs require the Pro plan. Ensure `CRON_SECRET` is set in Vercel so these routes accept Vercel’s cron requests; otherwise they may return 401.

---

## 10. Custom Domain (optional)

1. In Vercel: project → **Settings** → **Domains**.
2. Add your domain and follow the DNS instructions.
3. After DNS propagates, Vercel will issue SSL automatically.
4. Update `NEXT_PUBLIC_SITE_URL` and Supabase redirect URLs to the new domain.

---

## Troubleshooting

| Issue | What to do |
|-------|------------|
| Build fails | Check the build log in Vercel. Ensure Node 20+ (Vercel uses 20.x by default). |
| "Invalid API key" or DB errors | Re-check Supabase env vars and that the schema has been applied. |
| Auth redirect fails | Add the exact Vercel URL (and custom domain) to Supabase Redirect URLs. |
| Cron returns 401 | Set `CRON_SECRET` in Vercel and redeploy. |
| Blank or broken page | Confirm `NEXT_PUBLIC_SITE_URL` and `NEXT_PUBLIC_APP_ENV` are set and redeploy. |

---

## Quick checklist before first deploy

- [ ] Code pushed to GitHub (or GitLab/Bitbucket)
- [ ] Supabase project created and `supabase-schema.sql` executed
- [ ] `NEXT_PUBLIC_SUPABASE_URL`, `NEXT_PUBLIC_SUPABASE_ANON_KEY`, `SUPABASE_SERVICE_ROLE_KEY` set in Vercel
- [ ] `NEXT_PUBLIC_SITE_URL` set to your Vercel URL (or update after first deploy)
- [ ] `NEXT_PUBLIC_APP_ENV=production` set in Vercel
- [ ] Supabase Redirect URLs include your Vercel URL
