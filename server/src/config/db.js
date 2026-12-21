const mongoose = require("mongoose");
const env = require("./env");

const logger = require("../utils/logger");

mongoose.connection.on("connected", () => {
    logger.info("DATABASE_CONNECTED");
});

mongoose.connection.on("disconnected", () => {
    logger.warn("DATABASE_DISCONNECTED");
});

mongoose.connection.on("reconnected", () => {
    logger.info("DATABASE_RECONNECTED");
});

mongoose.connection.on("error", (error) => {
    logger.error("DATABASE_CONNECTION_ERROR", {
        errorName: error.name,
    });
});

const connectDB = async () => {
    try {
        const connection = await mongoose.connect(
            env.MONGODB_URI,
            {
                dbName: env.MONGODB_DB_NAME,
                serverSelectionTimeoutMS: 10000,
            }
        );
        logger.info("DATABASE_CONNECTION_ESTABLISHED", {
            database: connection.connection.name,
        });

        return connection;

    } catch (error) {
        logger.error("DATABASE_CONNECTION_FAILED", {
            errorName: error.name,
            code: error.code,
        });
        throw error;
    }
};

module.exports = connectDB;