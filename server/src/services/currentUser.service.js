const mongoose = require("mongoose");

const User = require("../models/User");
const ApiError = require("../utils/ApiError");

const {
    ACCOUNT_TYPES,
} = require("../constants/accountTypes");

const {
    ACCOUNT_STATUSES,
} = require("../constants/accountStatuses");


// ==================================================
// Current authenticated staff user
// ==================================================

async function getCurrentUser(auth) {

    // 1. Validate authenticated context.

    if (
        !auth ||
        !mongoose.isObjectIdOrHexString(auth.userId) ||
        !mongoose.isObjectIdOrHexString(auth.sessionId) ||
        !Array.isArray(auth.roles) ||
        !Array.isArray(auth.permissions)
    ) {
        throw new ApiError(
            401,
            "Authentication required",
            [],
            "AUTH_REQUIRED"
        );
    }


    // 2. Restrict access to staff accounts.

    if (auth.accountType !== ACCOUNT_TYPES.STAFF) {
        throw new ApiError(
            403,
            "Staff access required",
            [],
            "STAFF_ACCESS_REQUIRED"
        );
    }


    // 3. Retrieve safe account information.

    const user = await User.findOne({
        _id: auth.userId,
        accountType: ACCOUNT_TYPES.STAFF,
        status: ACCOUNT_STATUSES.ACTIVE,
    })
        .select("_id name username accountType")
        .lean();


    // 4. Reject missing or inactive accounts.

    if (!user) {
        throw new ApiError(
            401,
            "Authentication required",
            [],
            "ACCOUNT_INACTIVE"
        );
    }


    // 5. Return consistent safe user data.

    return {
        id: String(user._id),

        name: user.name,

        username: user.username,

        accountType: user.accountType,

        roles: [...auth.roles],

        permissions: [...auth.permissions],
    };
}


// ==================================================
// Exports
// ==================================================

module.exports = {
    getCurrentUser,
};