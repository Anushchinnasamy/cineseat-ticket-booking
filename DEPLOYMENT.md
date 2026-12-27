# CineSeat — Cloud Deployment Guide

Deployment stack:
- **Database:** Supabase (PostgreSQL)
- **Backend Microservices:** Render (Docker Blueprint)
- **Frontend:** Vercel or Netlify

---

## Step 1: Push Project to GitHub
```powershell
cd C:\Users\2000137252\cineseat-ticket-booking
git init
git add .
git commit -m "CineSeat full microservices build"
git branch -M main
git remote add origin https://github.com/<your-username>/cineseat-ticket-booking.git
git push -u origin main
```

---

## Step 2: Create PostgreSQL in Supabase
1. Create a free project at **https://supabase.com**.
2. Go to **Project Settings → Database → Connection string (JDBC)** or copy the host/port/user/password.
3. Open **SQL Editor** and create the databases (or use the default `postgres` DB with separate schemas/tables):
   ```sql
   CREATE DATABASE cineseat_auth;
   CREATE DATABASE cineseat_catalog;
   CREATE DATABASE cineseat_booking;
   CREATE DATABASE cineseat_admin;
   ```
   *(If Supabase free tier limits you to the single `postgres` database, point all 4 JDBC URLs to `jdbc:postgresql://<host>:5432/postgres?sslmode=require` — all table names are already unique across services: `users`, `otp_codes`, `refresh_tokens`, `movies`, `movie_reviews`, `seat_locks`, `bookings`, `outbox_events`, `admin_offers`, `admin_audit_logs`!)*

---

## Step 3: Deploy Backend Microservices on Render
1. Go to **https://dashboard.render.com** → **New → Blueprint**.
2. Connect your GitHub repo (`render.yaml` is already configured at the root).
3. Fill in the environment variables for each service:
   - `DB_USERNAME` / `DB_PASSWORD` → from Supabase
   - `DB_URL` / `CATALOG_DB_URL` / `BOOKING_DB_URL` / `ADMIN_DB_URL` → `jdbc:postgresql://<host>:5432/postgres?sslmode=require`
   - `MAIL_USERNAME` / `MAIL_PASSWORD` (optional Gmail App Password for `auth-service`)
   - For `admin-service`, after the first 3 deploy, paste their live Render URLs into:
     - `AUTH_SERVICE_URL`
     - `CATALOG_SERVICE_URL`
     - `BOOKING_SERVICE_URL`

---

## Step 4: Deploy Frontend on Vercel (or Netlify)
### Vercel
1. Go to **https://vercel.com/new** → import your GitHub repo.
2. Set **Root Directory** to `frontend`.
3. Click **Deploy** (`frontend/vercel.json` handles `/admin` SPA routing automatically).

### Netlify
1. Go to **https://app.netlify.com** → **Add new site → Import from Git**.
2. Set **Base directory** to `frontend`.
3. Click **Deploy** (`frontend/netlify.toml` handles build & redirects automatically).

> **Note:** For production API routing from Vercel/Netlify to Render, replace the Vite dev proxy in `vercel.json` / `netlify.toml` with rewrites pointing `/api/auth/*`, `/api/catalog/*`, `/api/booking/*`, and `/api/admin/*` to your live Render service URLs.
