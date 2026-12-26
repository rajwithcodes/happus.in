const mongoose = require("mongoose");

const Session = require("../models/Session");

const ConsumedRefreshToken = require(
    "../models/ConsumedRefreshToken"
);
const {
    revokeAllUserSessions,
} = require("./session.service");

const ApiError = require("../utils/ApiError");

const {
    verifyAccessToken,
} = require("./token.service");

const {
    isValidRefreshToken,
    hashRefreshToken,
} = require("./refreshToken.service");


// ==================================================
// Resolve verified access token identity
// ==================================================

const resolveAccessIdentity = (accessToken) => {
    if (!accessToken) {
        return null;
    }

    try {
        return verifyAccessToken(accessToken);

    } catch (error) {
        if (
            error instanceof ApiError &&
            error.statusCode === 401
        ) {
            return null;
        }

        throw error;
    }
};


// ==================================================
// Logout current session
// ==================================================

const logoutCurrentSession = async ({
    accessToken = null,
    refreshToken = null,
} = {}) => {

    const accessIdentity =
        resolveAccessIdentity(accessToken);

    const refreshTokenHash =
        isValidRefreshToken(refreshToken)
            ? hashRefreshToken(refreshToken)
            : null;


    // No usable authentication credentials.

    if (!accessIdentity && !refreshTokenHash) {
        return { revoked: false };
    }


    return mongoose.connection.transaction(
        async (dbSession) => {

            const now = new Date();

            let session = null;


            // 1. Resolve current refresh token.

            if (refreshTokenHash) {

                session = await Session.findOne({
                    refreshTokenHash,
                    revokedAt: null,
                    expiresAt: { $gt: now },
                })
                    .select("_id user")
                    .session(dbSession)
                    .lean();


                // 2. Resolve previously consumed token.
                // Handles refresh/logout concurrency.

                if (!session) {

                    const consumedToken =
                        await ConsumedRefreshToken.findOne({
                            tokenHash: refreshTokenHash,
                            expiresAt: { $gt: now },
                        })
                            .select("session")
                            .session(dbSession)
                            .lean();

                    if (consumedToken) {

                        session = await Session.findOne({
                            _id: consumedToken.session,
                            revokedAt: null,
                            expiresAt: { $gt: now },
                        })
                            .select("_id user")
                            .session(dbSession)
                            .lean();
                    }
                }
            }


            // 3. Fallback to verified access token.

            if (!session && accessIdentity) {

                session = await Session.findOne({
                    _id: accessIdentity.sessionId,
                    user: accessIdentity.userId,
                    revokedAt: null,
                    expiresAt: { $gt: now },
                })
                    .select("_id user")
                    .session(dbSession)
                    .lean();
            }


            // 4. Idempotent logout.

            if (!session) {
                return { revoked: false };
            }


            // 5. Revoke the identified session.

            const result = await Session.updateOne(
                {
                    _id: session._id,
                    user: session.user,
                    revokedAt: null,
                },
                {
                    $set: {
                        revokedAt: new Date(),
                        revokedReason: "LOGOUT",
                    },
                },
                {
                    session: dbSession,
                    runValidators: true,
                }
            );

            return {
                revoked: result.modifiedCount === 1,
            };
        },
        {
            readPreference: "primary",
            readConcern: {
                level: "snapshot",
            },
            writeConcern: {
                w: "majority",
            },
        }
    );
};

// ==================================================
// Logout all user sessions
// ==================================================

const logoutAllSessions = async ({ userId } = {}) => {

    if (!mongoose.isObjectIdOrHexString(userId)) {
        throw new ApiError(
            401,
            "Authentication required",
            [],
            "AUTH_REQUIRED"
        );
    }

    const revokedSessions = await revokeAllUserSessions({
        userId,
        reason: "LOGOUT_ALL",
    });

    return {
        revokedSessions,
    };
};


// ==================================================
// Exports
// ==================================================

module.exports = {
    logoutCurrentSession,
    logoutAllSessions,
};