import { Link, useLocation } from "react-router-dom";
import useAuth from "../../hooks/useAuth.js";
import { SECONDARY_NAV_LEFT, SECONDARY_NAV_RIGHT } from "../../utils/navigation.js";

function SecondaryNavbar() {
  const location = useLocation();
  const { user } = useAuth();

  const visibleRightLinks = SECONDARY_NAV_RIGHT.filter((item) => {
    if (item.to === "/admin") {
      return user?.role === "ADMIN";
    }
    return true;
  });

  return (
    <nav
      aria-label="Secondary navigation"
      className="border-b border-[var(--border)] bg-[var(--navigation)]"
    >
      <div className="app-container flex h-10 items-center justify-between gap-4 overflow-x-auto">
        <div className="flex items-center gap-4 whitespace-nowrap md:gap-5">
          {SECONDARY_NAV_LEFT.map((item) => {
            const isActive =
              location.pathname === item.to ||
              (item.category !== "all" &&
                location.pathname === `/category/${item.category}`);

            return (
              <Link
                key={item.label}
                to={item.to}
                className={`text-[13px] transition md:text-sm ${
                  isActive
                    ? "font-semibold text-[var(--primary)]"
                    : "font-normal text-[var(--text-primary)] hover:text-[var(--primary)]"
                }`}
              >
                {item.label}
              </Link>
            );
          })}
        </div>

        <div className="hidden items-center gap-4 whitespace-nowrap md:flex lg:gap-6">
          {visibleRightLinks.map((item) => {
            const isActive = location.pathname === item.to;

            return (
              <Link
                key={item.label}
                to={item.to}
                className={`text-xs transition ${
                  isActive
                    ? "font-semibold text-[var(--primary)]"
                    : "font-normal text-[var(--text-primary)] hover:text-[var(--primary)]"
                }`}
              >
                {item.label}
              </Link>
            );
          })}
        </div>
      </div>
    </nav>
  );
}

export default SecondaryNavbar;
