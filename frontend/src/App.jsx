import Navbar from "./components/Navbar";
import HeroSection from "./components/HeroSection";
import FeatureCard from "./components/FeatureCard";
import StepItem from "./components/StepItem";
import Footer from "./components/Footer";

const PLATFORM_FEATURES = [
  {
    badge: "Discovery",
    title: "Curated Event Experience",
    description:
      "Structured schedules, venue details, and seat availability designed for quick decision-making across desktop and mobile."
  },
  {
    badge: "Reliability",
    title: "Consistent Seat Inventory",
    description:
      "Built around clear reservation states so attendees always see accurate ticket availability before confirming."
  },
  {
    badge: "Management",
    title: "Clear Booking Lifecycle",
    description:
      "Track upcoming reservations and manage cancellations smoothly from a dedicated attendee workflow."
  }
];

const WORKFLOW_STEPS = [
  {
    stepNumber: "01",
    title: "Explore Upcoming Events",
    description:
      "Browse concerts, conferences, and workshops with clear dates, venues, and capacity details."
  },
  {
    stepNumber: "02",
    title: "Select Your Tickets",
    description:
      "Choose ticket quantities cleanly with transparent pricing and real-time seat checks."
  },
  {
    stepNumber: "03",
    title: "Manage Your Passes",
    description:
      "Review confirmed bookings in one place and adjust reservations when plans change."
  }
];

function App() {
  return (
    <div className="flex min-h-screen flex-col bg-slate-950 text-slate-100 antialiased">
      <Navbar />

      <main className="flex-1">
        <HeroSection />

        <section
          id="features"
          className="mx-auto max-w-6xl px-4 py-16 sm:px-6 sm:py-20 lg:px-8"
        >
          <div className="max-w-2xl">
            <p className="text-xs font-semibold uppercase tracking-wider text-indigo-400">
              Core Capabilities
            </p>
            <h2 className="mt-2 text-2xl font-bold tracking-tight text-white sm:text-3xl">
              Designed for clarity from discovery to check-in
            </h2>
            <p className="mt-3 text-sm leading-relaxed text-slate-300 sm:text-base">
              A modular React foundation ready to connect with backend event
              and booking services in upcoming phases.
            </p>
          </div>

          <div className="mt-10 grid grid-cols-1 gap-6 md:grid-cols-3">
            {PLATFORM_FEATURES.map((feature) => (
              <FeatureCard
                key={feature.title}
                badge={feature.badge}
                title={feature.title}
                description={feature.description}
              />
            ))}
          </div>
        </section>

        <section
          id="workflow"
          className="border-t border-slate-800/80 bg-slate-900/20"
        >
          <div className="mx-auto max-w-6xl px-4 py-16 sm:px-6 sm:py-20 lg:px-8">
            <div className="max-w-2xl">
              <p className="text-xs font-semibold uppercase tracking-wider text-indigo-400">
                How It Works
              </p>
              <h2 className="mt-2 text-2xl font-bold tracking-tight text-white sm:text-3xl">
                Three simple steps for every attendee
              </h2>
            </div>

            <div className="mt-10 grid grid-cols-1 gap-6 md:grid-cols-3">
              {WORKFLOW_STEPS.map((step) => (
                <StepItem
                  key={step.stepNumber}
                  stepNumber={step.stepNumber}
                  title={step.title}
                  description={step.description}
                />
              ))}
            </div>
          </div>
        </section>
      </main>

      <Footer />
    </div>
  );
}

export default App;
