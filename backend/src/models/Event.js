import mongoose from "mongoose";

const eventSchema = new mongoose.Schema(
    {
        eventCode: {
            type: String,
            required: true,
            unique: true,
            trim: true,
            uppercase: true
        },

        name: {
            type: String,
            required: true,
            trim: true
        },

        venue: {
            type: String,
            required: true,
            trim: true
        },

        category: {
            type: String,
            required: true,
            enum: [
                "concert",
                "conference",
                "sports",
                "theatre"
            ]
        },

        dateTime: {
            type: Date,
            required: true
        },

        ticketPrice: {
            type: Number,
            required: true,
            min: 0
        },

        seatsAvailable: {
            type: Number,
            required: true,
            min: 0,
            validate: {
                validator: Number.isInteger,
                message: "Available seats must be a whole number"
            }
        }
    },
    {
        timestamps: true
    }
);

eventSchema.index(
    { eventCode: 1 },
    { unique: true }
);

eventSchema.index({
    dateTime: 1,
    category: 1
});

const Event = mongoose.model("Event", eventSchema);

export default Event;