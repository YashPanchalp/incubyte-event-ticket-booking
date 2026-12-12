import { Link, NavLink, Outlet } from "react-router-dom";
import { Ticket, Search } from "lucide-react";
import Button from "../components/common/Button.jsx";

const PRIMARY_NAV_ITEMS = [
  { label: "Home", to: "/" },
  { label: "Event Details", to: "/events/demo-event" },
  { label: "My Bookings", to: "/bookings" },
  { label: "Admin Console", to: "/admin" }
];

function MainLayout() {
  return (
    <div className="flex min-h-screen flex-col bg-[var(--background)] text-[var(--text-primary)]">
      {/* Primary white header */}
      <header className="sticky top-0 z-30 border-b border-[var(--border)] bg-[var(--surface)]">
        <div className="app-container flex h-16 items-center justify-between gap-4">
          <div className="flex flex-1 items-center gap-6">
            <Link
              to="/"
              className="flex shrink-0 items-center gap-2 text-lg font-bold tracking-tight text-[var(--text-primary)]"
            >
              <span className="flex h-8 w-8 items-center justify-center rounded-md bg-[var(--primary)] text-white">
                <Ticket className="h-4 w-4" aria-hidden="true" />
              </span>
              <span>
                Stage<span className="text-[var(--primary)]">Pass</span>
              </span>
            </Link>

            <div className="hidden max-w-lg flex-1 items-center gap-2 rounded-md border border-[var(--border)] bg-[var(--surface)] px-3 py-1.5 text-sm text-[var(--text-secondary)] sm:flex">
              <Search className="h-4 w-4 shrink-0" aria-hidden="true" />
              <span className="truncate">
                Search for Concerts, Conferences, Sports and Theatre
              </span>
            </div>
          </div>

          <div className="flex items-center gap-3">
            <Link to="/register" className="hidden sm:inline-block">
              <Button variant="outline" size="sm">
                Register
              </Button>
            </Link>
            <Link to="/login">
              <Button variant="primary" size="sm">
                Sign In
              </Button>
            </Link>
          </div>
        </div>

        {/* Light secondary navigation */}
        <nav
          aria-label="Secondary navigation"
          className="border-t border-[var(--border)] bg-[var(--navigation)]"
        >
          <div className="app-container flex h-10 items-center justify-between gap-4 overflow-x-auto text-xs font-medium text-[var(--text-secondary)] sm:text-sm">
            <div className="flex items-center gap-5 whitespace-nowrap">
              {PRIMARY_NAV_ITEMS.map((item) => (
                <NavLink
                  key={item.to}
                  to={item.to}
                  end={item.to === "/"}
                  className={({ isActive }) =>
                    `transition hover:text-[var(--primary)] ${
                      isActive
                        ? "font-semibold text-[var(--primary)]"
                        : "text-[var(--text-primary)]"
                    }`
                  }
                >
                  {item.label}
                </NavLink>
              ))}
            </div>
            <span className="hidden whitespace-nowrap text-xs text-[var(--text-secondary)] md:inline">
              Phase 6 Foundation Shell
            </span>
          </div>
        </nav>
      </header>

      <main className="flex-1">
        <Outlet />
      </main>

      <footer className="border-t border-[var(--border)] bg-[var(--surface)] py-5 text-center text-xs text-[var(--text-secondary)]">
        <div className="app-container">
          StagePass Event Ticket Booking System &bull; Frontend Foundation
        </div>
      </footer>
    </div>
  );
}

export default MainLayout;
