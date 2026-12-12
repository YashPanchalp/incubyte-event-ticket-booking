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

## Step 7 Booking Workflow & Step 8 Simulated Confirmation, QR Tickets & Check-In

### Endpoints

- `GET /api/bookings/availability/:eventId` — Releases expired holds and returns show dates, times, ticket categories, seat layout, and reserved seats.
- `POST /api/bookings/validate` — Validates show/category/seat selections and computes `subtotal`, `convenienceFee`, `taxAmount`, and `total` on the server.
- `POST /api/bookings` — Creates a transactional pending reservation hold (`expiresAt`) and decrements inventory atomically.
- `POST /api/bookings/:id/confirm` — Authenticates owner, revalidates availability & DB totals inside a MongoDB transaction, prevents duplicate confirmations (`409`), sets `paymentMethod: "MOCK"`, `paymentStatus: "SIMULATED"`, `bookingStatus: "CONFIRMED"`, and creates a `Ticket` document (`ticketNumber`, `bookingReference`, `qrCode`, `status: "ACTIVE"`, `issuedAt`). No payment gateway or real charge is used.
- `GET /api/bookings/my-bookings` — Returns upcoming, past, and cancelled bookings for the authenticated user.
- `GET /api/tickets/verify/:ticketNumber` — Authenticated ticket verification endpoint checking active/checked-in/cancelled status.
- `POST /api/tickets/check-in/:ticketNumber` — `ADMIN` / `ORGANIZER` gate check-in endpoint using atomic updates to prevent duplicate check-ins (`409`) and reject cancelled tickets (`400`).

### Frontend Ticketing Features

- **Booking Success (`frontend/src/pages/booking/BookingSuccess.jsx`):** Renders `BookingConfirmation`, `TicketCard`, and `TicketQRCode` (`qrcode`) for confirmed passes.
- **Client-side PDF Ticket (`jsPDF`):** `downloadTicketPdfWithJsPdf` generates an A5 PDF ticket containing event details, ticket number, booking reference, embedded QR code, and booking status.

## Step 9 Admin Dashboard, Management & Analytics

### Secure Admin Seed

Set `ADMIN_EMAIL`, `ADMIN_PASSWORD` (at least 8 chars), and optional `ADMIN_NAME` in `backend/.env`, then run:

```bash
cd backend
npm run seed:admin
```

### Admin Endpoints (`authenticate` + `requireAdmin`)

- `GET /api/admin/dashboard` — KPIs (`totalEvents`, `totalUsers`, `totalBookings`, `ticketsSold`, `simulatedBookingValue`), recent bookings, upcoming events, popular events, and analytics summary.
- `GET /api/admin/events`, `POST /api/admin/events`, `PUT /api/admin/events/:id`, `DELETE /api/admin/events/:id` (`?archive=true`) — Admin CRUD with draft/published/archived lifecycle, poster upload/URL, sales windows, ticket categories, and price-snapshot preservation on existing bookings.
- `GET /api/admin/bookings`, `POST /api/admin/bookings/:id/cancel` — Paginated booking search/filtering and transactional admin cancellation with inventory/ticket restoration.
- `GET /api/admin/users`, `GET /api/admin/users/:id`, `PATCH /api/admin/users/:id/status` — User directory, booking history, and account restriction/reactivation (revokes active JWTs immediately when restricted).
- `GET /api/admin/analytics/overview`, `/bookings`, `/events`, `/categories` — MongoDB aggregation analytics with Recharts visualizations (`isSimulatedValueOnly: true`).

## Development Progress

- [x] Phase 1: Project foundation
- [x] Phase 2: Database integration
- [x] Phase 3: Authentication and authorization
- [x] Phase 4: Event management
- [x] Phase 5: Ticket booking and cancellation
- [x] Phase 6: Frontend discovery, Google OAuth, booking flow, simulated confirmation & QR/PDF tickets
- [ ] Phase 7: Testing and quality
- [ ] Phase 8: Final submission

## AI Usage

A complete record of AI assistance will be included in the `prompts/` directory.

## Screenshots

Application screenshots will be added here.