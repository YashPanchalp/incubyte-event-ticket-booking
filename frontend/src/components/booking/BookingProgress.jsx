import { Check, ChevronRight } from "lucide-react";

const formatVenueBarDate = (showDate, showTime) => {
  if (!showDate) return showTime || "";
  const parsed = new Date(`${showDate}T00:00:00`);
  if (Number.isNaN(parsed.getTime())) {
    return showTime ? `${showDate} | ${showTime}` : showDate;
  }

  const label = parsed.toLocaleDateString("en-IN", {
    weekday: "short",
    day: "numeric",
    month: "short"
  });

  return showTime ? `${label} | ${showTime}` : label;
};

function BookingProgress({
  steps,
  activeStep,
  venue,
  showDate,
  showTime
}) {
  const scheduleSummary = formatVenueBarDate(showDate, showTime);

  return (
    <div>
      {/* Stepper bar */}
      <div className="border-b border-[var(--border)] bg-[var(--surface)] py-3">
        <div className="app-container flex items-center justify-center gap-2 overflow-x-auto text-xs sm:gap-4 sm:text-[13px]">
          {steps.map((step, index) => {
            const stepNumber = index + 1;
            const isCompleted = stepNumber < activeStep;
            const isActive = stepNumber === activeStep;

            return (
              <div key={step.id} className="flex shrink-0 items-center gap-2 sm:gap-3">
                <div className="flex items-center gap-2">
                  <span
                    className={`flex h-5 w-5 items-center justify-center rounded-full text-[11px] font-bold ${
                      isCompleted
                        ? "bg-[var(--success)] text-white"
                        : isActive
                          ? "bg-[var(--text-primary)] text-white"
                          : "bg-[var(--border)] text-[var(--text-secondary)]"
                    }`}
                  >
                    {isCompleted ? (
                      <Check className="h-3 w-3" aria-hidden="true" />
                    ) : (
                      stepNumber
                    )}
                  </span>
                  <span
                    className={
                      isActive
                        ? "font-semibold text-[var(--text-primary)]"
                        : "font-normal text-[var(--text-secondary)]"
                    }
                  >
                    {step.label}
                  </span>
                </div>

                {index < steps.length - 1 ? (
                  <ChevronRight
                    className="h-4 w-4 text-[var(--text-secondary)]"
                    aria-hidden="true"
                  />
                ) : null}
              </div>
            );
          })}
        </div>
      </div>

      {/* Venue + Show summary strip matching BookMyShow reference */}
      {venue || scheduleSummary ? (
        <div className="border-b border-[var(--border)] bg-[#E5E7EB]/80 py-2.5">
          <div className="app-container text-xs font-medium text-[var(--text-primary)] sm:text-[13px]">
            {venue ? <p>{venue}</p> : null}
            {scheduleSummary ? (
              <p className="mt-0.5 text-[var(--text-secondary)]">
                {scheduleSummary}
              </p>
            ) : null}
          </div>
        </div>
      ) : null}
    </div>
  );
}

export default BookingProgress;
