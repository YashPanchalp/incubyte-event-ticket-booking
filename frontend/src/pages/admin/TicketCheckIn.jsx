import { useState } from "react";
import { CheckCircle2, QrCode, Search, ShieldCheck } from "lucide-react";
import Button from "../../components/common/Button.jsx";
import {
  checkInTicketNumber,
  extractTicketError,
  verifyTicketNumber
} from "../../services/ticketService.js";

function TicketCheckIn() {
  const [ticketInput, setTicketInput] = useState("");
  const [verifying, setVerifying] = useState(false);
  const [checkingIn, setCheckingIn] = useState(false);
  const [ticketInfo, setTicketInfo] = useState(null);
  const [errorMessage, setErrorMessage] = useState("");
  const [successMessage, setSuccessMessage] = useState("");

  const handleVerify = async (e) => {
    e.preventDefault();
    const code = ticketInput.trim().toUpperCase();
    if (!code) return;

    setErrorMessage("");
    setSuccessMessage("");
    setTicketInfo(null);
    setVerifying(true);

    try {
      const data = await verifyTicketNumber(code);
      setTicketInfo(data);
    } catch (error) {
      setErrorMessage(extractTicketError(error));
    } finally {
      setVerifying(false);
    }
  };

  const handleCheckIn = async () => {
    if (!ticketInfo?.ticketNumber || checkingIn) return;
    setErrorMessage("");
    setSuccessMessage("");
    setCheckingIn(true);

    try {
      const updated = await checkInTicketNumber(ticketInfo.ticketNumber);
      setTicketInfo((prev) => ({
        ...prev,
        valid: false,
        status: updated.status,
        checkedInAt: updated.checkedInAt
      }));
      setSuccessMessage(
        `Ticket ${updated.ticketNumber} checked in at entry gate.`
      );
    } catch (error) {
      setErrorMessage(extractTicketError(error));
    } finally {
      setCheckingIn(false);
    }
  };

  return (
    <div className="mx-auto max-w-2xl space-y-6">
      <div className="rounded-xl border border-[#DDDDDD] bg-[#FFFFFF] p-6 shadow-xs">
        <div className="flex items-start gap-3 border-b border-[#DDDDDD] pb-4">
          <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-lg bg-[#2C314A] text-white">
            <QrCode className="h-5 w-5 text-[#E84D68]" aria-hidden="true" />
          </span>
          <div>
            <h2 className="text-lg font-bold text-[#333333]">
              Ticket Verification &amp; Gate Check-In
            </h2>
            <p className="text-xs text-[#666666]">
              Verify attendee QR ticket numbers and mark single-entry venue check-in.
            </p>
          </div>
        </div>

        <form onSubmit={handleVerify} className="mt-5 flex flex-wrap gap-3">
          <div className="relative min-w-[220px] flex-1">
            <Search
              className="pointer-events-none absolute top-1/2 left-3 h-4 w-4 -translate-y-1/2 text-[#666666]"
              aria-hidden="true"
            />
            <input
              type="text"
              value={ticketInput}
              onChange={(e) => setTicketInput(e.target.value)}
              placeholder="Enter ticket number (e.g. STG-2026-AB12CD34)"
              className="w-full rounded-md border border-[#DDDDDD] py-2 pr-3 pl-9 font-mono text-sm text-[#333333] uppercase outline-none focus:border-[#E84D68]"
            />
          </div>

          <Button type="submit" variant="primary" size="md" loading={verifying}>
            Verify Ticket
          </Button>
        </form>

        {errorMessage ? (
          <div
            role="alert"
            className="mt-4 rounded-md border border-[#E84D68]/30 bg-[#E84D68]/10 px-4 py-3 text-xs font-medium text-[#D93D59]"
          >
            {errorMessage}
          </div>
        ) : null}

        {successMessage ? (
          <div
            role="status"
            className="mt-4 flex items-center gap-2 rounded-md border border-[#159447]/30 bg-[#159447]/10 px-4 py-3 text-xs font-semibold text-[#159447]"
          >
            <CheckCircle2 className="h-4 w-4 shrink-0" aria-hidden="true" />
            <span>{successMessage}</span>
          </div>
        ) : null}

        {ticketInfo ? (
          <div className="mt-5 rounded-xl border border-[#DDDDDD] bg-[#F0F3F9]/70 p-5 text-xs">
            <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[#DDDDDD] pb-3">
              <div>
                <p className="font-mono text-sm font-bold text-[#333333]">
                  {ticketInfo.ticketNumber}
                </p>
                <p className="text-[#666666]">
                  Ref: {ticketInfo.bookingReference}
                </p>
              </div>
              <span
                className={`rounded-full px-3 py-1 text-[11px] font-bold uppercase ${
                  ticketInfo.status === "ACTIVE"
                    ? "bg-[#159447]/15 text-[#159447]"
                    : "bg-[#2C314A] text-white"
                }`}
              >
                {ticketInfo.status}
              </span>
            </div>

            <div className="mt-3 space-y-1.5 text-[#333333]">
              <p className="font-bold">{ticketInfo.event?.name}</p>
              <p className="text-[#666666]">
                {ticketInfo.event?.venue} &bull; {ticketInfo.showDate}{" "}
                {ticketInfo.showTime}
              </p>
              <p>
                Attendee: <span className="font-semibold">{ticketInfo.attendee?.name}</span>{" "}
                ({ticketInfo.attendee?.email})
              </p>
              <p>
                Admits: <span className="font-semibold">{ticketInfo.tickets}</span>{" "}
                {ticketInfo.selectedSeats?.length > 0
                  ? `(Seats: ${ticketInfo.selectedSeats.join(", ")})`
                  : ""}
              </p>
            </div>

            {ticketInfo.status === "ACTIVE" ? (
              <div className="mt-4">
                <Button
                  type="button"
                  variant="primary"
                  size="md"
                  loading={checkingIn}
                  onClick={handleCheckIn}
                >
                  <ShieldCheck className="h-4 w-4" aria-hidden="true" />
                  <span>Check In Attendee</span>
                </Button>
              </div>
            ) : null}
          </div>
        ) : null}
      </div>
    </div>
  );
}

export default TicketCheckIn;
