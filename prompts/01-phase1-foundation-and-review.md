# Phase 1: Project Foundation & Craftsperson Review Prompts

## 1. Senior Craftsperson Code Review

> Act as a senior software craftsperson reviewing my Phase 1 Event Ticket Booking System.
> Review my JavaScript backend and React frontend.
> Check:
> 1. Project structure and separation of concerns.
> 2. Express `app.js` and `server.js` separation.
> 3. JavaScript ES Module usage.
> 4. Code readability and naming.
> 5. TDD implementation.
> 6. Test quality and reliability.
> 7. Environment variable handling.
> 8. Dependency configuration.
> 9. Git and repository structure.
>
> Identify problems and explain how to fix them. Do not introduce unnecessary libraries or advanced architecture. Keep the implementation in JavaScript.

## 2. Incubyte Assessment Compliance Checklist

> Act as an Incubyte assessment reviewer.
> Review my Event Ticket Booking System Phase 1.
> Verify:
> - Fresh Git repository
> - Correct root project structure
> - JavaScript Node.js and Express backend
> - Working health endpoint
> - Test-first implementation using Vitest and Supertest
> - React and Vite frontend
> - Tailwind CSS configuration
> - Working landing page
> - `README` and `.env.example`
> - Meaningful Git commits
> - AI conversation records
>
> Give me a checklist of completed and missing items. Do not assume a requirement is satisfied unless the code or repository demonstrates it.

## 3. Outcomes Applied

- Separated Express app configuration (`backend/src/app.js`) from server/database bootstrap (`backend/src/server.js`) so Supertest tests run without binding network ports.
- Verified `GET /api/health` using Vitest + Supertest before feature work.
- Standardized JavaScript ES Modules (`"type": "module"`), Tailwind CSS styling tokens, and root `.env.example` documentation.
