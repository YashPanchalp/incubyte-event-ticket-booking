import mongoose from "mongoose";

const showScheduleSchema = new mongoose.Schema(
    {
        showDate: {
            type: String,
            required: true,
            trim: true
        },
        showTimes: {
            type: [String],
            default: []
        }
    },
    { _id: false }
);

const ticketCategorySchema = new mongoose.Schema(
    {
        name: {
            type: String,
            required: true,
            trim: true,
            lowercase: true
        },
        label: {
            type: String,
            required: true,
            trim: true
        },
        price: {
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
                message: "Category seats must be a whole number"
            }
        },
        description: {
            type: String,
            trim: true
        }
    },
    { _id: false }
);

const eventSchema = new mongoose.Schema(
    {
        eventCode: {
            type: String,
            required: true,
            trim: true,
            uppercase: true
        },

        name: {
            type: String,
            required: true,
            trim: true,
            minlength: 2,
            maxlength: 150
        },

        venue: {
            type: String,
            required: true,
            trim: true
        },

        address: {
            type: String,
            trim: true
        },

        city: {
            type: String,
            trim: true
        },

        status: {
            type: String,
            enum: ["draft", "published", "archived"],
            default: "published"
        },

        salesStartDate: {
            type: Date,
            default: null
        },

        salesEndDate: {
            type: Date,
            default: null
        },

        category: {
            type: String,
            required: true,
            enum: ["concert", "conference", "sports", "theatre"]
        },

        bookingType: {
            type: String,
            enum: ["general", "seated"],
            default: "general"
        },

        maxTicketsPerBooking: {
            type: Number,
            default: 10,
            min: 1,
            max: 20
        },

        shows: {
            type: [showScheduleSchema],
            default: undefined
        },

        ticketCategories: {
            type: [ticketCategorySchema],
            default: undefined
        },

        seatLayout: {
            rows: {
                type: [String],
                default: undefined
            },
            seatsPerRow: {
                type: Number,
                min: 1,
                max: 30
            }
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
        },

        description: {
            type: String,
            trim: true,
            maxlength: 4000
        },

        highlights: {
            type: [String],
            default: undefined
        },

        terms: {
            type: [String],
            default: undefined
        },

        duration: {
            type: String,
            trim: true,
            maxlength: 80
        },

        language: {
            type: String,
            trim: true,
            maxlength: 100
        },

        ageLimit: {
            type: String,
            trim: true,
            maxlength: 60
        },

        bannerUrl: {
            type: String,
            trim: true
        },

        posterUrl: {
            type: String,
            trim: true
        },

        rating: {
            type: Number,
            min: 0,
            max: 10
        },

        interestedUsers: {
            type: [
                {
                    type: mongoose.Schema.Types.ObjectId,
                    ref: "User"
                }
            ],
            default: []
        }
    },
    {
        timestamps: true
    }
);

eventSchema.index({ eventCode: 1 }, { unique: true });
eventSchema.index({ status: 1, dateTime: 1 });
eventSchema.index({ category: 1, dateTime: 1 });
eventSchema.index({ dateTime: 1 });

const Event = mongoose.model("Event", eventSchema);

export default Event;
