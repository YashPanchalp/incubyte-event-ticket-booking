# Phase 2: MongoDB Atlas & Mongoose Data Models Prompts

## 1. Database Architecture & Index Design

> Act as a senior MongoDB and Node.js backend architect.
> I am starting Phase 2: Database Integration.
> Requirements:
> 1. Review my existing backend architecture.
> 2. Design `User`, `Event`, and `Booking` collections.
> 3. Explain relationships between the collections.
> 4. Identify required fields and validations.
> 5. Recommend appropriate indexes.
> 6. Explain which fields need unique constraints.
> 7. Explain how MongoDB should support future booking operations.
> 8. Keep the implementation simple and maintainable.
> Do not implement authentication or booking APIs yet. Use JavaScript only.

## 2. Connection Module (`backend/src/config/database.js`)

> Act as a senior Node.js and MongoDB engineer.
> Implement MongoDB Atlas integration in my existing Express application:
> - Use Mongoose and create `src/config/database.js`.
> - Load connection credentials from environment variables (`MONGODB_URI` / `MONGODB_TEST_URI`).
> - Fail safely without terminating the process inside reusable connection functions.
> - Follow TDD: write connection error & test DB checks before implementation.

## 3. Model TDD Prompts (`User`, `Event`, `Booking`)

- **User Model**: `name`, `email` (unique, normalized), `password` (`select: false`), `role` (`USER` | `ADMIN`, default `USER`), timestamps; Vitest validation tests for missing fields and invalid roles.
- **Event Model**: `eventCode` (unique, uppercased), `name`, `venue`, `category` (`concert` | `conference` | `sports` | `theatre`), `dateTime`, non-negative `ticketPrice`, whole-number `seatsAvailable`, indexes, and invalid-input tests.
- **Booking Model**: `ObjectId` references to `User` and `Event`, positive integer `tickets`, non-negative price snapshot `totalPrice`, `status` (`confirmed` | `cancelled`, default `confirmed`), `bookedAt`, compound query indexes, and invalid status/ticket tests.

## 4. Phase 2 Engineering Review

> Act as a senior backend engineer reviewing Phase 2 of my Incubyte Event Ticket Booking System.
> Identify critical database issues, missing validations, duplicate indexes, performance concerns, security issues, and missing integration tests against a dedicated MongoDB Atlas test database.
