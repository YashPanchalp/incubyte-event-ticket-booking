import { useCallback, useEffect, useState } from "react";
import { Plus, Search } from "lucide-react";
import { useNavigate } from "react-router-dom";
import EventTable from "../../components/admin/EventTable.jsx";
import Button from "../../components/common/Button.jsx";
import Loader from "../../components/common/Loader.jsx";
import {
  deleteOrArchiveAdminEvent,
  extractAdminError,
  getAdminEvents
} from "../../services/adminService.js";

function AdminEvents() {
  const navigate = useNavigate();

  const [events, setEvents] = useState([]);
  const [pagination, setPagination] = useState({ total: 0, page: 1, totalPages: 1 });
  const [loading, setLoading] = useState(true);
  const [errorMessage, setErrorMessage] = useState("");
  const [actionError, setActionError] = useState("");
  const [busyId, setBusyId] = useState(null);

  const [search, setSearch] = useState("");
  const [category, setCategory] = useState("all");
  const [status, setStatus] = useState("all");
  const [timeScope, setTimeScope] = useState("all");
  const [page, setPage] = useState(1);
  const [reloadTick, setReloadTick] = useState(0);

  const refresh = useCallback(() => {
    setReloadTick((prev) => prev + 1);
  }, []);

  useEffect(() => {
    const controller = new AbortController();

    const loadEvents = async () => {
      try {
        const result = await getAdminEvents(
          { search, category, status, timeScope, page, limit: 10 },
          controller.signal
        );
        if (!controller.signal.aborted) {
          setEvents(result.events);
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

    loadEvents();
    return () => controller.abort();
  }, [search, category, status, timeScope, page, reloadTick]);

  const handleArchive = async (evt) => {
    setActionError("");
    setBusyId(evt._id);
    try {
      await deleteOrArchiveAdminEvent(evt._id, true);
      refresh();
    } catch (error) {
      setActionError(extractAdminError(error));
    } finally {
      setBusyId(null);
    }
  };

  const handleDelete = async (evt) => {
    setActionError("");
    setBusyId(evt._id);
    try {
      await deleteOrArchiveAdminEvent(evt._id, false);
      refresh();
    } catch (error) {
      setActionError(extractAdminError(error));
    } finally {
      setBusyId(null);
    }
  };

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-[#DDDDDD] bg-[#FFFFFF] p-4 shadow-xs">
        <div className="flex flex-1 flex-wrap items-center gap-2.5">
          <div className="relative min-w-[200px] flex-1 sm:max-w-xs">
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
              placeholder="Search event, venue, code..."
              className="w-full rounded-md border border-[#DDDDDD] py-1.5 pr-3 pl-9 text-xs text-[#333333] outline-none focus:border-[#E84D68]"
            />
          </div>

          <select
            aria-label="Filter category"
            value={category}
            onChange={(e) => {
              setCategory(e.target.value);
              setPage(1);
            }}
            className="rounded-md border border-[#DDDDDD] bg-white px-2.5 py-1.5 text-xs text-[#333333]"
          >
            <option value="all">All Categories</option>
            <option value="concert">Concert</option>
            <option value="conference">Conference</option>
            <option value="sports">Sports</option>
            <option value="theatre">Theatre</option>
          </select>

          <select
            aria-label="Filter status"
            value={status}
            onChange={(e) => {
              setStatus(e.target.value);
              setPage(1);
            }}
            className="rounded-md border border-[#DDDDDD] bg-white px-2.5 py-1.5 text-xs text-[#333333]"
          >
            <option value="all">All Statuses</option>
            <option value="published">Published</option>
            <option value="draft">Draft</option>
            <option value="archived">Archived</option>
          </select>

          <select
            aria-label="Filter schedule"
            value={timeScope}
            onChange={(e) => {
              setTimeScope(e.target.value);
              setPage(1);
            }}
            className="rounded-md border border-[#DDDDDD] bg-white px-2.5 py-1.5 text-xs text-[#333333]"
          >
            <option value="all">Upcoming &amp; Past</option>
            <option value="upcoming">Upcoming Only</option>
            <option value="past">Past Only</option>
          </select>
        </div>

        <Button
          variant="primary"
          size="sm"
          onClick={() => navigate("/admin/events/new")}
        >
          <Plus className="h-4 w-4" aria-hidden="true" />
          <span>Create Event</span>
        </Button>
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
        <Loader label="Loading admin events..." />
      ) : errorMessage ? (
        <div className="rounded-xl border border-[#DDDDDD] bg-[#FFFFFF] p-6 text-center text-sm text-[#E84D68]">
          {errorMessage}
        </div>
      ) : (
        <>
          <EventTable
            events={events}
            busyId={busyId}
            onEdit={(evt) => navigate(`/admin/events/${evt._id}/edit`)}
            onArchive={handleArchive}
            onDelete={handleDelete}
          />

          {pagination.totalPages > 1 ? (
            <div className="flex items-center justify-between text-xs text-[#666666]">
              <span>
                Page {pagination.page} of {pagination.totalPages} ({pagination.total} events)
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
    </div>
  );
}

export default AdminEvents;
