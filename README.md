# StagePass — Event Ticket Booking System

> Full-stack **Event Ticket Booking System** built with **JavaScript ES Modules**, **React**, **Node.js / Express**, and **MongoDB Atlas** as part of the **Incubyte Software Craftsperson TDD Kata** assessment.

![JavaScript](https://img.shields.io/badge/JavaScript-ES%20Modules-F7DF1E?style=flat-square&logo=javascript&logoColor=111)
![React](https://img.shields.io/badge/React-19.3-61DAFB?style=flat-square&logo=react&logoColor=111)
![Vite](https://img.shields.io/badge/Vite-8.4-646CFF?style=flat-square&logo=vite&logoColor=white)
![Tailwind CSS](https://img.shields.io/badge/Tailwind%20CSS-4.3-06B6D4?style=flat-square&logo=tailwindcss&logoColor=white)
![Node.js](https://img.shields.io/badge/Node.js-Express%205.3-339933?style=flat-square&logo=nodedotjs&logoColor=white)
![MongoDB](https://img.shields.io/badge/MongoDB%20Atlas-Mongoose%209.13-47A248?style=flat-square&logo=mongodb&logoColor=white)
![Vitest](https://img.shields.io/badge/Vitest-5.1-6E9F18?style=flat-square&logo=vitest&logoColor=white)

- **Live Frontend (Vercel):** https://frontend-eight-bice-66.vercel.app
- **Live Backend API (Render):** https://stagepass-api-kky1.onrender.com ([Health Check](https://stagepass-api-kky1.onrender.com/api/health))
- **GitHub Repository:** https://github.com/YashPanchalp/incubyte-event-ticket-booking

---

## Project Overview

**StagePass** solves the core problem of reliable, race-condition-free online event ticketing. Inspired by modern entertainment discovery interfaces, it lets attendees search upcoming live events, inspect real-time showtimes and seat inventory, reserve general-admission or seated passes atomically, receive unique QR-coded digital tickets with client-side PDF export, and cancel upcoming bookings safely.

### Primary Users
- **Registered Users (`USER`):** Discover and filter upcoming events, express interest, book general or seat-mapped tickets, view `My Bookings`, download A5 PDF tickets with QR codes, and cancel upcoming bookings.
- **Event Organizers / Gate Staff (`ORGANIZER`):** Verify ticket status and perform single-use venue QR check-in.
- **Administrators (`ADMIN`):** Manage event lifecycles (`draft`, `published`, `archived`), add ticket inventory, inspect bookings/users, revoke compromised user sessions, verify/check in tickets, and review simulated revenue & category analytics.

---

## Key Features

### Authentication and Authorization
- **Email/Password Registration & Login:** Normalized lowercase email lookup, duplicate rejection (`409`), and constant-time password verification via `bcryptjs` (`12` salt rounds).
- **JWT Bearer Authentication:** Stateless `HS256` JWTs with startup secret validation (`>= 32` characters), DB user hydration on every protected request, and `tokenVersion` revocation on logout or account restriction.
- **Role-Based Access Control (RBAC):** Server-side enforcement across `USER`, `ORGANIZER`, and `ADMIN` roles via `authenticate`, `authorizeRoles`, and `requireAdmin` middleware. Client-supplied roles on registration are ignored.
- **Google OAuth 2.0:** Implemented backend OAuth code exchange (`GET /api/auth/google` & `GET /api/auth/google/callback`) with signed `HS256` OAuth `state`, strict `email_verified === true` enforcement, safe relative `returnTo` validation, and dedicated `/auth/google/callback` handling on the frontend.
- **Backend Mobile OTP API:** Hashed (`HMAC-SHA256`) OTP challenge endpoints (`POST /api/auth/send-otp`, `POST /api/auth/verify-otp`) with resend cooldown and attempt limits exist and pass integration tests; the active frontend `AuthModal` presents Google OAuth + Email/Password authentication.

### Event Management
- **Upcoming Discovery & Multi-Filter Search:** Authenticated listing (`GET /api/events`) and combined search (`GET /api/events/search`) across partial `name`, `venue`, `category` (`concert`, `conference`, `sports`, `theatre`), date ranges (`startDate`/`endDate`), and price bounds (`minPrice`/`maxPrice`) with pagination.
- **Event Details & Interest Tracking:** Detailed view (`/events/:eventId`) returning upcoming/past indicators, venue details, highlights, terms, category pricing, and idempotent `POST /api/events/:id/interest` toggle.
- **Admin CRUD & Atomic Seat Restocking:** `ADMIN`-only creation, partial updates, deletion guarded against confirmed bookings (`409`), event archiving, and `POST /api/events/:id/add-seats` atomic seat addition via `$inc`.

### Ticket Booking
- **Phase 5 Direct Booking (`POST /api/events/:id/book`):** Whole-number quantity selection, past-event rejection, atomic seat reservation (`$inc` + `seatsAvailable: { $gte }`), server-side price calculation, booking history (`GET /api/bookings/me`), and transactional cancellation (`POST /api/bookings/:id/cancel`).
- **Multi-Step Show, Category & Seat Workflow (`POST /api/bookings`):** Supports show date/time selection, category-level inventory (`ticketCategories`), seat-map reservation (`BookingPage.jsx`) with automatic expired-hold cleanup (`15`-minute pending window), and `DELETE /api/bookings/:id` release.
- **Ticket, QR & PDF Generation:** Confirming a booking (`POST /api/bookings/:id/confirm`) issues a `Ticket` record with a unique `ticketNumber`, `bookingReference`, and PNG data-URL QR code (`qrcode`). Users can view confirmed tickets (`BookingSuccess.jsx`) and download formatted A5 PDF tickets client-side (`jsPDF` + `qrcode`).
- **Venue Ticket Verification & Check-In:** `GET /api/tickets/verify/:ticketNumber` (restricted to ticket owner, `ORGANIZER`, or `ADMIN`) and `POST /api/tickets/check-in/:ticketNumber` (`ADMIN`/`ORGANIZER` atomic single-use check-in).

### Admin Dashboard
- **Operational Overview (`/admin`):** Live MongoDB metrics for total events, users, bookings, tickets sold, and simulated booking value alongside recent bookings, upcoming events, and popular events.
- **Management Views:** Dedicated routes for Events (`/admin/events`, `/admin/events/new`, `/admin/events/:eventId/edit`), Bookings (`/admin/bookings` with admin cancellation), Users (`/admin/users` with `ACTIVE`/`RESTRICTED` status toggling), QR Check-In (`/admin/check-in`), and Recharts Analytics (`/admin/analytics`).

### Payment Notice
- **Simulated Confirmation Only:** Razorpay / live payment gateway integration was intentionally skipped. Booking confirmation uses server-side simulated checkout (`paymentMethod: "MOCK"`, `paymentStatus: "SIMULATED"`, `bookingStatus: "CONFIRMED"`). No real monetary transactions or external payment charges take place.

---

## Technology Stack

| Layer | Technologies & Verified Versions |
|---|---|
| **Frontend** | React `19.3.1`, Vite `8.4.0`, JavaScript ES Modules, Tailwind CSS `4.3.5` (`@tailwindcss/vite`), React Router DOM `7.18.7`, Axios `1.22.0`, Lucide React `1.91.0`, Recharts `3.11.3`, `qrcode` `1.5.4`, `jspdf` `4.2.1` |
| **Backend** | Node.js, Express `5.3.0`, JavaScript ES Modules (`"type": "module"`), `cors` `2.8.6`, `dotenv` `18.0.10`, `qrcode` `1.5.4` |
| **Database** | MongoDB Atlas (Replica Set), Mongoose `9.13.4` |
| **Authentication** | `jsonwebtoken` `9.0.3` (`HS256`), `bcryptjs` `3.0.3`, Google OAuth 2.0 (REST endpoints via Node `fetch`), Crypto HMAC-SHA256 OTPs |
| **Validation & Security** | Zod `4.6.7`, custom in-memory rate limiter (`rateLimitMiddleware.js`), HTTP hardening headers (`X-Content-Type-Options`, `X-Frame-Options`, `Referrer-Policy`, disabled `X-Powered-By`) |
| **Testing** | Vitest `5.1.2`, Supertest `7.3.2`, `@vitest/coverage-v8` `5.1.2` |
| **Development Tools** | Nodemon `3.1.14`, `oxlint` `1.94.0`, `@vitejs/plugin-react` `6.3.0`, Git |
| **Deployment** | Render (Backend Node Web Service), Vercel (Frontend Vite SPA + `vercel.json`), Netlify `_redirects` fallback, MongoDB Atlas |

---

## System Architecture

### High-Level Request & Data Flow

```mermaid
flowchart LR
    U["React 19 Frontend (Vite, Tailwind, Axios)"] -->|HTTPS JSON + Bearer JWT| G["Express App (app.js: CORS, Headers, Rate Limiter)"]
    G --> R["Express Routers (/auth, /events, /bookings, /tickets, /admin)"]
    R --> M["Middleware (authenticate, RBAC, Zod validate)"]
    M --> C["Controllers (HTTP Mapping)"]
    C --> S["Services & Utilities (Business Rules, Transactions, OAuth)"]
    S --> MD["Mongoose Models (User, Event, Booking, Ticket, OtpChallenge)"]
    MD <-->|Sessions & Atomic $inc| DB[("MongoDB Atlas Replica Set")]
```

### Authentication & Transactional Booking Flow

```mermaid
sequenceDiagram
    actor User
    participant UI as React SPA
    participant Auth as Auth & RBAC Middleware
    participant BookSvc as bookingService
    participant DB as MongoDB Atlas

    User->>UI: Sign in (Email/Password or Google OAuth)
    UI->>Auth: POST /api/auth/login (or /google/callback)
    Auth-->>UI: HS256 JWT + safe User DTO

    User->>UI: Select tickets & confirm booking
    UI->>Auth: POST /api/bookings (or POST /api/events/:id/book)
    Auth->>BookSvc: Verify JWT + hydrate DB user
    BookSvc->>DB: Start Mongoose session & transaction
    BookSvc->>DB: Event.findOneAndUpdate({_id, dateTime > now, seatsAvailable >= qty}, {$inc: -qty})
    alt Sufficient inventory & upcoming event
        BookSvc->>BookSvc: Compute totalPrice strictly on server
        BookSvc->>DB: Booking.create(..., {session}) + Ticket QR on /confirm
        DB-->>BookSvc: Commit transaction
        BookSvc-->>UI: 201 / 200 Booking & QR Ticket
    else Past event, sold out, or seat conflict
        DB-->>BookSvc: Abort & roll back seat deduction
        BookSvc-->>UI: 400 / 409 Error JSON
    end
```

---

## Project Folder Structure

```text
incubyte-event-ticket-booking/
├── backend/
│   ├── src/
│   │   ├── config/database.js           # Safe Mongoose connection helper (supports test URI override)
│   │   ├── controllers/                 # Thin Express handlers (auth, event, booking, ticket, admin)
│   │   ├── middleware/                  # authenticate, authorizeRoles, requireAdmin, validate, rateLimitMiddleware
│   │   ├── models/                      # Mongoose schemas & indexes (User, Event, Booking, Ticket, OtpChallenge)
│   │   ├── routes/                      # Express router definitions (mounted at /api/*)
│   │   ├── seeds/                       # adminSeed.js (secure env-driven admin) & seedData.js (24 sample events)
│   │   ├── services/                    # Business rules, transactions, Google OAuth, OTPs, QR tickets, analytics
│   │   ├── utils/                       # calculateBookingPrice.js, createHttpError.js, transaction.js
│   │   ├── validators/                  # Zod schemas (auth, event, booking, admin media sanitization)
│   │   ├── app.js                       # Express app, headers, CORS, route mounting, centralized error handler
│   │   └── server.js                    # Startup JWT_SECRET check, DB connect, HTTP server listener
│   ├── tests/                           # 23 Vitest unit, integration, concurrency, and security test files
│   ├── .env.example                     # Backend environment variable template
│   ├── package.json
│   └── vitest.config.js                 # Sequential Vitest execution config (node env)
├── frontend/
│   ├── public/
│   │   ├── _redirects                   # Netlify-compatible SPA fallback rule
│   │   └── assets/events/               # Local topic-matched event banner artwork
│   ├── src/
│   │   ├── components/
│   │   │   ├── admin/                   # AdminSidebar, AdminHeader, StatCard, EventTable, BookingTable, UserTable, AdminChart
│   │   │   ├── auth/                    # AuthModal, AuthOptions, EmailLoginForm, GoogleLoginButton
│   │   │   ├── banners/                 # BannerCarousel, PromotionalBanner
│   │   │   ├── booking/                 # ShowDate/Time selectors, TicketCategoryCard, SeatSelection, MockPaymentConfirm, TicketQRCode
│   │   │   ├── categories/              # CategorySection, CategoryCarousel, CategoryCard
│   │   │   ├── common/                  # Button, Loader, Modal, SectionHeading, PlaceholderPage
│   │   │   ├── event-details/           # EventBanner, EventInfo, EventMetadata, BookingCard, EventDescription, VenueInformation
│   │   │   ├── events/                  # EventSection, EventCarousel, EventCard, EventSkeleton
│   │   │   ├── featured/                # FeaturedSection, FeaturedEventCard
│   │   │   └── layout/                  # Header, MainNavbar, SecondaryNavbar, SearchBar, LocationSelector, MobileMenu
│   │   ├── context/                     # AuthContext & LocationContext providers
│   │   ├── hooks/                       # useAuth, useEvents, useEventDetails, useLocationContext
│   │   ├── layouts/                     # MainLayout & AdminLayout
│   │   ├── pages/                       # Home, CategoryEvents, SearchResultsPage, EventDetails, BookingPage, BookingSuccess, MyBookings, MyAccount, Admin*
│   │   ├── routes/ProtectedRoute.jsx    # Auth & role route guard
│   │   ├── services/                    # Axios instance (api.js) & API modules (auth, event, booking, ticket, admin)
│   │   ├── styles/                      # globals.css & tokens.css (BookMyShow-inspired palette)
│   │   ├── utils/                       # eventHelpers.js, navigation.js, tokenUtils.js
│   │   ├── App.jsx                      # React Router routes with React.lazy code splitting
│   │   └── main.jsx
│   ├── .env.example                     # Frontend environment variable template
│   ├── package.json
│   ├── vercel.json                      # Vercel SPA rewrite configuration
│   └── vite.config.js
├── prompts/                             # Phase-by-phase AI engineering & audit logs
├── screenshots/                         # Captured live UI & admin screenshots
├── DEPLOYMENT.md                        # Step-by-step MongoDB Atlas + Render + Vercel deployment guide
└── README.md
```

---

## Database Design

All models are defined in [backend/src/models/](file:///c:/Users/776ya/Home/Desktop/incubyte-event-ticket-booking/backend/src/models) using Mongoose schemas with timestamps enabled.

### 1. `User` ([User.js](file:///c:/Users/776ya/Home/Desktop/incubyte-event-ticket-booking/backend/src/models/User.js))
- **Purpose:** Stores user identities across local email/password, Google OAuth, and mobile OTP providers.
- **Key Fields:** `name` (`minlength: 2, maxlength: 100`), `email` (`lowercase, trim`, regex-validated, required unless `phone`), `phone` (E.164 regex), `googleId`, `authProvider` (`"local" | "google" | "mobile"`), `password` (`minlength: 8, select: false`), `role` (`"USER" | "ADMIN" | "ORGANIZER"`, default `"USER"`), `status` (`"ACTIVE" | "RESTRICTED"`, default `"ACTIVE"`), `tokenVersion` (`select: false`, default `0`).
- **Indexes:** `{ email: 1 }` (`unique, sparse`), `{ phone: 1 }` (`unique, sparse`), `{ googleId: 1 }` (`unique, sparse`).

### 2. `Event` ([Event.js](file:///c:/Users/776ya/Home/Desktop/incubyte-event-ticket-booking/backend/src/models/Event.js))
- **Purpose:** Stores event catalog items, inventory, showtimes, optional multi-tier pricing, seat-map layout, and user interest references.
- **Key Fields:** `eventCode` (`required, uppercase, trim`), `name` (`2–150` chars), `venue` (`required`), `address`, `city`, `category` (`"concert" | "conference" | "sports" | "theatre"`), `bookingType` (`"general" | "seated"`, default `"general"`), `status` (`"draft" | "published" | "archived"`, default `"published"`), `dateTime` (`required Date`), `salesStartDate`, `salesEndDate`, `ticketPrice` (`min: 0`), `seatsAvailable` (`min: 0`, integer validator), `maxTicketsPerBooking` (`1–20`, default `10`), `shows[]`, `ticketCategories[]`, `seatLayout`, `posterUrl`, `bannerUrl`, `interestedUsers[]` (`ObjectId` ref `User`).
- **Indexes:** `{ eventCode: 1 }` (`unique`), `{ status: 1, dateTime: 1 }`, `{ category: 1, dateTime: 1 }`, `{ dateTime: 1 }`.

### 3. `Booking` ([Booking.js](file:///c:/Users/776ya/Home/Desktop/incubyte-event-ticket-booking/backend/src/models/Booking.js))
- **Purpose:** Persists reservations, backend-calculated prices at booking time, assigned seats, simulated confirmation state, and cancellations.
- **Relationships:** `user` (`ObjectId`, ref `User`, required), `event` (`ObjectId`, ref `Event`, required).
- **Key Fields:** `tickets` (`min: 1`, integer validator), `totalPrice` (`min: 0`), `showDate`, `showTime`, `ticketSelections[]`, `selectedSeats[]`, `priceBreakdown` (`subtotal`, `convenienceFee`, `taxAmount`, `total`), `reservationState` (`"pending" | "confirmed" | "expired" | "cancelled"`), `expiresAt`, `status` (`"confirmed" | "cancelled"`, default `"confirmed"`), `paymentMethod` (`"NONE" | "MOCK"`), `paymentStatus` (`"unpaid" | "SIMULATED" | "refunded"`), `bookingStatus` (`"PENDING" | "CONFIRMED" | "CANCELLED"`), `bookedAt`, `confirmedAt`, `cancelledAt`, `ticketNumber`, `qrCodeData`.
- **Indexes:** `{ user: 1, bookedAt: -1 }`, `{ event: 1, status: 1 }`, `{ reservationState: 1, expiresAt: 1 }`, partial unique `{ ticketNumber: 1 }`, and partial unique seat hold index `{ event: 1, showDate: 1, showTime: 1, selectedSeats: 1 }` where `status: "confirmed"` and `"selectedSeats.0": { $exists: true }`.

### 4. `Ticket` ([Ticket.js](file:///c:/Users/776ya/Home/Desktop/incubyte-event-ticket-booking/backend/src/models/Ticket.js))
- **Purpose:** Stores issued digital passes generated on booking confirmation (`MOCK`/`SIMULATED`).
- **Relationships:** `booking` (`ObjectId`, ref `Booking`), `user` (`ObjectId`, ref `User`), `event` (`ObjectId`, ref `Event`), `checkedInBy` (`ObjectId`, ref `User`).
- **Key Fields:** `ticketNumber` (`uppercase`), `bookingReference`, `qrCode` (PNG data URL), `qrPayload`, `status` (`"ACTIVE" | "CHECKED_IN" | "CANCELLED"`), `issuedAt`, `checkedInAt`.
- **Indexes:** `{ ticketNumber: 1 }` (`unique`), `{ booking: 1 }` (`unique`), `{ user: 1, issuedAt: -1 }`, `{ event: 1, status: 1 }`.

### 5. `OtpChallenge` ([OtpChallenge.js](file:///c:/Users/776ya/Home/Desktop/incubyte-event-ticket-booking/backend/src/models/OtpChallenge.js))
- **Purpose:** Tracks backend OTP hashes, verification attempts, cooldowns, and rate limits per E.164 phone number.
- **Indexes:** `{ phone: 1 }` (`unique`), `{ expiresAt: 1 }` (TTL index `expireAfterSeconds: 0`).

---

## Business Logic and Important Rules

| Assessment Rule | Actual Implementation & Source Reference |
|---|---|
| **1. Event codes must be unique** | Normalized via `uppercase: true` + `trim: true` in [Event.js](file:///c:/Users/776ya/Home/Desktop/incubyte-event-ticket-booking/backend/src/models/Event.js#L55-L60) with unique index `{ eventCode: 1 }` (`L229`). Duplicate inserts/updates catch Mongo `11000` and return HTTP `409` in `createEvent` / `updateEvent` ([eventService.js](file:///c:/Users/776ya/Home/Desktop/incubyte-event-ticket-booking/backend/src/services/eventService.js#L62-L65)). |
| **2. Ticket quantity must be an integer >= 1** | Enforced by Zod `.int().min(1)` in `createBookingSchema` / `categorySelectionItemSchema` ([bookingValidator.js](file:///c:/Users/776ya/Home/Desktop/incubyte-event-ticket-booking/backend/src/validators/bookingValidator.js#L11-L18)), Mongoose integer validator ([Booking.js](file:///c:/Users/776ya/Home/Desktop/incubyte-event-ticket-booking/backend/src/models/Booking.js)), and `Number.isInteger` checks in `bookTickets` / `calculateBookingPrice`. |
| **3. Booking must not exceed available seats** | Atomic query filter `seatsAvailable: { $gte: tickets }` paired with `{ $inc: { seatsAvailable: -tickets } }` inside `bookTickets` ([bookingService.js](file:///c:/Users/776ya/Home/Desktop/incubyte-event-ticket-booking/backend/src/services/bookingService.js#L609-L617)), plus category & `selectedSeats` conflict checks in `createStep7Booking`. |
| **4. Past events cannot be booked** | Query precondition `dateTime: { $gt: now }` in `bookTickets` (`L612`) and explicit `new Date(event.dateTime) <= now` check in `createStep7Booking` (`L453`) throw `400 "Cannot book tickets for a past event"`. Also validates `status` (`"draft"`/`"archived"`) and sales window dates. |
| **5. Total price calculated on backend using price at booking time** | Strict schemas reject client-sent `totalPrice`/`userId`/`status`. `bookTickets` computes `updatedEvent.ticketPrice * tickets` (`L653`). Multi-step `createStep7Booking` calls `calculateBookingPrice()` (`subtotal` + `5%` convenience fee + `18%` tax on fee), and `confirmBookingWithTicket` re-reads database totals before confirming. |
| **6. Booking retains user, event, tickets, totalPrice, date, status** | Stored on [Booking.js](file:///c:/Users/776ya/Home/Desktop/incubyte-event-ticket-booking/backend/src/models/Booking.js) (`user`, `event`, `tickets`, `totalPrice`, `bookedAt`, `status`, plus `priceBreakdown`, `ticketSelections`, `cancelledAt`). Because `totalPrice` is persisted as a snapshot, admin price updates (`adminService.updateAdminEvent`) do not alter past bookings. |
| **7. Only the booking owner can cancel** | `cancelBooking` verifies `booking.user.toString() === requesterId` ([bookingService.js](file:///c:/Users/776ya/Home/Desktop/incubyte-event-ticket-booking/backend/src/services/bookingService.js#L738-L740)) and returns `403` otherwise. *(Admin portal separately offers `POST /api/admin/bookings/:id/cancel` guarded by `requireAdmin`.)* |
| **8. Cancellation allowed only before event starts** | `cancelBooking` verifies `event.dateTime <= new Date()` (`L752-L754`) and throws `400 "Cannot cancel booking for a past event"`. |
| **9. A booking cannot be cancelled twice** | Guarded with `if (booking.status === "cancelled")` (`L742`) AND conditional atomic `Booking.findOneAndUpdate({ _id: bookingId, user: requesterId, status: "confirmed" }, { status: "cancelled", ... })` (`L757-L770`) returning `409` on concurrent double-cancel attempts. |
| **10. Cancelled tickets restored to inventory** | Inside the same transaction as cancellation, `Event.findByIdAndUpdate` restores exact `booking.tickets` (and category inventory if category-booked) via `$inc` (`L786-L800`) and marks any issued `Ticket` as `"CANCELLED"`. |
| **11. Concurrent bookings must not oversell** | Both `bookTickets` and `createStep7Booking` execute inside `runInTransaction` ([transaction.js](file:///c:/Users/776ya/Home/Desktop/incubyte-event-ticket-booking/backend/src/utils/transaction.js)) using conditional `$inc` predicates and partial unique seat-hold indexes (`11000` -> `409`). Failed booking writes abort the session and roll back deducted seats automatically. |

> **Honest Implementation Notes:**
> - **Authenticated Event Listing:** All `/api/events` and `/api/events/search` endpoints enforce `authenticate` (`401` without JWT), matching the Phase 4 test contract in `tests/events.test.js`. Unauthenticated visitors on the frontend see the static homepage layout until authenticated requests run.
> - **Legacy & Multi-Step Coexistence:** Both Phase 5 direct booking (`POST /api/events/:id/book`) and Step 7 reservation + simulated confirmation (`POST /api/bookings` -> `POST /api/bookings/:id/confirm`) are active and tested. Direct Phase 5 bookings skip convenience fee/tax (`ticketPrice * tickets`), whereas Step 7 bookings apply category pricing + `5%` fee + `18%` tax via [calculateBookingPrice.js](file:///c:/Users/776ya/Home/Desktop/incubyte-event-ticket-booking/backend/src/utils/calculateBookingPrice.js).

---

## API Documentation

Base URL: `/api` (e.g., `http://localhost:5000/api` or `https://stagepass-api-kky1.onrender.com/api`). All error responses follow `{ "success": false, "message": "..." }`.

### Health & Authentication

| Method | Endpoint | Purpose | Auth Required | Role | Request Body / Query | Expected Response |
|---|---|---|---|---|---|---|
| `GET` | `/api/health` | Service health check | No | Public | — | `200 { success, message }` |
| `GET` | `/api/auth/providers` | Supported auth options | No | Public | — | `200 { success, data: { email, google } }` |
| `POST` | `/api/auth/register` | Register a user account | No *(rate-limited)* | Public | `{ name, email, password }` | `201 { success, message, data: user }` |
| `POST` | `/api/auth/login` | Authenticate user & get JWT | No *(rate-limited)* | Public | `{ email, password }` | `200 { success, message, data: { token, user } }` |
| `POST` | `/api/auth/logout` | Invalidate active tokens | Yes (`Bearer`) | Any | — | `200 { success, message }` |
| `GET` | `/api/auth/me` | Current user profile | Yes (`Bearer`) | Any | — | `200 { success, data: user }` |
| `GET` | `/api/auth/google` | Redirect to Google OAuth | No | Public | `?returnTo=/...` | `302` redirect to Google |
| `GET` | `/api/auth/google/callback` | Google OAuth callback | No | Public | `?code=...&state=...` | `302` redirect to client with JWT |
| `POST` | `/api/auth/send-otp` | Request mobile OTP challenge | No *(rate-limited)* | Public | `{ phone }` (E.164) | `200 { success, message, data }` |
| `POST` | `/api/auth/verify-otp` | Verify OTP & receive JWT | No *(rate-limited)* | Public | `{ phone, otp }` | `200 { success, message, data: { token, user } }` |

### Events

| Method | Endpoint | Purpose | Auth Required | Role | Request Body / Query | Expected Response |
|---|---|---|---|---|---|---|
| `GET` | `/api/events` | Upcoming published events | Yes (`Bearer`) | Any | `?page=1&limit=10` | `200 { success, data: Event[], pagination }` |
| `GET` | `/api/events/search` | Search & filter upcoming events | Yes (`Bearer`) | Any | `?name&venue&category&startDate&endDate&minPrice&maxPrice&page&limit` | `200 { success, data: Event[], pagination }` |
| `GET` | `/api/events/:id` | Single event details | Yes (`Bearer`) | Any | Param `id` (`ObjectId`) | `200 { success, data: EventDTO }` |
| `POST` | `/api/events/:id/interest` | Toggle user event interest | Yes (`Bearer`) | Any | Param `id` (`ObjectId`) | `200 { success, data: { interestedCount, isInterested } }` |
| `POST` | `/api/events` | Create event | Yes (`Bearer`) | `ADMIN` | `{ eventCode, name, venue, category, dateTime, ticketPrice, seatsAvailable }` | `201 { success, message, data: Event }` |
| `PUT` | `/api/events/:id` | Partial event update | Yes (`Bearer`) | `ADMIN` | Any updatable event fields | `200 { success, message, data: Event }` |
| `DELETE` | `/api/events/:id` | Delete event (unless confirmed bookings exist) | Yes (`Bearer`) | `ADMIN` | Param `id` (`ObjectId`) | `200 { success, message }` or `409` |
| `POST` | `/api/events/:id/add-seats` | Atomically add seats (`$inc`) | Yes (`Bearer`) | `ADMIN` | `{ seats }` (`int >= 1`) | `200 { success, message, data: Event }` |

### Bookings & Tickets

| Method | Endpoint | Purpose | Auth Required | Role | Request Body / Query | Expected Response |
|---|---|---|---|---|---|---|
| `POST` | `/api/events/:id/book` | Direct Phase 5 transactional booking | Yes (`Bearer`) | Any | `{ tickets }` (`int >= 1`) | `201 { success, message, data: Booking }` |
| `GET` | `/api/bookings/me` | Paginated booking history | Yes (`Bearer`) | Any | `?status=confirmed\|cancelled&page&limit` | `200 { success, data: Booking[], pagination }` |
| `POST` | `/api/bookings/:id/cancel` | Cancel own booking (`POST` / `PATCH` / `DELETE /:id`) | Yes (`Bearer`) | Owner | Param `id` (`ObjectId`) | `200 { success, message, data: Booking }` |
| `GET` | `/api/bookings/availability/:eventId` | Show/category/seat availability | Yes (`Bearer`) | Any | Param `eventId` | `200 { success, data: availability }` |
| `POST` | `/api/bookings/validate` | Server-side price calculation | Yes (`Bearer`) | Any | `{ eventId, showDate, showTime, selections, selectedSeats }` | `200 { success, data: validationSummary }` |
| `POST` | `/api/bookings` | Create pending reservation hold | Yes (`Bearer`) | Any | `{ eventId, showDate, showTime, selections, selectedSeats }` | `201 { success, message, data: Booking }` |
| `POST` | `/api/bookings/:id/confirm` | Simulated confirm + issue QR ticket | Yes (`Bearer`) | Owner | `{}` | `200 { success, message, data: { booking, ticket } }` |
| `GET` | `/api/bookings/my-bookings` | Grouped user bookings + tickets | Yes (`Bearer`) | Any | `?status&page&limit` | `200 { success, data, pagination }` |
| `GET` | `/api/bookings/:id` | Get booking by ID | Yes (`Bearer`) | Owner / `ADMIN` | Param `id` (`ObjectId`) | `200 { success, data: Booking }` |
| `GET` | `/api/tickets/booking/:bookingId` | Fetch booking and issued QR ticket | Yes (`Bearer`) | Owner / `ADMIN` | Param `bookingId` | `200 { success, data: { booking, ticket } }` |
| `GET` | `/api/tickets/verify/:ticketNumber` | Verify ticket status | Yes (`Bearer`) *(rate-limited)* | Owner / `ORGANIZER` / `ADMIN` | Param `ticketNumber` | `200 { success, data: verification }` |
| `POST` | `/api/tickets/check-in/:ticketNumber` | Single-use venue QR check-in | Yes (`Bearer`) *(rate-limited)* | `ORGANIZER` / `ADMIN` | Param `ticketNumber` | `200 { success, message, data: ticket }` |

### Admin Management & Analytics (`/api/admin`)

All `/api/admin/*` routes require `authenticate` + `requireAdmin` (`ADMIN` role only).

| Method | Endpoint | Purpose | Query / Body |
|---|---|---|---|
| `GET` | `/api/admin/dashboard` | KPIs, recent bookings, upcoming/popular events, overview charts | — |
| `GET` | `/api/admin/events` | Paginated admin event catalog (all statuses) | `?search&category&status&timeScope&page&limit` |
| `POST` | `/api/admin/events` | Full event creation with shows, categories, seat layout, safe media URLs | Event payload (Zod-validated) |
| `PUT` | `/api/admin/events/:id` | Update admin event while preserving historical booking snapshots | Partial event payload |
| `DELETE` | `/api/admin/events/:id` | Delete or `?archive=true` event | `?archive=true` |
| `GET` | `/api/admin/bookings` | Search & filter all customer bookings | `?search&status&page&limit` |
| `POST` | `/api/admin/bookings/:id/cancel` | Transactional admin booking cancellation & inventory restore | Param `id` |
| `GET` | `/api/admin/users` | Paginated user directory with filters | `?search&role&status&page&limit` |
| `GET` | `/api/admin/users/:id` | Single user profile & booking history | Param `id` |
| `PATCH` | `/api/admin/users/:id/status` | Set `"ACTIVE"` or `"RESTRICTED"` (increments `tokenVersion` on restriction) | `{ status }` |
| `GET` | `/api/admin/analytics/*` | `/overview`, `/bookings`, `/events`, `/categories` aggregations | Optional `?limit=` on `/events` |

### Example Request & Response Payloads

<details>
<summary>Expand API Payload Examples (Register, Create Event, Direct Book, Cancel)</summary>

**1. `POST /api/auth/register`**
```json
// Request
{
  "name": "Aarav Mehta",
  "email": "aarav@example.com",
  "password": "StrongPassword123"
}

// Response (201 Created)
{
  "success": true,
  "message": "User registered successfully",
  "data": {
    "id": "67c100a4...",
    "name": "Aarav Mehta",
    "email": "aarav@example.com",
    "role": "USER",
    "status": "ACTIVE"
  }
}
```

**2. `POST /api/events` (`ADMIN` Bearer Token)**
```json
// Request
{
  "eventCode": "CON-2026-01",
  "name": "Acoustic Monsoon Live",
  "venue": "Sayajirao Nagargruh, Vadodara",
  "category": "concert",
  "dateTime": "2027-05-15T19:00:00.000Z",
  "ticketPrice": 799,
  "seatsAvailable": 200
}

// Response (201 Created)
{
  "success": true,
  "message": "Event created successfully",
  "data": {
    "_id": "67c101b8...",
    "eventCode": "CON-2026-01",
    "name": "Acoustic Monsoon Live",
    "ticketPrice": 799,
    "seatsAvailable": 200
  }
}
```

**3. `POST /api/events/:id/book`**
```json
// Request
{ "tickets": 2 }

// Response (201 Created)
{
  "success": true,
  "message": "Tickets booked successfully",
  "data": {
    "_id": "67c102f9...",
    "user": "67c100a4...",
    "event": "67c101b8...",
    "tickets": 2,
    "totalPrice": 1598,
    "status": "confirmed"
  }
}
```

**4. `POST /api/bookings/:id/cancel`**
```json
// Response (200 OK)
{
  "success": true,
  "message": "Booking cancelled successfully",
  "data": {
    "_id": "67c102f9...",
    "status": "cancelled",
    "cancelledAt": "2026-12-13T01:15:00.000Z"
  }
}
```

</details>

---

## Local Installation and Setup

### 1. Prerequisites
- Node.js **20+** and npm
- MongoDB Atlas replica-set cluster (or MongoDB replica set with transaction support)
- Git

### 2. Clone Repository
```bash
git clone https://github.com/YashPanchalp/incubyte-event-ticket-booking.git
cd incubyte-event-ticket-booking
```

### 3. Install Backend Dependencies
```bash
cd backend
npm install
```

### 4. Install Frontend Dependencies
```bash
cd ../frontend
npm install
```

### 5. Configure Environment Variables
```bash
# Backend environment
cp backend/.env.example backend/.env

# Frontend environment
cp frontend/.env.example frontend/.env
```
Edit `backend/.env` with your MongoDB Atlas SRV credentials and a strong `>= 32`-character `JWT_SECRET`.

### 6. Connect MongoDB Atlas & Seed Initial Data
Verify your local IP is allowlisted in **MongoDB Atlas -> Security -> Network Access**, then optionally seed demo events and an admin user:
```bash
cd backend
npm run seed
npm run seed:admin
```

### 7. Start Backend Server
```bash
cd backend
npm run dev       # Development (nodemon src/server.js)
# or: npm start   # Production (node src/server.js)
```
Expected console output:
```text
MongoDB connected successfully
Backend running on port 5000
```

### 8. Start Frontend Development Server
```bash
cd frontend
npm run dev
```

### 9. Access Application Locally
- **Frontend UI:** `http://localhost:5173`
- **Backend API Health:** `http://localhost:5000/api/health`

<details>
<summary>Verified .env.example Templates (Backend & Frontend)</summary>

**`backend/.env.example`**
```env
PORT=5000
MONGODB_URI=mongodb+srv://<username>:<password>@<cluster>.mongodb.net/<database>
MONGODB_TEST_URI=mongodb+srv://<username>:<password>@<cluster>.mongodb.net/<test_database>
JWT_SECRET=replace-with-a-long-random-secret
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

**`frontend/.env.example`**
```env
VITE_API_BASE_URL=http://localhost:5000/api
```

</details>

---

## Environment Variables

### Backend Secrets & Server Configuration (`backend/.env` — never exposed to browser)

| Name | Purpose | Required / Optional | Example Placeholder |
|---|---|---|---|
| `PORT` | HTTP server listening port | Optional (default `5000`) | `5000` |
| `MONGODB_URI` | Primary MongoDB Atlas replica-set URI | **Required** | `mongodb+srv://user:pass@cluster.mongodb.net/stagepass` |
| `MONGODB_TEST_URI` | Isolated Atlas database URI for Vitest integration suites | **Required for tests** | `mongodb+srv://user:pass@cluster.mongodb.net/stagepass_test` |
| `JWT_SECRET` | Secret signing key for `HS256` JWTs (startup fails if `< 32` chars) | **Required** | `replace-with-at-least-32-character-secret` |
| `JWT_EXPIRES_IN` | JWT token expiration duration | Optional (default `"1d"`) | `1d` |
| `CORS_ORIGIN` | Allowed frontend origin(s), comma-separated (`*` stripped in prod) | Optional (default `http://localhost:5173`) | `https://frontend-eight-bice-66.vercel.app` |
| `CLIENT_URL` | Frontend redirect origin after Google OAuth callback | Optional (falls back to `CORS_ORIGIN`) | `https://frontend-eight-bice-66.vercel.app` |
| `GOOGLE_CLIENT_ID` | Google Cloud OAuth 2.0 Client ID | Optional (enables Google Sign-In) | `<google-client-id>.apps.googleusercontent.com` |
| `GOOGLE_CLIENT_SECRET` | Google Cloud OAuth 2.0 Client Secret | Optional (enables Google Sign-In) | `<google-client-secret>` |
| `GOOGLE_REDIRECT_URI` | Backend Google OAuth callback URL | Optional (default localhost callback) | `https://stagepass-api-kky1.onrender.com/api/auth/google/callback` |
| `OTP_SECRET` | Dedicated HMAC key for OTP hashing (falls back to `JWT_SECRET`) | Optional | `<otp-hmac-secret>` |
| `ADMIN_EMAIL` | Target email for `npm run seed:admin` | Optional (default `admin@stagepass.dev`) | `admin@stagepass.dev` |
| `ADMIN_PASSWORD` | Password (`>= 8` chars) used by `npm run seed:admin` | **Required for seed:admin** | `<strong-admin-password>` |
| `ADMIN_NAME` | Display name for seeded admin account | Optional (default `StagePass Admin`) | `StagePass Admin` |
| `NODE_ENV` | Runtime mode (`development`, `test`, `production`) | Optional | `production` |

### Frontend Build-Time Variables (`frontend/.env` — bundled into client JS)

| Name | Purpose | Required / Optional | Example Placeholder |
|---|---|---|---|
| `VITE_API_BASE_URL` | Base REST API URL read by `frontend/src/services/api.js` | **Required in prod** (default `http://localhost:5000/api`) | `https://stagepass-api-kky1.onrender.com/api` |

> **Security Separation:** Never prefix database URIs, JWT signing keys, or OAuth secrets with `VITE_`. Only `VITE_*` variables are exposed to the browser bundle at Vite build time.

---

## Testing and TDD

### Red–Green–Refactor Workflow
StagePass was developed iteratively following TDD practices:
1. **Red:** Write failing Vitest unit/integration tests for models, Zod validators, auth guards, event search/CRUD, booking concurrency, and security edge cases before implementation.
2. **Green:** Implement the minimal Mongoose schemas, transactional services, middleware, and controllers required for the suite to pass against real MongoDB Atlas test databases.
3. **Refactor:** Extract shared helpers (`transaction.js`, `createHttpError.js`, `calculateBookingPrice.js`, `rateLimitMiddleware.js`) and re-run the full suite to ensure zero regressions.

### Test & Quality Commands
```bash
# Backend automated test suite (Vitest 5.1.2 + Supertest 7.3.2, sequential mode)
cd backend
npm test              # Runs vitest run
npm run test:watch    # Watch mode during local TDD
npm run test:coverage # Runs Vitest with @vitest/coverage-v8

# Frontend static lint and production bundle verification
cd frontend
npm run lint          # Runs oxlint across src/
npm run build         # Builds production dist/ bundle via Vite
```

### Verified Automated Test Suite Breakdown (`23` Files — `253` Tests)

| Category | Test Files | Scenarios Verified |
|---|---|---|
| **Health & DB** | `health.test.js` (2), `database.test.js` (3), `database.integration.test.js` (4) | API JSON health/404, safe error handling on bad Mongo URI, duplicate user email/eventCode DB uniqueness |
| **Models & Validators** | `user.test.js` (9), `event.test.js` (18), `booking.test.js` (11), `eventValidator.test.js` (7), `bookingValidator.test.js` (19), `calculateBookingPrice.test.js` (5) | Required fields, enum enforcement, negative/fractional prices & seats, server fee/tax calculation |
| **Auth, RBAC & OAuth** | `auth.test.js` (19), `authService.test.js` (7), `authorization.test.js` (8), `auth.step5.test.js` (5), `auth.google.test.js` (4) | Bcrypt hashing, ignored client roles, deleted/restricted user rejection, Google callback & missing-env `503`, OTP expiry/cooldown & logout token invalidation |
| **Events** | `eventService.test.js` (16), `events.test.js` (47), `eventDetails.step6.test.js` (5) | `ADMIN` CRUD, duplicate `eventCode` `409`, past-event exclusion, regex-safe search filters, pagination, `add-seats` `$inc`, confirmed booking delete guard `409`, interest toggle |
| **Bookings & Tickets** | `bookingService.test.js` (17), `bookings.test.js` (19), `booking.step7.test.js` (9), `ticketConfirmation.step8.test.js` (6) | Past-event & oversell rejection, concurrent booking atomicity, no orphan bookings, owner-only cancel, double-cancel `409`, expired hold release, simulated confirmation + QR + atomic venue check-in |
| **Admin & Security** | `admin.step9.test.js` (5), `security.step10.test.js` (8) | Admin CRUD/restrictions/analytics, missing `X-Powered-By` + hardening headers, cross-user `/api/tickets/verify` `403` guard, XSS `javascript:`/`svg` media rejection, `429` rate limiters, unverified Google profile rejection, NoSQL operator rejection |

### Latest Observed Verification Results

- **Backend (`cd backend && npm test`):**
  ```text
  Test Files  23 passed (23)
       Tests  253 passed (253)
    Duration  96.45s
  ```
- **Frontend (`cd frontend && npm run lint && npm run build`):**
  - `oxlint`: `Found 0 warnings and 0 errors` (`97 files` checked).
  - `vite build`: `dist/` built cleanly in `1.80s` (`index` main chunk `436.84 kB` / `132.16 kB` gzip; lazy-loaded route chunks for Admin charts & Booking/PDF tools).
- *(Note: Code coverage percentages from `npm run test:coverage` were not executed in the final check, so exact coverage percentages are intentionally omitted.)*

---

## Screenshots and Demo

- **Live Deployed Demo:** https://frontend-eight-bice-66.vercel.app
- **API Endpoint:** https://stagepass-api-kky1.onrender.com/api/health

### Homepage & Event Discovery
![StagePass Homepage Hero & Banners](./screenshots/homepage.jpg)

![Recommended Events & Best of Live Events](./screenshots/homepage-recommended.jpg)

### Category Filtering & City Location Selector
![Music Shows Category Filters & City Selector](./screenshots/event-listing.jpg)

### Event Details & Booking Entry
![Event Details Page - AR Rahman Wonderment Tour Live](./screenshots/event-details.jpg)

### Booking Review, Simulated Checkout & QR / PDF E-Ticket
![Booking Summary & Price Breakdown Review](./screenshots/booking-review.png)

![Reservation Hold & Simulated Payment Confirmation](./screenshots/booking-checkout-simulated.png)

![Confirmed Digital Event Ticket with Scannable QR Code](./screenshots/booking-confirmed-qr.png)

![Downloaded A5 PDF E-Ticket](./screenshots/ticket-pdf.png)

### Authentication Modal (Google OAuth + Email/Password)
![Get Started Sign-In Modal](./screenshots/login-modal.jpg)

### Admin Dashboard, Management & Gate Check-In
![Admin Operations Dashboard & Analytics Charts](./screenshots/admin-dashboard.png)

![Admin Events & Ticket Inventory Table](./screenshots/admin-events.jpg)

![Admin Create New Event Form](./screenshots/admin-create-event.png)

![Admin Bookings Management & Simulated Totals](./screenshots/admin-bookings.jpg)

![Admin User Management & Account Status Control](./screenshots/admin-users.png)

![Admin QR Ticket Verification & Gate Check-In](./screenshots/admin-gate-checkin.png)

*(Additional customer screens such as the `My Bookings` history view can also be added to `./screenshots/` if desired.)*

---

## Deployment

StagePass is deployed across **Vercel (Frontend)**, **Render (Backend)**, and **MongoDB Atlas (Database)**. See [DEPLOYMENT.md](./DEPLOYMENT.md) for the complete click-by-click setup walkthrough.

- **Frontend (Vercel):** Deployed from `frontend/` (`npm run build` -> `dist/`). [frontend/vercel.json](./frontend/vercel.json) rewrites all client routes (`/(.*) -> /index.html`) so page refreshes on `/events/:id`, `/my-bookings`, `/admin`, and `/auth/google/callback` resolve cleanly. Communicates with Render via `VITE_API_BASE_URL`.
- **Backend (Render):** Deployed from `backend/` (`npm install`, `npm start`), connected to MongoDB Atlas via `MONGODB_URI`. `app.set("trust proxy", 1)` ensures accurate client IP rate limiting behind Render's proxy, and production CORS strips wildcard `*` origins in favor of explicit `CORS_ORIGIN`.
- **Google OAuth Production Wiring:** Render sets `GOOGLE_REDIRECT_URI=https://stagepass-api-kky1.onrender.com/api/auth/google/callback` and `CLIENT_URL=https://frontend-eight-bice-66.vercel.app`, matching the Authorized JavaScript Origins and Redirect URIs in Google Cloud Console.
- **Hosting Limitations:** Render's free web tier spins down after ~15 minutes of inactivity, causing a ~30–50 second cold-start delay on the initial API request after idle periods. In-memory rate limits reset on service restart/redeploy.

---

# My AI Usage

### 1. Tools Used
- **Antigravity IDE - Coding Assistant & ChatGPT and Cluade for initital designn:** Used as interactive pair-programming, architecture planning, TDD scaffolding, security auditing, and debugging partners across development phases.

### 2. How AI Was Used
- **Understanding Assessment Requirements:** Breaking down Incubyte TDD kata constraints, required REST contracts, concurrency rules, and visual reference requirements into incremental milestones.
- **Planning Application Architecture:** Designing the clean Express layering (`routes -> middleware -> controllers -> services -> models`) and React modular component layout.
- **Generating Initial Boilerplate:** Scaffolding Mongoose models, Zod validators, Tailwind tokens, and reusable React UI components (`Button`, `Modal`, `EventCard`, `AdminChart`).
- **Creating Test Cases:** Drafting comprehensive Vitest + Supertest integration tests for edge cases including concurrent seat reservations, double cancellation `409` guards, RBAC checks, and security regressions.
- **Debugging Errors:** Resolving MongoDB Atlas SRV connection/auth issues, Windows Vitest hook timeouts, `bookingService` transaction mock contracts, Vercel build warnings via lazy chunking, Render CORS mismatches, and Google OAuth `redirect_uri_mismatch`.
- **Reviewing Business Logic & UI:** Conducting targeted reviews for race conditions, XSS vectors, responsive viewport behavior, and documentation accuracy.

### 3. Human Review and Responsibility
All AI-suggested code, schemas, database indexes, security rules, and UI changes were manually reviewed, adapted, and validated by running automated tests (`253` backend Vitest specs against MongoDB Atlas), running `oxlint` and `vite build`, verifying endpoints manually, and testing live Render/Vercel/Google OAuth deployment flows. AI output was treated as an assistant rather than an autonomous authority; several subtle mismatches (such as strict unit-test mock shapes, fastify-vs-express URL mismatches on Render, and CORS origin formatting) were identified and resolved through direct verification.

### 4. Impact on Workflow
Using AI accelerated boilerplate setup, test matrix coverage, and systematic security/architecture audits while keeping focus on domain correctness and TDD feedback loops. It also reinforced the discipline of verifying every generated endpoint, schema field, and test claim directly against running code and test output instead of assuming correctness.

---

## Git Workflow and Development Practices

The Git history (`git log --oneline`) reflects incremental, feature-scoped commits progressing from foundation through backend APIs, UI steps, and hardening:
- Conventional-style prefixes (`chore:`, `feat:`, `test:`, `fix:`, `refactor:`, `perf:`, `docs:`) organize repository history across `48` commits.
- Early backend phases (Phases 2–5: models, authentication, event management, `add-seats`, and booking validation) include explicit test-first commits preceding feature commits (e.g., `test: add authentication API test cases` -> `feat: add authentication service and request validation`, `test: add ticket booking API test cases` -> `feat: implement transactional ticket booking`).
- UI, Google OAuth, simulated ticketing, admin dashboard, and deployment phases were delivered in incremental step commits, with honest acknowledgement that some frontend visual refinement and integration phases combined code and documentation updates rather than strictly 1:1 TDD commits per UI adjustment.

---

## Known Limitations and Future Improvements

- **Simulated Payments Only:** Checkout confirmation (`POST /api/bookings/:id/confirm`) sets `paymentMethod: "MOCK"` and `paymentStatus: "SIMULATED"`. Real payment gateway integration (e.g., webhook-verified Razorpay/Stripe) remains a future enhancement.
- **In-Memory Rate Limiting:** `rateLimitMiddleware.js` stores counters in process memory (Redis intentionally excluded by scope), so counts reset on server restart and do not synchronize across multiple backend replicas.
- **Media Storage:** Event banners currently support local static assets (`/assets/events/*`), external HTTPS URLs, or bounded base64 raster data images validated by Zod rather than dedicated cloud object storage (S3 / Cloudinary).
- **Automated Frontend Tests & Coverage Report:** Backend automated coverage is extensive (`253` Vitest tests), whereas frontend verification currently relies on `oxlint`, `vite build`, and manual browser testing rather than an automated React Testing Library / Playwright suite; `npm run test:coverage` numeric report is not yet archived.
- **Render Free-Tier Cold Starts:** Free-tier backend sleep causes initial request latency (~30–50 seconds) after idle windows.

---

## Assessment Deliverables

| Deliverable | Status & Location |
|---|---|
| **GitHub Repository** | https://github.com/YashPanchalp/incubyte-event-ticket-booking |
| **Live Deployment (Frontend & API)** | [Vercel App](https://frontend-eight-bice-66.vercel.app) \| [Render API](https://stagepass-api-kky1.onrender.com/api/health) |
| **Comprehensive `README.md` & `DEPLOYMENT.md`** | [README.md](./README.md) \| [DEPLOYMENT.md](./DEPLOYMENT.md) |
| **Automated Test Report (`23` files, `253` passed)** | [backend/tests/](./backend/tests) (run via `cd backend && npm test`) |
| **AI Conversation Records (`prompts/`)** | [prompts/README.md](./prompts/README.md) *(Note: original complete, unedited AI chat exports should be preserved in `prompts/` verbatim without summarizing or rewriting for final Incubyte review)* |
| **Application Screenshots** | [screenshots/](./screenshots) (15 live desktop captures embedded above) |
