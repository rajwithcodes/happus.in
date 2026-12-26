const crypto = require("node:crypto");

const User = require("../models/User");
const ApiError = require("../utils/ApiError");

const {
    ACCOUNT_TYPES,
} = require("../constants/accountTypes");

const {
    ACCOUNT_STATUSES,
} = require("../constants/accountStatuses");

const {
    hashPassword,
    verifyPassword,
} = require("./password.service");

const {
    resolveAccountAccess,
} = require("./roleResolution.service");

const {
    createSession,
    revokeSession,
} = require("./session.service");


// ==================================================
// Account enumeration protection
// ==================================================

let dummyPasswordHashPromise = null;

function getDummyPasswordHash() {
    if (!dummyPasswordHashPromise) {
        const randomPassword = crypto
            .randomBytes(32)
            .toString("hex");

        dummyPasswordHashPromise =
            hashPassword(randomPassword).catch(
                (error) => {
                    dummyPasswordHashPromise = null;
                    throw error;
                }
            );
    }

    return dummyPasswordHashPromise;
}


// ==================================================
// Generic authentication error
// ==================================================

function invalidCredentials() {
    return new ApiError(
        401,
        "Invalid username or password",
        [],
        "INVALID_CREDENTIALS"
    );
}


// ==================================================
// Staff credential validation
// ==================================================

function validateCredentials(username, password) {
    if (
        typeof username !== "string" ||
        typeof password !== "string"
    ) {
        throw invalidCredentials();
    }

    const normalizedUsername =
        username.trim().toLowerCase();

    if (
        normalizedUsername.length < 3 ||
        normalizedUsername.length > 50 ||
        !/^[a-z0-9._-]+$/.test(normalizedUsername) ||
        password.length === 0 ||
        Buffer.byteLength(password, "utf8") > 72
    ) {
        throw invalidCredentials();
    }

    return normalizedUsername;
}


// ==================================================
// Staff login
// ==================================================

async function loginStaff({
    username,
    password,
    ipAddress = null,
    userAgent = null,
}) {
    const normalizedUsername =
        validateCredentials(username, password);


    // 1. Retrieve staff account.

    const user = await User.findOne({
        username: normalizedUsername,
        accountType: ACCOUNT_TYPES.STAFF,
    })
        .select(
            "_id name username accountType status roles +passwordHash"
        )
        .lean();


    // 2. Verify password even when account is missing.

    const passwordHash =
        user?.passwordHash ||
        await getDummyPasswordHash();

    const passwordMatches =
        await verifyPassword(
            password,
            passwordHash
        );


    // 3. Reject invalid or inactive accounts.

    if (
        !user ||
        !user.passwordHash ||
        !passwordMatches ||
        user.status !== ACCOUNT_STATUSES.ACTIVE
    ) {
        throw invalidCredentials();
    }


    // 4. Resolve current roles and permissions.

    let access;

    try {
        access = await resolveAccountAccess({
            accountType: user.accountType,
            assignedRoles: user.roles,
        });

    } catch (error) {
        if (
            error instanceof ApiError &&
            error.statusCode === 403
        ) {
            throw invalidCredentials();
        }

        throw error;
    }


    // 5. Create authenticated session.

    const session = await createSession({
        userId: user._id,
        ipAddress,
        userAgent,
    });


    // 6. Update last login timestamp.
    // Reject if account or credentials changed
    // during authentication.

    try {
        const result = await User.updateOne(
            {
                _id: user._id,
                accountType: ACCOUNT_TYPES.STAFF,
                status: ACCOUNT_STATUSES.ACTIVE,
                passwordHash: user.passwordHash,
                roles: user.roles,
            },
            {
                $max: {
                    lastLoginAt: new Date(),
                },
            },
            {
                runValidators: true,
            }
        );

        if (result.matchedCount !== 1) {
            throw invalidCredentials();
        }

    } catch (error) {

        // Revoke newly created session if login
        // cannot be completed successfully.

        await revokeSession({
            userId: user._id,
            sessionId: session.sessionId,
            reason: "SECURITY_EVENT",
        });

        throw error;
    }


    // 7. Return safe account data and internal
    // session credentials to the controller.

    return {
        user: {
            id: String(user._id),

            name: user.name,

            username: user.username,

            accountType: user.accountType,

            roles: access.roles,

            permissions: access.permissions,
        },

        session: {
            sessionId: session.sessionId,

            accessToken: session.accessToken,

            refreshToken: session.refreshToken,

            refreshTokenExpiresAt:
                session.refreshTokenExpiresAt,
        },
    };
}


// ==================================================
// Exports
// ==================================================

module.exports = {
    loginStaff,
};