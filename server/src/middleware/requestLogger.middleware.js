const { performance } = require("node:perf_hooks");
const logger = require("../utils/logger");

const requestLogger = (req, res, next) => {
    const startTime = performance.now();

    let logged = false;

    const logRequest = (aborted = false) => {
        if (logged) return;

        logged = true;

        const durationMs = Number(
            (performance.now() - startTime).toFixed(2)
        );

        const metadata = {
            requestId: req.id,
            method: req.method,
            route: req.route
                ? `${req.baseUrl}${req.route.path}`
                : "UNMATCHED",
            statusCode: res.headersSent
                ? res.statusCode
                : null,
            durationMs,
            aborted,
        };

        if (aborted) {
            logger.warn("HTTP_REQUEST_ABORTED", metadata);
        } else if (res.statusCode >= 500) {
            logger.error("HTTP_REQUEST_COMPLETED", metadata);
        } else if (
            res.statusCode >= 400 ||
            durationMs > 500
        ) {
            logger.warn("HTTP_REQUEST_COMPLETED", metadata);
        } else {
            logger.info("HTTP_REQUEST_COMPLETED", metadata);
        }
    };

    res.once("finish", () => {
        logRequest(false);
    });

    res.once("close", () => {
        if (!res.writableFinished) {
            logRequest(true);
        }
    });

    next();
};

module.exports = requestLogger;