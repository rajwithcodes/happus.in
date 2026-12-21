const mongoose = require("mongoose");
const ApiResponse = require("../utils/ApiResponse");


// Liveness Check
const getLiveness = (req, res) => {
    return res.status(200).json(
        new ApiResponse(
            200,
            {
                status: "alive",
                timestamp: new Date().toISOString(),
            },
            "Server is running"
        )
    );
};

// Readiness Check
const getReadiness = (req, res) => {
    const isDatabaseConnected =
        mongoose.connection.readyState === 1;

    const isShuttingDown =
        req.app.locals.isShuttingDown === true;

    res.setHeader("Cache-Control", "no-store");

    if (isShuttingDown || !isDatabaseConnected) {
        return res.status(503).json({
            statusCode: 503,
            success: false,
            message: "Service temporarily unavailable",
            code: "SERVICE_UNAVAILABLE",
            errors: [],
            requestId: req.id,
        });
    }

    return res.status(200).json(
        new ApiResponse(
            200,
            {
                status: "ready",
                timestamp: new Date().toISOString(),
            },
            "Service is ready"
        )
    );
};

module.exports = {
    getLiveness,
    getReadiness,
};