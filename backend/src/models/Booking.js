import mongoose from "mongoose";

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
        }
    },
    {
        timestamps: true
    }
);

bookingSchema.index({ user: 1, bookedAt: -1 });
bookingSchema.index({ event: 1, status: 1 });

const Booking = mongoose.model("Booking", bookingSchema);

export default Booking;
