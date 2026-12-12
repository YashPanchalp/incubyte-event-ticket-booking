import { Link, useNavigate } from "react-router-dom";
import { Menu, Ticket } from "lucide-react";
import SearchBar from "./SearchBar.jsx";
import LocationSelector from "./LocationSelector.jsx";
import useAuth from "../../hooks/useAuth.js";

function MainNavbar({
  searchQuery,
  onSearchChange,
  onSearchSubmit,
  onSignIn,
  onOpenMenu
}) {
  const navigate = useNavigate();
  const { user, isAuthenticated, logout } = useAuth();

  const handleLogout = async () => {
    await logout();
    navigate("/", { replace: true });
  };

  return (
    <div className="border-b border-[var(--border)]/60 bg-[var(--surface)]">
      <div className="app-container flex h-14 items-center justify-between gap-3 md:h-16 md:gap-5">
        <div className="flex min-w-0 flex-1 items-center gap-4 lg:gap-6">
          <Link
            to="/"
            aria-label="StagePass home"
            className="flex shrink-0 items-center gap-1.5 font-bold tracking-tight text-[var(--text-primary)]"
          >
            <span className="flex h-6 w-6 items-center justify-center rounded-[4px] bg-[var(--primary)] text-white">
              <Ticket className="h-3.5 w-3.5" aria-hidden="true" />
            </span>
            <span className="text-[18px] leading-none">
              stage<span className="text-[var(--primary)]">pass</span>
            </span>
          </Link>

          <SearchBar
            value={searchQuery}
            onChange={onSearchChange}
            onSearch={onSearchSubmit}
            className="hidden min-w-0 max-w-[540px] flex-1 md:block"
          />
        </div>

        <div className="flex shrink-0 items-center gap-3 sm:gap-5 lg:gap-6">
          <LocationSelector />

          {isAuthenticated ? (
            <div className="flex items-center gap-2.5">
              {user?.role === "ADMIN" ? (
                <Link
                  to="/admin"
                  className="hidden rounded bg-[#2C314A] px-2.5 py-1 text-[11px] font-semibold text-white transition hover:bg-[#E84D68] sm:inline-flex"
                >
                  Admin
                </Link>
              ) : null}
              <Link
                to="/my-account"
                className="hidden max-w-[130px] truncate text-xs font-medium text-[var(--text-primary)] transition hover:text-[var(--primary)] sm:inline"
              >
                Hi, {user.name}
              </Link>
              <button
                type="button"
                onClick={handleLogout}
                className="inline-flex h-[27px] items-center justify-center rounded-[4px] border border-[var(--border)] bg-[var(--surface)] px-3 text-xs leading-none font-medium text-[var(--text-primary)] transition hover:border-[var(--primary)] hover:text-[var(--primary)]"
              >
                Sign out
              </button>
            </div>
          ) : (
            <button
              type="button"
              onClick={onSignIn}
              className="inline-flex h-[27px] min-w-[66px] items-center justify-center rounded-[4px] bg-[var(--primary)] px-3.5 text-xs leading-none font-medium text-white transition hover:bg-[var(--primary-hover)] focus:outline-none focus-visible:ring-2 focus-visible:ring-[var(--primary)] focus-visible:ring-offset-2"
            >
              Sign in
            </button>
          )}

          <button
            type="button"
            onClick={onOpenMenu}
            aria-label="Open navigation menu"
            className="inline-flex h-8 w-6 items-center justify-end rounded-[4px] text-[var(--text-primary)] transition hover:text-[var(--primary)] focus:outline-none focus-visible:ring-2 focus-visible:ring-[var(--primary)]"
          >
            <Menu
              className="h-[22px] w-[22px]"
              strokeWidth={1.75}
              aria-hidden="true"
            />
          </button>
        </div>
      </div>

      {/* Compact mobile search bar */}
      <div className="app-container pb-2.5 md:hidden">
        <SearchBar
          value={searchQuery}
          onChange={onSearchChange}
          onSearch={onSearchSubmit}
          placeholder="Search events by name..."
        />
      </div>
    </div>
  );
}

export default MainNavbar;
