import {
  Calendar,
  Clock,
  Hourglass,
  Languages,
  MapPin,
  Navigation,
  Users
} from "lucide-react";

const formatFullDate = (dateValue) => {
  if (!dateValue) return null;
  const parsed = new Date(dateValue);
  if (Number.isNaN(parsed.getTime())) return null;

  return parsed.toLocaleDateString("en-IN", {
    weekday: "short",
    day: "numeric",
    month: "short",
    year: "numeric"
  });
};

const formatTime = (dateValue) => {
  if (!dateValue) return null;
  const parsed = new Date(dateValue);
  if (Number.isNaN(parsed.getTime())) return null;

  return parsed.toLocaleTimeString("en-IN", {
    hour: "numeric",
    minute: "2-digit",
    hour12: true
  });
};

function MetadataRow({ icon: Icon, label, suffix }) {
  return (
    <li className="flex items-start gap-3 text-[13.5px] text-[var(--text-primary)]">
      <Icon
        className="mt-0.5 h-4 w-4 shrink-0 text-[var(--text-secondary)]"
        strokeWidth={1.6}
        aria-hidden="true"
      />
      <span className="flex flex-1 items-center gap-1.5 leading-snug">
        <span>{label}</span>
        {suffix}
      </span>
    </li>
  );
}

function EventMetadata({ event }) {
  const formattedDate = formatFullDate(event?.dateTime);
  const formattedTime = formatTime(event?.dateTime);

  const items = [
    formattedDate ? { key: "date", icon: Calendar, label: formattedDate } : null,
    formattedTime ? { key: "time", icon: Clock, label: formattedTime } : null,
    event?.duration
      ? { key: "duration", icon: Hourglass, label: event.duration }
      : null,
    event?.ageLimit
      ? { key: "age", icon: Users, label: `Age Limit - ${event.ageLimit}` }
      : null,
    event?.language
      ? { key: "language", icon: Languages, label: event.language }
      : null,
    event?.venue
      ? {
          key: "venue",
          icon: MapPin,
          label: event.venue,
          suffix: (
            <Navigation
              className="h-3.5 w-3.5 shrink-0 text-[#2563EB]"
              aria-hidden="true"
            />
          )
        }
      : null
  ].filter(Boolean);

  return (
    <ul className="space-y-3">
      {items.map((item) => (
        <MetadataRow
          key={item.key}
          icon={item.icon}
          label={item.label}
          suffix={item.suffix}
        />
      ))}
    </ul>
  );
}

export default EventMetadata;
