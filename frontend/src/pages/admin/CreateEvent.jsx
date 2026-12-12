import { useState } from "react";
import { Plus, Trash2, Upload } from "lucide-react";
import { useNavigate } from "react-router-dom";
import Button from "../../components/common/Button.jsx";
import {
  createAdminEvent,
  extractAdminError,
  updateAdminEvent
} from "../../services/adminService.js";

const toDateTimeLocalValue = (isoValue) => {
  if (!isoValue) return "";
  const parsed = new Date(isoValue);
  if (Number.isNaN(parsed.getTime())) return "";
  const offsetMs = parsed.getTimezoneOffset() * 60 * 1000;
  return new Date(parsed.getTime() - offsetMs).toISOString().slice(0, 16);
};

function CreateEvent({ initialEvent = null, onSaved, onCancel }) {
  const navigate = useNavigate();
  const isEditMode = Boolean(initialEvent?._id);

  const [form, setForm] = useState(() => ({
    eventCode: initialEvent?.eventCode || "",
    name: initialEvent?.name || "",
    category: initialEvent?.category || "concert",
    bookingType: initialEvent?.bookingType || "general",
    status: initialEvent?.status || "published",
    venue: initialEvent?.venue || "",
    city: initialEvent?.city || "",
    address: initialEvent?.address || "",
    dateTime: toDateTimeLocalValue(initialEvent?.dateTime),
    salesStartDate: toDateTimeLocalValue(initialEvent?.salesStartDate),
    salesEndDate: toDateTimeLocalValue(initialEvent?.salesEndDate),
    ticketPrice: initialEvent?.ticketPrice ?? 499,
    seatsAvailable: initialEvent?.seatsAvailable ?? 100,
    maxTicketsPerBooking: initialEvent?.maxTicketsPerBooking ?? 10,
    posterUrl: initialEvent?.posterUrl || "",
    description: initialEvent?.description || ""
  }));

  const [categories, setCategories] = useState(() =>
    Array.isArray(initialEvent?.ticketCategories) &&
    initialEvent.ticketCategories.length > 0
      ? initialEvent.ticketCategories
      : [
          {
            name: "standard",
            label: "Standard Pass",
            price: initialEvent?.ticketPrice ?? 499,
            seatsAvailable: initialEvent?.seatsAvailable ?? 100,
            description: "General event admission"
          }
        ]
  );

  const [submitting, setSubmitting] = useState(false);
  const [errorMessage, setErrorMessage] = useState("");

  const handleField = (key, value) => {
    setForm((prev) => ({ ...prev, [key]: value }));
  };

  const handlePosterUpload = (event) => {
    const file = event.target.files?.[0];
    if (!file) return;

    if (file.size > 1.2 * 1024 * 1024) {
      setErrorMessage("Poster image must be under 1.2 MB.");
      return;
    }

    const reader = new FileReader();
    reader.onload = () => {
      if (typeof reader.result === "string") {
        handleField("posterUrl", reader.result);
      }
    };
    reader.readAsDataURL(file);
  };

  const handleCategoryChange = (index, field, value) => {
    setCategories((prev) =>
      prev.map((item, idx) =>
        idx === index ? { ...item, [field]: value } : item
      )
    );
  };

  const addCategoryRow = () => {
    setCategories((prev) => [
      ...prev,
      {
        name: `tier-${prev.length + 1}`,
        label: `Tier ${prev.length + 1}`,
        price: 999,
        seatsAvailable: 50,
        description: ""
      }
    ]);
  };

  const removeCategoryRow = (index) => {
    if (categories.length <= 1) return;
    setCategories((prev) => prev.filter((_, idx) => idx !== index));
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setErrorMessage("");
    setSubmitting(true);

    try {
      const normalizedCategories = categories.map((cat) => ({
        name: String(cat.name || "").trim().toLowerCase(),
        label: String(cat.label || cat.name || "").trim(),
        price: Number(cat.price || 0),
        seatsAvailable: Number.parseInt(cat.seatsAvailable, 10) || 0,
        ...(cat.description ? { description: cat.description.trim() } : {})
      }));

      const payload = {
        eventCode: form.eventCode.trim().toUpperCase(),
        name: form.name.trim(),
        category: form.category,
        bookingType: form.bookingType,
        status: form.status,
        venue: form.venue.trim(),
        ...(form.city.trim() ? { city: form.city.trim() } : {}),
        ...(form.address.trim() ? { address: form.address.trim() } : {}),
        dateTime: new Date(form.dateTime).toISOString(),
        salesStartDate: form.salesStartDate
          ? new Date(form.salesStartDate).toISOString()
          : null,
        salesEndDate: form.salesEndDate
          ? new Date(form.salesEndDate).toISOString()
          : null,
        ticketPrice: Number(form.ticketPrice || 0),
        seatsAvailable: Number.parseInt(form.seatsAvailable, 10) || 0,
        maxTicketsPerBooking:
          Number.parseInt(form.maxTicketsPerBooking, 10) || 10,
        ...(form.posterUrl.trim() ? { posterUrl: form.posterUrl.trim() } : {}),
        ...(form.description.trim()
          ? { description: form.description.trim() }
          : {}),
        ticketCategories: normalizedCategories
      };

      const saved = isEditMode
        ? await updateAdminEvent(initialEvent._id, payload)
        : await createAdminEvent(payload);

      if (onSaved) {
        onSaved(saved);
      } else {
        navigate("/admin/events");
      }
    } catch (error) {
      setErrorMessage(extractAdminError(error));
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <form
      onSubmit={handleSubmit}
      className="mx-auto max-w-4xl space-y-6 rounded-xl border border-[#DDDDDD] bg-[#FFFFFF] p-6 shadow-xs"
    >
      <div className="flex flex-wrap items-center justify-between gap-3 border-b border-[#DDDDDD] pb-4">
        <div>
          <h2 className="text-lg font-bold text-[#333333]">
            {isEditMode ? "Edit Event & Ticket Inventory" : "Create New Event"}
          </h2>
          <p className="text-xs text-[#666666]">
            Existing confirmed booking prices are preserved automatically when editing pricing.
          </p>
        </div>

        <Button
          type="button"
          variant="outline"
          size="sm"
          onClick={() => (onCancel ? onCancel() : navigate("/admin/events"))}
        >
          Back to Events
        </Button>
      </div>

      {errorMessage ? (
        <div
          role="alert"
          className="rounded-md border border-[#E84D68]/30 bg-[#E84D68]/10 px-4 py-3 text-xs font-medium text-[#D93D59]"
        >
          {errorMessage}
        </div>
      ) : null}

      {/* Core Event Details */}
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
        <div>
          <label className="mb-1 block text-xs font-semibold text-[#333333]">
            Event Code *
          </label>
          <input
            type="text"
            required
            value={form.eventCode}
            onChange={(e) => handleField("eventCode", e.target.value)}
            placeholder="CON-VAD-2027"
            className="w-full rounded-md border border-[#DDDDDD] px-3 py-2 text-sm text-[#333333] outline-none focus:border-[#E84D68]"
          />
        </div>

        <div className="sm:col-span-2">
          <label className="mb-1 block text-xs font-semibold text-[#333333]">
            Event Name *
          </label>
          <input
            type="text"
            required
            value={form.name}
            onChange={(e) => handleField("name", e.target.value)}
            placeholder="Sunburn Arena Live"
            className="w-full rounded-md border border-[#DDDDDD] px-3 py-2 text-sm text-[#333333] outline-none focus:border-[#E84D68]"
          />
        </div>

        <div>
          <label className="mb-1 block text-xs font-semibold text-[#333333]">
            Category *
          </label>
          <select
            value={form.category}
            onChange={(e) => handleField("category", e.target.value)}
            className="w-full rounded-md border border-[#DDDDDD] bg-white px-3 py-2 text-sm text-[#333333] outline-none focus:border-[#E84D68]"
          >
            <option value="concert">Concert</option>
            <option value="conference">Conference</option>
            <option value="sports">Sports</option>
            <option value="theatre">Theatre</option>
          </select>
        </div>

        <div>
          <label className="mb-1 block text-xs font-semibold text-[#333333]">
            Booking Mode
          </label>
          <select
            value={form.bookingType}
            onChange={(e) => handleField("bookingType", e.target.value)}
            className="w-full rounded-md border border-[#DDDDDD] bg-white px-3 py-2 text-sm text-[#333333] outline-none focus:border-[#E84D68]"
          >
            <option value="general">General Admission</option>
            <option value="seated">Assigned Seating</option>
          </select>
        </div>

        <div>
          <label className="mb-1 block text-xs font-semibold text-[#333333]">
            Publish Status
          </label>
          <select
            value={form.status}
            onChange={(e) => handleField("status", e.target.value)}
            className="w-full rounded-md border border-[#DDDDDD] bg-white px-3 py-2 text-sm text-[#333333] outline-none focus:border-[#E84D68]"
          >
            <option value="published">Published</option>
            <option value="draft">Draft</option>
            <option value="archived">Archived</option>
          </select>
        </div>

        <div>
          <label className="mb-1 block text-xs font-semibold text-[#333333]">
            Event Date &amp; Time *
          </label>
          <input
            type="datetime-local"
            required
            value={form.dateTime}
            onChange={(e) => handleField("dateTime", e.target.value)}
            className="w-full rounded-md border border-[#DDDDDD] px-3 py-2 text-sm text-[#333333] outline-none focus:border-[#E84D68]"
          />
        </div>

        <div>
          <label className="mb-1 block text-xs font-semibold text-[#333333]">
            Sales Start Date
          </label>
          <input
            type="datetime-local"
            value={form.salesStartDate}
            onChange={(e) => handleField("salesStartDate", e.target.value)}
            className="w-full rounded-md border border-[#DDDDDD] px-3 py-2 text-sm text-[#333333] outline-none focus:border-[#E84D68]"
          />
        </div>

        <div>
          <label className="mb-1 block text-xs font-semibold text-[#333333]">
            Sales End Date
          </label>
          <input
            type="datetime-local"
            value={form.salesEndDate}
            onChange={(e) => handleField("salesEndDate", e.target.value)}
            className="w-full rounded-md border border-[#DDDDDD] px-3 py-2 text-sm text-[#333333] outline-none focus:border-[#E84D68]"
          />
        </div>
      </div>

      {/* Venue & Inventory */}
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
        <div>
          <label className="mb-1 block text-xs font-semibold text-[#333333]">
            Venue *
          </label>
          <input
            type="text"
            required
            value={form.venue}
            onChange={(e) => handleField("venue", e.target.value)}
            placeholder="Navlakhi Ground, Vadodara"
            className="w-full rounded-md border border-[#DDDDDD] px-3 py-2 text-sm text-[#333333] outline-none focus:border-[#E84D68]"
          />
        </div>

        <div>
          <label className="mb-1 block text-xs font-semibold text-[#333333]">
            City
          </label>
          <input
            type="text"
            value={form.city}
            onChange={(e) => handleField("city", e.target.value)}
            placeholder="Vadodara"
            className="w-full rounded-md border border-[#DDDDDD] px-3 py-2 text-sm text-[#333333] outline-none focus:border-[#E84D68]"
          />
        </div>

        <div>
          <label className="mb-1 block text-xs font-semibold text-[#333333]">
            Address
          </label>
          <input
            type="text"
            value={form.address}
            onChange={(e) => handleField("address", e.target.value)}
            placeholder="Full venue address"
            className="w-full rounded-md border border-[#DDDDDD] px-3 py-2 text-sm text-[#333333] outline-none focus:border-[#E84D68]"
          />
        </div>

        <div>
          <label className="mb-1 block text-xs font-semibold text-[#333333]">
            Starting Price (INR) *
          </label>
          <input
            type="number"
            min="0"
            required
            value={form.ticketPrice}
            onChange={(e) => handleField("ticketPrice", e.target.value)}
            className="w-full rounded-md border border-[#DDDDDD] px-3 py-2 text-sm text-[#333333] outline-none focus:border-[#E84D68]"
          />
        </div>

        <div>
          <label className="mb-1 block text-xs font-semibold text-[#333333]">
            Total Available Seats *
          </label>
          <input
            type="number"
            min="0"
            required
            value={form.seatsAvailable}
            onChange={(e) => handleField("seatsAvailable", e.target.value)}
            className="w-full rounded-md border border-[#DDDDDD] px-3 py-2 text-sm text-[#333333] outline-none focus:border-[#E84D68]"
          />
        </div>

        <div>
          <label className="mb-1 block text-xs font-semibold text-[#333333]">
            Max Tickets Per Booking
          </label>
          <input
            type="number"
            min="1"
            max="20"
            value={form.maxTicketsPerBooking}
            onChange={(e) => handleField("maxTicketsPerBooking", e.target.value)}
            className="w-full rounded-md border border-[#DDDDDD] px-3 py-2 text-sm text-[#333333] outline-none focus:border-[#E84D68]"
          />
        </div>
      </div>

      {/* Poster Upload + Description */}
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
        <div>
          <label className="mb-1 block text-xs font-semibold text-[#333333]">
            Poster Image URL or File Upload
          </label>
          <div className="flex gap-2">
            <input
              type="text"
              value={form.posterUrl}
              onChange={(e) => handleField("posterUrl", e.target.value)}
              placeholder="https://... or upload image"
              className="min-w-0 flex-1 rounded-md border border-[#DDDDDD] px-3 py-2 text-sm text-[#333333] outline-none focus:border-[#E84D68]"
            />
            <label className="inline-flex cursor-pointer items-center gap-1.5 rounded-md border border-[#DDDDDD] bg-[#F0F3F9] px-3 py-2 text-xs font-semibold text-[#333333] hover:border-[#E84D68]">
              <Upload className="h-3.5 w-3.5" aria-hidden="true" />
              <span>Upload</span>
              <input
                type="file"
                accept="image/*"
                onChange={handlePosterUpload}
                className="hidden"
              />
            </label>
          </div>
          {form.posterUrl ? (
            <img
              src={form.posterUrl}
              alt="Event poster preview"
              className="mt-2 h-24 w-20 rounded border border-[#DDDDDD] object-cover"
            />
          ) : null}
        </div>

        <div>
          <label className="mb-1 block text-xs font-semibold text-[#333333]">
            Description
          </label>
          <textarea
            rows={4}
            value={form.description}
            onChange={(e) => handleField("description", e.target.value)}
            placeholder="Event highlights and overview..."
            className="w-full rounded-md border border-[#DDDDDD] px-3 py-2 text-sm text-[#333333] outline-none focus:border-[#E84D68]"
          />
        </div>
      </div>

      {/* Ticket Categories */}
      <div className="space-y-3 border-t border-[#DDDDDD] pt-4">
        <div className="flex items-center justify-between">
          <div>
            <h3 className="text-sm font-bold text-[#333333]">
              Ticket Categories &amp; Inventory
            </h3>
            <p className="text-xs text-[#666666]">
              Configure tiers, pricing, and category-level seat caps.
            </p>
          </div>
          <Button type="button" variant="outline" size="sm" onClick={addCategoryRow}>
            <Plus className="h-3.5 w-3.5" aria-hidden="true" />
            <span>Add Category</span>
          </Button>
        </div>

        <div className="space-y-2.5">
          {categories.map((cat, index) => (
            <div
              key={`${cat.name}-${index}`}
              className="grid grid-cols-1 gap-2 rounded-lg border border-[#DDDDDD] bg-[#F0F3F9]/50 p-3 sm:grid-cols-12"
            >
              <input
                type="text"
                placeholder="Key (silver)"
                value={cat.name}
                onChange={(e) => handleCategoryChange(index, "name", e.target.value)}
                className="rounded border border-[#DDDDDD] bg-white px-2.5 py-1.5 text-xs sm:col-span-3"
              />
              <input
                type="text"
                placeholder="Label (Silver Pass)"
                value={cat.label}
                onChange={(e) => handleCategoryChange(index, "label", e.target.value)}
                className="rounded border border-[#DDDDDD] bg-white px-2.5 py-1.5 text-xs sm:col-span-4"
              />
              <input
                type="number"
                min="0"
                placeholder="Price"
                value={cat.price}
                onChange={(e) => handleCategoryChange(index, "price", e.target.value)}
                className="rounded border border-[#DDDDDD] bg-white px-2.5 py-1.5 text-xs sm:col-span-2"
              />
              <input
                type="number"
                min="0"
                placeholder="Seats"
                value={cat.seatsAvailable}
                onChange={(e) =>
                  handleCategoryChange(index, "seatsAvailable", e.target.value)
                }
                className="rounded border border-[#DDDDDD] bg-white px-2.5 py-1.5 text-xs sm:col-span-2"
              />
              <button
                type="button"
                onClick={() => removeCategoryRow(index)}
                disabled={categories.length <= 1}
                aria-label="Remove category"
                className="flex items-center justify-center rounded border border-[#DDDDDD] bg-white p-1.5 text-[#E84D68] disabled:opacity-40 sm:col-span-1"
              >
                <Trash2 className="h-3.5 w-3.5" />
              </button>
            </div>
          ))}
        </div>
      </div>

      <div className="flex justify-end gap-3 border-t border-[#DDDDDD] pt-4">
        <Button
          type="button"
          variant="outline"
          size="md"
          onClick={() => (onCancel ? onCancel() : navigate("/admin/events"))}
        >
          Cancel
        </Button>
        <Button type="submit" variant="primary" size="md" loading={submitting}>
          {isEditMode ? "Save Event Changes" : "Create Event"}
        </Button>
      </div>
    </form>
  );
}

export default CreateEvent;
