# Event Ticket Booking System

A full-stack Event Ticket Booking System developed for the Incubyte Software Craftsperson assessment.

## Technology Stack

### Frontend
- React
- Vite
- JavaScript
- Tailwind CSS

### Backend
- Node.js
- Express.js
- JavaScript

### Database
- MongoDB Atlas
- Mongoose

### Testing
- Vitest
- Supertest

## Project Structure

- `backend/` – REST API
- `frontend/` – React application
- `prompts/` – Complete AI conversation exports
- `screenshots/` – Application screenshots

## Backend Setup

```bash
cd backend
cp .env.example .env
npm install
npm run dev
```

Update `backend/.env` with your MongoDB Atlas credentials (`MONGODB_URI` for the API server and `MONGODB_TEST_URI` for integration tests).

## Frontend Setup

```bash
cd frontend
npm install
npm run dev
```

## Running Backend Tests

```bash
cd backend
npm test
```

*(Database integration tests require `MONGODB_TEST_URI` in `backend/.env`.)*

## Database Design (Phase 2)

- **Connection (`backend/src/config/database.js`):** Mongoose connection helper reading `MONGODB_URI` (or a test URI override) without calling `process.exit()` inside reusable code.
- **Models (`backend/src/models/`):**
  - `User`: `name`, `email` (trimmed, lowercased, unique), `password` (`select: false`), `role` (`USER` | `ADMIN`, default `USER`), timestamps.
  - `Event`: `eventCode` (trimmed, uppercased, unique), `name`, `venue`, `category` (`concert` | `conference` | `sports` | `theatre`), `dateTime`, `ticketPrice` (`>= 0`), `seatsAvailable` (non-negative whole number), timestamps, and query indexes (`{ category: 1, dateTime: 1 }`, `{ dateTime: 1 }`).
  - `Booking`: `user` (`ObjectId` ref `User`), `event` (`ObjectId` ref `Event`), `tickets` (positive whole number), `totalPrice` (`>= 0` price snapshot), `bookedAt`, `cancelledAt`, `status` (`confirmed` | `cancelled`, default `confirmed`), timestamps, and query indexes (`{ user: 1, bookedAt: -1 }`, `{ event: 1, status: 1 }`).

## Authentication API (Phase 3)

- `POST /api/auth/register` — Registers a `USER` account with Zod validation, normalized email, and `bcryptjs` password hashing (`409` on duplicate email).
- `POST /api/auth/login` — Authenticates credentials and returns an `HS256` JWT plus safe user profile (`401` on invalid credentials).
- `GET /api/auth/me` — Protected endpoint guarded by `authenticate` (`Bearer` JWT verification + MongoDB user lookup).
- **Authorization Middleware (`backend/src/middleware/`):** `authenticate` and `authorizeRoles(...allowedRoles)` enforce database-backed `USER` and `ADMIN` access control.

## Event Management API (Phase 4)

- `GET /api/events` — Authenticated paginated listing of upcoming events sorted chronologically.
- `GET /api/events/search` — Authenticated search across upcoming events by `name`, `venue`, `category`, `startDate` / `endDate`, `minPrice` / `maxPrice`, and pagination.
- `POST /api/events` — `ADMIN`-only event creation with Zod validation and unique normalized `eventCode` (`409` on conflict).
- `PUT /api/events/:id` — `ADMIN`-only partial event updates with schema validation and duplicate `eventCode` protection.
- `POST /api/events/:id/add-seats` — `ADMIN`-only atomic seat addition (`$inc`) for upcoming events.
- `DELETE /api/events/:id` — `ADMIN`-only event deletion guarded against events with confirmed bookings (`409`).

## Booking & Cancellation API (Phase 5)

- `POST /api/events/:id/book` — Transactional ticket booking (`MongoDB` session + atomic seat deduction, server-calculated `totalPrice`, prevents overselling and past-event booking).
- `GET /api/bookings/me` — Authenticated user's paginated booking history (populated with event details, sorted newest-first, includes confirmed and cancelled bookings).
- `GET /api/bookings/:id` — Retrieve a single booking (enforces owner or `ADMIN` access).
- `POST /api/bookings/:id/cancel` — Transactional cancellation restoring event seats once (`409` on double-cancel, `400` on past events, `403` for non-owners).

## Step 7 Booking Workflow & Step 8 Razorpay Test Mode Payments

### Additional Environment Variables (`backend/.env`)

```env
RAZORPAY_KEY_ID=rzp_test_xxxxxxxxxxxxx
RAZORPAY_KEY_SECRET=xxxxxxxxxxxxxxxxxxxxxxxx
RAZORPAY_WEBHOOK_SECRET=xxxxxxxxxxxxxxxxxxxxxxxx
```

- **Test Mode Only:** `razorpayService` enforces `RAZORPAY_KEY_ID` starting with `rzp_test_` and rejects Live Mode keys (`rzp_live_*`). Secrets (`RAZORPAY_KEY_SECRET`, `RAZORPAY_WEBHOOK_SECRET`) remain strictly server-side.
- **Webhook Configuration:** Configure a Razorpay Test Mode webhook pointing to `POST <your-server>/api/payments/webhook` subscribed to `payment.authorized`, `payment.captured`, `payment.failed`, and `order.paid` using `RAZORPAY_WEBHOOK_SECRET`. Raw request body bytes are verified via `crypto.timingSafeEqual` on the `x-razorpay-signature` header.

### Step 7 & Step 8 Endpoints

- `GET /api/bookings/availability/:eventId` — Releases expired holds and returns show dates, times, ticket categories, seat layout, and reserved seats.
- `POST /api/bookings/validate` — Validates show/category/seat selections and computes `subtotal`, `convenienceFee`, `taxAmount`, and `total` on the server.
- `POST /api/bookings` — Creates a transactional pending reservation hold (`expiresAt`) and decrements inventory atomically.
- `POST /api/payments/checkout` — Direct method checkout (`upi`, `card`, `netbanking`, `wallet`) that confirms the booking transactionally and generates a QR e-ticket without requiring external Razorpay gateway credentials.
- `POST /api/payments/create-order` — Verifies ownership/active hold, converts DB total from INR to integer paise, creates a Razorpay Test Mode order, and returns `{ keyId, orderId, amount, currency }`.
- `POST /api/payments/verify` — Verifies HMAC SHA256 signature (`timingSafeEqual`), fetches Razorpay payment status (`captured`), matches order/amount/currency, confirms booking in a MongoDB transaction, and issues QR e-ticket (`STG-...`).
- `POST /api/payments/failure` — Persists failed payment attempts safely without premature inventory corruption.
- `POST /api/payments/webhook` — Idempotent raw-body signature-verified handler for delayed/out-of-order Razorpay events and late-payment reconciliation.
- `GET /api/payments/booking/:bookingId` — Returns booking, sanitized payment record, and ticket details.
- `GET /api/payments/ticket/:bookingId` & `GET /api/payments/ticket/:bookingId/pdf` — Returns digital ticket QR payload and downloadable PDF ticket.

## Development Progress

- [x] Phase 1: Project foundation
- [x] Phase 2: Database integration
- [x] Phase 3: Authentication and authorization
- [x] Phase 4: Event management
- [x] Phase 5: Ticket booking and cancellation
- [x] Phase 6: Frontend discovery, Google OAuth, booking flow & Razorpay Test Mode payments
- [ ] Phase 7: Testing and quality
- [ ] Phase 8: Final submission

## AI Usage

A complete record of AI assistance will be included in the `prompts/` directory.

## Screenshots

Application screenshots will be added here.