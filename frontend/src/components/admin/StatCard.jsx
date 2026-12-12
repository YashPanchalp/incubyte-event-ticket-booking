function StatCard({ title, value, subtitle, icon: Icon, badge, accent = false }) {
  return (
    <div className="rounded-xl border border-[#DDDDDD] bg-[#FFFFFF] p-5 shadow-xs">
      <div className="flex items-start justify-between gap-3">
        <div>
          <p className="text-xs font-semibold uppercase tracking-wider text-[#666666]">
            {title}
          </p>
          <p className="mt-2 text-2xl font-bold text-[#333333]">{value}</p>
        </div>

        {Icon ? (
          <span
            className={`flex h-10 w-10 shrink-0 items-center justify-center rounded-lg ${
              accent
                ? "bg-[#E84D68]/10 text-[#E84D68]"
                : "bg-[#F0F3F9] text-[#2C314A]"
            }`}
          >
            <Icon className="h-5 w-5" aria-hidden="true" />
          </span>
        ) : null}
      </div>

      {subtitle || badge ? (
        <div className="mt-3 flex flex-wrap items-center justify-between gap-2 text-xs">
          {subtitle ? (
            <span className="text-[#666666]">{subtitle}</span>
          ) : (
            <span />
          )}
          {badge ? (
            <span className="rounded-full bg-[#F0F3F9] px-2 py-0.5 text-[10px] font-semibold uppercase text-[#2C314A]">
              {badge}
            </span>
          ) : null}
        </div>
      ) : null}
    </div>
  );
}

export default StatCard;
