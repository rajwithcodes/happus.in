const env = require("../config/env");

const COOKIE_NAMES = Object.freeze({
    ACCESS_TOKEN: "happus_access_token",
    REFRESH_TOKEN: "happus_refresh_token",
});

const MILLISECONDS_PER_MINUTE = 60 * 1000;

const BASE_COOKIE_OPTIONS = Object.freeze({
    httpOnly: true,
    secure: env.NODE_ENV === "production",
    sameSite: "lax",
});

const ACCESS_COOKIE_OPTIONS = Object.freeze({
    ...BASE_COOKIE_OPTIONS,
    path: "/api",
});

const REFRESH_COOKIE_OPTIONS = Object.freeze({
    ...BASE_COOKIE_OPTIONS,
    path: "/api/auth",
});

const getAccessTokenMaxAge = () => {
    const minutes = Number.parseInt(
        env.JWT_ACCESS_EXPIRES_IN,
        10
    );

    return minutes * MILLISECONDS_PER_MINUTE;
};

const setAccessTokenCookie = (res, token) => {
    res.cookie(
        COOKIE_NAMES.ACCESS_TOKEN,
        token,
        {
            ...ACCESS_COOKIE_OPTIONS,
            maxAge: getAccessTokenMaxAge(),
        }
    );
};

const setRefreshTokenCookie = (
    res,
    token,
    expiresAt
) => {
    if (
        !(expiresAt instanceof Date) ||
        !Number.isFinite(expiresAt.getTime()) ||
        expiresAt.getTime() <= Date.now()
    ) {
        throw new Error(
            "Valid refresh token expiry is required"
        );
    }

    res.cookie(
        COOKIE_NAMES.REFRESH_TOKEN,
        token,
        {
            ...REFRESH_COOKIE_OPTIONS,
            expires: expiresAt,
        }
    );
};

const setAuthCookies = (
    res,
    {
        accessToken,
        refreshToken,
        refreshTokenExpiresAt,
    }
) => {
    setRefreshTokenCookie(
        res,
        refreshToken,
        refreshTokenExpiresAt
    );

    setAccessTokenCookie(
        res,
        accessToken
    );
};

const clearAuthCookies = (res) => {
    res.clearCookie(
        COOKIE_NAMES.ACCESS_TOKEN,
        ACCESS_COOKIE_OPTIONS
    );

    res.clearCookie(
        COOKIE_NAMES.REFRESH_TOKEN,
        REFRESH_COOKIE_OPTIONS
    );
};

const getAccessTokenFromCookie = (req) => {
    return (
        req.cookies?.[COOKIE_NAMES.ACCESS_TOKEN] ??
        null
    );
};

const getRefreshTokenFromCookie = (req) => {
    return (
        req.cookies?.[COOKIE_NAMES.REFRESH_TOKEN] ??
        null
    );
};

module.exports = {
    COOKIE_NAMES,
    setAccessTokenCookie,
    setRefreshTokenCookie,
    setAuthCookies,
    clearAuthCookies,
    getAccessTokenFromCookie,
    getRefreshTokenFromCookie,
};