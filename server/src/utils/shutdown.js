const mongoose = require("mongoose");
const logger = require("./logger");

const registerShutdownHandlers = (server, app) => {
    let isShuttingDown = false;

    const shutdown = async (signal) => {
        if (isShuttingDown) return;

        isShuttingDown = true;
        app.locals.isShuttingDown = true;

        logger.info("SERVER_SHUTDOWN_STARTED", {
            signal,
        });

        const forceShutdown = setTimeout(() => {
            logger.error("SERVER_SHUTDOWN_TIMEOUT", {
                signal,
            });

            process.exit(1);
        }, 30000);

        forceShutdown.unref();

        try {
            await new Promise((resolve, reject) => {
                server.close((error) => {
                    if (error) {
                        return reject(error);
                    }

                    resolve();
                });
            });

            logger.info("HTTP_SERVER_CLOSED");

            await mongoose.disconnect();

            logger.info("DATABASE_CONNECTION_CLOSED");

            clearTimeout(forceShutdown);

            logger.info("SERVER_SHUTDOWN_COMPLETED");

            process.exit(0);

        } catch (error) {
            clearTimeout(forceShutdown);

            logger.error("SERVER_SHUTDOWN_FAILED", {
                errorName: error.name,
            });

            process.exit(1);
        }
    };

    process.on("SIGTERM", () => {
        void shutdown("SIGTERM");
    });

    process.on("SIGINT", () => {
        void shutdown("SIGINT");
    });
};

module.exports = registerShutdownHandlers;