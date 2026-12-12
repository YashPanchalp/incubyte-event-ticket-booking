const formatDatePill = (dateStr) => {
  const parsed = new Date(`${dateStr}T00:00:00`);
  if (Number.isNaN(parsed.getTime())) {
    return { weekday: "", dayMonth: dateStr };
  }

  return {
    weekday: parsed.toLocaleDateString("en-IN", { weekday: "short" }),
    dayMonth: parsed.toLocaleDateString("en-IN", {
      day: "numeric",
      month: "short"
    })
  };
};

function ShowDateSelector({ shows = [], selectedDate, onSelectDate }) {
  if (shows.length === 0) {
    return null;
  }

  return (
    <div>
      <p className="mb-2 text-xs font-semibold uppercase tracking-wider text-[var(--text-secondary)]">
        Select Date
      </p>
      <div className="no-scrollbar flex gap-2.5 overflow-x-auto pb-1">
        {shows.map((item) => {
          const isSelected = item.showDate === selectedDate;
          const { weekday, dayMonth } = formatDatePill(item.showDate);

          return (
            <button
              key={item.showDate}
              type="button"
              onClick={() => onSelectDate(item.showDate)}
              aria-pressed={isSelected}
              className={`flex min-w-[82px] shrink-0 flex-col items-center rounded-md border px-3 py-2 text-center transition ${
                isSelected
                  ? "border-[var(--primary)] bg-[var(--primary)] text-white"
                  : "border-[var(--border)] bg-[var(--surface)] text-[var(--text-primary)] hover:border-[var(--primary)]"
              }`}
            >
              {weekday ? (
                <span
                  className={`text-[11px] uppercase ${
                    isSelected ? "text-white/90" : "text-[var(--text-secondary)]"
                  }`}
                >
                  {weekday}
                </span>
              ) : null}
              <span className="text-xs font-bold sm:text-sm">{dayMonth}</span>
            </button>
          );
        })}
      </div>
    </div>
  );
}

export default ShowDateSelector;
