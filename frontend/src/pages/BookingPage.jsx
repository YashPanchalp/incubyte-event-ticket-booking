import { useCallback, useEffect, useMemo, useState } from "react";
import { Link, useNavigate, useParams } from "react-router-dom";
import Button from "../components/common/Button.jsx";
import Loader from "../components/common/Loader.jsx";
import BookingHeader from "../components/booking/BookingHeader.jsx";
import BookingProgress from "../components/booking/BookingProgress.jsx";
import BookingReview from "../components/booking/BookingReview.jsx";
import PriceSummary from "../components/booking/PriceSummary.jsx";
import SeatSelection from "../components/booking/SeatSelection.jsx";
import ShowDateSelector from "../components/booking/ShowDateSelector.jsx";
import ShowTimeSelector from "../components/booking/ShowTimeSelector.jsx";
import TicketCategoryCard from "../components/booking/TicketCategoryCard.jsx";
import {
  createBookingReservation,
  extractBookingError,
  getEventAvailability,
  validateBookingSelection
} from "../services/bookingService.js";
import { formatEventPrice } from "../utils/eventHelpers.js";

function BookingPage() {
  const { eventId } = useParams();
  const navigate = useNavigate();

  const [availability, setAvailability] = useState(null);
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState("");

  const [selectedDate, setSelectedDate] = useState("");
  const [selectedTime, setSelectedTime] = useState("");
  const [quantities, setQuantities] = useState({});
  const [selectedSeats, setSelectedSeats] = useState([]);
  const [currentStep, setCurrentStep] = useState(1);

  const [validatedSummary, setValidatedSummary] = useState(null);
  const [validating, setValidating] = useState(false);
  const [validationError, setValidationError] = useState("");

  const [submitting, setSubmitting] = useState(false);
  const [submitError, setSubmitError] = useState("");
  const [createdBooking, setCreatedBooking] = useState(null);

  const [refreshTick, setRefreshTick] = useState(0);

  const reloadAvailability = useCallback(() => {
    setLoading(true);
    setLoadError("");
    setRefreshTick((prev) => prev + 1);
  }, []);

  useEffect(() => {
    const controller = new AbortController();

    const fetchInitialAvailability = async () => {
      try {
        const data = await getEventAvailability(eventId, controller.signal);
        if (controller.signal.aborted) return;

        setAvailability(data);
        const firstShow = data?.shows?.[0];
        if (firstShow) {
          setSelectedDate((prev) => prev || firstShow.showDate);
          setSelectedTime((prev) => prev || firstShow.showTimes?.[0] || "");
        }
      } catch (error) {
        if (controller.signal.aborted || error?.code === "ERR_CANCELED") return;
        setLoadError(extractBookingError(error));
      } finally {
        if (!controller.signal.aborted) {
          setLoading(false);
        }
      }
    };

    fetchInitialAvailability();
    return () => controller.abort();
  }, [eventId, refreshTick]);

  const isSeated = availability?.bookingType === "seated";
  const maxTickets = availability?.maxTicketsPerBooking || 10;

  const progressSteps = useMemo(
    () =>
      isSeated
        ? [
            { id: "tickets", label: "Ticket" },
            { id: "seats", label: "Select Seats" },
            { id: "review", label: "Review & Proceed to Pay" }
          ]
        : [
            { id: "tickets", label: "Ticket" },
            { id: "review", label: "Review & Proceed to Pay" }
          ],
    [isSeated]
  );

  const reviewStepNumber = isSeated ? 3 : 2;

  const activeTimes = useMemo(() => {
    const matched = availability?.shows?.find(
      (s) => s.showDate === selectedDate
    );
    return matched?.showTimes || [];
  }, [availability, selectedDate]);

  const selectionsArray = useMemo(
    () =>
      Object.entries(quantities)
        .filter(([, qty]) => qty > 0)
        .map(([categoryName, quantity]) => ({ categoryName, quantity })),
    [quantities]
  );

  const totalTickets = useMemo(
    () => selectionsArray.reduce((sum, item) => sum + item.quantity, 0),
    [selectionsArray]
  );

  const remainingGlobalAllowance = Math.max(0, maxTickets - totalTickets);

  const reservedSeatsForShow = useMemo(() => {
    const key = `${selectedDate}|${selectedTime}`;
    return availability?.reservedSeatsByShow?.[key] || [];
  }, [availability, selectedDate, selectedTime]);

  // Keep backend price breakdown & validation synced as quantities/show change.
  useEffect(() => {
    if (!availability || totalTickets === 0 || !selectedDate || !selectedTime) {
      return undefined;
    }

    const controller = new AbortController();

    const syncValidation = async () => {
      setValidating(true);
      setValidationError("");
      try {
        const result = await validateBookingSelection(
          {
            eventId,
            showDate: selectedDate,
            showTime: selectedTime,
            selections: selectionsArray,
            selectedSeats:
              isSeated && selectedSeats.length === totalTickets
                ? selectedSeats
                : []
          },
          controller.signal
        );
        if (!controller.signal.aborted) {
          setValidatedSummary(result);
        }
      } catch (error) {
        if (controller.signal.aborted || error?.code === "ERR_CANCELED") return;
        const msg = extractBookingError(error);
        // On step 1 before choosing seats for seated events, backend returns seat-count hint;
        // compute client preview only after tickets are added while keeping final prices backend-verified.
        if (
          isSeated &&
          currentStep === 1 &&
          /select exactly/i.test(msg)
        ) {
          setValidationError("");
        } else {
          setValidationError(msg);
        }
      } finally {
        if (!controller.signal.aborted) {
          setValidating(false);
        }
      }
    };

    syncValidation();

    return () => controller.abort();
  }, [
    availability,
    eventId,
    selectedDate,
    selectedTime,
    selectionsArray,
    selectedSeats,
    totalTickets,
    isSeated,
    currentStep
  ]);

  const handleSelectDate = (nextDate) => {
    setSelectedDate(nextDate);
    const show = availability?.shows?.find((s) => s.showDate === nextDate);
    setSelectedTime(show?.showTimes?.[0] || "");
    setSelectedSeats([]);
  };

  const handleSelectTime = (nextTime) => {
    setSelectedTime(nextTime);
    setSelectedSeats([]);
  };

  const handleQuantityChange = (categoryName, nextQty) => {
    const safeQty = Math.max(0, nextQty);
    setValidationError("");
    setQuantities((prev) => {
      const updated = { ...prev, [categoryName]: safeQty };
      const sum = Object.values(updated).reduce((acc, v) => acc + v, 0);
      if (sum === 0) {
        setValidatedSummary(null);
      }
      return updated;
    });
    setSelectedSeats([]);
  };

  const handleToggleSeat = (seatId) => {
    setValidationError("");
    setSelectedSeats((prev) =>
      prev.includes(seatId)
        ? prev.filter((id) => id !== seatId)
        : prev.length < totalTickets
          ? [...prev, seatId]
          : prev
    );
  };

  const handleHeaderBack = () => {
    if (createdBooking) {
      navigate(`/events/${eventId}`);
      return;
    }

    if (currentStep > 1) {
      setCurrentStep((prev) => prev - 1);
      return;
    }

    navigate(`/events/${eventId}`);
  };

  const handleNextStep = () => {
    setValidationError("");

    if (totalTickets === 0) {
      setValidationError("Please add at least 1 ticket to continue.");
      return;
    }

    if (isSeated && currentStep === 1) {
      setCurrentStep(2);
      return;
    }

    if (isSeated && currentStep === 2 && selectedSeats.length !== totalTickets) {
      setValidationError(
        `Please select exactly ${totalTickets} ${
          totalTickets === 1 ? "seat" : "seats"
        } to continue.`
      );
      return;
    }

    setCurrentStep(reviewStepNumber);
  };

  const handleConfirmReservation = async () => {
    setSubmitError("");
    setSubmitting(true);

    try {
      const booking = await createBookingReservation({
        eventId,
        showDate: selectedDate,
        showTime: selectedTime,
        selections: selectionsArray,
        selectedSeats: isSeated ? selectedSeats : []
      });
      setCreatedBooking(booking);
    } catch (error) {
      setSubmitError(extractBookingError(error));
      // Refresh live availability in case another user booked seats concurrently.
      reloadAvailability();
    } finally {
      setSubmitting(false);
    }
  };

  // Fallback display calculation strictly for step-1 seat-preselection preview before backend validate completes
  const displaySelections = useMemo(() => {
    if (validatedSummary?.selections) {
      return validatedSummary.selections;
    }

    return selectionsArray.map((item) => {
      const cat = availability?.ticketCategories?.find(
        (c) => c.name === item.categoryName
      );
      const unitPrice = Number(cat?.price || 0);
      return {
        categoryName: item.categoryName,
        label: cat?.label || item.categoryName,
        quantity: item.quantity,
        unitPrice,
        subtotal: Math.round(unitPrice * item.quantity * 100) / 100
      };
    });
  }, [validatedSummary, selectionsArray, availability]);

  const displayPriceBreakdown = useMemo(() => {
    if (validatedSummary?.priceBreakdown) {
      return validatedSummary.priceBreakdown;
    }

    const subtotal = displaySelections.reduce((sum, s) => sum + s.subtotal, 0);
    const convenienceFee = subtotal === 0 ? 0 : Math.round(subtotal * 5) / 100;
    const taxAmount =
      convenienceFee === 0 ? 0 : Math.round(convenienceFee * 18) / 100;
    return {
      subtotal,
      convenienceFee,
      taxAmount,
      total: Math.round((subtotal + convenienceFee + taxAmount) * 100) / 100
    };
  }, [validatedSummary, displaySelections]);

  if (loading) {
    return (
      <div className="min-h-screen bg-[var(--background)]">
        <BookingHeader
          eventName="Loading event..."
          onBack={() => navigate(`/events/${eventId}`)}
        />
        <Loader fullPage label="Loading show availability..." />
      </div>
    );
  }

  if (loadError) {
    return (
      <div className="min-h-screen bg-[var(--background)]">
        <BookingHeader
          eventName="Booking Unavailable"
          onBack={() => navigate(`/events/${eventId}`)}
        />
        <div className="app-container py-12">
          <div className="mx-auto max-w-md rounded-xl border border-[var(--border)] bg-[var(--surface)] p-7 text-center">
            <p className="text-sm font-medium text-[var(--text-primary)]">
              {loadError}
            </p>
            <div className="mt-5 flex justify-center gap-3">
              <Button
                variant="outline"
                size="sm"
                onClick={reloadAvailability}
              >
                Retry
              </Button>
              <Link to={`/events/${eventId}`}>
                <Button variant="primary" size="sm">
                  Back to Event
                </Button>
              </Link>
            </div>
          </div>
        </div>
      </div>
    );
  }

  const isUnavailableEvent =
    availability?.isPast || availability?.seatsAvailable === 0;

  return (
    <div className="flex min-h-screen flex-col bg-[var(--background)] pb-24">
      <BookingHeader
        eventName={availability?.name}
        onBack={handleHeaderBack}
      />

      <BookingProgress
        steps={progressSteps}
        activeStep={createdBooking ? progressSteps.length : currentStep}
        venue={availability?.venue}
        showDate={selectedDate}
        showTime={selectedTime}
      />

      <main className="app-container flex-1 py-6 sm:py-8">
        {isUnavailableEvent && !createdBooking ? (
          <div className="mx-auto max-w-lg rounded-xl border border-[var(--border)] bg-[var(--surface)] p-8 text-center">
            <h2 className="text-lg font-bold text-[var(--text-primary)]">
              {availability?.isPast
                ? "This event has already ended"
                : "Event Sold Out"}
            </h2>
            <p className="mt-2 text-sm text-[var(--text-secondary)]">
              Tickets are no longer available for booking.
            </p>
            <div className="mt-5">
              <Link to="/">
                <Button variant="primary" size="sm">
                  Browse Upcoming Events
                </Button>
              </Link>
            </div>
          </div>
        ) : currentStep === 1 && !createdBooking ? (
          <div className="mx-auto max-w-2xl space-y-6">
            <div className="space-y-4 rounded-lg border border-[var(--border)] bg-[var(--surface)] p-4 sm:p-5">
              <ShowDateSelector
                shows={availability?.shows || []}
                selectedDate={selectedDate}
                onSelectDate={handleSelectDate}
              />

              <ShowTimeSelector
                times={activeTimes}
                selectedTime={selectedTime}
                onSelectTime={handleSelectTime}
              />
            </div>

            <div>
              <h2 className="text-base font-bold text-[var(--text-primary)]">
                Select Tickets
              </h2>
              <p className="mt-0.5 text-xs text-[var(--text-secondary)]">
                You can add up to {maxTickets} tickets only
              </p>

              <div className="mt-3 space-y-3">
                {(availability?.ticketCategories || []).map((category) => (
                  <TicketCategoryCard
                    key={category.name}
                    category={category}
                    quantity={quantities[category.name] || 0}
                    remainingGlobalAllowance={remainingGlobalAllowance}
                    onQuantityChange={handleQuantityChange}
                  />
                ))}
              </div>
            </div>

            {totalTickets > 0 ? (
              <PriceSummary
                priceBreakdown={displayPriceBreakdown}
                totalTickets={totalTickets}
                validating={validating}
              />
            ) : null}

            {validationError ? (
              <p
                role="alert"
                className="text-center text-xs font-medium text-[var(--primary-hover)]"
              >
                {validationError}
              </p>
            ) : null}
          </div>
        ) : isSeated && currentStep === 2 && !createdBooking ? (
          <div className="mx-auto max-w-2xl space-y-5">
            <SeatSelection
              seatLayout={availability?.seatLayout}
              reservedSeats={reservedSeatsForShow}
              selectedSeats={selectedSeats}
              requiredCount={totalTickets}
              onToggleSeat={handleToggleSeat}
            />

            {validationError ? (
              <p
                role="alert"
                className="text-center text-xs font-medium text-[var(--primary-hover)]"
              >
                {validationError}
              </p>
            ) : null}
          </div>
        ) : (
          <div className="mx-auto max-w-4xl">
            <BookingReview
              availability={availability}
              showDate={selectedDate}
              showTime={selectedTime}
              selections={displaySelections}
              selectedSeats={selectedSeats}
              priceBreakdown={displayPriceBreakdown}
              totalTickets={totalTickets}
              submitting={submitting}
              submitError={submitError}
              createdBooking={createdBooking}
              onBack={() => setCurrentStep((prev) => Math.max(1, prev - 1))}
              onConfirmReservation={handleConfirmReservation}
            />
          </div>
        )}
      </main>

      {/* Fixed bottom action bar matching Screenshot 2 */}
      {!isUnavailableEvent &&
      !createdBooking &&
      currentStep < reviewStepNumber ? (
        <div className="fixed right-0 bottom-0 left-0 z-30 border-t border-[var(--border)] bg-[var(--surface)] py-3 shadow-md">
          <div className="app-container flex items-center justify-between gap-4">
            <div>
              {totalTickets > 0 ? (
                <>
                  <p className="text-base font-bold leading-tight text-[var(--text-primary)]">
                    {formatEventPrice(displayPriceBreakdown.total)}
                  </p>
                  <p className="text-xs text-[var(--text-secondary)]">
                    {totalTickets}{" "}
                    {totalTickets === 1 ? "Ticket" : "Tickets"}
                    {isSeated && currentStep === 2
                      ? ` • ${selectedSeats.length}/${totalTickets} seats`
                      : ""}
                  </p>
                </>
              ) : (
                <p className="text-xs font-medium text-[var(--text-secondary)]">
                  Select tickets to continue
                </p>
              )}
            </div>

            <Button
              variant="primary"
              size="md"
              disabled={
                totalTickets === 0 ||
                (isSeated &&
                  currentStep === 2 &&
                  selectedSeats.length !== totalTickets)
              }
              onClick={handleNextStep}
              className="min-w-[160px] px-7"
            >
              {isSeated && currentStep === 1
                ? "Select Seats"
                : "Proceed"}
            </Button>
          </div>
        </div>
      ) : null}
    </div>
  );
}

export default BookingPage;
