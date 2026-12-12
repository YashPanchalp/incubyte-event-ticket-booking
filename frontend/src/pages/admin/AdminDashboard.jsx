import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { CalendarDays, IndianRupee, Ticket, Users } from "lucide-react";
import AdminChart from "../../components/admin/AdminChart.jsx";
import StatCard from "../../components/admin/StatCard.jsx";
import Button from "../../components/common/Button.jsx";
import Loader from "../../components/common/Loader.jsx";
import {
  extractAdminError,
  getAdminDashboard
} from "../../services/adminService.js";
import { formatEventPrice, formatShortEventDate } from "../../utils/eventHelpers.js";

function AdminDashboard() {
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);
  const [errorMessage, setErrorMessage] = useState("");

  useEffect(() => {
    const controller = new AbortController();

    const loadDashboard = async () => {
      try {
        const result = await getAdminDashboard(controller.signal);
        if (!controller.signal.aborted) {
          setData(result);
        }
      } catch (error) {
        if (controller.signal.aborted || error?.code === "ERR_CANCELED") return;
        setErrorMessage(extractAdminError(error));
      } finally {
        if (!controller.signal.aborted) {
          setLoading(false);
        }
      }
    };

    loadDashboard();
    return () => controller.abort();
  }, []);

  if (loading) {
    return <Loader label="Loading dashboard metrics..." />;
  }

  if (errorMessage) {
    return (
      <div className="rounded-xl border border-[#DDDDDD] bg-[#FFFFFF] p-8 text-center">
        <p className="text-sm font-medium text-[#E84D68]">{errorMessage}</p>
      </div>
    );
  }

  const metrics = data?.metrics || {};
  const recentBookings = data?.recentBookings || [];
  const upcomingEvents = data?.upcomingEvents || [];
  const popularEvents = data?.popularEvents || [];
  const trends = data?.analytics?.trends || [];
  const categories = data?.analytics?.categories || [];

  return (
    <div className="space-y-6">
      {/* KPI Cards */}
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <StatCard
          title="Total Events"
          value={metrics.totalEvents ?? 0}
          subtitle={`${metrics.publishedEvents ?? 0} published • ${metrics.draftEvents ?? 0} draft`}
          icon={CalendarDays}
        />
        <StatCard
          title="Total Users"
          value={metrics.totalUsers ?? 0}
          subtitle={`${metrics.restrictedUsers ?? 0} restricted accounts`}
          icon={Users}
        />
        <StatCard
          title="Total Bookings"
          value={metrics.totalBookings ?? 0}
          subtitle={`${metrics.ticketsSold ?? 0} tickets sold (${metrics.confirmedBookings ?? 0} confirmed)`}
          icon={Ticket}
        />
        <StatCard
          title="Simulated Booking Value"
          value={formatEventPrice(metrics.simulatedBookingValue ?? 0)}
          subtitle="Mock / Simulated (not real revenue)"
          badge="SIMULATED"
          icon={IndianRupee}
          accent
        />
      </div>

      {/* Charts */}
      <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
        <AdminChart
          title="Booking Trends"
          subtitle="Daily tickets sold across confirmed bookings"
          type="area"
          data={trends}
          xKey="date"
          dataKey="ticketsSold"
          seriesLabel="Tickets Sold"
        />

        <AdminChart
          title="Popular Event Categories"
          subtitle="Simulated booking value by category (INR)"
          type="bar"
          data={categories}
          xKey="category"
          dataKey="simulatedValue"
          seriesLabel="Simulated Value (INR)"
        />
      </div>

      {/* Lists */}
      <div className="grid grid-cols-1 gap-6 xl:grid-cols-3">
        {/* Recent Bookings */}
        <div className="rounded-xl border border-[#DDDDDD] bg-[#FFFFFF] p-5 shadow-xs xl:col-span-1">
          <div className="mb-4 flex items-center justify-between">
            <h2 className="text-sm font-bold text-[#333333]">Recent Bookings</h2>
            <Link
              to="/admin/bookings"
              className="text-xs font-semibold text-[#E84D68] hover:underline"
            >
              View All
            </Link>
          </div>
          {recentBookings.length === 0 ? (
            <p className="text-xs text-[#666666]">No bookings yet.</p>
          ) : (
            <ul className="space-y-3 text-xs">
              {recentBookings.map((bk) => (
                <li
                  key={bk._id}
                  className="flex items-center justify-between gap-2 border-b border-[#DDDDDD] pb-2.5 last:border-b-0 last:pb-0"
                >
                  <div className="min-w-0">
                    <p className="truncate font-semibold text-[#333333]">
                      {bk.event?.name || "Event"}
                    </p>
                    <p className="truncate text-[#666666]">
                      {bk.user?.name || bk.user?.email || "Customer"} &bull; {bk.tickets} tkt
                    </p>
                  </div>
                  <div className="shrink-0 text-right">
                    <p className="font-bold text-[#333333]">
                      {formatEventPrice(bk.totalPrice)}
                    </p>
                    <p className="text-[10px] uppercase text-[#666666]">
                      {bk.status}
                    </p>
                  </div>
                </li>
              ))}
            </ul>
          )}
        </div>

        {/* Upcoming Events */}
        <div className="rounded-xl border border-[#DDDDDD] bg-[#FFFFFF] p-5 shadow-xs xl:col-span-1">
          <div className="mb-4 flex items-center justify-between">
            <h2 className="text-sm font-bold text-[#333333]">Upcoming Events</h2>
            <Link
              to="/admin/events"
              className="text-xs font-semibold text-[#E84D68] hover:underline"
            >
              Manage
            </Link>
          </div>
          {upcomingEvents.length === 0 ? (
            <p className="text-xs text-[#666666]">No upcoming published events.</p>
          ) : (
            <ul className="space-y-3 text-xs">
              {upcomingEvents.map((evt) => (
                <li
                  key={evt._id}
                  className="flex items-center justify-between gap-2 border-b border-[#DDDDDD] pb-2.5 last:border-b-0 last:pb-0"
                >
                  <div className="min-w-0">
                    <p className="truncate font-semibold text-[#333333]">
                      {evt.name}
                    </p>
                    <p className="truncate text-[#666666]">
                      {formatShortEventDate(evt.dateTime)} &bull; {evt.venue}
                    </p>
                  </div>
                  <span className="shrink-0 rounded bg-[#F0F3F9] px-2 py-0.5 font-semibold text-[#333333]">
                    {evt.seatsAvailable} left
                  </span>
                </li>
              ))}
            </ul>
          )}
        </div>

        {/* Popular Events */}
        <div className="rounded-xl border border-[#DDDDDD] bg-[#FFFFFF] p-5 shadow-xs xl:col-span-1">
          <div className="mb-4 flex items-center justify-between">
            <h2 className="text-sm font-bold text-[#333333]">Popular Events</h2>
            <Link to="/admin/analytics">
              <Button variant="outline" size="sm">
                Analytics
              </Button>
            </Link>
          </div>
          {popularEvents.length === 0 ? (
            <p className="text-xs text-[#666666]">No ticket sales recorded yet.</p>
          ) : (
            <ul className="space-y-3 text-xs">
              {popularEvents.map((item) => (
                <li
                  key={item.eventId}
                  className="flex items-center justify-between gap-2 border-b border-[#DDDDDD] pb-2.5 last:border-b-0 last:pb-0"
                >
                  <div className="min-w-0">
                    <p className="truncate font-semibold text-[#333333]">
                      {item.name}
                    </p>
                    <p className="text-[#666666]">
                      {item.ticketsSold} tickets sold &bull; {item.bookingsCount} orders
                    </p>
                  </div>
                  <span className="shrink-0 font-bold text-[#E84D68]">
                    {formatEventPrice(item.simulatedValue)}
                  </span>
                </li>
              ))}
            </ul>
          )}
        </div>
      </div>
    </div>
  );
}

export default AdminDashboard;
