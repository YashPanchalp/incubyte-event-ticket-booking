import { useMemo, useState } from "react";
import LocationContext from "./locationContextObject.js";
import { DEFAULT_CITIES, DEFAULT_CITY } from "../utils/navigation.js";

const STORAGE_KEY = "stagepass_selected_city";

function getInitialCity(defaultCity) {
  if (typeof window === "undefined") {
    return defaultCity;
  }

  try {
    const saved = window.localStorage.getItem(STORAGE_KEY);
    return saved && saved.trim() ? saved.trim() : defaultCity;
  } catch {
    return defaultCity;
  }
}

function LocationProvider({
  children,
  defaultCity = DEFAULT_CITY,
  cities = DEFAULT_CITIES
}) {
  const [city, setCityState] = useState(() => getInitialCity(defaultCity));
  const [availableCities, setAvailableCities] = useState(() => {
    const unique = new Set([defaultCity, ...cities]);
    return Array.from(unique);
  });

  const setCity = (nextCity) => {
    const normalized = typeof nextCity === "string" ? nextCity.trim() : "";
    if (!normalized) {
      return;
    }

    setCityState(normalized);
    setAvailableCities((prev) =>
      prev.some((item) => item.toLowerCase() === normalized.toLowerCase())
        ? prev
        : [normalized, ...prev]
    );

    try {
      window.localStorage.setItem(STORAGE_KEY, normalized);
    } catch {
      // Ignore storage errors in restricted browsing contexts.
    }
  };

  const value = useMemo(
    () => ({
      city,
      cities: availableCities,
      setCity,
      defaultCity
    }),
    [city, availableCities, defaultCity]
  );

  return (
    <LocationContext.Provider value={value}>{children}</LocationContext.Provider>
  );
}

export default LocationProvider;
