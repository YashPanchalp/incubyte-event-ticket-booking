export const CATEGORY_LABELS = {
  concert: "Concerts",
  conference: "Conferences",
  sports: "Sports",
  theatre: "Theatre"
};

export const CATEGORY_POSTER_PALETTES = {
  concert: {
    bg: "#2C314A",
    accent: "#E84D68",
    tag: "LIVE MUSIC"
  },
  conference: {
    bg: "#1F2A44",
    accent: "#3B82F6",
    tag: "SUMMIT"
  },
  sports: {
    bg: "#1D352B",
    accent: "#159447",
    tag: "STADIUM"
  },
  theatre: {
    bg: "#3D2234",
    accent: "#E84D68",
    tag: "STAGE"
  }
};

export const LIVE_CATEGORY_CARDS = [
  {
    id: "comedy-shows",
    title: "Comedy Shows",
    subtitle: "Standup & Stage Laughs",
    to: "/search?category=theatre&q=Comedy",
    accent: "#E84D68",
    surface: "#3B264A"
  },
  {
    id: "amusement-parks",
    title: "Amusement Parks",
    subtitle: "Outdoor & Stadium Thrills",
    to: "/search?category=sports",
    accent: "#159447",
    surface: "#1E3A5F"
  },
  {
    id: "theatre-shows",
    title: "Theatre Shows",
    subtitle: "Plays & Musicals",
    to: "/search?category=theatre",
    accent: "#D93D59",
    surface: "#2C314A"
  },
  {
    id: "music-shows",
    title: "Music Shows",
    subtitle: "Concerts & Acoustic Nights",
    to: "/search?category=concert",
    accent: "#E84D68",
    surface: "#4A233A"
  },
  {
    id: "workshops-more",
    title: "Workshops & More",
    subtitle: "Conferences & Tech Summits",
    to: "/search?category=conference",
    accent: "#3B82F6",
    surface: "#24344D"
  }
];

export const formatShortEventDate = (dateValue) => {
  if (!dateValue) return "Date TBA";
  const parsed = new Date(dateValue);
  if (Number.isNaN(parsed.getTime())) return "Date TBA";

  return parsed.toLocaleDateString("en-IN", {
    weekday: "short",
    day: "numeric",
    month: "short"
  });
};

export const formatEventPrice = (price) => {
  const numeric = Number(price);
  if (Number.isNaN(numeric) || numeric <= 0) {
    return "Free";
  }

  return `₹${numeric.toLocaleString("en-IN")}`;
};

export const getCategoryLabel = (category) =>
  CATEGORY_LABELS[category] || category || "Event";

export const extractCityFromVenue = (venue = "") => {
  const parts = venue
    .split(",")
    .map((part) => part.trim())
    .filter(Boolean);

  return parts.length > 1 ? parts[parts.length - 1] : venue;
};

export const isPromotedEvent = (event) =>
  Boolean(
    event?.promoted ||
      event?.isPromoted ||
      event?.isFeatured ||
      (event?.seatsAvailable > 0 && event?.seatsAvailable <= 10) ||
      event?.ticketPrice >= 1499
  );

export const prioritizeCityEvents = (events = [], city = "") => {
  if (!city) return events;
  const normalizedCity = city.trim().toLowerCase();

  return [...events].sort((a, b) => {
    const aMatches = a.venue?.toLowerCase().includes(normalizedCity) ? 1 : 0;
    const bMatches = b.venue?.toLowerCase().includes(normalizedCity) ? 1 : 0;
    return bMatches - aMatches;
  });
};

export const deriveHomepageSections = (events = [], selectedCity = "") => {
  const ordered = prioritizeCityEvents(events, selectedCity);

  const recommended = ordered.slice(0, 10);
  const featured = ordered
    .filter(
      (item) =>
        item.ticketPrice >= 999 ||
        item.category === "concert" ||
        item.category === "theatre"
    )
    .slice(0, 10);

  const musicEvents = ordered.filter((item) => item.category === "concert");
  const outdoorEvents = ordered.filter(
    (item) =>
      item.category === "sports" ||
      /ground|stadium|garden|marathon|bandstand|arena/i.test(item.venue || "")
  );
  const conferenceEvents = ordered.filter(
    (item) => item.category === "conference"
  );
  const theatreEvents = ordered.filter((item) => item.category === "theatre");

  return {
    recommended,
    featured,
    musicEvents,
    outdoorEvents,
    conferenceEvents,
    theatreEvents
  };
};
