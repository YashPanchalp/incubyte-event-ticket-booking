# Phase 4: Event Management CRUD, Search, Pagination & Seat Addition Prompts

## 1. TDD Integration Tests Specification

> Act as a senior software craftsperson specializing in Test-Driven Development.
> Write comprehensive Vitest and Supertest integration tests for Phase 4 (`POST /api/events`, `GET /api/events`, `GET /api/events/search`, `PUT /api/events/:id`, `DELETE /api/events/:id`):
> - Only `ADMIN` can create, update, or delete events.
> - Authenticated users can view upcoming events and search events.
> - Reject duplicate `eventCode` values on create (`409`) and update (`409`).
> - Validate prices, non-negative whole-number seats, categories, required fields, and upcoming-only listings.
> - Search by name, venue, category, date range, and price range with pagination against MongoDB Atlas test database.

## 2. Zod Event Schemas & Service Layer

- Implemented `createEventSchema`, `updateEventSchema`, `searchEventSchema`, and `addSeatsSchema` using existing validation middleware.
- Implemented `createEvent`, `getUpcomingEvents`, `searchEvents`, `updateEvent`, `deleteEvent` (guarding against confirmed bookings with `409`), and `addSeatsToEvent` (`POST /api/events/:id/add-seats`, `ADMIN`-only atomic `$inc`, rejecting past events).

## 3. QA & Incubyte Assessment Review

> Act as an experienced QA engineer and Incubyte assessment reviewer. Review all five event endpoints plus `POST /api/events/:id/add-seats` for edge cases (invalid MongoDB IDs, duplicate codes, regex escaping in search queries, date boundaries, confirmed booking deletion guard, indexes, and TDD commits).
