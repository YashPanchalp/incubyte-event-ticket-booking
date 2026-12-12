import { useState } from "react";
import { Link } from "react-router-dom";

function CategoryCard({ category, eventCount = 0, loading = false }) {
  const [imageError, setImageError] = useState(false);
  const hasImage = Boolean(category.imageUrl) && !imageError;

  const countLabel = loading
    ? "Loading..."
    : eventCount === 1
      ? "1 Event"
      : `${eventCount} Events`;

  return (
    <Link
      to={category.to}
      className="group relative block aspect-square w-full overflow-hidden rounded-lg shadow-xs transition duration-300 hover:-translate-y-0.5 hover:shadow-md focus:outline-none focus-visible:ring-2 focus-visible:ring-[var(--primary)]"
      style={{ backgroundColor: category.surface || "#2C314A" }}
    >
      {hasImage ? (
        <img
          src={category.imageUrl}
          alt={category.title}
          loading="lazy"
          onError={() => setImageError(true)}
          className="h-full w-full object-cover transition-transform duration-500 group-hover:scale-105"
        />
      ) : null}

      {/* Scrim overlay for crisp white heading legibility */}
      <div
        aria-hidden="true"
        className="absolute inset-0 bg-gradient-to-b from-black/30 via-transparent to-black/10"
      />

      <div className="relative z-10 flex h-full flex-col justify-start p-4 text-white sm:p-5">
        <h3 className="max-w-[85%] text-lg font-extrabold uppercase leading-[1.15] tracking-tight drop-shadow-xs sm:text-[20px]">
          {category.title}
        </h3>
        <p className="mt-1.5 text-xs font-medium text-white/95 sm:text-[13px]">
          {countLabel}
        </p>
      </div>
    </Link>
  );
}

export default CategoryCard;
