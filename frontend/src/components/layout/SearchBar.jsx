import { useEffect, useId, useMemo, useRef, useState } from "react";
import { useNavigate } from "react-router-dom";
import { Search, X } from "lucide-react";
import { DEFAULT_SEARCH_SUGGESTIONS } from "../../utils/navigation.js";

function SearchBar({
  value,
  onChange,
  onSearch,
  suggestions = DEFAULT_SEARCH_SUGGESTIONS,
  placeholder = "Search for Events, Music, Comedy, Sports and Activities",
  className = ""
}) {
  const navigate = useNavigate();
  const inputId = useId();
  const listboxId = `${inputId}-suggestions`;
  const containerRef = useRef(null);

  const isControlled = value !== undefined;
  const [internalQuery, setInternalQuery] = useState("");
  const query = isControlled ? value : internalQuery;

  const [isOpen, setIsOpen] = useState(false);
  const [activeIndex, setActiveIndex] = useState(-1);

  const filteredSuggestions = useMemo(() => {
    const trimmed = query.trim().toLowerCase();
    if (!trimmed) {
      return suggestions.slice(0, 6);
    }

    return suggestions
      .filter(
        (item) =>
          item.label.toLowerCase().includes(trimmed) ||
          item.category.toLowerCase().includes(trimmed)
      )
      .slice(0, 6);
  }, [query, suggestions]);

  useEffect(() => {
    const handleOutsideClick = (event) => {
      if (
        containerRef.current &&
        !containerRef.current.contains(event.target)
      ) {
        setIsOpen(false);
        setActiveIndex(-1);
      }
    };

    document.addEventListener("mousedown", handleOutsideClick);
    return () => document.removeEventListener("mousedown", handleOutsideClick);
  }, []);

  const updateQuery = (nextValue) => {
    if (!isControlled) {
      setInternalQuery(nextValue);
    }
    onChange?.(nextValue);
    setActiveIndex(-1);
  };

  const submitSearch = (rawTerm) => {
    const searchTerm = rawTerm.trim();
    setIsOpen(false);
    setActiveIndex(-1);

    if (onSearch) {
      onSearch(searchTerm);
    }

    if (searchTerm) {
      navigate(`/search?q=${encodeURIComponent(searchTerm)}`);
    } else {
      navigate("/search");
    }
  };

  const handleFormSubmit = (event) => {
    event.preventDefault();

    if (activeIndex >= 0 && filteredSuggestions[activeIndex]) {
      const selected = filteredSuggestions[activeIndex];
      updateQuery(selected.label);
      submitSearch(selected.label);
      return;
    }

    submitSearch(query);
  };

  const handleKeyDown = (event) => {
    if (event.key === "Escape") {
      setIsOpen(false);
      setActiveIndex(-1);
      return;
    }

    if (event.key === "ArrowDown") {
      event.preventDefault();
      if (!isOpen) {
        setIsOpen(true);
        setActiveIndex(0);
        return;
      }
      setActiveIndex((prev) =>
        filteredSuggestions.length > 0
          ? (prev + 1) % filteredSuggestions.length
          : -1
      );
      return;
    }

    if (event.key === "ArrowUp") {
      event.preventDefault();
      if (!isOpen || filteredSuggestions.length === 0) {
        return;
      }
      setActiveIndex((prev) =>
        prev <= 0 ? filteredSuggestions.length - 1 : prev - 1
      );
    }
  };

  const handleClear = () => {
    updateQuery("");
    setIsOpen(true);
  };

  const showDropdown = isOpen && filteredSuggestions.length > 0;

  return (
    <div ref={containerRef} className={`relative w-full ${className}`}>
      <form onSubmit={handleFormSubmit} role="search" className="relative">
        <Search
          aria-hidden="true"
          strokeWidth={1.75}
          className="pointer-events-none absolute top-1/2 left-3 h-4 w-4 -translate-y-1/2 text-[var(--text-secondary)]"
        />

        <input
          id={inputId}
          type="text"
          role="combobox"
          aria-label="Search events by name"
          aria-expanded={showDropdown}
          aria-controls={listboxId}
          aria-activedescendant={
            activeIndex >= 0 ? `${listboxId}-option-${activeIndex}` : undefined
          }
          aria-autocomplete="list"
          value={query}
          onFocus={() => setIsOpen(true)}
          onChange={(event) => {
            updateQuery(event.target.value);
            setIsOpen(true);
          }}
          onKeyDown={handleKeyDown}
          placeholder={placeholder}
          className="h-9 w-full rounded-[4px] border border-[var(--border)] bg-[var(--surface)] pr-9 pl-9 text-[13.5px] font-normal text-[var(--text-primary)] placeholder:text-[var(--text-secondary)]/85 focus:border-[var(--primary)] focus:outline-none"
        />

        {query.length > 0 ? (
          <button
            type="button"
            onClick={handleClear}
            aria-label="Clear search"
            className="absolute top-1/2 right-2.5 flex h-5 w-5 -translate-y-1/2 items-center justify-center rounded-full text-[var(--text-secondary)] transition hover:bg-black/5 hover:text-[var(--text-primary)]"
          >
            <X className="h-3.5 w-3.5" aria-hidden="true" />
          </button>
        ) : null}
      </form>

      {showDropdown ? (
        <ul
          id={listboxId}
          role="listbox"
          aria-label="Event search suggestions"
          className="absolute top-full right-0 left-0 z-40 mt-1 overflow-hidden rounded-md border border-[var(--border)] bg-[var(--surface)] py-1 shadow-md"
        >
          {filteredSuggestions.map((item, index) => {
            const isHighlighted = index === activeIndex;

            return (
              <li
                key={item.id}
                id={`${listboxId}-option-${index}`}
                role="option"
                aria-selected={isHighlighted}
              >
                <button
                  type="button"
                  onMouseDown={(event) => event.preventDefault()}
                  onClick={() => {
                    updateQuery(item.label);
                    submitSearch(item.label);
                  }}
                  className={`flex w-full items-center justify-between px-3.5 py-2 text-left text-sm transition ${
                    isHighlighted
                      ? "bg-[var(--background)] text-[var(--primary)]"
                      : "text-[var(--text-primary)] hover:bg-[var(--background)]"
                  }`}
                >
                  <span className="flex items-center gap-2.5 truncate">
                    <Search
                      className="h-3.5 w-3.5 shrink-0 text-[var(--text-secondary)]"
                      aria-hidden="true"
                    />
                    <span className="truncate">{item.label}</span>
                  </span>
                  <span className="ml-3 shrink-0 text-xs text-[var(--text-secondary)]">
                    {item.category}
                  </span>
                </button>
              </li>
            );
          })}
        </ul>
      ) : null}
    </div>
  );
}

export default SearchBar;
