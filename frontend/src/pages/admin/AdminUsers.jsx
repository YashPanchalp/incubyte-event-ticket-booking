import { useCallback, useEffect, useState } from "react";
import { Search } from "lucide-react";
import UserTable from "../../components/admin/UserTable.jsx";
import Button from "../../components/common/Button.jsx";
import Loader from "../../components/common/Loader.jsx";
import Modal from "../../components/common/Modal.jsx";
import useAuth from "../../hooks/useAuth.js";
import {
  extractAdminError,
  getAdminUserDetails,
  getAdminUsers,
  updateAdminUserStatus
} from "../../services/adminService.js";
import { formatEventPrice, formatShortEventDate } from "../../utils/eventHelpers.js";

function AdminUsers() {
  const { user: currentAdmin } = useAuth();

  const [users, setUsers] = useState([]);
  const [pagination, setPagination] = useState({ total: 0, page: 1, totalPages: 1 });
  const [loading, setLoading] = useState(true);
  const [errorMessage, setErrorMessage] = useState("");
  const [actionError, setActionError] = useState("");
  const [updatingId, setUpdatingId] = useState(null);

  const [detailModal, setDetailModal] = useState(null);
  const [detailLoading, setDetailLoading] = useState(false);

  const [search, setSearch] = useState("");
  const [role, setRole] = useState("ALL");
  const [status, setStatus] = useState("ALL");
  const [page, setPage] = useState(1);
  const [reloadTick, setReloadTick] = useState(0);

  const refresh = useCallback(() => {
    setReloadTick((prev) => prev + 1);
  }, []);

  useEffect(() => {
    const controller = new AbortController();

    const loadUsers = async () => {
      try {
        const result = await getAdminUsers(
          { search, role, status, page, limit: 10 },
          controller.signal
        );
        if (!controller.signal.aborted) {
          setUsers(result.users);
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

    loadUsers();
    return () => controller.abort();
  }, [search, role, status, page, reloadTick]);

  const handleToggleStatus = async (targetUser) => {
    setActionError("");
    setUpdatingId(targetUser._id);
    const nextStatus =
      targetUser.status === "RESTRICTED" ? "ACTIVE" : "RESTRICTED";
    try {
      await updateAdminUserStatus(targetUser._id, nextStatus);
      refresh();
    } catch (error) {
      setActionError(extractAdminError(error));
    } finally {
      setUpdatingId(null);
    }
  };

  const handleViewDetails = async (targetUser) => {
    setDetailModal({ user: targetUser, bookings: [] });
    setDetailLoading(true);
    try {
      const details = await getAdminUserDetails(targetUser._id);
      setDetailModal(details);
    } catch (error) {
      setActionError(extractAdminError(error));
    } finally {
      setDetailLoading(false);
    }
  };

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-center gap-3 rounded-xl border border-[#DDDDDD] bg-[#FFFFFF] p-4 shadow-xs">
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
            placeholder="Search name or email..."
            className="w-full rounded-md border border-[#DDDDDD] py-1.5 pr-3 pl-9 text-xs text-[#333333] outline-none focus:border-[#E84D68]"
          />
        </div>

        <select
          aria-label="Filter role"
          value={role}
          onChange={(e) => {
            setRole(e.target.value);
            setPage(1);
          }}
          className="rounded-md border border-[#DDDDDD] bg-white px-2.5 py-1.5 text-xs text-[#333333]"
        >
          <option value="ALL">All Roles</option>
          <option value="USER">USER</option>
          <option value="ADMIN">ADMIN</option>
          <option value="ORGANIZER">ORGANIZER</option>
        </select>

        <select
          aria-label="Filter account status"
          value={status}
          onChange={(e) => {
            setStatus(e.target.value);
            setPage(1);
          }}
          className="rounded-md border border-[#DDDDDD] bg-white px-2.5 py-1.5 text-xs text-[#333333]"
        >
          <option value="ALL">All Statuses</option>
          <option value="ACTIVE">ACTIVE</option>
          <option value="RESTRICTED">RESTRICTED</option>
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
        <Loader label="Loading users..." />
      ) : errorMessage ? (
        <div className="rounded-xl border border-[#DDDDDD] bg-[#FFFFFF] p-6 text-center text-sm text-[#E84D68]">
          {errorMessage}
        </div>
      ) : (
        <>
          <UserTable
            users={users}
            currentAdminId={currentAdmin?.id || currentAdmin?._id}
            updatingId={updatingId}
            onViewDetails={handleViewDetails}
            onToggleStatus={handleToggleStatus}
          />

          {pagination.totalPages > 1 ? (
            <div className="flex items-center justify-between text-xs text-[#666666]">
              <span>
                Page {pagination.page} of {pagination.totalPages} ({pagination.total} users)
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

      {/* User Details & History Modal */}
      <Modal
        isOpen={Boolean(detailModal)}
        onClose={() => setDetailModal(null)}
        title="User Profile & Booking History"
      >
        {detailModal ? (
          <div className="space-y-4 text-xs">
            <div className="rounded-lg bg-[#F0F3F9] p-3">
              <p className="text-sm font-bold text-[#333333]">
                {detailModal.user?.name}
              </p>
              <p className="text-[#666666]">
                {detailModal.user?.email || detailModal.user?.phone} &bull;{" "}
                {detailModal.user?.role} &bull; {detailModal.user?.status}
              </p>
            </div>

            {detailLoading ? (
              <Loader label="Loading user bookings..." />
            ) : (detailModal.bookings || []).length === 0 ? (
              <p className="text-[#666666]">No bookings recorded for this user.</p>
            ) : (
              <ul className="max-h-64 space-y-2 overflow-y-auto">
                {detailModal.bookings.map((bk) => (
                  <li
                    key={bk._id}
                    className="flex items-center justify-between rounded border border-[#DDDDDD] p-2.5"
                  >
                    <div>
                      <p className="font-semibold text-[#333333]">
                        {bk.event?.name || "Event"}
                      </p>
                      <p className="text-[11px] text-[#666666]">
                        {formatShortEventDate(bk.bookedAt)} &bull; {bk.tickets} tickets &bull;{" "}
                        {bk.status}
                      </p>
                    </div>
                    <span className="font-bold text-[#333333]">
                      {formatEventPrice(bk.totalPrice)}
                    </span>
                  </li>
                ))}
              </ul>
            )}
          </div>
        ) : null}
      </Modal>
    </div>
  );
}

export default AdminUsers;
