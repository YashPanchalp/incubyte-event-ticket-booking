import { Link } from "react-router-dom";
import {
  Compass,
  Drama,
  Laugh,
  Music,
  Sparkles
} from "lucide-react";

const CATEGORY_ICONS = {
  "comedy-shows": Laugh,
  "amusement-parks": Compass,
  "theatre-shows": Drama,
  "music-shows": Music,
  "workshops-more": Sparkles
};

function EventCategoryCard({ category }) {
  const Icon = CATEGORY_ICONS[category.id] || Sparkles;

  return (
    <Link
      to={category.to}
      className="group relative flex aspect-square flex-col justify-between overflow-hidden rounded-xl p-4 text-white shadow-xs transition duration-300 hover:-translate-y-0.5 hover:shadow-md focus:outline-none focus-visible:ring-2 focus-visible:ring-[var(--primary)] sm:p-5"
      style={{ backgroundColor: category.surface }}
    >
      <div>
        <h3 className="text-lg font-extrabold uppercase leading-tight tracking-tight sm:text-xl">
          {category.title}
        </h3>
        <p className="mt-1.5 text-xs font-medium text-white/80">
          {category.subtitle}
        </p>
      </div>

      <div className="flex items-end justify-between">
        <span
          className="inline-block rounded-full px-2.5 py-0.5 text-[10px] font-semibold uppercase tracking-wider text-white"
          style={{ backgroundColor: category.accent }}
        >
          Explore
        </span>

        <span className="flex h-12 w-12 items-center justify-center rounded-xl bg-white/10 text-white transition-transform duration-300 group-hover:scale-110">
          <Icon className="h-6 w-6" aria-hidden="true" />
        </span>
      </div>
    </Link>
  );
}

export default EventCategoryCard;
