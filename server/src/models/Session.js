const mongoose = require("mongoose");

const sessionSchema = new mongoose.Schema(
    {
        user: {
            type: mongoose.Schema.Types.ObjectId,
            ref: "User",
            required: true,
            immutable: true,
        },

        refreshTokenHash: {
            type: String,
            required: true,
            select: false,
            match: /^[a-f0-9]{64}$/,
        },

        userAgent: {
            type: String,
            trim: true,
            maxlength: 500,
            default: null,
        },

        ipAddress: {
            type: String,
            trim: true,
            maxlength: 45,
            default: null,
        },

        lastUsedAt: {
            type: Date,
            default: Date.now,
        },

        expiresAt: {
            type: Date,
            required: true,
        },

        revokedAt: {
            type: Date,
            default: null,
        },

        revokedReason: {
            type: String,
            enum: [
                "LOGOUT",
                "LOGOUT_ALL",
                "PASSWORD_CHANGED",
                "ACCOUNT_SUSPENDED",
                "ACCOUNT_DEACTIVATED",
                "ROLE_CHANGED",
                "TOKEN_REUSE_DETECTED",
                "ADMIN_REVOKED",
                "SECURITY_EVENT",
            ],
            default: null,
        },
    },
    {
        timestamps: true,

        toJSON: {
            transform: function (doc, ret) {
                delete ret.refreshTokenHash;
                delete ret.__v;
                return ret;
            },
        },
    }
);

// Unique refresh token hash
sessionSchema.index(
    { refreshTokenHash: 1 },
    { unique: true }
);

// Efficient active session lookup by user
sessionSchema.index({
    user: 1,
    revokedAt: 1,
    expiresAt: 1,
});

// Automatically remove expired sessions
sessionSchema.index(
    { expiresAt: 1 },
    { expireAfterSeconds: 0 }
);

const Session = mongoose.model(
    "Session",
    sessionSchema
);

module.exports = Session;