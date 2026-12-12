import mongoose from "mongoose";

const otpChallengeSchema = new mongoose.Schema(
    {
        phone: {
            type: String,
            required: true,
            trim: true
        },

        otpHash: {
            type: String,
            required: true
        },

        expiresAt: {
            type: Date,
            required: true
        },

        resendAvailableAt: {
            type: Date,
            required: true
        },

        attempts: {
            type: Number,
            default: 0,
            min: 0
        },

        windowStart: {
            type: Date,
            required: true,
            default: Date.now
        },

        requestCount: {
            type: Number,
            default: 1,
            min: 1
        }
    },
    {
        timestamps: true
    }
);

otpChallengeSchema.index({ phone: 1 }, { unique: true });
otpChallengeSchema.index({ expiresAt: 1 }, { expireAfterSeconds: 0 });

const OtpChallenge = mongoose.model("OtpChallenge", otpChallengeSchema);

export default OtpChallenge;
