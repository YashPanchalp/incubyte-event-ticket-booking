import { useSearchParams } from "react-router-dom";
import PlaceholderPage from "../components/common/PlaceholderPage.jsx";
import useLocationContext from "../hooks/useLocationContext.js";

function SearchResultsPage() {
  const [searchParams] = useSearchParams();
  const { city } = useLocationContext();

  const query = searchParams.get("q") || "";
  const category = searchParams.get("category") || "all";

  const subtitleParts = [`City: ${city}`];
  if (category !== "all") {
    subtitleParts.push(`Category: ${category}`);
  }
  if (query) {
    subtitleParts.push(`Query: "${query}"`);
  }

  return (
    <PlaceholderPage
      title={query ? `Search results for "${query}"` : "Explore Events"}
      subtitle={subtitleParts.join(" • ")}
      routeLabel={`/search${query ? `?q=${query}` : category !== "all" ? `?category=${category}` : ""}`}
      description="Search and category discovery placeholder. Event cards and GET /api/events/search results will be rendered here in the next step."
    />
  );
}

export default SearchResultsPage;
