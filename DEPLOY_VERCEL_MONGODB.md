# Deploying Recruiter on Vercel with MongoDB Atlas & Resend OTP

All backend serverless API routes (`/api/auth/*` and `/api/workspace`), MongoDB persistence, and **2-step email OTP password reset** via Resend are already built into this project.

---

## 1. Set Up MongoDB Atlas (Free Tier)

1. Sign up at [mongodb.com/atlas](https://www.mongodb.com/atlas) and create an **M0 (Free)** cluster.
2. Go to **Security → Database Access → Add New Database User** (Password auth, **Read and write to any database**).
3. Go to **Security → Network Access → Add IP Address → Allow Access from Anywhere (`0.0.0.0/0`)** so Vercel serverless functions can connect.
4. Go to **Database → Connect → Drivers** and copy your connection string:
   ```
   mongodb+srv://<username>:<password>@cluster0.xxxxx.mongodb.net/recruiter?retryWrites=true&w=majority
   ```
   *(URL-encode special characters in your password like `@`, `#`, `%`.)*

---

## 2. Set Up Resend (For 2-Step Password Reset Emails)

1. Create a free account at [resend.com](https://resend.com).
2. Go to **API Keys → Create API Key** and copy the key (`re_...`).
3. **Sender address (`EMAIL_FROM`):**
   - For quick testing, `Recruiter <onboarding@resend.dev>` only delivers to the email registered on your Resend account.
   - To send OTP codes to **any** signed-up user's email, go to **Domains → Add Domain** in Resend, add the DNS records, and use an address like `Recruiter <noreply@yourdomain.com>`.

---

## 3. Generate `AUTH_SECRET`

Run this in any terminal to generate a strong random signing secret:
```bash
node -e "console.log(require('crypto').randomBytes(32).toString('hex'))"
```

---

## 4. Push to GitHub & Deploy to Vercel

1. Extract this ZIP and push it to a GitHub repository:
   ```bash
   git init
   git add .
   git commit -m "Recruiter dashboard with MongoDB and Resend OTP"
   git branch -M main
   git remote add origin https://github.com/YOUR_USERNAME/YOUR_REPO.git
   git push -u origin main
   ```
2. In [vercel.com](https://vercel.com), click **Add New → Project** and import your repo (or redeploy your existing project).
3. Go to **Settings → Environment Variables** and add these 4 server-side variables *(never prefix with `VITE_`)*:
   - `MONGODB_URI` = your MongoDB Atlas connection string
   - `AUTH_SECRET` = the 64-char random hex string from Step 3
   - `RESEND_API_KEY` = your Resend API key (`re_...`)
   - `EMAIL_FROM` = `Recruiter <noreply@yourdomain.com>` (or `Recruiter <onboarding@resend.dev>` for testing)
4. Trigger a **Redeploy** (or push to `main`).

---

## Included Backend API Routes

- `POST /api/auth/signup` — Hashes password with `scrypt`, creates user in `users`, seeds the imported dataset for the first user only (empty workspace for every later user), sets signed `HttpOnly` session cookie.
- `POST /api/auth/login` — Verifies password with `crypto.timingSafeEqual`, sets signed `HttpOnly` session cookie.
- `POST /api/auth/logout` — Clears session cookie.
- `GET /api/auth/me` — Checks active session cookie against MongoDB.
- `POST /api/auth/forgot-password` — Validates email in `users`, enforces 60s resend cooldown, stores HMAC-SHA256 hash of a 6-digit `crypto.randomInt` OTP in `password_resets` (10-min TTL auto-expiry), emails code via Resend.
- `POST /api/auth/reset-password` — Verifies 6-digit OTP hash (`timingSafeEqual`, max 5 attempts), updates `users.passwordHash` with new `scrypt` hash, deletes used reset codes.
- `GET / PUT /api/workspace` — Protected routes scoped strictly to the signed-in user's ID.
