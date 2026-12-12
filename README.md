# StagePass — Event Ticket Booking System

A full-stack, BookMyShow-inspired Event Ticket Booking System built in **JavaScript ES Modules** for the **Incubyte Software Craftsperson** assessment.

---

## Technology Stack

| Layer | Technologies |
|---|---|
| **Frontend** | React 19, Vite 8, JavaScript ES Modules, Tailwind CSS 4, React Router 7, Axios, Lucide React, Recharts, `qrcode`, `jspdf` |
| **Backend** | Node.js, Express 5, JavaScript ES Modules, Zod 4, `bcryptjs`, `jsonwebtoken`, `qrcode`, `cors` |
| **Database** | MongoDB Atlas, Mongoose 9 (transactions, conditional atomic updates, schema & TTL indexes) |
| **Auth** | Email/Password + `HS256` JWT Bearer auth, Google OAuth 2.0, Mobile OTP challenge (`HMAC-SHA256`) |
| **Testing & Lint** | Vitest 5, Supertest 7, `@vitest/coverage-v8`, `oxlint` |
| **Payments** | Simulated direct confirmation (`paymentMethod: "MOCK"`, `paymentStatus: "SIMULATED"`) — no live payment gateway |

---

## Architecture Overview

```
┌──────────────────────────────────┐       HTTPS / REST JSON        ┌─────────────────────────────────────┐
│        Frontend (React/Vite)     │ ─────────────────────────────▶ │       Backend (Express 5 API)       │
│                                  │   Authorization: Bearer JWT    │                                     │
│ • Pages & Lazy Route Chunks      │ ◀───────────────────────────── │ • Security Headers, CORS, Limiter   │
│ • Context (Auth, Location)       │                                │ • Middleware (Auth, RBAC, Zod)      │
│ • Services (Axios API clients)   │                                │ • Controllers -> Services -> Models │
│ • QR + Client PDF (qrcode/jsPDF) │                                │ • MongoDB Sessions & Atomic $inc    │
│ • Admin Charts (Recharts)        │                                └──────────────────┬──────────────────┘
└──────────────────────────────────┘                                                   │
                                                                                       ▼
                                                                    ┌─────────────────────────────────────┐
                                                                    │      MongoDB Atlas (Replica Set)    │
                                                                    │ User | Event | Booking | Ticket     │
                                                                    │ OtpChallenge (TTL index)            │
                                                                    └─────────────────────────────────────┘
```

### Repository Layout

- `backend/` — Express REST API (`src/config`, `models`, `validators`, `middleware`, `controllers`, `services`, `routes`, `utils`, `seeds`) and Vitest/Supertest test suite (`tests/`).
- `frontend/` — React + Vite SPA (`src/components`, `pages`, `layouts`, `context`, `hooks`, `services`, `routes`, `utils`, `styles`, `public/assets/events`).
- `prompts/` — Directory reserved for AI conversation exports.
- `screenshots/` — Directory reserved for application screenshots.

---

## Local Installation & Setup

### Prerequisites

- Node.js 20+ and npm
- MongoDB Atlas cluster (replica set enabled for multi-document transactions)
- *(Optional)* Google Cloud OAuth 2.0 Client ID/Secret for Google Sign-In

### 1. Backend Setup

```bash
cd backend
cp .env.example .env
npm install
```

Configure `backend/.env`:

```env
PORT=5000
MONGODB_URI=mongodb+srv://<username>:<password>@<cluster>.mongodb.net/<database>
MONGODB_TEST_URI=mongodb+srv://<username>:<password>@<cluster>.mongodb.net/<test_database>
JWT_SECRET=<at-least-32-character-random-secret>
JWT_EXPIRES_IN=1d
CORS_ORIGIN=http://localhost:5173
CLIENT_URL=http://localhost:5173
GOOGLE_CLIENT_ID=<your-google-oauth-client-id>
GOOGLE_CLIENT_SECRET=<your-google-oauth-client-secret>
GOOGLE_REDIRECT_URI=http://localhost:5000/api/auth/google/callback
ADMIN_EMAIL=admin@stagepass.dev
ADMIN_PASSWORD=<strong-admin-password>
ADMIN_NAME=StagePass Admin
NODE_ENV=development
```

Seed sample events & an admin account, then start the API:

```bash
npm run seed:admin
npm run seed
npm run dev
```

### 2. Frontend Setup

```bash
cd frontend
cp .env.example .env
npm install
npm run dev
```

Default `frontend/.env`:

```env
VITE_API_BASE_URL=http://localhost:5000/api
```

---

## Database Schemas & Indexes

1. **`User` (`backend/src/models/User.js`)**
   - Fields: `name`, `email` (lowercased, validated), `phone` (E.164), `googleId`, `authProvider` (`local` | `google` | `mobile`), `password` (`select: false`), `role` (`USER` | `ADMIN` | `ORGANIZER`), `status` (`ACTIVE` | `RESTRICTED`), `tokenVersion` (`select: false`), timestamps.
   - Indexes: `{ email: 1 }` (`unique`, `sparse`), `{ phone: 1 }` (`unique`, `sparse`), `{ googleId: 1 }` (`unique`, `sparse`).
2. **`Event` (`backend/src/models/Event.js`)**
   - Fields: `eventCode` (uppercased), `name`, `venue`, `address`, `city`, `category` (`concert` | `conference` | `sports` | `theatre`), `bookingType` (`general` | `seated`), `status` (`draft` | `published` | `archived`), `dateTime`, `salesStartDate`, `salesEndDate`, `ticketPrice` (`>= 0`), `seatsAvailable` (integer `>= 0`), `maxTicketsPerBooking` (1–20), `shows[]`, `ticketCategories[]`, `seatLayout`, `posterUrl`, `bannerUrl`, `interestedUsers[]`, timestamps.
   - Indexes: `{ eventCode: 1 }` (`unique`), `{ status: 1, dateTime: 1 }`, `{ category: 1, dateTime: 1 }`, `{ dateTime: 1 }`.
3. **`Booking` (`backend/src/models/Booking.js`)**
   - Fields: `user` (ref `User`), `event` (ref `Event`), `tickets` (integer `>= 1`), `totalPrice` (server-calculated snapshot), `showDate`, `showTime`, `ticketSelections[]`, `selectedSeats[]`, `priceBreakdown`, `reservationState` (`pending` | `confirmed` | `expired` | `cancelled`), `expiresAt`, `status` (`confirmed` | `cancelled`), `paymentMethod` (`NONE` | `MOCK`), `paymentStatus` (`unpaid` | `SIMULATED` | `refunded`), `bookingStatus` (`PENDING` | `CONFIRMED` | `CANCELLED`), `confirmedAt`, `bookedAt`, `cancelledAt`, timestamps.
   - Indexes: `{ user: 1, bookedAt: -1 }`, `{ event: 1, status: 1 }`, `{ reservationState: 1, expiresAt: 1 }`, partial unique `{ ticketNumber: 1 }`, partial unique seat hold `{ event: 1, showDate: 1, showTime: 1, selectedSeats: 1 }`.
4. **`Ticket` (`backend/src/models/Ticket.js`)**
   - Fields: `ticketNumber` (uppercased), `booking` (ref `Booking`), `bookingReference`, `user` (ref `User`), `event` (ref `Event`), `qrCode` (data URL), `qrPayload`, `status` (`ACTIVE` | `CHECKED_IN` | `CANCELLED`), `issuedAt`, `checkedInAt`, `checkedInBy` (ref `User`), timestamps.
   - Indexes: `{ ticketNumber: 1 }` (`unique`), `{ booking: 1 }` (`unique`), `{ user: 1, issuedAt: -1 }`, `{ event: 1, status: 1 }`.
5. **`OtpChallenge` (`backend/src/models/OtpChallenge.js`)**
   - Fields: `phone`, `otpHash` (`HMAC-SHA256`), `expiresAt`, `resendAvailableAt`, `attempts`, `windowStart`, `requestCount`, timestamps.
   - Indexes: `{ phone: 1 }` (`unique`), `{ expiresAt: 1 }` (TTL `expireAfterSeconds: 0`).

---

## REST API Reference

### Health & Authentication (`/api/health`, `/api/auth`)

| Method | Endpoint | Access | Notes |
|---|---|---|---|
| `GET` | `/api/health` | Public | API health check |
| `GET` | `/api/auth/providers` | Public | Configured OAuth/login capabilities |
| `POST` | `/api/auth/register` | Public (rate-limited) | Creates `USER` account (`409` on duplicate email) |
| `POST` | `/api/auth/login` | Public (rate-limited) | Authenticates user and returns `HS256` JWT |
| `POST` | `/api/auth/logout` | Authenticated | Increments `tokenVersion` to invalidate tokens |
| `POST` | `/api/auth/send-otp` | Public (rate-limited) | Sends hashed 6-digit OTP challenge with cooldown |
| `POST` | `/api/auth/verify-otp` | Public (rate-limited) | Verifies OTP and issues JWT |
| `GET` | `/api/auth/google` | Public | Initiates Google OAuth 2.0 redirect with signed `state` |
| `GET` | `/api/auth/google/callback` | Public | Verifies `email_verified === true` and issues JWT |
| `GET` | `/api/auth/me` | Authenticated | Returns current authenticated user profile |

### Events (`/api/events`)

| Method | Endpoint | Access | Notes |
|---|---|---|---|
| `GET` | `/api/events` | Authenticated | Upcoming published events with pagination |
| `GET` | `/api/events/search` | Authenticated | Filters by `search`/`name`, `venue`, `category`, date & price range |
| `GET` | `/api/events/:id` | Authenticated | Event details by MongoDB ID (`isPast`, category, shows) |
| `POST` | `/api/events/:id/interest` | Authenticated | Toggles authenticated user's interest |
| `POST` | `/api/events` | `ADMIN` | Creates normalized event (`409` on duplicate `eventCode`) |
| `PUT` | `/api/events/:id` | `ADMIN` | Partial update with duplicate `eventCode` guard |
| `POST` | `/api/events/:id/add-seats` | `ADMIN` | Atomic `$inc` seat increase for upcoming events |
| `DELETE` | `/api/events/:id` | `ADMIN` | Deletes event (`409` when confirmed bookings exist) |
| `POST` | `/api/events/:id/book` | Authenticated | Transactional Phase 5 direct ticket booking |

### Bookings & Tickets (`/api/bookings`, `/api/tickets`)

| Method | Endpoint | Access | Notes |
|---|---|---|---|
| `GET` | `/api/bookings/availability/:eventId` | Authenticated | Releases expired holds & returns show/category/seat availability |
| `POST` | `/api/bookings/validate` | Authenticated | Validates selection and calculates backend totals |
| `POST` | `/api/bookings` | Authenticated | Creates pending hold & atomically reserves seats/categories |
| `POST` | `/api/bookings/:id/confirm` | Owner | Simulates payment (`MOCK`/`SIMULATED`), confirms booking, issues QR `Ticket` |
| `GET` | `/api/bookings/me` | Authenticated | User booking history (`confirmed` & `cancelled`) |
| `GET` | `/api/bookings/my-bookings` | Authenticated | Upcoming, past, and cancelled bookings with ticket info |
| `GET` | `/api/bookings/:id` | Owner or `ADMIN` | Single booking details |
| `POST/PATCH/DELETE` | `/api/bookings/:id/cancel` or `/:id` | Owner | Transactional cancellation restoring inventory (`409` if already cancelled) |
| `GET` | `/api/tickets/booking/:bookingId` | Owner or `ADMIN` | Fetches booking + generated ticket/QR |
| `GET` | `/api/tickets/verify/:ticketNumber` | Owner, `ORGANIZER`, or `ADMIN` | Validates active/checked-in/cancelled ticket status |
| `POST` | `/api/tickets/check-in/:ticketNumber` | `ORGANIZER` or `ADMIN` | Atomic single-use venue check-in (`409` on duplicate check-in) |

### Admin Management & Analytics (`/api/admin` — `ADMIN` only)

| Method | Endpoint | Notes |
|---|---|---|
| `GET` | `/api/admin/dashboard` | KPIs, recent bookings, upcoming/popular events, analytics |
| `GET / POST / PUT / DELETE` | `/api/admin/events` & `/events/:id` | Full CRUD, draft/published/archived states, `?archive=true`, image URL/raster validation |
| `GET / POST` | `/api/admin/bookings` & `/bookings/:id/cancel` | Booking search/filter and transactional admin cancellation |
| `GET / PATCH` | `/api/admin/users`, `/users/:id`, `/users/:id/status` | User directory, history, and `ACTIVE`/`RESTRICTED` status revocation |
| `GET` | `/api/admin/analytics/overview`, `/bookings`, `/events`, `/categories` | MongoDB aggregation charts (`isSimulatedValueOnly: true`) |

---

## Security Controls

- **Passwords & OTPs**: `bcryptjs` (12 salt rounds), constant-time dummy hash check on unknown emails, HMAC-SHA256 OTP storage with attempt/cooldown limits.
- **JWT & Sessions**: Startup check requiring `JWT_SECRET` (≥ 32 chars), explicit `HS256` verification, DB re-fetch checking `ACTIVE` status and `tokenVersion` revocation.
- **Validation & XSS/NoSQL Defense**: Zod `.safeParse()` rejecting operator injection objects, regex character escaping on text search, strict `posterUrl`/`bannerUrl` scheme/MIME allowlist rejecting `javascript:` and SVG XSS payloads.
- **HTTP & Rate Limiting**: Disabled `X-Powered-By`, added `X-Content-Type-Options: nosniff`, `X-Frame-Options: DENY`, `Referrer-Policy: no-referrer`, `Permissions-Policy`, explicit CORS origin/method filtering, `trust proxy`, and route-level `429` rate limiting on auth & ticket gate routes.
- **Transactional Integrity**: Multi-document MongoDB sessions + conditional `seatsAvailable: { $gte }` `$inc` updates prevent concurrent overselling and roll back cleanly on failure.

---

## Production Deployment Checklist

1. **MongoDB Atlas**:
   - Use an M0/M10+ replica-set URI for `MONGODB_URI`.
   - Restrict Network Access IP allowlist to your backend host egress IPs.
2. **Backend (Render / Railway / VPS)**:
   - Set `NODE_ENV=production`, a strong `>=32`-char `JWT_SECRET`, `CORS_ORIGIN=https://<your-frontend-domain>`, `CLIENT_URL=https://<your-frontend-domain>`, and `GOOGLE_REDIRECT_URI=https://<your-backend-domain>/api/auth/google/callback`.
   - Note: `app.set("trust proxy", 1)` is configured for accurate client IP rate-limiting behind reverse proxies.
   - Register `https://<your-backend-domain>/api/auth/google/callback` in Google Cloud Console Authorized Redirect URIs.
3. **Frontend (Vercel / Netlify / Static Host)**:
   - Set `VITE_API_BASE_URL=https://<your-backend-domain>/api` before `npm run build`.
   - SPA deep-link rewrites are included via [frontend/vercel.json](file:///c:/Users/776ya/Home/Desktop/incubyte-event-ticket-booking/frontend/vercel.json) and [frontend/public/_redirects](file:///c:/Users/776ya/Home/Desktop/incubyte-event-ticket-booking/frontend/public/_redirects).

---

## Testing & Verification Commands

```bash
# Backend integration, security, and unit test suite (requires MONGODB_TEST_URI)
cd backend
npm test

# Frontend lint & production bundle
cd frontend
npm run lint
npm run build
```

---

## Submission Status

- **Completed**: Phases 1–7 & Phase 9 (Architecture, Database Integration, Auth/OAuth, Event Management, Transactional Booking & Cancellation, Responsive Discovery UI, Booking Confirmation & QR/PDF Tickets, Admin Dashboard/Analytics, Security Hardening, Performance Code Splitting, Deployment Configs).
- **Pending Manual Artifacts**: `prompts/` and `screenshots/` currently contain `.gitkeep` only — export AI conversation transcripts into `prompts/` and capture UI screenshots into `screenshots/` before final repository push.
