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
import PaymentSuccessPage from "./pages/PaymentSuccessPage.jsx";
import PaymentFailurePage from "./pages/PaymentFailurePage.jsx";
import AdminDashboardPage from "./pages/AdminDashboardPage.jsx";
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
              path="/bookings/:bookingId/confirmation"
              element={
                <ProtectedRoute>
                  <PaymentSuccessPage />
                </ProtectedRoute>
              }
            />
            <Route
              path="/bookings/:bookingId/payment-failed"
              element={
                <ProtectedRoute>
                  <PaymentFailurePage />
                </ProtectedRoute>
              }
            />
            <Route
              path="/admin"
              element={
                <ProtectedRoute requiredRole="ADMIN">
                  <AdminDashboardPage />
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
