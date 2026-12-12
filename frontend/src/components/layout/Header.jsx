import { useState } from "react";
import { useLocation } from "react-router-dom";
import MainNavbar from "./MainNavbar.jsx";
import SecondaryNavbar from "./SecondaryNavbar.jsx";
import MobileMenu from "./MobileMenu.jsx";

function Header({ onSignIn, onSearch }) {
  const location = useLocation();
  const locationKey = `${location.pathname}${location.search}`;
  const [isMenuOpen, setIsMenuOpen] = useState(false);
  const [prevLocationKey, setPrevLocationKey] = useState(locationKey);
  const [searchQuery, setSearchQuery] = useState(() => {
    const params = new URLSearchParams(location.search);
    return params.get("q") || "";
  });

  if (locationKey !== prevLocationKey) {
    setPrevLocationKey(locationKey);
    if (location.pathname === "/search") {
      const urlQuery = new URLSearchParams(location.search).get("q");
      if (urlQuery !== null) {
        setSearchQuery(urlQuery);
      }
    }
  }

  return (
    <header className="sticky top-0 z-30 bg-[var(--surface)]">
      <MainNavbar
        searchQuery={searchQuery}
        onSearchChange={setSearchQuery}
        onSearchSubmit={onSearch}
        onSignIn={onSignIn}
        onOpenMenu={() => setIsMenuOpen(true)}
      />

      <SecondaryNavbar />

      <MobileMenu
        isOpen={isMenuOpen}
        onClose={() => setIsMenuOpen(false)}
        onSignIn={onSignIn}
      />
    </header>
  );
}

export default Header;
