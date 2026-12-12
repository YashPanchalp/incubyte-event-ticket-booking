import PlaceholderPage from "../components/common/PlaceholderPage.jsx";

function MyBookingsPage() {
  return (
    <PlaceholderPage
      title="My Bookings"
      subtitle="View confirmed passes and manage cancellations"
      routeLabel="/bookings"
      description="Booking history foundation placeholder. Authenticated user bookings from GET /api/bookings/me and cancellations via POST /api/bookings/:id/cancel will be implemented here."
    />
  );
}

export default MyBookingsPage;
