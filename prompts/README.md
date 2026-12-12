# AI Prompt & Engineering Log (`prompts/`)

This directory documents the chronological AI-assisted engineering prompts, design specifications, Test-Driven Development (TDD) workflows, and security/architecture audits used to build the **StagePass Event Ticket Booking System** for the Incubyte Software Craftsperson assessment.

## Prompt Engineering Workflow Principles

1. **Architecture Before Implementation** — Design schemas, indexes, request flows, and boundaries before writing service or UI code.
2. **Test-Driven Development (TDD)** — Write failing Vitest & Supertest specs first, verify failure output, then implement the minimal passing code.
3. **Incremental Milestones** — Build and verify one phase/step at a time rather than mixing unrelated layers.
4. **Independent Security & Craftsperson Audits** — After each phase, run focused code reviews covering authorization, concurrency, input sanitization, responsiveness, and test evidence.
5. **No Secrets in Prompts or Logs** — All MongoDB URIs, JWT secrets, and OAuth credentials are kept strictly in untracked `.env` files.

## Phase Index

| File | Scope Covered |
|---|---|
| [01-phase1-foundation-and-review.md](./01-phase1-foundation-and-review.md) | Phase 1 setup review, Express `app.js`/`server.js` split, ES Modules, assessment checklist |
| [02-phase2-mongodb-models.md](./02-phase2-mongodb-models.md) | MongoDB Atlas integration, `User`, `Event`, and `Booking` Mongoose schemas & indexes |
| [03-phase3-authentication-and-rbac.md](./03-phase3-authentication-and-rbac.md) | Registration, login, `bcryptjs`, HS256 JWT, RBAC middleware & security review |
| [04-phase4-event-management.md](./04-phase4-event-management.md) | Event CRUD, search filters, pagination, `add-seats` `$inc`, QA & assessment audit |
| [05-phase5-booking-and-cancellation.md](./05-phase5-booking-and-cancellation.md) | Transactional ticket booking, atomic oversell prevention, cancellation & concurrency audit |
| [06-phase6-frontend-and-ticketing.md](./06-phase6-frontend-and-ticketing.md) | BookMyShow-inspired React UI, Google OAuth, Booking flow, Simulated pay, QR/jsPDF tickets, Admin dashboard |
| [07-audits-security-and-deployment.md](./07-audits-security-and-deployment.md) | Full-stack architecture, responsive UI, security audit fixes, performance & Render/Vercel readiness |
