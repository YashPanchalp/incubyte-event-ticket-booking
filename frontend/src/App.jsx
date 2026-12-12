import { Route, Routes } from "react-router-dom";
import AuthProvider from "./context/AuthContext.jsx";
import LocationProvider from "./context/LocationContext.jsx";
import MainLayout from "./layouts/MainLayout.jsx";
import ProtectedRoute from "./routes/ProtectedRoute.jsx";
import Home from "./pages/Home.jsx";
import CategoryEvents from "./pages/CategoryEvents.jsx";
import SearchResultsPage from "./pages/SearchResultsPage.jsx";
import EventDetails from "./pages/EventDetails.jsx";
import BookingPage from "./pages/BookingPage.jsx";
import LoginPage from "./pages/LoginPage.jsx";
import RegisterPage from "./pages/RegisterPage.jsx";
import GoogleCallbackPage from "./pages/GoogleCallbackPage.jsx";
import MyAccount from "./pages/MyAccount.jsx";
import MyBookings from "./pages/MyBookings.jsx";
import BookingSuccess from "./pages/booking/BookingSuccess.jsx";
import AdminLayout from "./layouts/AdminLayout.jsx";
import AdminDashboard from "./pages/admin/AdminDashboard.jsx";
import AdminEvents from "./pages/admin/AdminEvents.jsx";
import CreateEvent from "./pages/admin/CreateEvent.jsx";
import EditEvent from "./pages/admin/EditEvent.jsx";
import AdminBookings from "./pages/admin/AdminBookings.jsx";
import AdminUsers from "./pages/admin/AdminUsers.jsx";
import AdminAnalytics from "./pages/admin/AdminAnalytics.jsx";
import TicketCheckIn from "./pages/admin/TicketCheckIn.jsx";
import NotFoundPage from "./pages/NotFoundPage.jsx";
import PlaceholderPage from "./components/common/PlaceholderPage.jsx";

function App() {
  return (
    <AuthProvider>
      <LocationProvider>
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
                  subtitle="Promotional event offers"
                  routeLabel="/offers"
                  description="Offers placeholder page connected from the secondary navigation bar."
                />
              }
            />
            <Route
              path="/gift-cards"
              element={
                <PlaceholderPage
                  title="Gift Cards"
                  subtitle="Event gift passes"
                  routeLabel="/gift-cards"
                  description="Gift cards placeholder page connected from the secondary navigation bar."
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
      </LocationProvider>
    </AuthProvider>
  );
}

export default App;
