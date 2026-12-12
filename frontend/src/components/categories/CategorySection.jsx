import { useMemo } from "react";
import SectionHeading from "../common/SectionHeading.jsx";
import CategoryCarousel from "./CategoryCarousel.jsx";
import {
  LIVE_CATEGORY_CARDS,
  computeCategoryCounts
} from "../../utils/eventHelpers.js";

function CategorySection({
  title = "The Best Of Live Events",
  subtitle,
  events = [],
  loading = false
}) {
  const countsBySlug = useMemo(
    () => computeCategoryCounts(events),
    [events]
  );

  return (
    <section aria-label={title} className="py-6 sm:py-7">
      <div className="app-container">
        <SectionHeading title={title} subtitle={subtitle} className="mb-4" />

        <CategoryCarousel
          categories={LIVE_CATEGORY_CARDS}
          countsBySlug={countsBySlug}
          loading={loading}
        />
      </div>
    </section>
  );
}

export default CategorySection;
