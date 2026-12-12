import { Outlet } from "react-router-dom";
import AuthModal from "../components/auth/AuthModal.jsx";
import Header from "../components/layout/Header.jsx";
import useAuth from "../hooks/useAuth.js";

function MainLayout({ onSignIn }) {
  const { isAuthModalOpen, openAuthModal, closeAuthModal } = useAuth();

  const handleSignIn = () => {
    if (onSignIn) {
      onSignIn();
      return;
    }

    openAuthModal();
  };

  return (
    <div className="flex min-h-screen flex-col overflow-x-hidden bg-[var(--background)] text-[var(--text-primary)]">
      <Header onSignIn={handleSignIn} />

      <main className="min-w-0 flex-1">
        <Outlet />
      </main>

      <AuthModal isOpen={isAuthModalOpen} onClose={closeAuthModal} />

      <footer className="border-t border-[var(--border)] bg-[var(--surface)] py-5 text-center text-xs text-[var(--text-secondary)]">
        <div className="app-container">
          StagePass Event Ticket Booking System &bull; Live Events &amp; Passes
        </div>
      </footer>
    </div>
  );
}

export default MainLayout;
