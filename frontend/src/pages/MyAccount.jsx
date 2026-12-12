import { useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import { Mail, Phone, RefreshCw, Shield, Ticket, User } from "lucide-react";
import Button from "../components/common/Button.jsx";
import SectionHeading from "../components/common/SectionHeading.jsx";
import useAuth from "../hooks/useAuth.js";

function MyAccount() {
  const navigate = useNavigate();
  const { user, refreshUser, logout } = useAuth();
  const [refreshing, setRefreshing] = useState(false);

  const handleRefresh = async () => {
    setRefreshing(true);
    try {
      await refreshUser();
    } finally {
      setRefreshing(false);
    }
  };

  const handleLogout = async () => {
    await logout();
    navigate("/", { replace: true });
  };

  return (
    <section className="app-container py-8">
      <SectionHeading
        title="My Account"
        subtitle="Manage your StagePass profile and session"
        actionLabel="My Bookings"
        actionTo="/my-bookings"
        className="mb-6"
      />

      <div className="max-w-2xl rounded-xl border border-[var(--border)] bg-[var(--surface)] p-6 shadow-xs sm:p-8">
        <div className="flex flex-wrap items-center justify-between gap-4 border-b border-[var(--border)] pb-5">
          <div className="flex items-center gap-4">
            <div className="flex h-12 w-12 items-center justify-center rounded-full bg-[var(--primary)]/10 text-[var(--primary)]">
              <User className="h-6 w-6" aria-hidden="true" />
            </div>
            <div>
              <h2 className="text-lg font-bold text-[var(--text-primary)]">
                {user?.name}
              </h2>
              <span className="inline-flex items-center gap-1 rounded bg-[var(--navigation)] px-2 py-0.5 text-[11px] font-semibold uppercase tracking-wider text-[var(--text-secondary)]">
                <Shield className="h-3 w-3" aria-hidden="true" />
                {user?.role}
              </span>
            </div>
          </div>

          <Button
            variant="outline"
            size="sm"
            loading={refreshing}
            onClick={handleRefresh}
          >
            <RefreshCw className="h-3.5 w-3.5" aria-hidden="true" />
            <span>Refresh Profile</span>
          </Button>
        </div>

        <dl className="mt-5 grid grid-cols-1 gap-4 sm:grid-cols-2">
          <div className="rounded-lg border border-[var(--border)] bg-[var(--background)]/50 p-4">
            <dt className="flex items-center gap-1.5 text-xs font-medium text-[var(--text-secondary)]">
              <Mail className="h-3.5 w-3.5" aria-hidden="true" />
              <span>Email</span>
            </dt>
            <dd className="mt-1 text-sm font-semibold text-[var(--text-primary)]">
              {user?.email || "Not linked"}
            </dd>
          </div>

          <div className="rounded-lg border border-[var(--border)] bg-[var(--background)]/50 p-4">
            <dt className="flex items-center gap-1.5 text-xs font-medium text-[var(--text-secondary)]">
              <Phone className="h-3.5 w-3.5" aria-hidden="true" />
              <span>Mobile Number</span>
            </dt>
            <dd className="mt-1 text-sm font-semibold text-[var(--text-primary)]">
              {user?.phone || "Not linked"}
            </dd>
          </div>
        </dl>

        <div className="mt-6 flex flex-wrap items-center justify-between gap-3 border-t border-[var(--border)] pt-5">
          <Link to="/my-bookings">
            <Button variant="primary" size="sm">
              <Ticket className="h-4 w-4" aria-hidden="true" />
              <span>View My Bookings</span>
            </Button>
          </Link>

          <Button variant="outline" size="sm" onClick={handleLogout}>
            Sign out
          </Button>
        </div>
      </div>
    </section>
  );
}

export default MyAccount;
