function StepItem({ stepNumber, title, description }) {
  return (
    <div className="relative rounded-2xl border border-slate-800 bg-slate-900/40 p-6">
      <span className="inline-flex h-9 w-9 items-center justify-center rounded-full bg-indigo-600/20 text-sm font-bold text-indigo-300 ring-1 ring-indigo-500/40">
        {stepNumber}
      </span>
      <h3 className="mt-4 text-base font-semibold text-white">{title}</h3>
      <p className="mt-2 text-sm leading-relaxed text-slate-300">
        {description}
      </p>
    </div>
  );
}

export default StepItem;
