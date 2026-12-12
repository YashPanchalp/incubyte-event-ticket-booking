import { Outlet, useNavigate } from "react-router-dom";
import Header from "../components/layout/Header.jsx";

function MainLayout({ onSignIn }) {
  const navigate = useNavigate();

  const handleSignIn = () => {
    if (onSignIn) {
      onSignIn();
      return;
    }

    navigate("/login");
  };

  return (
    <div className="flex min-h-screen flex-col bg-[var(--background)] text-[var(--text-primary)]">
      <Header onSignIn={handleSignIn} />

      <main className="flex-1">
        <Outlet />
      </main>

      <footer className="border-t border-[var(--border)] bg-[var(--surface)] py-5 text-center text-xs text-[var(--text-secondary)]">
        <div className="app-container">
          StagePass Event Ticket Booking System &bull; Phase 6 Navigation Shell
        </div>
      </footer>
    </div>
  );
}

export default MainLayout;
