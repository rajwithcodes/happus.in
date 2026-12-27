const ApiError = require("../utils/ApiError");
const env = require("../config/env");
const logger = require("../utils/logger");

const errorHandler = (err, req, res, next) => {
    if (res.headersSent) {
        return next(err);
    }

    let error = err;
    if (err.name === "VersionError") {
        error = new ApiError(
            409,
            "Resource has changed. Refresh and try again.",
            [],
            "VERSION_CONFLICT"
        );
    }

    // Mongoose Validation Error
    else if (err.name === "ValidationError") {
        error = new ApiError(
            400,
            "Database validation failed",
            [],
            "VALIDATION_ERROR"
        );
    }

    // Mongoose Invalid ID
    else if (err.name === "CastError") {
        error = new ApiError(
            400,
            "Invalid resource identifier",
            [],
            "INVALID_ID"
        );
    }

    // MongoDB Duplicate Key
    else if (err.code === 11000) {
        error = new ApiError(
            409,
            "Resource already exists",
            [],
            "DUPLICATE_RESOURCE"
        );
    }

    // Invalid JSON
    else if (err.type === "entity.parse.failed") {
        error = new ApiError(
            400,
            "Invalid JSON request body",
            [],
            "INVALID_JSON"
        );
    }

    // Request Payload Too Large
    else if (err.type === "entity.too.large") {
        error = new ApiError(
            413,
            "Request payload is too large",
            [],
            "PAYLOAD_TOO_LARGE"
        );
    }

    // Unexpected Errors
    if (!(error instanceof ApiError)) {
        error = new ApiError(
            500,
            "Internal server error",
            [],
            "INTERNAL_SERVER_ERROR"
        );
    }

    const statusCode =
        Number.isInteger(error.statusCode) &&
            error.statusCode >= 400 &&
            error.statusCode <= 599
            ? error.statusCode
            : 500;

    const isServerError = statusCode >= 500;

    // Safe server-side logging
    if (isServerError) {
        logger.error("API_ERROR", {
            requestId: req.id,
            method: req.method,
            statusCode,
            code: "INTERNAL_SERVER_ERROR",
            errorName: err.name,
        });
    }

    const response = {
        statusCode,
        success: false,
        message: isServerError
            ? "Internal server error"
            : error.message,
        code: isServerError
            ? "INTERNAL_SERVER_ERROR"
            : error.code,
        errors: isServerError ? [] : error.errors,
        requestId: req.id,
    };

    if (env.NODE_ENV === "development") {
        response.debug = {
            errorName: err.name,
        };
    }

    return res.status(statusCode).json(response);
};

module.exports = errorHandler;