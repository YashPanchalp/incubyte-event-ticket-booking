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

export const isComedyEvent = (event) =>
  event?.category === "theatre" &&
  /comedy|improv|standup/i.test(event?.name || "");

export const isOutdoorEvent = (event) =>
  event?.category === "sports" ||
  /ground|stadium|garden|marathon|bandstand|arena/i.test(event?.venue || "");

export const CATEGORY_ROUTE_CONFIG = {
  comedy: {
    slug: "comedy",
    title: "Comedy Shows",
    subtitle: "Standup specials, improv nights & stage comedy",
    backendCategory: "theatre",
    matcher: isComedyEvent,
    to: "/category/comedy",
    imageUrl: "/assets/categories/comedy.svg",
    surface: "#5A2B7A"
  },
  amusement: {
    slug: "amusement",
    title: "Amusement Park",
    subtitle: "Stadium thrills, marathons & arena experiences",
    backendCategory: "sports",
    matcher: (event) => event?.category === "sports",
    to: "/category/amusement",
    imageUrl: "/assets/categories/amusement.svg",
    surface: "#1E5F9E"
  },
  theatre: {
    slug: "theatre",
    title: "Theatre Shows",
    subtitle: "Stage plays, musicals & live drama",
    backendCategory: "theatre",
    matcher: (event) => event?.category === "theatre",
    to: "/category/theatre",
    imageUrl: "/assets/categories/theatre.svg",
    surface: "#1B5B8C"
  },
  music: {
    slug: "music",
    title: "Music Shows",
    subtitle: "Concerts, live tours & acoustic nights",
    backendCategory: "concert",
    matcher: (event) => event?.category === "concert",
    to: "/category/music",
    imageUrl: "/assets/categories/music.svg",
    surface: "#2C314A"
  },
  workshops: {
    slug: "workshops",
    title: "Workshops & More",
    subtitle: "Tech summits, workshops & builder conferences",
    backendCategory: "conference",
    matcher: (event) => event?.category === "conference",
    to: "/category/workshops",
    imageUrl: "/assets/categories/workshops.svg",
    surface: "#C94A4A"
  },
  outdoor: {
    slug: "outdoor",
    title: "Outdoor Events",
    subtitle: "Open-air concerts, stadium clashes & night marathons",
    backendCategory: undefined,
    matcher: isOutdoorEvent,
    to: "/category/outdoor",
    imageUrl: "/assets/categories/amusement.svg",
    surface: "#1D352B"
  }
};

export const LIVE_CATEGORY_CARDS = [
  CATEGORY_ROUTE_CONFIG.comedy,
  CATEGORY_ROUTE_CONFIG.amusement,
  CATEGORY_ROUTE_CONFIG.theatre,
  CATEGORY_ROUTE_CONFIG.music,
  CATEGORY_ROUTE_CONFIG.workshops
];

export const computeCategoryCounts = (events = []) => {
  const counts = {};

  for (const card of LIVE_CATEGORY_CARDS) {
    counts[card.slug] = events.filter((item) => card.matcher(item)).length;
  }

  return counts;
};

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

export const getEventTopicMedia = (event) => {
  const title = (event?.name || "").toLowerCase();
  const category = event?.category;

  if (category === "concert") {
    return /acoustic|sufi|indie|jam|unplugged/i.test(title)
      ? "/assets/events/concert-acoustic.jpg"
      : "/assets/events/concert-live.jpg";
  }

  if (category === "conference") {
    return /design|ux|craft|fintech|product/i.test(title)
      ? "/assets/events/conference-design.jpg"
      : "/assets/events/conference-tech.jpg";
  }

  if (category === "sports") {
    return /marathon|run|chess/i.test(title)
      ? "/assets/events/sports-marathon.jpg"
      : "/assets/events/sports-stadium.jpg";
  }

  if (category === "theatre") {
    return /comedy|improv|standup/i.test(title)
      ? "/assets/events/comedy-standup.jpg"
      : "/assets/events/theatre-stage.jpg";
  }

  return "/assets/events/concert-live.jpg";
};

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

export const sortEvents = (events = [], sortBy = "date-asc") => {
  const copy = [...events];

  switch (sortBy) {
    case "date-desc":
      return copy.sort(
        (a, b) => new Date(b.dateTime).getTime() - new Date(a.dateTime).getTime()
      );
    case "price-asc":
      return copy.sort(
        (a, b) => Number(a.ticketPrice || 0) - Number(b.ticketPrice || 0)
      );
    case "price-desc":
      return copy.sort(
        (a, b) => Number(b.ticketPrice || 0) - Number(a.ticketPrice || 0)
      );
    case "date-asc":
    default:
      return copy.sort(
        (a, b) => new Date(a.dateTime).getTime() - new Date(b.dateTime).getTime()
      );
  }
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
  const outdoorEvents = ordered.filter(isOutdoorEvent);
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
