const express = require("express");

const {
    authLimiter,
    refreshLimiter,
    logoutLimiter,
    logoutAllLimiter,
} = require("../middleware/rateLimit.middleware");

const validate = require("../middleware/validate.middleware");

const {
    authenticate,
} = require("../middleware/auth.middleware");

const {
    staffLoginSchema,
    refreshTokenSchema,
    logoutSchema,
    logoutAllSchema,
    currentUserSchema,
} = require("../validators/auth.validator");
const {
    staffLogin,
    refreshSession,
    logout,
    logoutAll,
    currentUser,
} = require("../controllers/auth.controller");


const router = express.Router();


// ==================================================
// Prevent authentication response caching
// ==================================================

router.use((req, res, next) => {
    res.setHeader("Cache-Control", "no-store");
    next();
});


// ==================================================
// Staff login
// ==================================================

router.post(
    "/staff/login",
    authLimiter,
    validate(staffLoginSchema),
    staffLogin
);


// ==================================================
// Refresh authentication session
// ==================================================

router.post(
    "/refresh",
    refreshLimiter,
    validate(refreshTokenSchema),
    refreshSession
);


// ==================================================
// Logout current device
// ==================================================

router.post(
    "/logout",
    logoutLimiter,
    validate(logoutSchema),
    logout
);


// ==================================================
// Logout all devices
// ==================================================

router.post(
    "/logout-all",
    logoutAllLimiter,
    authenticate,
    validate(logoutAllSchema),
    logoutAll
);

// ==================================================
// Get current authenticated staff user
// ==================================================

router.get(
    "/me",
    authenticate,
    validate(currentUserSchema),
    currentUser
);
// ==================================================
// Exports
// ==================================================

module.exports = router;