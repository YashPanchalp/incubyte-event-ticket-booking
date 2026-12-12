function ShowTimeSelector({ times = [], selectedTime, onSelectTime }) {
  if (times.length === 0) {
    return null;
  }

  return (
    <div>
      <p className="mb-2 text-xs font-semibold uppercase tracking-wider text-[var(--text-secondary)]">
        Select Show Time
      </p>
      <div className="flex flex-wrap gap-2.5">
        {times.map((time) => {
          const isSelected = time === selectedTime;

          return (
            <button
              key={time}
              type="button"
              onClick={() => onSelectTime(time)}
              aria-pressed={isSelected}
              className={`rounded-[4px] border px-4 py-2 text-xs font-semibold transition sm:text-sm ${
                isSelected
                  ? "border-[var(--primary)] bg-[var(--primary)]/10 text-[var(--primary)]"
                  : "border-[var(--border)] bg-[var(--surface)] text-[var(--success)] hover:border-[var(--primary)]"
              }`}
            >
              {time}
            </button>
          );
        })}
      </div>
    </div>
  );
}

export default ShowTimeSelector;
