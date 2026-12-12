import { Link } from "react-router-dom";
import SectionHeading from "./SectionHeading.jsx";
import Button from "./Button.jsx";

function PlaceholderPage({
  title,
  subtitle,
  routeLabel,
  description,
  primaryActionLabel = "Back to Home",
  primaryActionTo = "/"
}) {
  return (
    <section className="app-container py-8">
      <SectionHeading title={title} subtitle={subtitle} className="mb-6" />

      <div className="rounded-lg border border-[var(--border)] bg-[var(--surface)] p-6 shadow-xs sm:p-8">
        <span className="inline-block rounded bg-[var(--navigation)] px-2.5 py-1 text-xs font-semibold text-[var(--text-secondary)]">
          Route: {routeLabel}
        </span>

        <p className="mt-4 max-w-2xl text-sm leading-relaxed text-[var(--text-secondary)]">
          {description}
        </p>

        <div className="mt-6 flex flex-wrap gap-3">
          <Link to={primaryActionTo}>
            <Button variant="primary" size="md">
              {primaryActionLabel}
            </Button>
          </Link>
          <Link to="/bookings">
            <Button variant="outline" size="md">
              My Bookings
            </Button>
          </Link>
        </div>
      </div>
    </section>
  );
}

export default PlaceholderPage;
