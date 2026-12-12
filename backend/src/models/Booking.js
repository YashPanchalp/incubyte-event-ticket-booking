import mongoose from "mongoose";

const ticketSelectionSchema = new mongoose.Schema(
    {
        categoryName: {
            type: String,
            required: true,
            trim: true
        },
        label: {
            type: String,
            trim: true
        },
        quantity: {
            type: Number,
            required: true,
            min: 1
        },
        unitPrice: {
            type: Number,
            required: true,
            min: 0
        },
        subtotal: {
            type: Number,
            required: true,
            min: 0
        }
    },
    { _id: false }
);

const bookingSchema = new mongoose.Schema(
    {
        user: {
            type: mongoose.Schema.Types.ObjectId,
            ref: "User",
            required: true
        },

        event: {
            type: mongoose.Schema.Types.ObjectId,
            ref: "Event",
            required: true
        },

        tickets: {
            type: Number,
            required: true,
            min: 1,
            validate: {
                validator: Number.isInteger,
                message: "Tickets must be a whole number"
            }
        },

        totalPrice: {
            type: Number,
            required: true,
            min: 0
        },

        showDate: {
            type: String,
            trim: true
        },

        showTime: {
            type: String,
            trim: true
        },

        ticketSelections: {
            type: [ticketSelectionSchema],
            default: undefined
        },

        selectedSeats: {
            type: [String],
            default: []
        },

        priceBreakdown: {
            subtotal: { type: Number, min: 0 },
            convenienceFee: { type: Number, min: 0 },
            taxAmount: { type: Number, min: 0 },
            total: { type: Number, min: 0 }
        },

        reservationState: {
            type: String,
            enum: ["confirmed", "pending", "expired", "cancelled"],
            default: "confirmed"
        },

        expiresAt: {
            type: Date,
            default: null
        },

        bookedAt: {
            type: Date,
            required: true,
            default: Date.now
        },

        cancelledAt: {
            type: Date,
            default: null
        },

        status: {
            type: String,
            enum: ["confirmed", "cancelled"],
            default: "confirmed"
        },

        paymentMethod: {
            type: String,
            enum: ["NONE", "MOCK", "RAZORPAY"],
            default: "NONE"
        },

        paymentStatus: {
            type: String,
            enum: [
                "unpaid",
                "SIMULATED",
                "paid",
                "failed",
                "refund_pending",
                "refunded"
            ],
            default: "unpaid"
        },

        bookingStatus: {
            type: String,
            enum: ["PENDING", "CONFIRMED", "CANCELLED"],
            default: "PENDING"
        },

        confirmedAt: {
            type: Date,
            default: null
        },

        payment: {
            type: mongoose.Schema.Types.ObjectId,
            ref: "Payment",
            default: null
        },

        ticketNumber: {
            type: String,
            trim: true,
            default: null
        },

        qrCodeData: {
            type: String,
            default: null
        },

        ticketPayload: {
            type: String,
            default: null
        },

        ticketIssuedAt: {
            type: Date,
            default: null
        }
    },
    {
        timestamps: true
    }
);

bookingSchema.index({ user: 1, bookedAt: -1 });
bookingSchema.index({ event: 1, status: 1 });
bookingSchema.index({ reservationState: 1, expiresAt: 1 });
bookingSchema.index(
    { ticketNumber: 1 },
    {
        unique: true,
        partialFilterExpression: {
            ticketNumber: { $type: "string" }
        }
    }
);
bookingSchema.index(
    { event: 1, showDate: 1, showTime: 1, selectedSeats: 1 },
    {
        unique: true,
        partialFilterExpression: {
            status: "confirmed",
            "selectedSeats.0": { $exists: true }
        }
    }
);

const Booking = mongoose.model("Booking", bookingSchema);

export default Booking;
