const {
    randomBytes,
    createHash,
    timingSafeEqual,
} = require("node:crypto");

const env = require("../config/env");
const ApiError = require("../utils/ApiError");

const REFRESH_TOKEN_BYTES = 32;

const TOKEN_PATTERN = /^[a-f0-9]{64}$/;

const MILLISECONDS_PER_DAY =
    24 * 60 * 60 * 1000;

const isValidRefreshToken = (token) => {
    return (
        typeof token === "string" &&
        TOKEN_PATTERN.test(token)
    );
};

const generateRefreshToken = () => {
    return randomBytes(
        REFRESH_TOKEN_BYTES
    ).toString("hex");
};

const hashRefreshToken = (token) => {
    if (!isValidRefreshToken(token)) {
        throw new ApiError(
            401,
            "Invalid refresh token",
            [],
            "INVALID_REFRESH_TOKEN"
        );
    }

    return createHash("sha256")
        .update(token, "utf8")
        .digest("hex");
};

const verifyRefreshToken = (token, storedHash) => {
    if (
        !isValidRefreshToken(token) ||
        typeof storedHash !== "string" ||
        !TOKEN_PATTERN.test(storedHash)
    ) {
        return false;
    }

    const incomingHash = hashRefreshToken(token);

    return timingSafeEqual(
        Buffer.from(incomingHash, "hex"),
        Buffer.from(storedHash, "hex")
    );
};

const getRefreshTokenExpiry = () => {
    return new Date(
        Date.now() +
        env.REFRESH_TOKEN_EXPIRES_DAYS *
        MILLISECONDS_PER_DAY
    );
};

const createRefreshToken = () => {
    const token = generateRefreshToken();

    return {
        token,
        tokenHash: hashRefreshToken(token),
        expiresAt: getRefreshTokenExpiry(),
    };
};

module.exports = {
    isValidRefreshToken,
    generateRefreshToken,
    hashRefreshToken,
    verifyRefreshToken,
    getRefreshTokenExpiry,
    createRefreshToken,
};