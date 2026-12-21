const mongoose = require("mongoose");

const Session = require("../models/Session");
const User = require("../models/User");

const ConsumedRefreshToken = require(
    "../models/ConsumedRefreshToken"
);

const ApiError = require("../utils/ApiError");

const {
    ACCOUNT_STATUSES,
} = require("../constants/accountStatuses");

const {
    generateAccessToken,
} = require("./token.service");

const {
    generateRefreshToken,
    hashRefreshToken,
} = require("./refreshToken.service");

const rotateRefreshToken = async (refreshToken) => {
    const incomingHash = hashRefreshToken(refreshToken);

    const result = await mongoose.connection.transaction(
        async (dbSession) => {
            const now = new Date();

            const activeSession = await Session.findOne({
                refreshTokenHash: incomingHash,
                revokedAt: null,
                expiresAt: { $gt: now },
            })
                .select("_id user expiresAt")
                .session(dbSession)
                .lean();

            // Check whether an old token is being reused
            if (!activeSession) {
                const consumedToken =
                    await ConsumedRefreshToken.findOne({
                        tokenHash: incomingHash,
                        expiresAt: { $gt: now },
                    })
                        .select("session")
                        .session(dbSession)
                        .lean();

                if (consumedToken) {
                    await Session.updateOne(
                        {
                            _id: consumedToken.session,
                            revokedAt: null,
                        },
                        {
                            $set: {
                                revokedAt: now,
                                revokedReason:
                                    "TOKEN_REUSE_DETECTED",
                            },
                        },
                        {
                            session: dbSession,
                            runValidators: true,
                        }
                    );

                    return {
                        status: "TOKEN_REUSE_DETECTED",
                    };
                }

                return {
                    status: "INVALID_REFRESH_TOKEN",
                };
            }

            // Verify that the user account is active
            const user = await User.findOne({
                _id: activeSession.user,
                status: ACCOUNT_STATUSES.ACTIVE,
            })
                .select("_id")
                .session(dbSession)
                .lean();

            if (!user) {
                return {
                    status: "ACCOUNT_INACTIVE",
                };
            }

            // Generate replacement refresh token
            const newRefreshToken =
                generateRefreshToken();

            const newRefreshTokenHash =
                hashRefreshToken(newRefreshToken);

            // Prepare new access token
            const accessToken = generateAccessToken({
                userId: user._id,
                sessionId: activeSession._id,
            });

            // Atomically replace the current token hash
            const updateResult = await Session.updateOne(
                {
                    _id: activeSession._id,
                    refreshTokenHash: incomingHash,
                    revokedAt: null,
                    expiresAt: { $gt: new Date() },
                },
                {
                    $set: {
                        refreshTokenHash:
                            newRefreshTokenHash,
                        lastUsedAt: new Date(),
                    },
                },
                {
                    session: dbSession,
                    runValidators: true,
                }
            );

            if (updateResult.modifiedCount !== 1) {
                return {
                    status: "INVALID_REFRESH_TOKEN",
                };
            }

            // Preserve consumed token hash for reuse detection
            await ConsumedRefreshToken.create(
                [
                    {
                        session: activeSession._id,
                        tokenHash: incomingHash,
                        consumedAt: new Date(),
                        expiresAt: activeSession.expiresAt,
                    },
                ],
                {
                    session: dbSession,
                }
            );

            return {
                status: "SUCCESS",
                sessionId: activeSession._id.toString(),
                accessToken,
                refreshToken: newRefreshToken,
                refreshTokenExpiresAt:
                    activeSession.expiresAt,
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

    // Handle authentication errors after transaction commits
    if (result.status === "TOKEN_REUSE_DETECTED") {
        throw new ApiError(
            401,
            "Session revoked. Please log in again",
            [],
            "TOKEN_REUSE_DETECTED"
        );
    }

    if (result.status === "ACCOUNT_INACTIVE") {
        throw new ApiError(
            401,
            "Authentication required",
            [],
            "ACCOUNT_INACTIVE"
        );
    }

    if (result.status !== "SUCCESS") {
        throw new ApiError(
            401,
            "Invalid or expired refresh token",
            [],
            "INVALID_REFRESH_TOKEN"
        );
    }

    return {
        sessionId: result.sessionId,
        accessToken: result.accessToken,
        refreshToken: result.refreshToken,
        refreshTokenExpiresAt:
            result.refreshTokenExpiresAt,
    };
};

module.exports = {
    rotateRefreshToken,
};