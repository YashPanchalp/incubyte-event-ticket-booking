# Step-by-Step Deployment Guide (MongoDB Atlas + Render + Vercel)

This guide walks through deploying the **StagePass Event Ticket Booking System** to production:
- **Database:** MongoDB Atlas
- **Backend API:** Render (Node.js + Express)
- **Frontend SPA:** Vercel (React + Vite)

---

## Step 1: Prepare MongoDB Atlas (Production Cluster)

1. Sign in to [MongoDB Atlas](https://cloud.mongodb.com/) and create (or reuse) an **M0 / M10+ Replica Set cluster** (multi-document transactions require a replica set — Atlas clusters enable this by default).
2. Under **Database Access**:
   - Create a dedicated database user (e.g., `stagepass_prod`) with **Read and write to any database** (or scoped to your production database) and a strong generated password.
3. Under **Network Access**:
   - Add your backend server outbound IPs. If deploying on Render's standard shared egress tier without static outbound IPs, allow `0.0.0.0/0` temporarily *(and rely on strong username/password + TLS connection string)*.
4. Click **Connect -> Drivers** and copy your SRV connection string:
   ```text
   mongodb+srv://<username>:<password>@<cluster>.mongodb.net/stagepass_prod?retryWrites=true&w=majority
   ```
   *(URL-encode any special characters like `@`, `#`, or `%` inside the password.)*

---

## Step 2: Deploy Backend to Render

1. Push your latest repository changes to **GitHub**.
2. Open the [Render Dashboard](https://dashboard.render.com/) -> **New +** -> **Web Service**.
3. Connect your GitHub repository and configure:
   - **Name:** `stagepass-backend` (or similar)
   - **Region:** Closest to your MongoDB Atlas region (e.g., Mumbai / Singapore / Oregon)
   - **Branch:** `main`
   - **Root Directory:** `backend`
   - **Runtime:** `Node`
   - **Build Command:** `npm install`
   - **Start Command:** `npm start`
4. Add the following **Environment Variables** in Render (replace placeholders with your production values):

   | Key | Value / Notes |
   |---|---|
   | `NODE_ENV` | `production` |
   | `PORT` | `5000` *(Render also injects `PORT` dynamically; `server.js` respects `process.env.PORT`)* |
   | `MONGODB_URI` | Your MongoDB Atlas production SRV URI |
   | `JWT_SECRET` | Random **32+ character** secret (`openssl rand -hex 32`) |
   | `JWT_EXPIRES_IN` | `1d` |
   | `CORS_ORIGIN` | Leave temporarily as `http://localhost:5173`, then update to your Vercel URL once Step 3 finishes |
   | `CLIENT_URL` | Update to your Vercel URL (e.g. `https://stagepass-app.vercel.app`) once Step 3 finishes |
   | `GOOGLE_CLIENT_ID` | Google Cloud OAuth 2.0 Client ID *(if using Google login)* |
   | `GOOGLE_CLIENT_SECRET` | Google Cloud OAuth 2.0 Client Secret *(if using Google login)* |
   | `GOOGLE_REDIRECT_URI` | `https://<your-render-service>.onrender.com/api/auth/google/callback` |
   | `ADMIN_EMAIL` | Production admin email (used by `npm run seed:admin`) |
   | `ADMIN_PASSWORD` | Strong 8+ character admin password |
   | `ADMIN_NAME` | `StagePass Admin` |

5. Click **Create Web Service** and wait for the deploy log to print:
   ```text
   MongoDB connected successfully
   Backend running on port ...
   ```
6. Copy your live backend URL: `https://<your-render-service>.onrender.com`.
7. **Verify Backend Health Check** in your browser or terminal:
   ```bash
   curl https://<your-render-service>.onrender.com/api/health
   ```
   Expected JSON:
   ```json
   { "success": true, "message": "Event Ticket Booking API is running" }
   ```
8. **Seed Production Admin & Initial Events**:
   - Open your Render service -> **Shell** tab (or run locally once pointing temporarily to production `MONGODB_URI`), then run:
     ```bash
     npm run seed:admin
     npm run seed
     ```

---

## Step 3: Deploy Frontend to Vercel

> [frontend/vercel.json](file:///c:/Users/776ya/Home/Desktop/incubyte-event-ticket-booking/frontend/vercel.json) is already configured with SPA rewrites (`/(.*) -> /index.html`) so refreshing deep routes like `/events/:id`, `/my-bookings`, or `/admin` works seamlessly.

1. Open the [Vercel Dashboard](https://vercel.com/) -> **Add New... -> Project**.
2. Import the same GitHub repository and configure:
   - **Framework Preset:** `Vite`
   - **Root Directory:** `frontend`
   - **Build Command:** `npm run build`
   - **Output Directory:** `dist`
3. Add the **Environment Variable** in Vercel:

   | Key | Value |
   |---|---|
   | `VITE_API_BASE_URL` | `https://<your-render-service>.onrender.com/api` |

   *(Important: Include `/api` at the end, without a trailing slash.)*

4. Click **Deploy** and wait for Vercel to build and assign your production domain (e.g. `https://stagepass-app.vercel.app`).

---

## Step 4: Wire Production CORS & Google OAuth Together

Once both URLs are live:

1. **Update Render Environment Variables** (triggers automatic redeploy):
   - Set `CORS_ORIGIN=https://stagepass-app.vercel.app` *(never use `*` in production; `app.js` strips wildcard `*` when `NODE_ENV=production`)*.
   - Set `CLIENT_URL=https://stagepass-app.vercel.app`.
   - Confirm `GOOGLE_REDIRECT_URI=https://<your-render-service>.onrender.com/api/auth/google/callback`.
2. **Update Google Cloud Console** (if Google OAuth is enabled):
   - Go to **APIs & Services -> Credentials -> Your OAuth 2.0 Web Client**.
   - Under **Authorized JavaScript origins**, add:
     - `https://stagepass-app.vercel.app`
   - Under **Authorized redirect URIs**, add:
     - `https://<your-render-service>.onrender.com/api/auth/google/callback`
   - Save changes (Google OAuth changes can take 2–5 minutes to propagate).

---

## Step 5: Post-Deployment Smoke Test Checklist

1. **Health & Security Headers:** Open `https://<your-render-service>.onrender.com/api/health` and confirm HTTP `200`, absent `X-Powered-By`, and present `X-Content-Type-Options: nosniff`.
2. **Email Registration & Login:** Open your Vercel URL, click **Sign in**, register a new `USER` account, log out, and sign back in.
3. **Google OAuth:** Click **Continue with Google**, authorize, and confirm redirect returns to `/auth/google/callback` and signs you in smoothly.
4. **Event Discovery & Booking Flow:** Browse `/`, filter `/category/music`, open an event (`/events/:eventId`), book tickets (`/events/:eventId/book`), confirm simulated booking (`MOCK`/`SIMULATED`), verify QR code rendering, and download the A5 PDF ticket.
5. **My Bookings & Cancellation:** Open `/my-bookings` and test booking history and ticket cancellation.
6. **Admin Dashboard & Check-In:** Sign in with your seeded `ADMIN` credentials, open `/admin`, verify dashboard KPIs/charts (`simulated`), create/edit a test event, and test QR ticket check-in at `/admin/check-in`.

---

## Common Production Troubleshooting

| Symptom | Likely Cause | Fix |
|---|---|---|
| Browser shows CORS error calling Render API | `CORS_ORIGIN` mismatch or trailing slash | Ensure `CORS_ORIGIN` on Render matches the exact Vercel origin (`https://your-app.vercel.app`, no trailing `/`). |
| Google login shows `redirect_uri_mismatch` | Callback URI mismatch in Google Cloud | Make sure `GOOGLE_REDIRECT_URI` on Render and **Authorized redirect URIs** in Google Console match character-for-character. |
| Refreshing `/admin` or `/my-bookings` returns 404 | Missing Vercel rewrite config | Ensure Vercel **Root Directory** is `frontend` so [frontend/vercel.json](file:///c:/Users/776ya/Home/Desktop/incubyte-event-ticket-booking/frontend/vercel.json) is applied. |
| Render free tier cold-start timeout on first login | Render free web service spins down after inactivity | Wait ~30–50 seconds for initial wake-up, or hit `/api/health` once before testing. |
| Transactions fail on MongoDB | Non-replica-set MongoDB instance | Ensure `MONGODB_URI` points to a MongoDB Atlas replica set cluster. |
