import { Eye, ShieldAlert, ShieldCheck } from "lucide-react";
import Button from "../common/Button.jsx";
import { formatEventPrice, formatShortEventDate } from "../../utils/eventHelpers.js";

function UserTable({
  users = [],
  currentAdminId,
  updatingId = null,
  onViewDetails,
  onToggleStatus
}) {
  if (users.length === 0) {
    return (
      <div className="rounded-xl border border-dashed border-[#DDDDDD] bg-[#FFFFFF] p-8 text-center text-sm text-[#666666]">
        No users match the selected filters.
      </div>
    );
  }

  return (
    <div className="overflow-x-auto rounded-xl border border-[#DDDDDD] bg-[#FFFFFF] shadow-xs">
      <table className="min-w-full divide-y divide-[#DDDDDD] text-left text-xs">
        <thead className="bg-[#F5F5F5] text-[11px] font-semibold uppercase tracking-wider text-[#666666]">
          <tr>
            <th className="px-4 py-3">User</th>
            <th className="px-4 py-3">Role</th>
            <th className="px-4 py-3">Bookings</th>
            <th className="px-4 py-3">Simulated Total</th>
            <th className="px-4 py-3">Status</th>
            <th className="px-4 py-3">Joined</th>
            <th className="px-4 py-3 text-right">Actions</th>
          </tr>
        </thead>
        <tbody className="divide-y divide-[#DDDDDD]">
          {users.map((usr) => {
            const isRestricted = usr.status === "RESTRICTED";
            const isSelf = currentAdminId && usr._id === currentAdminId;

            return (
              <tr key={usr._id} className="hover:bg-[#F0F3F9]/40">
                <td className="px-4 py-3">
                  <p className="font-semibold text-[#333333]">{usr.name}</p>
                  <p className="text-[11px] text-[#666666]">
                    {usr.email || usr.phone}
                  </p>
                </td>

                <td className="px-4 py-3">
                  <span
                    className={`rounded px-2 py-0.5 text-[10px] font-bold uppercase ${
                      usr.role === "ADMIN"
                        ? "bg-[#2C314A] text-white"
                        : usr.role === "ORGANIZER"
                          ? "bg-[#E84D68]/15 text-[#E84D68]"
                          : "bg-[#F0F3F9] text-[#333333]"
                    }`}
                  >
                    {usr.role}
                  </span>
                </td>

                <td className="px-4 py-3 font-semibold text-[#333333]">
                  {usr.bookingCount || 0}
                </td>

                <td className="px-4 py-3 font-semibold text-[#333333]">
                  {formatEventPrice(usr.simulatedTotalSpent || 0)}
                </td>

                <td className="px-4 py-3">
                  <span
                    className={`inline-block rounded-full px-2.5 py-0.5 text-[10px] font-semibold uppercase ${
                      isRestricted
                        ? "bg-[#E84D68]/15 text-[#D93D59]"
                        : "bg-[#159447]/15 text-[#159447]"
                    }`}
                  >
                    {usr.status || "ACTIVE"}
                  </span>
                </td>

                <td className="px-4 py-3 text-[#666666]">
                  {usr.createdAt ? formatShortEventDate(usr.createdAt) : "—"}
                </td>

                <td className="px-4 py-3 text-right">
                  <div className="inline-flex items-center gap-1.5">
                    <Button
                      variant="outline"
                      size="sm"
                      onClick={() => onViewDetails?.(usr)}
                    >
                      <Eye className="h-3.5 w-3.5" aria-hidden="true" />
                      <span>History</span>
                    </Button>

                    {!isSelf ? (
                      <Button
                        variant={isRestricted ? "primary" : "ghost"}
                        size="sm"
                        loading={updatingId === usr._id}
                        onClick={() => onToggleStatus?.(usr)}
                      >
                        {isRestricted ? (
                          <>
                            <ShieldCheck className="h-3.5 w-3.5" aria-hidden="true" />
                            <span>Reactivate</span>
                          </>
                        ) : (
                          <>
                            <ShieldAlert className="h-3.5 w-3.5 text-[#E84D68]" aria-hidden="true" />
                            <span className="text-[#E84D68]">Restrict</span>
                          </>
                        )}
                      </Button>
                    ) : null}
                  </div>
                </td>
              </tr>
            );
          })}
        </tbody>
      </table>
    </div>
  );
}

export default UserTable;
