function Navbar() {
  return (
    <header className="sticky top-0 z-10 border-b border-slate-800/80 bg-slate-950/90 backdrop-blur">
      <div className="mx-auto flex max-w-6xl items-center justify-between px-4 py-4 sm:px-6 lg:px-8">
        <a href="#top" className="flex items-center gap-2.5">
          <span className="flex h-9 w-9 items-center justify-center rounded-lg bg-indigo-600 text-sm font-bold text-white shadow-sm shadow-indigo-500/30">
            SP
          </span>
          <span className="text-lg font-semibold tracking-tight text-white">
            StagePass
          </span>
        </a>

        <nav
          aria-label="Primary navigation"
          className="hidden items-center gap-6 text-sm text-slate-300 sm:flex"
        >
          <a href="#features" className="transition hover:text-white">
            Capabilities
          </a>
          <a href="#workflow" className="transition hover:text-white">
            How It Works
          </a>
        </nav>

        <span className="rounded-full border border-indigo-500/30 bg-indigo-500/10 px-3 py-1 text-xs font-medium text-indigo-300">
          Platform Preview
        </span>
      </div>
    </header>
  );
}

export default Navbar;
