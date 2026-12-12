import { LogOut, Menu, ShieldCheck } from "lucide-react";
import { useNavigate } from "react-router-dom";
import useAuth from "../../hooks/useAuth.js";

function AdminHeader({ title = "Admin Console", subtitle, onMenuOpen }) {
  const { user, logout } = useAuth();
  const navigate = useNavigate();

  const handleLogout = async () => {
    await logout();
    navigate("/");
  };

  return (
    <header className="flex h-16 items-center justify-between gap-4 border-b border-[#DDDDDD] bg-[#FFFFFF] px-4 sm:px-6">
      <div className="flex items-center gap-3">
        <button
          type="button"
          onClick={onMenuOpen}
          aria-label="Open admin navigation"
          className="rounded-md border border-[#DDDDDD] p-2 text-[#333333] hover:bg-[#F0F3F9] lg:hidden"
        >
          <Menu className="h-5 w-5" />
        </button>

        <div>
          <h1 className="text-base font-bold text-[#333333] sm:text-lg">
            {title}
          </h1>
          {subtitle ? (
            <p className="hidden text-xs text-[#666666] sm:block">
              {subtitle}
            </p>
          ) : null}
        </div>
      </div>

      <div className="flex items-center gap-3">
        <div className="hidden items-center gap-2 rounded-full border border-[#DDDDDD] bg-[#F0F3F9] px-3 py-1 text-xs font-medium text-[#333333] sm:flex">
          <ShieldCheck className="h-3.5 w-3.5 text-[#E84D68]" aria-hidden="true" />
          <span>{user?.name || "Admin"}</span>
          <span className="rounded bg-[#2C314A] px-1.5 py-0.5 text-[10px] font-semibold text-white">
            {user?.role || "ADMIN"}
          </span>
        </div>

        <button
          type="button"
          onClick={handleLogout}
          className="inline-flex items-center gap-1.5 rounded-md border border-[#DDDDDD] px-3 py-1.5 text-xs font-semibold text-[#333333] transition hover:border-[#E84D68] hover:text-[#E84D68]"
        >
          <LogOut className="h-3.5 w-3.5" aria-hidden="true" />
          <span>Sign Out</span>
        </button>
      </div>
    </header>
  );
}

export default AdminHeader;
