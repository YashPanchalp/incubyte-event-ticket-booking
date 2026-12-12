import { useState } from "react";
import { Outlet, useLocation } from "react-router-dom";
import AdminHeader from "../components/admin/AdminHeader.jsx";
import AdminSidebar from "../components/admin/AdminSidebar.jsx";

const PAGE_TITLES = [
  { match: "/admin/events", title: "Events & Ticket Inventory", subtitle: "Manage shows, pricing, categories, and availability" },
  { match: "/admin/bookings", title: "Bookings Management", subtitle: "Inspect reservations, tickets, and eligible cancellations" },
  { match: "/admin/users", title: "User Management", subtitle: "Review customer accounts, booking history, and restrictions" },
  { match: "/admin/analytics", title: "Analytics & Insights", subtitle: "Simulated booking metrics and category trends" },
  { match: "/admin/check-in", title: "Gate Ticket Check-In", subtitle: "Verify QR ticket numbers and check in attendees" },
  { match: "/admin", title: "Admin Dashboard", subtitle: "StagePass operations overview (Mock / Simulated values)" }
];

function AdminLayout() {
  const [sidebarOpen, setSidebarOpen] = useState(false);
  const location = useLocation();

  const headerMeta =
    PAGE_TITLES.find((item) => location.pathname.startsWith(item.match)) ||
    PAGE_TITLES[PAGE_TITLES.length - 1];

  return (
    <div className="flex min-h-screen overflow-x-hidden bg-[#F0F3F9]">
      <AdminSidebar open={sidebarOpen} onClose={() => setSidebarOpen(false)} />

      <div className="flex min-w-0 flex-1 flex-col">
        <AdminHeader
          title={headerMeta.title}
          subtitle={headerMeta.subtitle}
          onMenuOpen={() => setSidebarOpen(true)}
        />

        <main className="min-w-0 flex-1 p-4 sm:p-6">
          <Outlet />
        </main>
      </div>
    </div>
  );
}

export default AdminLayout;
