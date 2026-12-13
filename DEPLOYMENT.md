# Detailed Step-by-Step Deployment Guide (MongoDB Atlas + Render + Vercel)

Follow every step below in exact order to deploy the **StagePass Event Ticket Booking System**:
1. **Pre-Flight Local Checks**
2. **Step 1: MongoDB Atlas Setup**
3. **Step 2: Generate Production Secrets**
4. **Step 3: Push Code to GitHub**
5. **Step 4: Deploy Backend API on Render**
6. **Step 5: Deploy Frontend SPA on Vercel**
7. **Step 6: Connect Render CORS & Redirect URLs to Vercel**
8. **Step 7: Configure Google Cloud OAuth 2.0 (Optional / Recommended)**
9. **Step 8: Seed Production Database & Admin Account**
10. **Step 9: Full Live Smoke Test Checklist**
11. **Step 10: Troubleshooting & Redeploy Notes**

---

## Pre-Flight Check (Run Locally First)

Before deploying, confirm both backend tests and frontend production build succeed cleanly:

```bash
# Terminal 1 - Backend verification (requires MONGODB_TEST_URI in backend/.env)
cd backend
npm test

# Terminal 2 - Frontend lint & Vite production build
cd frontend
npm run lint
npm run build
```

Make sure:
- **Never commit `.env` files** (`backend/.env` and `frontend/.env` must stay untracked).
- Only commit `.env.example` files, source code, and [frontend/vercel.json](./frontend/vercel.json).

---

## Step 1: Set Up MongoDB Atlas (Production Database)

> MongoDB transactions (`session.withTransaction`) require a replica set. All MongoDB Atlas M0/M10+ clusters provide replica sets out of the box.

1. Log in to [MongoDB Atlas](https://cloud.mongodb.com/).
2. Create a **New Project** (e.g., `StagePass-Prod`) and click **Build a Database** (choose **M0 Free** or dedicated tier, choose a region close to your planned Render region such as **Mumbai / Singapore / Oregon**).
3. Wait for the cluster to finish provisioning (~1–3 minutes).
4. **Create Database User:**
   - In the left sidebar, click **Security -> Database Access -> + Add New Database User**.
   - Authentication Method: **Password**.
   - Username: e.g., `stagepass_prod_user`.
   - Click **Autogenerate Secure Password** (avoid special characters like `@`, `/`, `:`, `%`, or URL-encode them if included) and save the password safely.
   - Database User Privileges: **Built-in Role -> Read and write to any database**.
   - Click **Add User**.
5. **Configure Network Access:**
   - In the left sidebar, click **Security -> Network Access -> + Add IP Address**.
   - For Render free/standard shared outbound IPs, click **Allow Access From Anywhere (`0.0.0.0/0`)** -> **Confirm**. *(If on Render paid static outbound IPs, restrict strictly to those outbound IPs.)*
6. **Copy Connection String:**
   - Go to **Deployment -> Database -> Connect -> Drivers**.
   - Driver: **Node.js**.
   - Copy the SRV URI and add a database name (e.g. `stagepass_prod`) right after `.net/`:
     ```text
     mongodb+srv://stagepass_prod_user:<PASSWORD>@<CLUSTER_HOST>/stagepass_prod?retryWrites=true&w=majority
     ```
   - *(Tip: Keep a **separate** database name for `MONGODB_TEST_URI`, e.g. `stagepass_test`, so tests never touch production collections.)*

---

## Step 2: Generate a Production `JWT_SECRET`

[backend/src/server.js](./backend/src/server.js) intentionally stops startup if `JWT_SECRET` is missing or shorter than **32 characters**.

Run this in any local terminal to generate a cryptographically random 64-character secret:

```bash
node -e "console.log(require('crypto').randomBytes(32).toString('hex'))"
```

Save the generated output for Step 4.

---

## Step 3: Commit & Push to GitHub

Check your Git status and push all clean project files to your GitHub repository:

```bash
git status
git add .
git commit -m "chore: prepare application, deployment configs, and docs for production"
git push origin main
```

Verify on GitHub that:
- `backend/package.json` exists inside `backend/`
- `frontend/package.json` and `frontend/vercel.json` exist inside `frontend/`
- No `.env` file appears anywhere in GitHub!

---

## Step 4: Deploy Backend API on Render

1. Open [Render Dashboard](https://dashboard.render.com/) and sign in with GitHub.
2. Click **New +** -> **Web Service**.
3. Under **Build and deploy from a Git repository**, select your repository and click **Connect**.
4. Fill in the **Service Settings** carefully:
   - **Name:** `stagepass-api` *(or your preferred unique name)*
   - **Language / Runtime:** `Node`
   - **Branch:** `main`
   - **Region:** Match your MongoDB Atlas region as closely as possible
   - **Root Directory:** `backend`  *(CRITICAL: must be `backend`, not repo root)*
   - **Build Command:** `npm install`
   - **Start Command:** `npm start`
   - **Instance Type:** `Free` *(or Starter if you want zero cold starts)*
5. Scroll to **Advanced** -> **Environment Variables** -> click **Add Environment Variable** for each key below:

   | Key | Exact Value to Enter | Notes |
   |---|---|---|
   | `NODE_ENV` | `production` | Enables production CORS wildcard stripping |
   | `PORT` | `5000` | Fallback port (`server.js` uses Render's dynamic `PORT` if injected) |
   | `MONGODB_URI` | `mongodb+srv://stagepass_prod_user:...@.../stagepass_prod?retryWrites=true&w=majority` | Production Atlas URI from Step 1 |
   | `JWT_SECRET` | `<64-char hex string from Step 2>` | Must be >= 32 characters |
   | `JWT_EXPIRES_IN` | `1d` | Token expiry (`1d`, `12h`, etc.) |
   | `CORS_ORIGIN` | `http://localhost:5173` | Temporary placeholder — you will replace this with your Vercel URL in Step 6 |
   | `CLIENT_URL` | `http://localhost:5173` | Temporary placeholder — you will replace this with your Vercel URL in Step 6 |
   | `ADMIN_EMAIL` | `admin@yourdomain.com` | Production admin login email |
   | `ADMIN_PASSWORD` | `<strong-8+-char-password>` | Never use `"Admin123!"` in production |
   | `ADMIN_NAME` | `StagePass Admin` | Display name for seeded admin |
   | `GOOGLE_CLIENT_ID` | *(from Step 7, or leave blank until Step 7)* | Optional for Google OAuth |
   | `GOOGLE_CLIENT_SECRET` | *(from Step 7, or leave blank until Step 7)* | Optional for Google OAuth |
   | `GOOGLE_REDIRECT_URI` | `https://stagepass-api.onrender.com/api/auth/google/callback` | Replace `stagepass-api` with your exact Render service subdomain |

6. *(Optional)* Under **Health Check Path**, set: `/api/health`.
7. Click **Create Web Service**.
8. Watch the **Logs** tab on Render until you see:
   ```text
   ==> Running 'npm start'
   MongoDB connected successfully
   Backend running on port ...
   ```
9. Copy your live Render URL from the top-left of the dashboard, e.g.:
   `https://stagepass-api.onrender.com`
10. Test the live health endpoint in your browser or terminal:
    ```bash
    curl https://stagepass-api.onrender.com/api/health
    ```
    Expected response:
    ```json
    {"success":true,"message":"Event Ticket Booking API is running"}
    ```

---

## Step 5: Deploy Frontend SPA on Vercel

> [frontend/vercel.json](./frontend/vercel.json) is already present and instructs Vercel to rewrite all sub-routes (`/events/:id`, `/my-bookings`, `/admin`, `/auth/google/callback`) to `/index.html`, preventing `404 NOT_FOUND` errors when reloading pages.

1. Open [Vercel Dashboard](https://vercel.com/dashboard) and sign in with GitHub.
2. Click **Add New... -> Project**.
3. Find your repository and click **Import**.
4. Configure **Project Settings**:
   - **Project Name:** `stagepass-web` *(or your choice)*
   - **Framework Preset:** `Vite` *(Vercel normally auto-detects Vite once Root Directory is set)*
   - **Root Directory:** Click **Edit** -> select `frontend` -> click **Continue** *(CRITICAL)*
5. Expand **Build and Output Settings** and confirm (override only if empty):
   - **Build Command:** `npm run build`
   - **Output Directory:** `dist`
   - **Install Command:** `npm install`
6. Expand **Environment Variables** and add:

   | Name | Value | Environment |
   |---|---|---|
   | `VITE_API_BASE_URL` | `https://stagepass-api.onrender.com/api` | Production, Preview, Development |

   *(Make sure `/api` is at the end and there is **no trailing slash** `/` after `/api`.)*

7. Click **Deploy**.
8. Wait (~30–60 seconds) until Vercel completes the build and displays your live URL, e.g.:
   `https://stagepass-web.vercel.app`
9. Copy that exact Vercel URL (without trailing `/`).

---

## Step 6: Update Render Environment Variables With Vercel URL

Now connect Render's CORS whitelist and OAuth client redirect target to your live Vercel URL:

1. Return to **Render Dashboard -> `stagepass-api` -> Environment**.
2. Update these two variables:
   - **`CORS_ORIGIN`**: `https://stagepass-web.vercel.app`
     *(If you use a custom domain too, separate origins with commas and **no spaces**, e.g. `https://stagepass-web.vercel.app,https://tickets.yourdomain.com`.)*
   - **`CLIENT_URL`**: `https://stagepass-web.vercel.app`
     *(Must be a single clean URL without commas — used as the post-Google-OAuth frontend redirect destination.)*
3. Confirm **`GOOGLE_REDIRECT_URI`** equals your live Render callback URL:
   `https://stagepass-api.onrender.com/api/auth/google/callback`
4. Click **Save Changes** -> Render automatically redeploys with the new environment variables.
5. Wait until Render logs show `MongoDB connected successfully` again.

---

## Step 7: Configure Google Cloud OAuth 2.0 for Production

Skip this step only if you are deploying solely with email/password authentication; otherwise follow it carefully:

1. Go to [Google Cloud Console -> APIs & Services -> Credentials](https://console.cloud.google.com/apis/credentials).
2. Confirm your **OAuth consent screen** is configured (for External apps in **Testing** mode, add test users' Gmail addresses under **Test users**, or publish the app so any Google account can log in).
3. Click **+ Create Credentials -> OAuth client ID** (or edit your existing Web application OAuth client).
4. Set **Application type:** `Web application`.
5. Under **Authorized JavaScript origins**, add:
   - `https://stagepass-web.vercel.app` *(your Vercel production origin, no trailing slash)*
6. Under **Authorized redirect URIs**, add:
   - `https://stagepass-api.onrender.com/api/auth/google/callback` *(your Render backend callback URL, exact match)*
7. Click **Save**.
8. Copy the **Client ID** and **Client secret**, open **Render -> `stagepass-api` -> Environment**, and set:
   - `GOOGLE_CLIENT_ID`
   - `GOOGLE_CLIENT_SECRET`
   - `GOOGLE_REDIRECT_URI=https://stagepass-api.onrender.com/api/auth/google/callback`
9. Click **Save Changes** on Render so the backend picks up the OAuth keys.

---

## Step 8: Seed Production Database & Admin Account

> **Important Order:** If you want sample upcoming events for evaluation, run `npm run seed` **before** `npm run seed:admin` (or run `npm run seed:admin` afterwards). Why? `seedData.js` creates default demo users (`demo.user@stagepass.dev`, `admin@stagepass.dev` with `Admin123!`), whereas `adminSeed.js` securely sets/updates your production `ADMIN_EMAIL` with your strong `ADMIN_PASSWORD`. In strict live production, avoid keeping weak demo passwords active.

### Option A: Using Render Shell (Paid Tier / When Shell Is Available)

1. Open **Render -> `stagepass-api` -> Shell**.
2. Run:
   ```bash
   npm run seed
   npm run seed:admin
   ```

### Option B: Run Once From Local Terminal (Works on Render Free Tier Too)

Render's Free tier disables interactive web Shell. You can seed the exact same Atlas database once from your local `backend/` folder:

1. Ensure your local IP is whitelisted in **MongoDB Atlas -> Network Access**.
2. Temporarily run against your **production** `MONGODB_URI`, strong `ADMIN_EMAIL`, and `ADMIN_PASSWORD` in PowerShell:
   ```powershell
   cd backend
   $env:MONGODB_URI="mongodb+srv://stagepass_prod_user:<PASSWORD>@<CLUSTER_HOST>/stagepass_prod?retryWrites=true&w=majority"
   $env:ADMIN_EMAIL="admin@yourdomain.com"
   $env:ADMIN_PASSWORD="YourStrongAdminPassword123!"
   $env:ADMIN_NAME="StagePass Admin"

   # Optional: populate 24 sample concerts/sports/theatre/conference events
   npm run seed

   # Required: create/upgrade your secure production ADMIN account
   npm run seed:admin
   ```
3. Verify terminal prints:
   - `Created admin account: admin@yourdomain.com` *(or `Updated admin account: ...`)*
4. *(Security best practice)* If you ran `npm run seed`, sign in as Admin later or remove demo accounts (`demo.user@stagepass.dev`, `admin@stagepass.dev`) if `ADMIN_EMAIL` differs from `admin@stagepass.dev`.
5. Clear temporary shell variables or close the PowerShell tab.

---

## Step 9: Post-Deployment Verification Checklist

Walk through every user flow on your live Vercel URL (`https://stagepass-web.vercel.app`):

| Check | Action | Expected Result |
|---|---|---|
| **1. Cold-start API Health** | Visit `https://stagepass-api.onrender.com/api/health` | Returns `200` JSON (`"success": true`). Confirm security headers (`X-Content-Type-Options: nosniff`) and no `X-Powered-By`. |
| **2. Sign Up & Sign In** | Register a fresh `USER` account via Email modal, sign out, and sign back in | Redirects cleanly, header shows user profile menu, `/my-account` loads user data. |
| **3. Google OAuth** | Click **Sign in -> Continue with Google** | Redirects through Google -> Render callback -> `/auth/google/callback` -> signed-in homepage. |
| **4. Discovery & Filters** | Load `/`, test city selector, search bar (`/search`), and category filter (`/category/music`) | Topic banners render without broken images; filtering updates cleanly with zero console/CORS errors. |
| **5. Event Details & Booking** | Open `/events/:id`, click **Book Now**, select show date/time/category/seats, click **Confirm Booking (Simulated)** | Backend creates transactional booking (`MOCK` / `SIMULATED`), deducts seats, redirects to `/bookings/:bookingId/success`. |
| **6. QR & PDF Ticket** | On booking success, verify QR renders and click **Download PDF Ticket** | A5 PDF downloads containing event metadata, ticket number, booking reference, and scannable QR code. |
| **7. My Bookings & Cancel** | Visit `/my-bookings`, refresh browser directly on `/my-bookings` (tests Vercel SPA rewrite!), cancel a test booking | Booking cancels cleanly and event seats increment back. |
| **8. Admin Dashboard & Gate Check-In** | Sign in as your `ADMIN_EMAIL`, visit `/admin`, `/admin/events`, `/admin/analytics`, `/admin/check-in` | Dashboard KPIs & Recharts render; normal `USER` accounts attempting `/admin` are denied (`403` / redirected). |

---

## Step 10: Troubleshooting Production Issues

1. **CORS error in browser console (`blocked by CORS policy`)**
   - Check Render `CORS_ORIGIN`: it must match `https://stagepass-web.vercel.app` **without** a trailing `/` and without quotes.
   - Ensure `NODE_ENV=production` is set and redeploy Render if changed.

2. **Google OAuth returns `Error 400: redirect_uri_mismatch`**
   - Open Google Cloud Console and verify **Authorized redirect URIs** contains the exact string configured in Render `GOOGLE_REDIRECT_URI` (including `https://`, subdomain, and `/api/auth/google/callback`).

3. **Google OAuth redirects to `localhost:5173` after signing in**
   - Render `CLIENT_URL` is still missing or set to `http://localhost:5173`. Set `CLIENT_URL=https://stagepass-web.vercel.app` in Render and save.

4. **Refreshing `/events/...` or `/admin` on Vercel gives `404 NOT_FOUND`**
   - In Vercel **Project Settings -> General -> Root Directory**, confirm it is set to `frontend` so Vercel reads [frontend/vercel.json](./frontend/vercel.json). Trigger a fresh Vercel **Redeploy**.

5. **Render deploy crashes immediately with `JWT_SECRET must be set and at least 32 characters long`**
   - Check Render **Environment Variables** -> confirm `JWT_SECRET` has at least 32 characters with no leading/trailing spaces.

6. **First API request after 15+ minutes fails or spins slowly on Render Free Tier**
   - Render's free Web Service sleeps after 15 minutes of inactivity and takes ~30–50 seconds to wake up. Once awake, subsequent requests respond normally.
