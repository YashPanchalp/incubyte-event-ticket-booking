# Phase 5: Transactional Ticket Booking, Cancellation & Concurrency Prompts

## 1. Architecture & Transaction Verification

> Act as a senior Node.js backend architect. Inspect Event, Booking, and User models, MongoDB Atlas replica-set session support, authentication middleware, and error handling before implementing Phase 5 (`POST /api/events/:id/book`, `GET /api/bookings/me`, `POST /api/bookings/:id/cancel`).

## 2. TDD Booking & Concurrency Test Rules

> Act as a senior QA engineer and TDD specialist. Test against real MongoDB Atlas (no Mongoose mocks for integration suites):
> - Positive whole-number ticket quantities only; reject past events and excess seats.
> - Calculate `totalPrice` strictly on the backend; reject client-supplied `userId`, `totalPrice`, or `status`.
> - Booking history returns only the authenticated user's bookings sorted newest-first, preserving cancelled bookings.
> - Only the booking owner may cancel upcoming bookings; restore exact reserved seats once; reject double-cancellations (`409`).
> - Simultaneous booking requests cannot oversell available capacity.

## 3. Atomic `$inc` & Multi-Document Transactions

> Act as a senior MongoDB transaction and Node.js engineer. Implement `bookTickets()`, `cancelBooking()`, and `getUserBookings()` using `session.withTransaction`, conditional `seatsAvailable: { $gte: tickets }` atomic updates, ownership verification, and concurrency rollback verification.

## 4. Concurrency & Race-Condition Audit

> Simulate concurrent requests competing for remaining seats and simultaneous duplicate cancellation attempts. Verify zero overselling and single-time seat restoration without rewriting unrelated working modules.
