import mongoose from "mongoose";

const EMAIL_REGEX = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
const PHONE_REGEX = /^\+[1-9]\d{7,14}$/;

const userSchema = new mongoose.Schema(
    {
        name: {
            type: String,
            required: true,
            trim: true,
            minlength: 2,
            maxlength: 100
        },

        email: {
            type: String,
            required: function () {
                return !this.phone;
            },
            lowercase: true,
            trim: true,
            match: [EMAIL_REGEX, "Please provide a valid email address"]
        },

        phone: {
            type: String,
            trim: true,
            match: [PHONE_REGEX, "Please provide a valid mobile number in E.164 format"]
        },

        googleId: {
            type: String,
            trim: true
        },

        authProvider: {
            type: String,
            enum: ["local", "google", "mobile"],
            default: "local"
        },

        password: {
            type: String,
            required: function () {
                return !this.phone && !this.googleId;
            },
            minlength: 8,
            select: false
        },

        role: {
            type: String,
            enum: ["USER", "ADMIN", "ORGANIZER"],
            default: "USER"
        },

        status: {
            type: String,
            enum: ["ACTIVE", "RESTRICTED"],
            default: "ACTIVE"
        },

        tokenVersion: {
            type: Number,
            default: 0,
            select: false
        }
    },
    {
        timestamps: true
    }
);

userSchema.index({ email: 1 }, { unique: true, sparse: true });
userSchema.index({ phone: 1 }, { unique: true, sparse: true });
userSchema.index({ googleId: 1 }, { unique: true, sparse: true });

const User = mongoose.model("User", userSchema);

export default User;
