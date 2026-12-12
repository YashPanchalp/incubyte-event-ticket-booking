# Phase 6: Frontend Discovery, Google OAuth, Ticket Confirmation & Admin Prompts

## Step 1–2: Design Tokens, Shell & Responsive Header

> Act as a senior React frontend engineer and UI/UX architect. Build the React + Vite + Tailwind CSS foundation matching the uploaded BookMyShow visual layout and color tokens (`#F0F3F9`, `#FFFFFF`, `#F5F5F5`, `#E84D68`, `#D93D59`, `#333333`, `#666666`, `#DDDDDD`, `#2C314A`, `#159447`). Implement `Header`, `MainNavbar`, `SecondaryNavbar`, `SearchBar`, `LocationSelector` (React Context), and responsive `MobileMenu`.

## Step 3–4: Event Discovery Homepage, Categories & Featured Section

> Build the homepage discovery sections connected to live MongoDB Atlas event APIs: `BannerCarousel`, `PromotionalBanner`, `EventSection`, `EventCarousel`, `EventCard`, `CategorySection` (Comedy, Amusement, Theatre, Music, Workshops & More), `FeaturedSection` (`#2C314A` dark navy band), and filtered `CategoryEvents` routes.

## Step 5: Authentication Modal & Google OAuth

> Implement `AuthModal` (Email/Password login + registration + Google OAuth 2.0 via `GET /api/auth/google` & `GoogleCallbackPage`), `AuthContext`, `ProtectedRoute`, `MyAccount`, and `MyBookings`. Enforce strict verified Google email (`email_verified === true`), safe relative redirect handling, and zero client-side role trust.

## Step 6–7: Event Details & Multi-Step Booking Workflow

> Build `/events/:eventId` (`EventBanner`, `EventInfo`, `EventMetadata`, `BookingCard`, `EventDescription`, `VenueInformation`, user interest toggle) and `/events/:eventId/book` (`ShowDateSelector`, `ShowTimeSelector`, `TicketCategoryCard`, `SeatSelection`, `BookingReview`) backed by transactional pending reservation holds, price breakdown validation, and expired-hold release.

## Step 8: Simulated Booking Confirmation, QR Tickets & PDF Export

> Skip external live payment gateways; reuse direct confirmation to mark `paymentMethod: "MOCK"`, `paymentStatus: "SIMULATED"`, `bookingStatus: "CONFIRMED"`, generate unique `Ticket` documents with `qrcode` PNG payloads, build `BookingSuccess` + client-side `jsPDF` A5 downloadable tickets, and enforce `ADMIN`/`ORGANIZER` atomic check-in (`GET /api/tickets/verify/:ticketNumber`, `POST /api/tickets/check-in/:ticketNumber`).

## Step 9: Admin Dashboard, Management & Analytics

> Build role-protected `/admin` routes (`AdminDashboard`, `AdminEvents`, `CreateEvent`, `EditEvent`, `AdminBookings`, `AdminUsers`, `AdminAnalytics`, `TicketCheckIn`) powered by MongoDB aggregation pipelines, `Recharts` visualizations clearly labeled as simulated booking values, account `ACTIVE`/`RESTRICTED` revocation (`tokenVersion`), and event draft/published/archived management.
