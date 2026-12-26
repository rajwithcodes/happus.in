const User = require("../models/User");
const ApiError = require("../utils/ApiError");

const {
    ACCOUNT_STATUSES,
} = require("../constants/accountStatuses");

const {
    getAccessTokenFromCookie,
} = require("../services/cookie.service");

const {
    verifyAccessToken,
} = require("../services/token.service");

const {
    getActiveSession,
} = require("../services/session.service");

const {
    resolveAccountAccess,
} = require("../services/roleResolution.service");


// ==================================================
// Authentication Middleware
// ==================================================

async function authenticate(req, res, next) {
    try {

        // 1. Extract access token from HttpOnly cookie.

        const accessToken =
            getAccessTokenFromCookie(req);

        if (!accessToken) {
            throw new ApiError(
                401,
                "Authentication required",
                [],
                "AUTH_REQUIRED"
            );
        }


        // 2. Verify JWT signature and claims.

        const tokenPayload =
            verifyAccessToken(accessToken);


        // 3. Verify session ownership and active status.

        const session = await getActiveSession({
            userId: tokenPayload.userId,
            sessionId: tokenPayload.sessionId,
        });


        // 4. Verify current account status.

        const user = await User.findOne({
            _id: tokenPayload.userId,
            status: ACCOUNT_STATUSES.ACTIVE,
        })
            .select("_id accountType roles")
            .lean();

        if (!user) {
            throw new ApiError(
                401,
                "Authentication required",
                [],
                "ACCOUNT_INACTIVE"
            );
        }


        // 5. Resolve verified roles and permissions.

        const access = await resolveAccountAccess({
            accountType: user.accountType,
            assignedRoles: user.roles,
        });


        // 6. Attach verified authentication context.

        req.auth = Object.freeze({
            userId: String(user._id),

            sessionId: String(session._id),

            accountType: user.accountType,

            roles: access.roles,

            permissions: access.permissions,
        });

    } catch (error) {
        return next(error);
    }

    return next();
}


// ==================================================
// Exports
// ==================================================

module.exports = {
    authenticate,
};