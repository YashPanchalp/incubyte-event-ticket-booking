const EVENT_CATEGORIES = [
  { id: "all", label: "All Events" },
  { id: "concert", label: "Concerts" },
  { id: "conference", label: "Conferences" },
  { id: "sports", label: "Sports" },
  { id: "theatre", label: "Theatre" }
];

function SecondaryNavbar({
  activeCategory = "all",
  onCategoryChange,
  user = null,
  activeView = "events",
  onSelectView
}) {
  return (
    <nav
      aria-label="Event categories and quick navigation"
      className="border-b border-[var(--border)] bg-[var(--navigation)]"
    >
      <div className="mx-auto flex max-w-7xl flex-wrap items-center justify-between gap-2 px-4 py-2 sm:px-6 lg:px-8">
        <div className="flex flex-wrap items-center gap-1 sm:gap-2">
          {EVENT_CATEGORIES.map((category) => {
            const isActive = activeCategory === category.id && activeView === "events";

            return (
              <button
                key={category.id}
                type="button"
                onClick={() => {
                  onSelectView?.("events");
                  onCategoryChange?.(category.id);
                }}
                className={`rounded-md px-3 py-1.5 text-xs font-medium transition sm:text-sm ${
                  isActive
                    ? "bg-[var(--surface)] font-semibold text-[var(--primary)] shadow-xs"
                    : "text-[var(--text-secondary)] hover:text-[var(--text-primary)]"
                }`}
              >
                {category.label}
              </button>
            );
          })}
        </div>

        <div className="flex items-center gap-3 text-xs font-medium sm:text-sm">
          {user ? (
            <button
              type="button"
              onClick={() => onSelectView?.("bookings")}
              className={`rounded-md px-2.5 py-1 transition ${
                activeView === "bookings"
                  ? "bg-[var(--surface)] font-semibold text-[var(--primary)] shadow-xs"
                  : "text-[var(--text-primary)] hover:text-[var(--primary)]"
              }`}
            >
              My Bookings
            </button>
          ) : null}

          {user?.role === "ADMIN" ? (
            <button
              type="button"
              onClick={() => onSelectView?.("admin")}
              className={`rounded-md px-2.5 py-1 transition ${
                activeView === "admin"
                  ? "bg-[var(--surface)] font-semibold text-[var(--primary)] shadow-xs"
                  : "text-[var(--text-primary)] hover:text-[var(--primary)]"
              }`}
            >
              Admin Console
            </button>
          ) : null}
        </div>
      </div>
    </nav>
  );
}

export default SecondaryNavbar;
