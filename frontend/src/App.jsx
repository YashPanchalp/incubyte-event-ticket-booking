import { Suspense, lazy } from "react";
import { Route, Routes } from "react-router-dom";
import AuthProvider from "./context/AuthContext.jsx";
import LocationProvider from "./context/LocationContext.jsx";
import MainLayout from "./layouts/MainLayout.jsx";
import ProtectedRoute from "./routes/ProtectedRoute.jsx";
import Loader from "./components/common/Loader.jsx";
import Home from "./pages/Home.jsx";
import CategoryEvents from "./pages/CategoryEvents.jsx";
import SearchResultsPage from "./pages/SearchResultsPage.jsx";
import EventDetails from "./pages/EventDetails.jsx";
import LoginPage from "./pages/LoginPage.jsx";
import RegisterPage from "./pages/RegisterPage.jsx";
import GoogleCallbackPage from "./pages/GoogleCallbackPage.jsx";
import NotFoundPage from "./pages/NotFoundPage.jsx";
import PlaceholderPage from "./components/common/PlaceholderPage.jsx";

const BookingPage = lazy(() => import("./pages/BookingPage.jsx"));
const MyAccount = lazy(() => import("./pages/MyAccount.jsx"));
const MyBookings = lazy(() => import("./pages/MyBookings.jsx"));
const BookingSuccess = lazy(() => import("./pages/booking/BookingSuccess.jsx"));
const AdminLayout = lazy(() => import("./layouts/AdminLayout.jsx"));
const AdminDashboard = lazy(() => import("./pages/admin/AdminDashboard.jsx"));
const AdminEvents = lazy(() => import("./pages/admin/AdminEvents.jsx"));
const CreateEvent = lazy(() => import("./pages/admin/CreateEvent.jsx"));
const EditEvent = lazy(() => import("./pages/admin/EditEvent.jsx"));
const AdminBookings = lazy(() => import("./pages/admin/AdminBookings.jsx"));
const AdminUsers = lazy(() => import("./pages/admin/AdminUsers.jsx"));
const AdminAnalytics = lazy(() => import("./pages/admin/AdminAnalytics.jsx"));
const TicketCheckIn = lazy(() => import("./pages/admin/TicketCheckIn.jsx"));

function RouteFallback() {
  return (
    <div className="flex min-h-[45vh] items-center justify-center">
      <Loader size="lg" />
    </div>
  );
}

function App() {
  return (
    <AuthProvider>
      <LocationProvider>
        <Suspense fallback={<RouteFallback />}>
          <Routes>
          <Route element={<MainLayout />}>
            <Route index element={<Home />} />
            <Route path="/search" element={<SearchResultsPage />} />
            <Route
              path="/category/comedy"
              element={<CategoryEvents categorySlug="comedy" />}
            />
            <Route
              path="/category/music"
              element={<CategoryEvents categorySlug="music" />}
            />
            <Route
              path="/category/theatre"
              element={<CategoryEvents categorySlug="theatre" />}
            />
            <Route
              path="/category/amusement"
              element={<CategoryEvents categorySlug="amusement" />}
            />
            <Route
              path="/category/workshops"
              element={<CategoryEvents categorySlug="workshops" />}
            />
            <Route
              path="/category/outdoor"
              element={<CategoryEvents categorySlug="outdoor" />}
            />
            <Route path="/category/:slug" element={<CategoryEvents />} />
            <Route path="/events/:eventId" element={<EventDetails />} />
            <Route path="/login" element={<LoginPage />} />
            <Route path="/register" element={<RegisterPage />} />
            <Route
              path="/auth/google/callback"
              element={<GoogleCallbackPage />}
            />

            <Route
              path="/my-account"
              element={
                <ProtectedRoute>
                  <MyAccount />
                </ProtectedRoute>
              }
            />
            <Route
              path="/profile"
              element={
                <ProtectedRoute>
                  <MyAccount />
                </ProtectedRoute>
              }
            />
            <Route
              path="/my-bookings"
              element={
                <ProtectedRoute>
                  <MyBookings />
                </ProtectedRoute>
              }
            />
            <Route
              path="/bookings"
              element={
                <ProtectedRoute>
                  <MyBookings />
                </ProtectedRoute>
              }
            />
            <Route
              path="/bookings/:bookingId/success"
              element={
                <ProtectedRoute>
                  <BookingSuccess />
                </ProtectedRoute>
              }
            />
            <Route
              path="/bookings/:bookingId/confirmation"
              element={
                <ProtectedRoute>
                  <BookingSuccess />
                </ProtectedRoute>
              }
            />
            <Route
              path="/check-in"
              element={
                <ProtectedRoute requiredRoles={["ADMIN", "ORGANIZER"]}>
                  <section className="app-container py-8">
                    <TicketCheckIn />
                  </section>
                </ProtectedRoute>
              }
            />

            <Route
              path="/offers"
              element={
                <PlaceholderPage
                  title="Offers & Deals"
                  subtitle="Seasonal discounts and bank partner perks"
                  routeLabel="StagePass Perks"
                  description="Explore upcoming concerts, comedy nights, and live shows across India with transparent seat pricing and instant digital QR passes."
                  primaryActionLabel="Explore Live Events"
                  primaryActionTo="/search"
                />
              }
            />
            <Route
              path="/gift-cards"
              element={
                <PlaceholderPage
                  title="StagePass E-Gift Cards"
                  subtitle="Share live experiences with friends and family"
                  routeLabel="Digital Gifting"
                  description="Gift memorable live concerts, theatre plays, and sporting moments. Browse available events now or view your existing event passes."
                  primaryActionLabel="Browse Upcoming Events"
                  primaryActionTo="/search"
                />
              }
            />
            <Route path="*" element={<NotFoundPage />} />
          </Route>
          <Route
            path="/admin"
            element={
              <ProtectedRoute requiredRole="ADMIN">
                <AdminLayout />
              </ProtectedRoute>
            }
          >
            <Route index element={<AdminDashboard />} />
            <Route path="events" element={<AdminEvents />} />
            <Route path="events/new" element={<CreateEvent />} />
            <Route path="events/:eventId/edit" element={<EditEvent />} />
            <Route path="bookings" element={<AdminBookings />} />
            <Route path="users" element={<AdminUsers />} />
            <Route path="analytics" element={<AdminAnalytics />} />
            <Route path="check-in" element={<TicketCheckIn />} />
          </Route>
          <Route
            path="/events/:eventId/book"
            element={
              <ProtectedRoute>
                <BookingPage />
              </ProtectedRoute>
            }
          />
          </Routes>
        </Suspense>
      </LocationProvider>
    </AuthProvider>
  );
}

export default App;
