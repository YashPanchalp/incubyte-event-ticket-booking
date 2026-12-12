import crypto from "node:crypto";

const timingSafeHexCompare = (expectedHex, receivedHex) => {
    if (
        typeof expectedHex !== "string" ||
        typeof receivedHex !== "string" ||
        expectedHex.length === 0 ||
        receivedHex.length === 0
    ) {
        return false;
    }

    const expectedBuf = Buffer.from(expectedHex, "utf8");
    const receivedBuf = Buffer.from(receivedHex.trim(), "utf8");

    if (expectedBuf.length !== receivedBuf.length) {
        return false;
    }

    return crypto.timingSafeEqual(expectedBuf, receivedBuf);
};

const verifyRazorpayPaymentSignature = ({
    orderId,
    paymentId,
    signature,
    secret = process.env.RAZORPAY_KEY_SECRET
}) => {
    if (!secret || !orderId || !paymentId || !signature) {
        return false;
    }

    const expectedSignature = crypto
        .createHmac("sha256", secret)
        .update(`${orderId}|${paymentId}`)
        .digest("hex");

    return timingSafeHexCompare(expectedSignature, signature);
};

const verifyRazorpayWebhookSignature = ({
    rawBody,
    signature,
    webhookSecret = process.env.RAZORPAY_WEBHOOK_SECRET
}) => {
    if (!webhookSecret || !signature) {
        return false;
    }

    const payloadBuffer = Buffer.isBuffer(rawBody)
        ? rawBody
        : typeof rawBody === "string"
          ? Buffer.from(rawBody, "utf8")
          : null;

    if (!payloadBuffer || payloadBuffer.length === 0) {
        return false;
    }

    const expectedSignature = crypto
        .createHmac("sha256", webhookSecret)
        .update(payloadBuffer)
        .digest("hex");

    return timingSafeHexCompare(expectedSignature, signature);
};

export {
    timingSafeHexCompare,
    verifyRazorpayPaymentSignature,
    verifyRazorpayWebhookSignature
};
