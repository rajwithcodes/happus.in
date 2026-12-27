const mongoose = require("mongoose");

const MenuWriteLock = require(
    "../models/MenuWriteLock"
);

const LOCK_ID = "menu-management";

async function withMenuTransaction(operation) {
    if (typeof operation !== "function") {
        throw new TypeError(
            "Menu transaction operation is required"
        );
    }

    // Ensure the coordination document exists.
    try {
        await MenuWriteLock.updateOne(
            { _id: LOCK_ID },
            {
                $setOnInsert: {
                    revision: 0,
                },
            },
            {
                upsert: true,
            }
        );
    } catch (error) {
        if (error.code !== 11000) {
            throw error;
        }
    }

    const session = await mongoose.startSession();

    try {
        return await session.withTransaction(
            async () => {
                const result =
                    await MenuWriteLock.updateOne(
                        { _id: LOCK_ID },
                        {
                            $inc: {
                                revision: 1,
                            },
                        },
                        {
                            session,
                        }
                    );

                if (result.matchedCount !== 1) {
                    throw new Error(
                        "Menu coordination lock unavailable"
                    );
                }

                return operation(session);
            },
            {
                readConcern: {
                    level: "snapshot",
                },

                writeConcern: {
                    w: "majority",
                },

                readPreference: "primary",
            }
        );
    } finally {
        await session.endSession();
    }
}

module.exports = {
    withMenuTransaction,
};