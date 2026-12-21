const mongoose = require("mongoose");

const consumedRefreshTokenSchema =
    new mongoose.Schema(
        {
            session: {
                type: mongoose.Schema.Types.ObjectId,
                ref: "Session",
                required: true,
                immutable: true,
            },

            tokenHash: {
                type: String,
                required: true,
                immutable: true,
                select: false,
                match: /^[a-f0-9]{64}$/,
            },

            consumedAt: {
                type: Date,
                required: true,
                default: Date.now,
                immutable: true,
            },

            expiresAt: {
                type: Date,
                required: true,
                immutable: true,
            },
        },
        {
            versionKey: false,

            toJSON: {
                transform: function (doc, ret) {
                    delete ret.tokenHash;
                    return ret;
                },
            },
        }
    );

// Prevent duplicate consumed token records
consumedRefreshTokenSchema.index(
    { tokenHash: 1 },
    { unique: true }
);

// Efficient session-specific token history lookup
consumedRefreshTokenSchema.index({
    session: 1,
    consumedAt: -1,
});

// Automatically remove expired token history
consumedRefreshTokenSchema.index(
    { expiresAt: 1 },
    { expireAfterSeconds: 0 }
);

const ConsumedRefreshToken = mongoose.model(
    "ConsumedRefreshToken",
    consumedRefreshTokenSchema
);

module.exports = ConsumedRefreshToken;