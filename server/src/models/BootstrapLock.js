const mongoose = require("mongoose");


// ==================================================
// Bootstrap lock schema
// ==================================================

const bootstrapLockSchema = new mongoose.Schema(
    {
        key: {
            type: String,
            required: true,
            immutable: true,
            enum: ["INITIAL_OWNER_BOOTSTRAP"],
        },

        user: {
            type: mongoose.Schema.Types.ObjectId,
            ref: "User",
            required: true,
            immutable: true,
        },

        completedAt: {
            type: Date,
            required: true,
            default: Date.now,
            immutable: true,
        },
    },
    {
        versionKey: false,
        timestamps: false,
    }
);


// ==================================================
// Database indexes
// ==================================================

bootstrapLockSchema.index(
    { key: 1 },
    {
        unique: true,
        name: "unique_bootstrap_lock_key",
    }
);


// ==================================================
// Model
// ==================================================

const BootstrapLock = mongoose.model(
    "BootstrapLock",
    bootstrapLockSchema
);

module.exports = BootstrapLock;