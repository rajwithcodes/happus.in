const mongoose = require("mongoose");

const Session = require("../models/Session");
const ApiError = require("../utils/ApiError");

const {
    generateAccessToken,
} = require("./token.service");

const {
    createRefreshToken,
} = require("./refreshToken.service");

const normalizeMetadata = (value, maxLength) => {
    if (typeof value !== "string") {
        return null;
    }

    const normalized = value
        .trim()
        .slice(0, maxLength);

    return normalized || null;
};

const createSession = async ({
    userId,
    ipAddress = null,
    userAgent = null,
}) => {
    if (!mongoose.isObjectIdOrHexString(userId)) {
        throw new Error("Valid user ID is required");
    }

    const refresh = createRefreshToken();

    const sessionId = new mongoose.Types.ObjectId();

    const accessToken = generateAccessToken({
        userId,
        sessionId,
    });

    const session = await Session.create({
        _id: sessionId,
        user: userId,
        refreshTokenHash: refresh.tokenHash,
        expiresAt: refresh.expiresAt,
        lastUsedAt: new Date(),
        ipAddress: normalizeMetadata(ipAddress, 45),
        userAgent: normalizeMetadata(userAgent, 500),
    });

    return {
        sessionId: session._id.toString(),
        accessToken,
        refreshToken: refresh.token,
        refreshTokenExpiresAt: refresh.expiresAt,
    };
};

const getActiveSession = async ({
    userId,
    sessionId,
}) => {
    if (
        !mongoose.isObjectIdOrHexString(userId) ||
        !mongoose.isObjectIdOrHexString(sessionId)
    ) {
        throw new ApiError(
            401,
            "Invalid session",
            [],
            "INVALID_SESSION"
        );
    }

    const session = await Session.findOne({
        _id: sessionId,
        user: userId,
        revokedAt: null,
        expiresAt: {
            $gt: new Date(),
        },
    })
        .select("_id user expiresAt")
        .lean();

    if (!session) {
        throw new ApiError(
            401,
            "Session expired or revoked",
            [],
            "SESSION_INVALID"
        );
    }

    return session;
};

const revokeSession = async ({
    userId,
    sessionId,
    reason = "LOGOUT",
}) => {
    if (
        !mongoose.isObjectIdOrHexString(userId) ||
        !mongoose.isObjectIdOrHexString(sessionId)
    ) {
        throw new Error(
            "Valid user and session IDs are required"
        );
    }

    const result = await Session.updateOne(
        {
            _id: sessionId,
            user: userId,
            revokedAt: null,
        },
        {
            $set: {
                revokedAt: new Date(),
                revokedReason: reason,
            },
        },
        {
            runValidators: true,
        }
    );

    return result.modifiedCount === 1;
};

const revokeAllUserSessions = async ({
    userId,
    reason = "LOGOUT_ALL",
    dbSession = null,
}) => {
    if (!mongoose.isObjectIdOrHexString(userId)) {
        throw new Error("Valid user ID is required");
    }

    const result = await Session.updateMany(
        {
            user: userId,
            revokedAt: null,
        },
        {
            $set: {
                revokedAt: new Date(),
                revokedReason: reason,
            },
        },
        {
            runValidators: true,
            session: dbSession,
        }
    );

    return result.modifiedCount;
};

module.exports = {
    createSession,
    getActiveSession,
    revokeSession,
    revokeAllUserSessions,
};