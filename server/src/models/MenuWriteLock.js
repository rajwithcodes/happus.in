const mongoose = require("mongoose");

const menuWriteLockSchema = new mongoose.Schema(
    {
        _id: {
            type: String,
            required: true,
        },

        revision: {
            type: Number,
            required: true,
            default: 0,
        },
    },
    {
        timestamps: true,
        versionKey: false,
        strict: "throw",
    }
);

module.exports = mongoose.model(
    "MenuWriteLock",
    menuWriteLockSchema
);