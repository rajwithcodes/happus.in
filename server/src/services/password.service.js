const bcrypt = require("bcryptjs");

const env = require("../config/env");
const ApiError = require("../utils/ApiError");

const MIN_PASSWORD_LENGTH = 12;
const MAX_PASSWORD_BYTES = 72;

const BCRYPT_HASH_PATTERN =
    /^\$2[aby]\$(?:0[4-9]|[12]\d|3[01])\$[./A-Za-z0-9]{53}$/;

const validatePassword = (password) => {
    if (typeof password !== "string") {
        throw new ApiError(
            400,
            "Password must be a string",
            [],
            "INVALID_PASSWORD"
        );
    }

    if (Array.from(password).length < MIN_PASSWORD_LENGTH) {
        throw new ApiError(
            400,
            `Password must contain at least ${MIN_PASSWORD_LENGTH} characters`,
            [],
            "PASSWORD_TOO_SHORT"
        );
    }

    if (Buffer.byteLength(password, "utf8") > MAX_PASSWORD_BYTES) {
        throw new ApiError(
            400,
            `Password must not exceed ${MAX_PASSWORD_BYTES} bytes`,
            [],
            "PASSWORD_TOO_LONG"
        );
    }
};

const hashPassword = async (password) => {
    validatePassword(password);

    return bcrypt.hash(
        password,
        env.BCRYPT_SALT_ROUNDS
    );
};

const verifyPassword = async (password, passwordHash) => {
    if (
        typeof password !== "string" ||
        password.length === 0 ||
        Buffer.byteLength(password, "utf8") > MAX_PASSWORD_BYTES
    ) {
        return false;
    }

    if (
        typeof passwordHash !== "string" ||
        !BCRYPT_HASH_PATTERN.test(passwordHash)
    ) {
        return false;
    }

    const rounds = bcrypt.getRounds(passwordHash);

    // Prevent unexpectedly expensive hash verification
    if (rounds < 4 || rounds > 14) {
        return false;
    }

    return bcrypt.compare(password, passwordHash);
};

const needsRehash = (passwordHash) => {
    if (
        typeof passwordHash !== "string" ||
        !BCRYPT_HASH_PATTERN.test(passwordHash)
    ) {
        return true;
    }

    return (
        bcrypt.getRounds(passwordHash) <
        env.BCRYPT_SALT_ROUNDS
    );
};

module.exports = {
    validatePassword,
    hashPassword,
    verifyPassword,
    needsRehash,
};