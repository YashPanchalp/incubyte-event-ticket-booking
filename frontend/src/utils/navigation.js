export const DEFAULT_CITY = "Vadodara";

export const DEFAULT_CITIES = [
  "Vadodara",
  "Ahmedabad",
  "Mumbai",
  "Delhi-NCR",
  "Bengaluru",
  "Hyderabad",
  "Pune",
  "Chennai",
  "Kolkata",
  "Jaipur",
  "Surat",
  "Chandigarh"
];

export const SECONDARY_NAV_LEFT = [
  { label: "Events", to: "/search", category: "all" },
  { label: "Music", to: "/category/music", category: "music" },
  { label: "Comedy", to: "/category/comedy", category: "comedy" },
  { label: "Sports", to: "/category/outdoor", category: "outdoor" },
  { label: "Theatre", to: "/category/theatre", category: "theatre" },
  { label: "Activities", to: "/category/workshops", category: "workshops" }
];

export const SECONDARY_NAV_RIGHT = [
  { label: "List Your Event", to: "/admin" },
  { label: "Offers", to: "/offers" },
  { label: "Gift Cards", to: "/gift-cards" }
];

export const DRAWER_EXTRA_LINKS = [
  { label: "My Account", to: "/my-account" },
  { label: "My Bookings", to: "/my-bookings" },
  { label: "Admin Console", to: "/admin" }
];

export const DEFAULT_SEARCH_SUGGESTIONS = [
  { id: "music-night", label: "Live Acoustic Concert", category: "Music" },
  { id: "standup-comedy", label: "Weekend Standup Comedy", category: "Comedy" },
  { id: "tech-conference", label: "Global Tech Summit", category: "Events" },
  { id: "championship-match", label: "T20 Stadium Clash", category: "Sports" },
  { id: "stage-play", label: "Classic Theatre Showcase", category: "Theatre" },
  { id: "pottery-workshop", label: "Creative Weekend Workshop", category: "Activities" }
];
