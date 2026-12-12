# Audits: Architecture, Responsive UI, Application Security & Production Readiness

## 1. Full-Stack Architecture Audit

> Act as a senior software architect. Inspect the entire frontend and backend structures, eliminate duplicate components/pages/routes, remove skipped Razorpay files consistently across frontend and backend, and verify all models, controllers, services, and React Router flows are wired end-to-end.

## 2. Responsive UI & Event Media Audit

> Perform a responsive UI audit across desktop (`1440x900`), laptop (`1366x768`), tablet (`768x1024`), and mobile (`390x844`) viewports while strictly preserving the BookMyShow-inspired palette. Fix overflow, ensure role-clean admin workspace separation, and assign topic-accurate local event banners (`/assets/events/*.jpg`).

## 3. Application Security Audit (`security.step10.test.js`)

> Act as a senior application security engineer. Audit auth, password hashing, JWT validation, Google OAuth verification, RBAC, booking ownership, NoSQL injection defense, CORS, rate limiting, image upload/URL validation, secrets, ticket verification, and inventory concurrency.
> Fixes implemented and tested:
> - Owner / `ADMIN` / `ORGANIZER` authorization guard on `GET /api/tickets/verify/:ticketNumber` preventing cross-user PII enumeration.
> - Strict `safeMediaSourceSchema` blocking `javascript:` and `data:image/svg+xml` XSS payloads on `posterUrl`/`bannerUrl`.
> - Zero-dependency `createRateLimiter` returning `429` with `Retry-After` on `/login`, `/register`, `/send-otp`, `/verify-otp`, `/verify/:ticketNumber`, and `/check-in/:ticketNumber`.
> - HTTP security headers (`nosniff`, `DENY`, `no-referrer`, disabled `X-Powered-By`), strict CORS origin/method filtering, `email_verified === true` enforcement, and Phase 5 draft/sales-window booking rollback guards.

## 4. Final Integration, Performance & Deployment Audit

> Execute final quality checks before submission: remove unused backend npm packages (`razorpay`, `pdfkit`, `express-rate-limit`, `helmet`, `jest`), clean stale model references, add `{ status: 1, dateTime: 1 }` Event query index, configure `trust proxy`, add `React.lazy()` route code splitting and image `loading="lazy"` / `decoding="async"`, add Vercel/Netlify SPA rewrites, update `README.md` and `DEPLOYMENT.md`, and verify all 23 Vitest files (253 tests), `oxlint`, and `vite build`.
