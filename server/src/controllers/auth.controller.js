const ApiResponse = require("../utils/ApiResponse");
const ApiError = require("../utils/ApiError");

const {
    loginStaff,
} = require("../services/staffAuth.service");

const {
    setAuthCookies,
    clearAuthCookies,
    getAccessTokenFromCookie,
    getRefreshTokenFromCookie,
} = require("../services/cookie.service");

const {
    rotateRefreshToken,
} = require("../services/tokenRotation.service");

const {
    logoutCurrentSession,
    logoutAllSessions,
} = require("../services/logout.service");
const {
    getCurrentUser,
} = require("../services/currentUser.service");

// ==================================================
// Staff login controller
// ==================================================

async function staffLogin(req, res, next) {
    try {

        // 1. Extract validated credentials.

        const {
            username,
            password,
        } = req.validated.body;


        // 2. Authenticate staff account.

        const result = await loginStaff({
            username,
            password,

            ipAddress: req.ip || null,

            userAgent:
                req.get("user-agent") || null,
        });


        // 3. Prevent caching of authentication responses.

        res.setHeader(
            "Cache-Control",
            "no-store"
        );


        // 4. Set secure authentication cookies.

        setAuthCookies(
            res,
            result.session
        );


        // 5. Return safe account information only.

        return res.status(200).json(
            new ApiResponse(
                200,
                {
                    user: result.user,
                },
                "Login successful"
            )
        );

    } catch (error) {
        return next(error);
    }
}


// ==================================================
// Refresh token controller
// ==================================================

async function refreshSession(req, res, next) {
    try {

        // 1. Prevent authentication response caching.

        res.setHeader(
            "Cache-Control",
            "no-store"
        );


        // 2. Extract refresh token from HttpOnly cookie.

        const refreshToken =
            getRefreshTokenFromCookie(req);


        // 3. Validate refresh token format.

        if (
            typeof refreshToken !== "string" ||
            !/^[a-f0-9]{64}$/.test(refreshToken)
        ) {
            throw new ApiError(
                401,
                "Invalid or missing refresh token",
                [],
                "INVALID_REFRESH_TOKEN"
            );
        }


        // 4. Rotate refresh token atomically.

        const session =
            await rotateRefreshToken(refreshToken);


        // 5. Replace authentication cookies.

        setAuthCookies(res, session);


        // 6. Return safe response without tokens.

        return res.status(200).json(
            new ApiResponse(
                200,
                null,
                "Session refreshed successfully"
            )
        );

    } catch (error) {

        // Clear cookies only for definitive
        // authentication failures.

        if (
            error instanceof ApiError &&
            error.statusCode === 401
        ) {
            clearAuthCookies(res);
        }

        return next(error);
    }
}


// ==================================================
// Logout controller
// ==================================================

async function logout(req, res, next) {
    try {

        // 1. Prevent authentication response caching.

        res.setHeader(
            "Cache-Control",
            "no-store"
        );


        // 2. Extract authentication credentials.

        const accessToken =
            getAccessTokenFromCookie(req);

        const refreshToken =
            getRefreshTokenFromCookie(req);


        // 3. Revoke the current session.

        await logoutCurrentSession({
            accessToken,
            refreshToken,
        });


        // 4. Clear authentication cookies.

        clearAuthCookies(res);


        // 5. Return an idempotent logout response.

        return res.status(200).json(
            new ApiResponse(
                200,
                null,
                "Logout successful"
            )
        );

    } catch (error) {
        return next(error);
    }
}
// ==================================================
// Logout all devices controller
// ==================================================

async function logoutAll(req, res, next) {
    try {

        // 1. Prevent authentication response caching.

        res.setHeader(
            "Cache-Control",
            "no-store"
        );


        // 2. Extract verified authenticated user ID.

        const userId = req.auth?.userId;


        // 3. Revoke all sessions belonging to the user.

        const result = await logoutAllSessions({
            userId,
        });


        // 4. Clear authentication cookies
        // from the current device.

        clearAuthCookies(res);


        // 5. Return safe response.

        return res.status(200).json(
            new ApiResponse(
                200,
                {
                    revokedSessions:
                        result.revokedSessions,
                },
                "Logged out from all devices successfully"
            )
        );

    } catch (error) {
        return next(error);
    }
}
// ==================================================
// Get current authenticated staff user
// ==================================================

async function currentUser(req, res, next) {

    try {

        res.setHeader(
            "Cache-Control",
            "no-store"
        );

        const user = await getCurrentUser(
            req.auth
        );

        return res.status(200).json(
            new ApiResponse(
                200,
                {
                    user,
                },
                "Current user retrieved successfully"
            )
        );

    } catch (error) {

        return next(error);
    }
}

// ==================================================
// Exports
// ==================================================
module.exports = {
    staffLogin,
    refreshSession,
    logout,
    logoutAll,
    currentUser,
};