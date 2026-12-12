import { useMemo } from "react";
import { useNavigate } from "react-router-dom";
import BannerCarousel from "../components/banners/BannerCarousel.jsx";
import EventCategoryCard from "../components/events/EventCategoryCard.jsx";
import EventSection from "../components/events/EventSection.jsx";
import useEvents from "../hooks/useEvents.js";
import useLocationContext from "../hooks/useLocationContext.js";
import {
  LIVE_CATEGORY_CARDS,
  deriveHomepageSections
} from "../utils/eventHelpers.js";

function Home() {
  const navigate = useNavigate();
  const { city } = useLocationContext();

  const { events, loading, error, refetch } = useEvents({
    page: 1,
    limit: 100
  });

  const sections = useMemo(
    () => deriveHomepageSections(events, city),
    [events, city]
  );

  const handleSignInRedirect = () => {
    navigate("/login");
  };

  return (
    <div className="overflow-x-hidden bg-[var(--background)] pb-10">
      {/* 1. Promotional banner carousel */}
      <BannerCarousel />

      {/* 2. Recommended Events */}
      <EventSection
        title="Recommended Events"
        subtitle={`Handpicked upcoming events near ${city}`}
        events={sections.recommended}
        loading={loading}
        error={error}
        onRetry={refetch}
        onSignIn={handleSignInRedirect}
        seeAllTo="/search"
        emptyMessage="No upcoming events available right now."
      />

      {/* 3. The Best Of Live Events category cards */}
      <section aria-label="Best of live event categories" className="py-5 sm:py-6">
        <div className="app-container">
          <div className="mb-4 flex items-end justify-between gap-3">
            <h2 className="text-xl font-bold tracking-tight text-[var(--text-primary)] sm:text-[22px]">
              The Best Of Live Events
            </h2>
          </div>

          <div className="no-scrollbar flex snap-x snap-mandatory gap-4 overflow-x-auto pb-1 sm:gap-5">
            {LIVE_CATEGORY_CARDS.map((category) => (
              <div
                key={category.id}
                className="w-[56%] shrink-0 snap-start sm:w-[calc((100%-32px)/3)] md:w-[calc((100%-48px)/4)] lg:w-[calc((100%-80px)/5)]"
              >
                <EventCategoryCard category={category} />
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* 4. Featured Experiences (Premiere-inspired dark navy section) */}
      <EventSection
        variant="featured"
        featuredEyebrow="FEATURED"
        featuredCaption="Spotlight live experiences, tours & signature evenings"
        title="Featured Experiences"
        subtitle="Top upcoming shows across major venues"
        events={sections.featured}
        loading={loading}
        error={null}
        seeAllTo="/search"
        emptyMessage="Featured experiences will appear once upcoming events are loaded."
      />

      {/* 5. Music Events */}
      <EventSection
        title="Music Events"
        subtitle="Concerts, live tours & acoustic nights"
        events={sections.musicEvents}
        loading={loading}
        error={null}
        seeAllTo="/search?category=concert"
        emptyMessage="No upcoming music concerts available."
      />

      {/* 6. Outdoor Events */}
      <EventSection
        title="Outdoor Events"
        subtitle="Stadium clashes, marathons & open-air shows"
        events={sections.outdoorEvents}
        loading={loading}
        error={null}
        seeAllTo="/search?category=sports"
        emptyMessage="No upcoming outdoor events available."
      />

      {/* 7. Additional supported backend categories */}
      {(loading || sections.conferenceEvents.length > 0) && (
        <EventSection
          title="Conferences & Tech Summits"
          subtitle="Workshops, product forums & builder meetups"
          events={sections.conferenceEvents}
          loading={loading}
          error={null}
          seeAllTo="/search?category=conference"
          emptyMessage="No upcoming conferences available."
        />
      )}

      {(loading || sections.theatreEvents.length > 0) && (
        <EventSection
          title="Theatre & Stage"
          subtitle="Plays, musicals & comedy performances"
          events={sections.theatreEvents}
          loading={loading}
          error={null}
          seeAllTo="/search?category=theatre"
          emptyMessage="No upcoming theatre shows available."
        />
      )}
    </div>
  );
}

export default Home;
