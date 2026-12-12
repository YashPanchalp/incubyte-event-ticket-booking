import { useState } from "react";
import { Link, useParams } from "react-router-dom";
import { Check, Share2 } from "lucide-react";
import Button from "../components/common/Button.jsx";
import BookingCard from "../components/event-details/BookingCard.jsx";
import EventBanner from "../components/event-details/EventBanner.jsx";
import EventDescription from "../components/event-details/EventDescription.jsx";
import EventInfo from "../components/event-details/EventInfo.jsx";
import VenueInformation from "../components/event-details/VenueInformation.jsx";
import useAuth from "../hooks/useAuth.js";
import useEventDetails from "../hooks/useEventDetails.js";

function EventDetailsSkeleton() {
  return (
    <div aria-hidden="true" className="app-container animate-pulse py-8">
      <div className="mb-6 h-8 w-2/3 rounded bg-[var(--border)]/70" />
      <div className="grid grid-cols-1 gap-7 lg:grid-cols-12">
        <div className="space-y-4 lg:col-span-8">
          <div className="aspect-[16/9] max-h-[400px] w-full rounded-lg bg-[var(--border)]/70" />
          <div className="h-6 w-48 rounded bg-[var(--border)]/60" />
          <div className="h-24 w-full rounded bg-[var(--border)]/50" />
        </div>
        <div className="lg:col-span-4">
          <div className="h-72 w-full rounded-lg bg-[var(--border)]/70" />
        </div>
      </div>
    </div>
  );
}

function EventDetails() {
  const { eventId } = useParams();
  const { openAuthModal } = useAuth();
  const {
    event,
    loading,
    error,
    togglingInterest,
    interestError,
    toggleInterest,
    refetch
  } = useEventDetails(eventId);

  const [copied, setCopied] = useState(false);

  const handleShare = async () => {
    try {
      const shareUrl = window.location.href;
      if (navigator.share) {
        await navigator.share({
          title: event?.name || "StagePass Event",
          url: shareUrl
        });
        return;
      }

      if (navigator.clipboard?.writeText) {
        await navigator.clipboard.writeText(shareUrl);
        setCopied(true);
        window.setTimeout(() => setCopied(false), 2000);
      }
    } catch {
      // Ignore user-cancelled share sheets or unsupported clipboard permissions.
    }
  };

  if (loading) {
    return (
      <div className="min-h-[70vh] bg-[var(--surface)]">
        <EventDetailsSkeleton />
      </div>
    );
  }

  if (error) {
    return (
      <section className="app-container py-12">
        <div className="mx-auto max-w-lg rounded-xl border border-[var(--border)] bg-[var(--surface)] p-8 text-center shadow-xs">
          <h1 className="text-xl font-bold text-[var(--text-primary)]">
            {error.isNotFound
              ? "Event Not Found"
              : error.isAuthError
                ? "Sign in to View Event Details"
                : "Unable to Load Event"}
          </h1>
          <p className="mt-2 text-sm text-[var(--text-secondary)]">
            {error.message}
          </p>

          <div className="mt-6 flex flex-wrap justify-center gap-3">
            {error.isAuthError ? (
              <Button variant="primary" size="sm" onClick={openAuthModal}>
                Sign in
              </Button>
            ) : null}
            {!error.isNotFound ? (
              <Button variant="outline" size="sm" onClick={refetch}>
                Retry
              </Button>
            ) : null}
            <Link to="/">
              <Button variant="outline" size="sm">
                Back to Home
              </Button>
            </Link>
          </div>
        </div>
      </section>
    );
  }

  if (!event) {
    return null;
  }

  return (
    <div className="min-h-[70vh] overflow-x-hidden bg-[var(--surface)] pb-14">
      <div className="app-container pt-6 sm:pt-7">
        {/* Two-column BookMyShow reference layout: Title & Share sit above Banner in left column */}
        <div className="grid grid-cols-1 items-start gap-7 lg:grid-cols-12">
          <div className="lg:col-span-8">
            <div className="mb-4 flex items-start justify-between gap-4">
              <h1 className="text-2xl font-bold leading-snug tracking-tight text-[var(--text-primary)] sm:text-[26px]">
                {event.name}
              </h1>

              <button
                type="button"
                onClick={handleShare}
                aria-label="Share event"
                className="inline-flex shrink-0 items-center gap-1.5 rounded-full border border-[var(--border)] bg-[var(--surface)] p-2 text-xs font-medium text-[var(--text-secondary)] transition hover:border-[var(--primary)] hover:text-[var(--primary)]"
              >
                {copied ? (
                  <>
                    <Check
                      className="h-4 w-4 text-[var(--success)]"
                      aria-hidden="true"
                    />
                    <span className="pr-1 text-[var(--success)]">Copied</span>
                  </>
                ) : (
                  <Share2 className="h-4 w-4" strokeWidth={1.6} aria-hidden="true" />
                )}
              </button>
            </div>

            <EventBanner event={event} />

            <EventInfo
              event={event}
              onToggleInterest={toggleInterest}
              togglingInterest={togglingInterest}
              interestError={interestError}
            />

            <EventDescription event={event} />

            <VenueInformation event={event} />
          </div>

          <div className="lg:col-span-4 lg:pt-[52px]">
            <BookingCard event={event} />
          </div>
        </div>
      </div>
    </div>
  );
}

export default EventDetails;
