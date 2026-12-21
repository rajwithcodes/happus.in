const env = require("../config/env");
const ApiError = require("../utils/ApiError");

const SAFE_METHODS = new Set([
    "GET",
    "HEAD",
    "OPTIONS",
]);

const CSRF_HEADER_NAME = "x-csrf-protection";
const CSRF_HEADER_VALUE = "1";

const TRUSTED_ORIGINS = new Set([
    env.CLIENT_URL,
]);

const csrfProtection = (req, res, next) => {
    const method = req.method.toUpperCase();

    // Safe methods must not modify business data
    if (SAFE_METHODS.has(method)) {
        return next();
    }

    const origin = req.get("Origin");

    // Reject missing or untrusted origins
    if (!origin || !TRUSTED_ORIGINS.has(origin)) {
        return next(
            new ApiError(
                403,
                "Request origin is not allowed",
                [],
                "CSRF_ORIGIN_REJECTED"
            )
        );
    }

    const csrfHeader = req.get(CSRF_HEADER_NAME);

    // Require a custom header on state-changing requests
    if (csrfHeader !== CSRF_HEADER_VALUE) {
        return next(
            new ApiError(
                403,
                "CSRF protection header is required",
                [],
                "CSRF_HEADER_REQUIRED"
            )
        );
    }

    return next();
};

module.exports = csrfProtection;