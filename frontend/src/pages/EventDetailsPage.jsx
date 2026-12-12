import { useParams } from "react-router-dom";
import PlaceholderPage from "../components/common/PlaceholderPage.jsx";

function EventDetailsPage() {
  const { id } = useParams();

  return (
    <PlaceholderPage
      title="Event Details"
      subtitle={`Inspecting event reference: ${id}`}
      routeLabel={`/events/${id}`}
      description="Event details and ticket booking foundation placeholder. Poster banner, venue schedule, seat availability, and ticket selection flow will be connected to GET /api/events and POST /api/events/:id/book."
    />
  );
}

export default EventDetailsPage;
