import mongoose from "mongoose";

const ticketSchema = new mongoose.Schema(
    {
        ticketNumber: {
            type: String,
            required: true,
            trim: true,
            uppercase: true
        },

        booking: {
            type: mongoose.Schema.Types.ObjectId,
            ref: "Booking",
            required: true
        },

        bookingReference: {
            type: String,
            required: true,
            trim: true
        },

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

        qrCode: {
            type: String,
            required: true
        },

        qrPayload: {
            type: String,
            required: true
        },

        status: {
            type: String,
            enum: ["ACTIVE", "CHECKED_IN", "CANCELLED"],
            default: "ACTIVE"
        },

        issuedAt: {
            type: Date,
            required: true,
            default: Date.now
        },

        checkedInAt: {
            type: Date,
            default: null
        },

        checkedInBy: {
            type: mongoose.Schema.Types.ObjectId,
            ref: "User",
            default: null
        }
    },
    {
        timestamps: true
    }
);

ticketSchema.index({ ticketNumber: 1 }, { unique: true });
ticketSchema.index({ booking: 1 }, { unique: true });
ticketSchema.index({ user: 1, issuedAt: -1 });
ticketSchema.index({ event: 1, status: 1 });

const Ticket = mongoose.model("Ticket", ticketSchema);

export default Ticket;
