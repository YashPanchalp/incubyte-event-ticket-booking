import createHttpError from "./createHttpError.js";

const CONVENIENCE_FEE_RATE = 0.05;
const TAX_RATE = 0.18;

const roundCurrency = (value) => Math.round((value + Number.EPSILON) * 100) / 100;

const calculateBookingPrice = ({
    selections = [],
    categories = [],
    maxTicketsPerBooking = 10
}) => {
    if (!Array.isArray(selections) || selections.length === 0) {
        throw createHttpError(400, "At least one ticket category selection is required");
    }

    const categoryMap = new Map();
    for (const cat of categories) {
        if (cat?.name) {
            categoryMap.set(cat.name.toLowerCase(), cat);
        }
    }

    const aggregated = new Map();
    for (const item of selections) {
        const key = typeof item?.categoryName === "string"
            ? item.categoryName.trim().toLowerCase()
            : "";
        const qty = Number(item?.quantity);

        if (!key || !categoryMap.has(key)) {
            throw createHttpError(400, `Invalid ticket category: ${item?.categoryName || "unknown"}`);
        }

        if (!Number.isInteger(qty) || qty < 1) {
            throw createHttpError(400, "Ticket quantity must be a positive whole number");
        }

        aggregated.set(key, (aggregated.get(key) || 0) + qty);
    }

    let totalTickets = 0;
    let subtotal = 0;
    const normalizedSelections = [];

    for (const [key, quantity] of aggregated.entries()) {
        const category = categoryMap.get(key);
        const unitPrice = Number(category.price);

        if (Number.isNaN(unitPrice) || unitPrice < 0) {
            throw createHttpError(400, `Invalid price configured for category ${category.name}`);
        }

        const lineSubtotal = roundCurrency(unitPrice * quantity);
        totalTickets += quantity;
        subtotal = roundCurrency(subtotal + lineSubtotal);

        normalizedSelections.push({
            categoryName: category.name,
            label: category.label || category.name,
            quantity,
            unitPrice,
            subtotal: lineSubtotal
        });
    }

    if (totalTickets < 1) {
        throw createHttpError(400, "At least 1 ticket must be selected");
    }

    if (totalTickets > maxTicketsPerBooking) {
        throw createHttpError(
            400,
            `Maximum ${maxTicketsPerBooking} tickets allowed per booking`
        );
    }

    const convenienceFee = subtotal === 0 ? 0 : roundCurrency(subtotal * CONVENIENCE_FEE_RATE);
    const taxAmount = convenienceFee === 0 ? 0 : roundCurrency(convenienceFee * TAX_RATE);
    const total = roundCurrency(subtotal + convenienceFee + taxAmount);

    return {
        totalTickets,
        normalizedSelections,
        subtotal,
        convenienceFee,
        taxAmount,
        total
    };
};

export default calculateBookingPrice;
