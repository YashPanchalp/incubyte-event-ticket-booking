function HeroSection() {
  return (
    <section
      id="top"
      className="relative overflow-hidden border-b border-slate-800/80 bg-gradient-to-b from-slate-950 via-slate-900 to-slate-950"
    >
      <div className="mx-auto grid max-w-6xl items-center gap-12 px-4 py-16 sm:px-6 sm:py-24 lg:grid-cols-2 lg:px-8">
        <div>
          <p className="mb-4 inline-flex items-center rounded-full border border-indigo-400/25 bg-indigo-500/10 px-3 py-1 text-xs font-semibold uppercase tracking-wider text-indigo-300">
            Event Ticket Booking System
          </p>

          <h1 className="text-3xl font-bold tracking-tight text-white sm:text-5xl sm:leading-tight">
            Seamless ticketing for unforgettable live experiences.
          </h1>

          <p className="mt-5 max-w-xl text-base leading-relaxed text-slate-300 sm:text-lg">
            StagePass is being crafted as a fast, reliable platform for
            discovering upcoming events, reserving seats with confidence, and
            managing passes from one clean workspace.
          </p>

          <div className="mt-8 flex flex-wrap items-center gap-4">
            <a
              href="#features"
              className="inline-flex items-center justify-center rounded-lg bg-indigo-600 px-5 py-3 text-sm font-semibold text-white shadow-sm shadow-indigo-500/30 transition hover:bg-indigo-500"
            >
              Explore Capabilities
            </a>
            <a
              href="#workflow"
              className="inline-flex items-center justify-center rounded-lg border border-slate-700 bg-slate-900/80 px-5 py-3 text-sm font-semibold text-slate-200 transition hover:border-slate-500 hover:text-white"
            >
              See How It Works
            </a>
          </div>
        </div>

        <div className="rounded-2xl border border-slate-800 bg-slate-900/70 p-6 shadow-2xl shadow-black/40 sm:p-8">
          <div className="flex items-center justify-between border-b border-slate-800 pb-4">
            <div>
              <p className="text-xs font-medium uppercase tracking-wider text-slate-400">
                Architecture Readiness
              </p>
              <h2 className="mt-1 text-lg font-semibold text-white">
                Frontend Foundation
              </h2>
            </div>
            <span className="rounded-md bg-emerald-500/15 px-2.5 py-1 text-xs font-medium text-emerald-300">
              Ready
            </span>
          </div>

          <dl className="mt-6 grid grid-cols-2 gap-4">
            <div className="rounded-xl border border-slate-800 bg-slate-950/60 p-4">
              <dt className="text-xs text-slate-400">UI Layer</dt>
              <dd className="mt-1 text-sm font-semibold text-white">
                React + Vite
              </dd>
            </div>
            <div className="rounded-xl border border-slate-800 bg-slate-950/60 p-4">
              <dt className="text-xs text-slate-400">Styling</dt>
              <dd className="mt-1 text-sm font-semibold text-white">
                Tailwind CSS v4
              </dd>
            </div>
            <div className="rounded-xl border border-slate-800 bg-slate-950/60 p-4">
              <dt className="text-xs text-slate-400">Design System</dt>
              <dd className="mt-1 text-sm font-semibold text-white">
                Responsive Grid
              </dd>
            </div>
            <div className="rounded-xl border border-slate-800 bg-slate-950/60 p-4">
              <dt className="text-xs text-slate-400">Codebase</dt>
              <dd className="mt-1 text-sm font-semibold text-white">
                Modular JSX
              </dd>
            </div>
          </dl>
        </div>
      </div>
    </section>
  );
}

export default HeroSection;
