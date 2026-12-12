import Razorpay from "razorpay";
import createHttpError from "../utils/createHttpError.js";

let cachedClient = null;
let cachedCredentialKey = "";

const getRazorpayConfig = () => {
    const keyId = process.env.RAZORPAY_KEY_ID?.trim();
    const keySecret = process.env.RAZORPAY_KEY_SECRET?.trim();

    if (!keyId || !keySecret) {
        throw createHttpError(
            503,
            "Razorpay Test Mode credentials are not configured on the server"
        );
    }

    if (!keyId.startsWith("rzp_test_")) {
        throw createHttpError(
            500,
            "Only Razorpay Test Mode keys (rzp_test_*) are permitted"
        );
    }

    return { keyId, keySecret };
};

const getWebhookSecret = () => {
    const secret = process.env.RAZORPAY_WEBHOOK_SECRET?.trim();
    if (!secret) {
        throw createHttpError(
            503,
            "Razorpay webhook secret is not configured on the server"
        );
    }
    return secret;
};

const getClient = () => {
    const { keyId, keySecret } = getRazorpayConfig();
    const fingerprint = `${keyId}:${keySecret}`;

    if (!cachedClient || cachedCredentialKey !== fingerprint) {
        cachedClient = new Razorpay({
            key_id: keyId,
            key_secret: keySecret
        });
        cachedCredentialKey = fingerprint;
    }

    return cachedClient;
};

const createOrder = async ({ amount, currency = "INR", receipt, notes = {} }) => {
    const client = getClient();
    return client.orders.create({
        amount,
        currency,
        receipt,
        notes
    });
};

const fetchPayment = async (paymentId) => {
    const client = getClient();
    return client.payments.fetch(paymentId);
};

const fetchOrderPayments = async (orderId) => {
    const client = getClient();
    return client.orders.fetchPayments(orderId);
};

const razorpayService = {
    getRazorpayConfig,
    getWebhookSecret,
    getClient,
    createOrder,
    fetchPayment,
    fetchOrderPayments
};

export default razorpayService;
