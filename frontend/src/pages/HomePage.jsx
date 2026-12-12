import PlaceholderPage from "../components/common/PlaceholderPage.jsx";

function HomePage() {
  return (
    <PlaceholderPage
      title="Discover Live Events"
      subtitle="Browse upcoming concerts, conferences, sports, and theatre"
      routeLabel="/"
      description="Homepage foundation placeholder. Promotional banners, category navigation, search filters, and horizontal event carousels will be implemented in the next task."
      primaryActionLabel="Preview Event Details"
      primaryActionTo="/events/demo-event"
    />
  );
}

export default HomePage;
