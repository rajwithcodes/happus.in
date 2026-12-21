require("dotenv").config({ quiet: true });

const env = require("./config/env");
const app = require("./app");
const connectDB = require("./config/db");
const registerShutdownHandlers = require("./utils/shutdown");
const logger = require("./utils/logger");

const PORT = env.PORT;

const startServer = async () => {
    try {
        await connectDB();

        const server = app.listen(PORT, (error) => {
            if (error) {
                return;
            }

            logger.info("SERVER_STARTED", {
                port: PORT,
                environment: env.NODE_ENV,
            });
        });


        // HTTP Server Timeout Configuration
        server.requestTimeout = 30000;
        server.headersTimeout = 10000;
        server.keepAliveTimeout = 5000;

        // Register Graceful Shutdown Handlers
        registerShutdownHandlers(server, app);

        // HTTP Server Error Handling
        server.on("error", (error) => {
            logger.error("HTTP_SERVER_ERROR", {
                errorName: error.name,
                code: error.code,
            });

            process.exit(1);
        });

    } catch (error) {
        logger.error("SERVER_STARTUP_FAILED", {
            errorName: error.name,
            code: error.code,
        });

        process.exit(1);
    }
};

startServer();