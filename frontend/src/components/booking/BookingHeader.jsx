import { Link } from "react-router-dom";
import { ChevronLeft, Ticket } from "lucide-react";

function BookingHeader({ eventName, onBack }) {
  return (
    <header className="sticky top-0 z-30 border-b border-[var(--border)] bg-[var(--surface)]">
      <div className="app-container flex h-14 items-center justify-between gap-4 md:h-16">
        <div className="flex min-w-0 items-center gap-3 sm:gap-5">
          <Link
            to="/"
            aria-label="StagePass home"
            className="hidden shrink-0 items-center gap-1.5 font-bold tracking-tight text-[var(--text-primary)] sm:flex"
          >
            <span className="flex h-6 w-6 items-center justify-center rounded-[4px] bg-[var(--primary)] text-white">
              <Ticket className="h-3.5 w-3.5" aria-hidden="true" />
            </span>
            <span className="text-[17px] leading-none">
              stage<span className="text-[var(--primary)]">pass</span>
            </span>
          </Link>

          <button
            type="button"
            onClick={onBack}
            aria-label="Go back"
            className="inline-flex h-8 w-8 shrink-0 items-center justify-center rounded-full text-[var(--text-primary)] transition hover:bg-[var(--background)]"
          >
            <ChevronLeft className="h-5 w-5" aria-hidden="true" />
          </button>

          <h1 className="truncate text-sm font-bold text-[var(--text-primary)] sm:text-base">
            {eventName || "Book Tickets"}
          </h1>
        </div>
      </div>
    </header>
  );
}

export default BookingHeader;
