import { useEffect } from "react";
import { Link, useNavigate } from "react-router-dom";
import { ChevronRight, MapPin, Ticket, X } from "lucide-react";
import {
  DRAWER_EXTRA_LINKS,
  SECONDARY_NAV_LEFT,
  SECONDARY_NAV_RIGHT
} from "../../utils/navigation.js";
import useLocationContext from "../../hooks/useLocationContext.js";
import useAuth from "../../hooks/useAuth.js";

function DrawerSection({ title, items, onNavigate }) {
  return (
    <div className="border-b border-[var(--border)] py-3">
      <p className="px-4 pb-1.5 text-[11px] font-semibold uppercase tracking-wider text-[var(--text-secondary)]">
        {title}
      </p>
      <ul>
        {items.map((item) => (
          <li key={item.label}>
            <Link
              to={item.to}
              onClick={onNavigate}
              className="flex items-center justify-between px-4 py-2.5 text-sm text-[var(--text-primary)] transition hover:bg-[var(--background)] hover:text-[var(--primary)]"
            >
              <span>{item.label}</span>
              <ChevronRight
                aria-hidden="true"
                className="h-4 w-4 text-[var(--text-secondary)]"
              />
            </Link>
          </li>
        ))}
      </ul>
    </div>
  );
}

function MobileMenu({ isOpen, onClose, onSignIn }) {
  const navigate = useNavigate();
  const { city, cities, setCity } = useLocationContext();
  const { user, isAuthenticated, logout } = useAuth();

  useEffect(() => {
    if (!isOpen) {
      return undefined;
    }

    const handleEscape = (event) => {
      if (event.key === "Escape") {
        onClose();
      }
    };

    const previousOverflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    document.addEventListener("keydown", handleEscape);

    return () => {
      document.body.style.overflow = previousOverflow;
      document.removeEventListener("keydown", handleEscape);
    };
  }, [isOpen, onClose]);

  if (!isOpen) {
    return null;
  }

  return (
    <div className="fixed inset-0 z-50 flex justify-end">
      <div
        aria-hidden="true"
        onClick={onClose}
        className="fixed inset-0 bg-black/45 transition-opacity"
      />

      <aside
        role="dialog"
        aria-modal="true"
        aria-label="Navigation menu"
        className="relative z-10 flex h-full w-80 max-w-[85vw] flex-col bg-[var(--surface)] shadow-xl"
      >
        <div className="flex items-center justify-between border-b border-[var(--border)] bg-[var(--premiere)] px-4 py-4 text-white">
          <div>
            <p className="text-base font-bold">
              {isAuthenticated ? `Hey, ${user.name}!` : "Hey!"}
            </p>
            <p className="text-xs text-white/75">
              {isAuthenticated
                ? `${user.email || user.phone || ""} (${user.role})`
                : "Unlock personalized event passes"}
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close navigation menu"
            className="rounded-md p-1.5 text-white/80 transition hover:bg-white/10 hover:text-white"
          >
            <X className="h-5 w-5" aria-hidden="true" />
          </button>
        </div>

        <div className="flex items-center justify-between gap-3 border-b border-[var(--border)] bg-[var(--surface)] px-4 py-3 shadow-xs">
          <div className="flex items-center gap-2.5 text-xs text-[var(--text-secondary)]">
            <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-[var(--background)] text-[var(--primary)]">
              <Ticket className="h-4 w-4" aria-hidden="true" />
            </span>
            <span>
              {isAuthenticated
                ? "Signed in and ready to book tickets"
                : "Sign in to book and manage tickets"}
            </span>
          </div>
          {isAuthenticated ? (
            <button
              type="button"
              onClick={async () => {
                await logout();
                onClose();
                navigate("/", { replace: true });
              }}
              className="shrink-0 rounded-[4px] border border-[var(--border)] px-3 py-1.5 text-xs font-semibold text-[var(--text-primary)] transition hover:border-[var(--primary)] hover:text-[var(--primary)]"
            >
              Sign out
            </button>
          ) : (
            <button
              type="button"
              onClick={() => {
                onClose();
                onSignIn?.();
              }}
              className="shrink-0 rounded-[4px] border border-[var(--primary)] px-3 py-1.5 text-xs font-semibold text-[var(--primary)] transition hover:bg-[var(--primary)] hover:text-white"
            >
              Sign in
            </button>
          )}
        </div>

        <div className="flex-1 overflow-y-auto">
          <div className="border-b border-[var(--border)] px-4 py-3">
            <p className="mb-2 flex items-center gap-1.5 text-xs font-semibold text-[var(--text-secondary)]">
              <MapPin
                className="h-3.5 w-3.5 text-[var(--primary)]"
                aria-hidden="true"
              />
              <span>City: {city}</span>
            </p>
            <div className="flex flex-wrap gap-1.5">
              {cities.slice(0, 6).map((item) => {
                const isSelected = item.toLowerCase() === city.toLowerCase();
                return (
                  <button
                    key={item}
                    type="button"
                    onClick={() => setCity(item)}
                    className={`rounded-full border px-2.5 py-1 text-xs transition ${
                      isSelected
                        ? "border-[var(--primary)] bg-[var(--primary)] text-white"
                        : "border-[var(--border)] bg-[var(--surface)] text-[var(--text-primary)] hover:border-[var(--primary)]"
                    }`}
                  >
                    {item}
                  </button>
                );
              })}
            </div>
          </div>

          <DrawerSection
            title="Explore Events"
            items={SECONDARY_NAV_LEFT}
            onNavigate={onClose}
          />
          <DrawerSection
            title="More"
            items={SECONDARY_NAV_RIGHT.filter(
              (item) => item.to !== "/admin" || user?.role === "ADMIN"
            )}
            onNavigate={onClose}
          />
          <DrawerSection
            title="Account"
            items={[
              ...DRAWER_EXTRA_LINKS.filter(
                (item) => item.to !== "/admin" || user?.role === "ADMIN"
              ),
              ...(user?.role === "ADMIN" || user?.role === "ORGANIZER"
                ? [{ label: "Gate Check-In", to: "/check-in" }]
                : [])
            ]}
            onNavigate={onClose}
          />
        </div>
      </aside>
    </div>
  );
}

export default MobileMenu;
