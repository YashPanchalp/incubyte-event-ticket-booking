import { useEffect, useMemo, useRef, useState } from "react";
import { Check, ChevronDown, MapPin, Search } from "lucide-react";
import useLocationContext from "../../hooks/useLocationContext.js";

function LocationSelector({ className = "" }) {
  const { city, cities, setCity } = useLocationContext();
  const [isOpen, setIsOpen] = useState(false);
  const [citySearch, setCitySearch] = useState("");
  const wrapperRef = useRef(null);
  const searchInputRef = useRef(null);

  const filteredCities = useMemo(() => {
    const term = citySearch.trim().toLowerCase();
    if (!term) {
      return cities;
    }

    return cities.filter((item) => item.toLowerCase().includes(term));
  }, [cities, citySearch]);

  const closeDropdown = () => {
    setIsOpen(false);
    setCitySearch("");
  };

  useEffect(() => {
    const handleOutsideClick = (event) => {
      if (wrapperRef.current && !wrapperRef.current.contains(event.target)) {
        closeDropdown();
      }
    };

    const handleEscape = (event) => {
      if (event.key === "Escape") {
        closeDropdown();
      }
    };

    document.addEventListener("mousedown", handleOutsideClick);
    document.addEventListener("keydown", handleEscape);
    return () => {
      document.removeEventListener("mousedown", handleOutsideClick);
      document.removeEventListener("keydown", handleEscape);
    };
  }, []);

  useEffect(() => {
    if (isOpen) {
      searchInputRef.current?.focus();
    }
  }, [isOpen]);

  const handleSelectCity = (selectedCity) => {
    setCity(selectedCity);
    closeDropdown();
  };

  const trimmedSearch = citySearch.trim();
  const canUseCustomCity =
    trimmedSearch.length > 0 &&
    !cities.some((item) => item.toLowerCase() === trimmedSearch.toLowerCase());

  return (
    <div ref={wrapperRef} className={`relative ${className}`}>
      <button
        type="button"
        onClick={() => (isOpen ? closeDropdown() : setIsOpen(true))}
        aria-haspopup="listbox"
        aria-expanded={isOpen}
        aria-label={`Selected city: ${city}. Change location`}
        className="inline-flex items-center gap-2 rounded-[4px] py-1 text-[13px] font-normal text-[var(--text-primary)] transition hover:text-[var(--primary)] focus:outline-none focus-visible:ring-2 focus-visible:ring-[var(--primary)] sm:text-sm"
      >
        <span className="max-w-[96px] truncate sm:max-w-[120px]">{city}</span>
        <ChevronDown
          aria-hidden="true"
          strokeWidth={1.75}
          className={`h-3.5 w-3.5 text-[var(--text-secondary)] transition-transform ${
            isOpen ? "rotate-180" : ""
          }`}
        />
      </button>

      {isOpen ? (
        <div className="absolute top-full right-0 z-50 mt-2 w-56 max-w-[calc(100vw-2rem)] rounded-md border border-[var(--border)] bg-[var(--surface)] p-3 shadow-lg sm:w-64">
          <div className="relative mb-2">
            <Search
              aria-hidden="true"
              className="pointer-events-none absolute top-1/2 left-2.5 h-3.5 w-3.5 -translate-y-1/2 text-[var(--text-secondary)]"
            />
            <input
              ref={searchInputRef}
              type="text"
              value={citySearch}
              onChange={(event) => setCitySearch(event.target.value)}
              placeholder="Search for your city"
              aria-label="Filter cities"
              className="h-8 w-full rounded-[4px] border border-[var(--border)] bg-[var(--surface)] pr-2.5 pl-8 text-xs text-[var(--text-primary)] placeholder:text-[var(--text-secondary)] focus:border-[var(--primary)] focus:outline-none"
            />
          </div>

          <ul
            role="listbox"
            aria-label="Available cities"
            className="max-h-52 space-y-0.5 overflow-y-auto"
          >
            {filteredCities.map((item) => {
              const isSelected = item.toLowerCase() === city.toLowerCase();

              return (
                <li key={item}>
                  <button
                    type="button"
                    role="option"
                    aria-selected={isSelected}
                    onClick={() => handleSelectCity(item)}
                    className={`flex w-full items-center justify-between rounded-[4px] px-2.5 py-1.5 text-left text-sm transition ${
                      isSelected
                        ? "bg-[var(--background)] font-semibold text-[var(--primary)]"
                        : "text-[var(--text-primary)] hover:bg-[var(--background)]"
                    }`}
                  >
                    <span className="flex items-center gap-2 truncate">
                      <MapPin
                        aria-hidden="true"
                        className="h-3.5 w-3.5 shrink-0 text-[var(--text-secondary)]"
                      />
                      <span className="truncate">{item}</span>
                    </span>
                    {isSelected ? (
                      <Check
                        aria-hidden="true"
                        className="h-3.5 w-3.5 shrink-0 text-[var(--primary)]"
                      />
                    ) : null}
                  </button>
                </li>
              );
            })}

            {filteredCities.length === 0 && !canUseCustomCity ? (
              <li className="px-2.5 py-2 text-center text-xs text-[var(--text-secondary)]">
                No matching cities found
              </li>
            ) : null}
          </ul>

          {canUseCustomCity ? (
            <button
              type="button"
              onClick={() => handleSelectCity(trimmedSearch)}
              className="mt-2 w-full rounded-[4px] border border-[var(--border)] bg-[var(--navigation)] px-2.5 py-1.5 text-left text-xs font-medium text-[var(--text-primary)] transition hover:border-[var(--primary)] hover:text-[var(--primary)]"
            >
              Use &ldquo;{trimmedSearch}&rdquo;
            </button>
          ) : null}
        </div>
      ) : null}
    </div>
  );
}

export default LocationSelector;
