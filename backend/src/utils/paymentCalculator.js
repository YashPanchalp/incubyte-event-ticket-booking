import createHttpError from "./createHttpError.js";

const convertInrToPaise = (inrAmount) => {
    const parsed = Number(inrAmount);
    if (!Number.isFinite(parsed) || parsed < 0) {
        throw createHttpError(400, "Invalid payment amount");
    }

    return Math.round((parsed + Number.EPSILON) * 100);
};

const computePayableFromBooking = (booking) => {
    if (!booking) {
        throw createHttpError(404, "Booking not found");
    }

    const rawTotal =
        booking.priceBreakdown && booking.priceBreakdown.total !== undefined
            ? booking.priceBreakdown.total
            : booking.totalPrice;

    const amountInr = Number(rawTotal);
    const amountPaise = convertInrToPaise(amountInr);

    if (amountPaise <= 0) {
        throw createHttpError(
            400,
            "Razorpay payment requires a positive booking amount"
        );
    }

    return {
        amountInr,
        amountPaise,
        currency: "INR"
    };
};

const isAmountMatchingPaise = (expectedPaise, receivedPaise) =>
    Number.isInteger(expectedPaise) &&
    Number.isInteger(receivedPaise) &&
    expectedPaise === receivedPaise;

export { convertInrToPaise, computePayableFromBooking, isAmountMatchingPaise };
