import PlaceholderPage from "../components/common/PlaceholderPage.jsx";

function AdminDashboardPage() {
  return (
    <PlaceholderPage
      title="Admin Console"
      subtitle="Create, update, and add seats for upcoming events"
      routeLabel="/admin"
      description="Admin management foundation placeholder. Role-protected forms connected to POST /api/events, PUT /api/events/:id, DELETE /api/events/:id, and POST /api/events/:id/add-seats will be implemented here."
    />
  );
}

export default AdminDashboardPage;
