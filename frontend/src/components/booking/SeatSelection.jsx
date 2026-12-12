function SeatSelection({
  seatLayout,
  reservedSeats = [],
  selectedSeats = [],
  requiredCount = 0,
  onToggleSeat
}) {
  if (!seatLayout) {
    return null;
  }

  const rows = seatLayout.rows || [];
  const seatsPerRow = seatLayout.seatsPerRow || 8;
  const reservedSet = new Set(reservedSeats);
  const selectedSet = new Set(selectedSeats);

  return (
    <div className="rounded-lg border border-[var(--border)] bg-[var(--surface)] p-5 shadow-xs">
      <div className="mb-5 flex flex-wrap items-center justify-between gap-2">
        <div>
          <h2 className="text-base font-bold text-[var(--text-primary)]">
            Select Seats
          </h2>
          <p className="mt-0.5 text-xs text-[var(--text-secondary)]">
            Choose {requiredCount} {requiredCount === 1 ? "seat" : "seats"} (
            {selectedSeats.length} of {requiredCount} selected)
          </p>
        </div>

        {selectedSeats.length > 0 ? (
          <div className="text-xs font-semibold text-[var(--primary)]">
            Seats: {selectedSeats.join(", ")}
          </div>
        ) : null}
      </div>

      {/* Stage / Screen indicator */}
      <div className="mx-auto mb-6 max-w-md text-center">
        <div className="h-2 rounded-t-full bg-[var(--premiere)]/80" />
        <p className="mt-1 text-[10px] font-semibold uppercase tracking-widest text-[var(--text-secondary)]">
          Stage This Way
        </p>
      </div>

      {/* Seat rows */}
      <div className="overflow-x-auto pb-2">
        <div className="mx-auto flex w-fit flex-col gap-2.5">
          {rows.map((rowLabel) => (
            <div key={rowLabel} className="flex items-center gap-2">
              <span className="w-5 text-center text-xs font-bold text-[var(--text-secondary)]">
                {rowLabel}
              </span>

              <div className="flex gap-1.5 sm:gap-2">
                {Array.from({ length: seatsPerRow }).map((_, index) => {
                  const seatId = `${rowLabel}${index + 1}`;
                  const isReserved = reservedSet.has(seatId);
                  const isSelected = selectedSet.has(seatId);
                  const limitReached =
                    !isSelected && selectedSeats.length >= requiredCount;

                  return (
                    <button
                      key={seatId}
                      type="button"
                      disabled={isReserved || limitReached}
                      onClick={() => onToggleSeat(seatId)}
                      aria-label={`Seat ${seatId}${
                        isReserved
                          ? " booked"
                          : isSelected
                            ? " selected"
                            : " available"
                      }`}
                      aria-pressed={isSelected}
                      className={`flex h-8 w-8 items-center justify-center rounded-[4px] border text-[11px] font-semibold transition sm:h-9 sm:w-9 ${
                        isReserved
                          ? "cursor-not-allowed border-[var(--border)] bg-[var(--border)]/70 text-[var(--text-secondary)]"
                          : isSelected
                            ? "border-[var(--success)] bg-[var(--success)] text-white"
                            : "border-[var(--success)] bg-[var(--surface)] text-[var(--success)] hover:bg-[var(--success)]/10 disabled:cursor-not-allowed disabled:opacity-45"
                      }`}
                    >
                      {index + 1}
                    </button>
                  );
                })}
              </div>
            </div>
          ))}
        </div>
      </div>

      {/* Legend */}
      <div className="mt-5 flex flex-wrap items-center justify-center gap-5 border-t border-[var(--border)] pt-3.5 text-xs text-[var(--text-secondary)]">
        <span className="inline-flex items-center gap-1.5">
          <span className="h-3.5 w-3.5 rounded-[3px] border border-[var(--success)] bg-[var(--surface)]" />
          Available
        </span>
        <span className="inline-flex items-center gap-1.5">
          <span className="h-3.5 w-3.5 rounded-[3px] bg-[var(--success)]" />
          Selected
        </span>
        <span className="inline-flex items-center gap-1.5">
          <span className="h-3.5 w-3.5 rounded-[3px] bg-[var(--border)]" />
          Booked
        </span>
      </div>
    </div>
  );
}

export default SeatSelection;
