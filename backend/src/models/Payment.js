import mongoose from "mongoose";

const paymentSchema = new mongoose.Schema(
    {
        booking: {
            type: mongoose.Schema.Types.ObjectId,
            ref: "Booking",
            required: true
        },

        user: {
            type: mongoose.Schema.Types.ObjectId,
            ref: "User",
            required: true
        },

        razorpayOrderId: {
            type: String,
            required: true,
            trim: true
        },

        razorpayPaymentId: {
            type: String,
            trim: true,
            default: null
        },

        razorpaySignature: {
            type: String,
            default: null,
            select: false
        },

        amount: {
            type: Number,
            required: true,
            min: 1,
            validate: {
                validator: Number.isInteger,
                message: "Amount in paise must be a positive integer"
            }
        },

        amountInr: {
            type: Number,
            required: true,
            min: 0
        },

        currency: {
            type: String,
            enum: ["INR"],
            default: "INR"
        },

        status: {
            type: String,
            enum: ["created", "authorized", "captured", "failed", "refunded"],
            default: "created"
        },

        method: {
            type: String,
            trim: true,
            default: null
        },

        failureReason: {
            type: String,
            trim: true,
            default: null
        },

        reconciliationStatus: {
            type: String,
            enum: [
                "none",
                "late_payment_refund_required",
                "refund_initiated",
                "refunded"
            ],
            default: "none"
        },

        receipt: {
            type: String,
            required: true,
            trim: true
        },

        processedWebhookEvents: {
            type: [String],
            default: []
        },

        verifiedAt: {
            type: Date,
            default: null
        },

        capturedAt: {
            type: Date,
            default: null
        }
    },
    {
        timestamps: true
    }
);

paymentSchema.index({ booking: 1, createdAt: -1 });
paymentSchema.index({ user: 1, createdAt: -1 });
paymentSchema.index({ razorpayOrderId: 1 }, { unique: true });
paymentSchema.index(
    { razorpayPaymentId: 1 },
    {
        unique: true,
        partialFilterExpression: {
            razorpayPaymentId: { $type: "string" }
        }
    }
);

const Payment = mongoose.model("Payment", paymentSchema);

export default Payment;
