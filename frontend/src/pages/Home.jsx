import { useMemo } from "react";
import { useNavigate } from "react-router-dom";
import BannerCarousel from "../components/banners/BannerCarousel.jsx";
import CategorySection from "../components/categories/CategorySection.jsx";
import EventSection from "../components/events/EventSection.jsx";
import FeaturedSection from "../components/featured/FeaturedSection.jsx";
import useEvents from "../hooks/useEvents.js";
import useLocationContext from "../hooks/useLocationContext.js";
import { deriveHomepageSections } from "../utils/eventHelpers.js";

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
      <CategorySection
        title="The Best Of Live Events"
        events={events}
        loading={loading}
      />

      {/* 4. Featured Experiences (Dark #2C314A Premiere-inspired section) */}
      <FeaturedSection
        title="Featured Experiences"
        subtitle="Spotlight concerts, stage plays & upcoming shows"
        eyebrow="FEATURED"
        caption="Curated live experiences across top venues"
        events={sections.featured}
        loading={loading}
        seeAllTo="/search"
      />

      {/* 5. Your Music Studio (Music Events) */}
      <EventSection
        title="Your Music Studio"
        subtitle="Concerts, live tours & acoustic nights"
        events={sections.musicEvents}
        loading={loading}
        error={null}
        seeAllTo="/category/music"
        emptyMessage="No upcoming music concerts available."
      />

      {/* 6. Outdoor Events */}
      <EventSection
        title="Outdoor Events"
        subtitle="Stadium clashes, marathons & open-air shows"
        events={sections.outdoorEvents}
        loading={loading}
        error={null}
        seeAllTo="/category/outdoor"
        emptyMessage="No upcoming outdoor events available."
      />

      {/* 7. Additional supported backend categories */}
      {(loading || sections.conferenceEvents.length > 0) && (
        <EventSection
          title="Workshops & Conferences"
          subtitle="Tech summits, product forums & builder meetups"
          events={sections.conferenceEvents}
          loading={loading}
          error={null}
          seeAllTo="/category/workshops"
          emptyMessage="No upcoming workshops or conferences available."
        />
      )}

      {(loading || sections.theatreEvents.length > 0) && (
        <EventSection
          title="Theatre & Stage"
          subtitle="Plays, musicals & comedy performances"
          events={sections.theatreEvents}
          loading={loading}
          error={null}
          seeAllTo="/category/theatre"
          emptyMessage="No upcoming theatre shows available."
        />
      )}
    </div>
  );
}

export default Home;
