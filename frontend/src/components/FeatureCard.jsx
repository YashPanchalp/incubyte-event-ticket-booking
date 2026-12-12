function FeatureCard({ badge, title, description }) {
  return (
    <article className="flex flex-col rounded-2xl border border-slate-800 bg-slate-900/60 p-6 transition hover:border-indigo-500/40">
      <span className="w-fit rounded-md bg-indigo-500/10 px-2.5 py-1 text-xs font-semibold text-indigo-300">
        {badge}
      </span>
      <h3 className="mt-4 text-lg font-semibold text-white">{title}</h3>
      <p className="mt-2 text-sm leading-relaxed text-slate-300">
        {description}
      </p>
    </article>
  );
}

export default FeatureCard;
