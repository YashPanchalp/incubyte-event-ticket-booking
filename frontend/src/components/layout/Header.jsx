import Button from "../common/Button";

function Header({
  searchQuery = "",
  onSearchChange,
  onSearchSubmit,
  user = null,
  onSignIn,
  onSignOut,
  onNavigateHome
}) {
  const handleSubmit = (event) => {
    event.preventDefault();
    if (onSearchSubmit) {
      onSearchSubmit(searchQuery);
    }
  };

  return (
    <header className="sticky top-0 z-20 border-b border-[var(--border)] bg-[var(--surface)]">
      <div className="mx-auto flex max-w-7xl flex-wrap items-center justify-between gap-4 px-4 py-3 sm:px-6 lg:px-8">
        <div className="flex flex-1 items-center gap-4 sm:gap-6">
          <button
            type="button"
            onClick={onNavigateHome}
            className="flex shrink-0 items-center gap-2 text-left"
          >
            <span className="flex h-9 w-9 items-center justify-center rounded-md bg-[var(--primary)] text-sm font-bold text-white">
              SP
            </span>
            <span className="text-lg font-bold tracking-tight text-[var(--text-primary)]">
              Stage<span className="text-[var(--primary)]">Pass</span>
            </span>
          </button>

          <form
            onSubmit={handleSubmit}
            className="relative hidden max-w-md flex-1 sm:block"
          >
            <svg
              aria-hidden="true"
              viewBox="0 0 20 20"
              fill="currentColor"
              className="pointer-events-none absolute top-1/2 left-3 h-4 w-4 -translate-y-1/2 text-[var(--text-secondary)]"
            >
              <path
                fillRule="evenodd"
                d="M9 3.5a5.5 5.5 0 1 0 3.473 9.766l3.63 3.63a.75.75 0 1 0 1.06-1.06l-3.63-3.63A5.5 5.5 0 0 0 9 3.5ZM5 9a4 4 0 1 1 8 0 4 4 0 0 1-8 0Z"
                clipRule="evenodd"
              />
            </svg>
            <input
              type="search"
              value={searchQuery}
              onChange={(e) => onSearchChange?.(e.target.value)}
              placeholder="Search for Concerts, Conferences, Sports & Theatre..."
              aria-label="Search events"
              className="w-full rounded-md border border-[var(--border)] bg-[var(--background)] py-2 pr-3 pl-9 text-sm text-[var(--text-primary)] placeholder:text-[var(--text-secondary)] focus:border-[var(--primary)] focus:bg-[var(--surface)] focus:outline-none"
            />
          </form>
        </div>

        <div className="flex items-center gap-3">
          {user ? (
            <>
              <div className="hidden text-right sm:block">
                <p className="text-xs font-semibold text-[var(--text-primary)]">
                  {user.name}
                </p>
                <p className="text-[11px] uppercase tracking-wide text-[var(--text-secondary)]">
                  {user.role}
                </p>
              </div>
              <Button variant="outline" size="sm" onClick={onSignOut}>
                Sign Out
              </Button>
            </>
          ) : (
            <Button variant="primary" size="sm" onClick={onSignIn}>
              Sign In
            </Button>
          )}
        </div>

        <form onSubmit={handleSubmit} className="w-full sm:hidden">
          <input
            type="search"
            value={searchQuery}
            onChange={(e) => onSearchChange?.(e.target.value)}
            placeholder="Search events by name or venue..."
            aria-label="Search events mobile"
            className="w-full rounded-md border border-[var(--border)] bg-[var(--background)] px-3 py-2 text-sm text-[var(--text-primary)] placeholder:text-[var(--text-secondary)] focus:border-[var(--primary)] focus:bg-[var(--surface)] focus:outline-none"
          />
        </form>
      </div>
    </header>
  );
}

export default Header;
