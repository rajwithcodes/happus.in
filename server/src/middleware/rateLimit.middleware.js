const { rateLimit } = require("express-rate-limit");
const ApiError = require("../utils/ApiError");

const createLimiter = ({
    windowMs,
    limit,
    message,
    code,
    skipSuccessfulRequests = false,
}) => {
    return rateLimit({
        windowMs,
        limit,
        standardHeaders: "draft-8",
        legacyHeaders: false,
        skipSuccessfulRequests,

        handler: (req, res, next) => {
            next(
                new ApiError(
                    429,
                    message,
                    [],
                    code
                )
            );
        },
    });
};

// General API Protection
const apiLimiter = createLimiter({
    windowMs: 15 * 60 * 1000,
    limit: 1000,
    message: "Too many requests. Please try again later.",
    code: "RATE_LIMIT_EXCEEDED",
});

// Authentication Protection
const authLimiter = createLimiter({
    windowMs: 15 * 60 * 1000,
    limit: 10,
    message: "Too many authentication attempts. Please try again later.",
    code: "AUTH_RATE_LIMIT_EXCEEDED",
    skipSuccessfulRequests: true,
});

// OTP Generation Protection
const otpSendLimiter = createLimiter({
    windowMs: 10 * 60 * 1000,
    limit: 5,
    message: "Too many OTP requests. Please try again later.",
    code: "OTP_SEND_RATE_LIMIT_EXCEEDED",
});

// OTP Verification Protection
const otpVerifyLimiter = createLimiter({
    windowMs: 10 * 60 * 1000,
    limit: 5,
    message: "Too many OTP verification attempts.",
    code: "OTP_VERIFY_RATE_LIMIT_EXCEEDED",
});

// Order Creation Protection
const orderLimiter = createLimiter({
    windowMs: 60 * 1000,
    limit: 20,
    message: "Too many order requests. Please try again later.",
    code: "ORDER_RATE_LIMIT_EXCEEDED",
});
const refreshLimiter = createLimiter({
    windowMs: 15 * 60 * 1000,
    limit: 60,
    message: "Too many session refresh requests. Please try again later.",
    code: "REFRESH_RATE_LIMIT_EXCEEDED",
});
// Logout Protection
const logoutLimiter = createLimiter({
    windowMs: 15 * 60 * 1000,
    limit: 60,
    message: "Too many logout requests. Please try again later.",
    code: "LOGOUT_RATE_LIMIT_EXCEEDED",
});
// ==================================================
// Logout all devices rate limiter
// ==================================================

const logoutAllLimiter = createLimiter({
    windowMs: 15 * 60 * 1000,

    limit: 10,

    message:
        "Too many logout-all requests. Please try again later.",

    code: "LOGOUT_ALL_RATE_LIMIT_EXCEEDED",
});
module.exports = {
    apiLimiter,
    authLimiter,
    otpSendLimiter,
    otpVerifyLimiter,
    orderLimiter,
    refreshLimiter,
    logoutLimiter,
    logoutAllLimiter,
};