const jwt = require("jsonwebtoken");
const { randomUUID } = require("node:crypto");

const env = require("../config/env");
const ApiError = require("../utils/ApiError");

const TOKEN_ISSUER = "happus-erp-api";
const TOKEN_AUDIENCE = "happus-erp-client";
const TOKEN_ALGORITHM = "HS256";

const OBJECT_ID_PATTERN = /^[a-fA-F0-9]{24}$/;

const signingKey = Buffer.from(
    env.JWT_ACCESS_SECRET,
    "hex"
);

const isValidObjectId = (value) => {
    return (
        typeof value === "string" &&
        OBJECT_ID_PATTERN.test(value)
    );
};

const generateAccessToken = ({ userId, sessionId }) => {
    const subject = String(userId);
    const sid = String(sessionId);

    if (
        !isValidObjectId(subject) ||
        !isValidObjectId(sid)
    ) {
        throw new Error(
            "Valid user and session identifiers are required"
        );
    }

    return jwt.sign(
        {
            sid,
            type: "access",
        },
        signingKey,
        {
            algorithm: TOKEN_ALGORITHM,
            expiresIn: env.JWT_ACCESS_EXPIRES_IN,
            issuer: TOKEN_ISSUER,
            audience: TOKEN_AUDIENCE,
            subject,
            jwtid: randomUUID(),
        }
    );
};

const verifyAccessToken = (token) => {
    if (
        typeof token !== "string" ||
        token.length === 0 ||
        token.length > 4096
    ) {
        throw new ApiError(
            401,
            "Invalid access token",
            [],
            "INVALID_ACCESS_TOKEN"
        );
    }

    let payload;

    try {
        payload = jwt.verify(
            token,
            signingKey,
            {
                algorithms: [TOKEN_ALGORITHM],
                issuer: TOKEN_ISSUER,
                audience: TOKEN_AUDIENCE,
                clockTolerance: 5,
            }
        );
    } catch (error) {
        if (error.name === "TokenExpiredError") {
            throw new ApiError(
                401,
                "Access token expired",
                [],
                "ACCESS_TOKEN_EXPIRED"
            );
        }

        throw new ApiError(
            401,
            "Invalid access token",
            [],
            "INVALID_ACCESS_TOKEN"
        );
    }

    if (
        !payload ||
        typeof payload !== "object" ||
        payload.type !== "access" ||
        !isValidObjectId(payload.sub) ||
        !isValidObjectId(payload.sid) ||
        typeof payload.jti !== "string" ||
        !Number.isInteger(payload.iat) ||
        !Number.isInteger(payload.exp) ||
        payload.exp <= payload.iat
    ) {
        throw new ApiError(
            401,
            "Invalid access token",
            [],
            "INVALID_ACCESS_TOKEN"
        );
    }

    return {
        userId: payload.sub,
        sessionId: payload.sid,
        tokenId: payload.jti,
        issuedAt: payload.iat,
        expiresAt: payload.exp,
    };
};

module.exports = {
    generateAccessToken,
    verifyAccessToken,
};