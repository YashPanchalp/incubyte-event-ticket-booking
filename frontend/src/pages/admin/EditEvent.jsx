import { useEffect, useState } from "react";
import { useParams } from "react-router-dom";
import Loader from "../../components/common/Loader.jsx";
import CreateEvent from "./CreateEvent.jsx";
import { getEventById } from "../../services/eventService.js";
import { extractAdminError } from "../../services/adminService.js";

function EditEvent() {
  const { eventId } = useParams();
  const [eventDoc, setEventDoc] = useState(null);
  const [loading, setLoading] = useState(true);
  const [errorMessage, setErrorMessage] = useState("");

  useEffect(() => {
    const controller = new AbortController();

    const fetchEvent = async () => {
      try {
        const result = await getEventById(eventId, controller.signal);
        if (!controller.signal.aborted) {
          setEventDoc(result);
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

    fetchEvent();
    return () => controller.abort();
  }, [eventId]);

  if (loading) {
    return <Loader label="Loading event configuration..." />;
  }

  if (errorMessage) {
    return (
      <div className="rounded-xl border border-[#DDDDDD] bg-[#FFFFFF] p-8 text-center text-sm font-medium text-[#E84D68]">
        {errorMessage}
      </div>
    );
  }

  return <CreateEvent initialEvent={eventDoc} />;
}

export default EditEvent;
