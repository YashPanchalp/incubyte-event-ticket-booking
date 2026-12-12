import { useCallback, useEffect, useState } from "react";
import { Search } from "lucide-react";
import BookingTable from "../../components/admin/BookingTable.jsx";
import Button from "../../components/common/Button.jsx";
import Loader from "../../components/common/Loader.jsx";
import Modal from "../../components/common/Modal.jsx";
import {
  cancelAdminBooking,
  extractAdminError,
  getAdminBookings
} from "../../services/adminService.js";
import { formatEventPrice } from "../../utils/eventHelpers.js";

function AdminBookings() {
  const [bookings, setBookings] = useState([]);
  const [pagination, setPagination] = useState({ total: 0, page: 1, totalPages: 1 });
  const [loading, setLoading] = useState(true);
  const [errorMessage, setErrorMessage] = useState("");
  const [actionError, setActionError] = useState("");
  const [cancellingId, setCancellingId] = useState(null);
  const [selectedBooking, setSelectedBooking] = useState(null);

  const [search, setSearch] = useState("");
  const [status, setStatus] = useState("all");
  const [page, setPage] = useState(1);
  const [reloadTick, setReloadTick] = useState(0);

  const refresh = useCallback(() => {
    setReloadTick((prev) => prev + 1);
  }, []);

  useEffect(() => {
    const controller = new AbortController();

    const loadBookings = async () => {
      try {
        const result = await getAdminBookings(
          { search, status, page, limit: 10 },
          controller.signal
        );
        if (!controller.signal.aborted) {
          setBookings(result.bookings);
          setPagination(result.pagination);
          setErrorMessage("");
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

    loadBookings();
    return () => controller.abort();
  }, [search, status, page, reloadTick]);

  const handleCancelBooking = async (bk) => {
    setActionError("");
    setCancellingId(bk._id);
    try {
      await cancelAdminBooking(bk._id);
      if (selectedBooking?._id === bk._id) {
        setSelectedBooking(null);
      }
      refresh();
    } catch (error) {
      setActionError(extractAdminError(error));
    } finally {
      setCancellingId(null);
    }
  };

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-center gap-3 rounded-xl border border-[#DDDDDD] bg-[#FFFFFF] p-4 shadow-xs">
        <div className="relative min-w-[220px] flex-1 sm:max-w-sm">
          <Search
            className="pointer-events-none absolute top-1/2 left-3 h-4 w-4 -translate-y-1/2 text-[#666666]"
            aria-hidden="true"
          />
          <input
            type="text"
            value={search}
            onChange={(e) => {
              setSearch(e.target.value);
              setPage(1);
            }}
            placeholder="Search customer, event, ticket #, booking ID..."
            className="w-full rounded-md border border-[#DDDDDD] py-1.5 pr-3 pl-9 text-xs text-[#333333] outline-none focus:border-[#E84D68]"
          />
        </div>

        <select
          aria-label="Filter booking status"
          value={status}
          onChange={(e) => {
            setStatus(e.target.value);
            setPage(1);
          }}
          className="rounded-md border border-[#DDDDDD] bg-white px-3 py-1.5 text-xs text-[#333333]"
        >
          <option value="all">All Statuses</option>
          <option value="confirmed">Confirmed</option>
          <option value="pending">Pending Hold</option>
          <option value="cancelled">Cancelled</option>
          <option value="expired">Expired</option>
        </select>
      </div>

      {actionError ? (
        <div
          role="alert"
          className="rounded-md border border-[#E84D68]/30 bg-[#E84D68]/10 px-4 py-2.5 text-xs font-medium text-[#D93D59]"
        >
          {actionError}
        </div>
      ) : null}

      {loading ? (
        <Loader label="Loading bookings..." />
      ) : errorMessage ? (
        <div className="rounded-xl border border-[#DDDDDD] bg-[#FFFFFF] p-6 text-center text-sm text-[#E84D68]">
          {errorMessage}
        </div>
      ) : (
        <>
          <BookingTable
            bookings={bookings}
            cancellingId={cancellingId}
            onViewDetails={setSelectedBooking}
            onCancelBooking={handleCancelBooking}
          />

          {pagination.totalPages > 1 ? (
            <div className="flex items-center justify-between text-xs text-[#666666]">
              <span>
                Page {pagination.page} of {pagination.totalPages} ({pagination.total} bookings)
              </span>
              <div className="flex gap-2">
                <Button
                  variant="outline"
                  size="sm"
                  disabled={page <= 1}
                  onClick={() => setPage((p) => p - 1)}
                >
                  Previous
                </Button>
                <Button
                  variant="outline"
                  size="sm"
                  disabled={page >= pagination.totalPages}
                  onClick={() => setPage((p) => p + 1)}
                >
                  Next
                </Button>
              </div>
            </div>
          ) : null}
        </>
      )}

      {/* Booking Details Modal */}
      <Modal
        isOpen={Boolean(selectedBooking)}
        onClose={() => setSelectedBooking(null)}
        title="Booking & Ticket Details"
      >
        {selectedBooking ? (
          <div className="space-y-3 text-xs text-[#333333]">
            <div className="rounded-lg bg-[#F0F3F9] p-3">
              <p className="font-mono font-bold">ID: {selectedBooking._id}</p>
              <p className="mt-1 text-[#666666]">
                Ticket #: {selectedBooking.ticket?.ticketNumber || selectedBooking.ticketNumber || "Not issued"}
              </p>
              <p className="text-[#666666]">
                Status: {selectedBooking.bookingStatus || selectedBooking.status} ({selectedBooking.paymentMethod || "MOCK"} / {selectedBooking.paymentStatus || "SIMULATED"})
              </p>
            </div>

            <div>
              <p className="font-bold">Customer</p>
              <p>{selectedBooking.user?.name} ({selectedBooking.user?.email})</p>
            </div>

            <div>
              <p className="font-bold">Event</p>
              <p>{selectedBooking.event?.name}</p>
              <p className="text-[#666666]">
                {selectedBooking.event?.venue} &bull; {selectedBooking.showDate} {selectedBooking.showTime}
              </p>
            </div>

            <div>
              <p className="font-bold">Tickets &amp; Pricing</p>
              <p>
                Quantity: {selectedBooking.tickets}{" "}
                {selectedBooking.selectedSeats?.length > 0
                  ? `(Seats: ${selectedBooking.selectedSeats.join(", ")})`
                  : ""}
              </p>
              <p className="font-semibold">
                Simulated Value: {formatEventPrice(selectedBooking.totalPrice)}
              </p>
            </div>
          </div>
        ) : null}
      </Modal>
    </div>
  );
}

export default AdminBookings;
