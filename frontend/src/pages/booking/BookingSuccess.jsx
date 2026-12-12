import { useEffect, useState } from "react";
import { Link, useLocation, useParams } from "react-router-dom";
import BookingConfirmation from "../../components/booking/BookingConfirmation.jsx";
import Button from "../../components/common/Button.jsx";
import Loader from "../../components/common/Loader.jsx";
import {
  extractTicketError,
  getBookingConfirmationDetails
} from "../../services/ticketService.js";

function BookingSuccess() {
  const { bookingId } = useParams();
  const location = useLocation();
  const initialData =
    location.state?.confirmationResult ||
    location.state?.verifiedResult ||
    null;

  const [details, setDetails] = useState(initialData);
  const [loading, setLoading] = useState(!initialData);
  const [errorMessage, setErrorMessage] = useState("");

  useEffect(() => {
    if (!bookingId) return undefined;
    const controller = new AbortController();

    const loadBookingDetails = async () => {
      try {
        const result = await getBookingConfirmationDetails(
          bookingId,
          controller.signal
        );
        if (!controller.signal.aborted) {
          setDetails(result);
        }
      } catch (error) {
        if (controller.signal.aborted || error?.code === "ERR_CANCELED") {
          return;
        }
        if (!initialData) {
          setErrorMessage(extractTicketError(error));
        }
      } finally {
        if (!controller.signal.aborted) {
          setLoading(false);
        }
      }
    };

    loadBookingDetails();
    return () => controller.abort();
  }, [bookingId, initialData]);

  if (loading) {
    return <Loader fullPage label="Loading your confirmed ticket..." />;
  }

  if (errorMessage) {
    return (
      <section className="min-h-[60vh] bg-[#F0F3F9] py-10">
        <div className="app-container">
          <div className="mx-auto max-w-lg rounded-xl border border-[#DDDDDD] bg-[#FFFFFF] p-7 text-center">
            <p className="text-sm font-medium text-[#E84D68]">
              {errorMessage}
            </p>
            <div className="mt-5">
              <Link to="/my-bookings">
                <Button variant="primary" size="sm">
                  View My Bookings
                </Button>
              </Link>
            </div>
          </div>
        </div>
      </section>
    );
  }

  return (
    <section className="min-h-[70vh] bg-[#F0F3F9] py-8">
      <div className="app-container">
        <BookingConfirmation
          booking={details?.booking}
          ticket={details?.ticket}
        />
      </div>
    </section>
  );
}

export default BookingSuccess;
