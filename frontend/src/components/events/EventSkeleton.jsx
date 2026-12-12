function EventSkeleton({ dark = false }) {
  const blockTone = dark ? "bg-white/15" : "bg-[var(--border)]/70";
  const lineTone = dark ? "bg-white/10" : "bg-[var(--border)]/60";

  return (
    <div aria-hidden="true" className="animate-pulse">
      <div className={`aspect-[2/3] w-full rounded-lg ${blockTone}`} />
      <div className={`mt-2.5 h-4 w-4/5 rounded ${lineTone}`} />
      <div className={`mt-1.5 h-3 w-3/5 rounded ${lineTone}`} />
      <div className={`mt-1.5 h-3 w-2/5 rounded ${lineTone}`} />
    </div>
  );
}

export default EventSkeleton;
