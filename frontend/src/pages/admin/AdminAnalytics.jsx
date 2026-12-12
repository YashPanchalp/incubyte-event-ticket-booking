import { useEffect, useState } from "react";
import { Info } from "lucide-react";
import AdminChart from "../../components/admin/AdminChart.jsx";
import Loader from "../../components/common/Loader.jsx";
import {
  extractAdminError,
  getAnalyticsOverview,
  getBookingAnalytics,
  getCategoryAnalytics,
  getEventAnalytics
} from "../../services/adminService.js";
import { formatEventPrice } from "../../utils/eventHelpers.js";

function AdminAnalytics() {
  const [overview, setOverview] = useState(null);
  const [bookings, setBookings] = useState(null);
  const [events, setEvents] = useState(null);
  const [categories, setCategories] = useState(null);
  const [loading, setLoading] = useState(true);
  const [errorMessage, setErrorMessage] = useState("");

  useEffect(() => {
    const controller = new AbortController();

    const loadAnalytics = async () => {
      try {
        const [ov, bk, ev, cat] = await Promise.all([
          getAnalyticsOverview(controller.signal),
          getBookingAnalytics(controller.signal),
          getEventAnalytics(controller.signal),
          getCategoryAnalytics(controller.signal)
        ]);

        if (!controller.signal.aborted) {
          setOverview(ov);
          setBookings(bk);
          setEvents(ev);
          setCategories(cat);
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

    loadAnalytics();
    return () => controller.abort();
  }, []);

  if (loading) {
    return <Loader label="Computing MongoDB aggregation analytics..." />;
  }

  if (errorMessage) {
    return (
      <div className="rounded-xl border border-[#DDDDDD] bg-[#FFFFFF] p-8 text-center text-sm font-medium text-[#E84D68]">
        {errorMessage}
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <div className="flex items-start gap-3 rounded-xl border border-[#2C314A]/20 bg-[#FFFFFF] p-4 text-xs text-[#333333] shadow-xs">
        <Info className="mt-0.5 h-4 w-4 shrink-0 text-[#E84D68]" aria-hidden="true" />
        <div>
          <p className="font-bold">Simulated Booking Value Notice</p>
          <p className="mt-0.5 text-[#666666]">
            {overview?.simulatedNotice ||
              "All totals shown below come from MongoDB aggregations over MOCK / SIMULATED bookings and do not represent real payment gateway revenue."}{" "}
            Total simulated value:{" "}
            <span className="font-bold text-[#333333]">
              {formatEventPrice(overview?.simulatedBookingValue ?? 0)}
            </span>
          </p>
        </div>
      </div>

      <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
        <AdminChart
          title="Booking Trends"
          subtitle="Bookings per day from MongoDB aggregation"
          type="area"
          data={bookings?.trends || []}
          xKey="date"
          dataKey="bookingsCount"
          seriesLabel="Bookings"
        />

        <AdminChart
          title="Simulated Booking Value Over Time (INR)"
          subtitle="Daily mock / simulated booking totals"
          type="area"
          data={bookings?.trends || []}
          xKey="date"
          dataKey="simulatedValue"
          seriesLabel="Simulated Value (INR)"
        />

        <AdminChart
          title="Popular Event Categories"
          subtitle="Tickets sold grouped by event category"
          type="pie"
          data={categories?.categories || []}
          xKey="category"
          dataKey="ticketsSold"
          seriesLabel="Tickets Sold"
        />

        <AdminChart
          title="Booking Status Distribution"
          subtitle="Confirmed vs cancelled bookings"
          type="bar"
          data={bookings?.statusBreakdown || []}
          xKey="status"
          dataKey="count"
          seriesLabel="Booking Count"
        />
      </div>

      <AdminChart
        title="Top Events by Tickets Sold"
        subtitle="Confirmed tickets sold per event"
        type="bar"
        data={events?.popularEvents || []}
        xKey="eventCode"
        dataKey="ticketsSold"
        seriesLabel="Tickets Sold"
        height={300}
      />
    </div>
  );
}

export default AdminAnalytics;
