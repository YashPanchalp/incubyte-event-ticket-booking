import { Route, Routes } from "react-router-dom";
import LocationProvider from "./context/LocationContext.jsx";
import MainLayout from "./layouts/MainLayout.jsx";
import Home from "./pages/Home.jsx";
import CategoryEvents from "./pages/CategoryEvents.jsx";
import SearchResultsPage from "./pages/SearchResultsPage.jsx";
import EventDetailsPage from "./pages/EventDetailsPage.jsx";
import LoginPage from "./pages/LoginPage.jsx";
import RegisterPage from "./pages/RegisterPage.jsx";
import MyBookingsPage from "./pages/MyBookingsPage.jsx";
import AdminDashboardPage from "./pages/AdminDashboardPage.jsx";
import NotFoundPage from "./pages/NotFoundPage.jsx";
import PlaceholderPage from "./components/common/PlaceholderPage.jsx";

function App() {
  return (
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
          <Route path="/events/:id" element={<EventDetailsPage />} />
          <Route path="/login" element={<LoginPage />} />
          <Route path="/register" element={<RegisterPage />} />
          <Route path="/bookings" element={<MyBookingsPage />} />
          <Route path="/admin" element={<AdminDashboardPage />} />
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
      </Routes>
    </LocationProvider>
  );
}

export default App;
