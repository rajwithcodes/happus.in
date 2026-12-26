import axios from "axios";


// ==================================================
// Backend authentication error codes
// ==================================================

export const AUTH_ERROR_CODES = Object.freeze({

    AUTH_REQUIRED: "AUTH_REQUIRED",

    ACCESS_TOKEN_EXPIRED: "ACCESS_TOKEN_EXPIRED",

    INVALID_ACCESS_TOKEN: "INVALID_ACCESS_TOKEN",

    INVALID_SESSION: "INVALID_SESSION",

    SESSION_INVALID: "SESSION_INVALID",

    ACCOUNT_INACTIVE: "ACCOUNT_INACTIVE",

    INVALID_REFRESH_TOKEN: "INVALID_REFRESH_TOKEN",

    TOKEN_REUSE_DETECTED: "TOKEN_REUSE_DETECTED",

});


// ==================================================
// Refresh-eligible error codes
// ==================================================

const REFRESH_ELIGIBLE_CODES = new Set([

    AUTH_ERROR_CODES.AUTH_REQUIRED,

    AUTH_ERROR_CODES.ACCESS_TOKEN_EXPIRED,

]);


// ==================================================
// Terminal authentication error codes
// ==================================================

const TERMINAL_AUTH_CODES = new Set([

    AUTH_ERROR_CODES.INVALID_ACCESS_TOKEN,

    AUTH_ERROR_CODES.INVALID_SESSION,

    AUTH_ERROR_CODES.SESSION_INVALID,

    AUTH_ERROR_CODES.ACCOUNT_INACTIVE,

    AUTH_ERROR_CODES.INVALID_REFRESH_TOKEN,

    AUTH_ERROR_CODES.TOKEN_REUSE_DETECTED,

]);


// ==================================================
// Extract safe error information
// ==================================================

export function getAuthErrorDetails(error) {

    if (!axios.isAxiosError(error)) {

        return {
            status: null,
            code: null,
            requestId: null,
        };
    }

    const response = error.response;

    const data = response?.data;

    return {

        status: Number.isInteger(response?.status)
            ? response.status
            : null,

        code: typeof data?.code === "string"
            ? data.code
            : null,

        requestId:
            typeof data?.requestId === "string" &&
                /^[a-zA-Z0-9-]{1,100}$/.test(data.requestId)
                ? data.requestId
                : null,

    };
}


// ==================================================
// Check refresh eligibility
// ==================================================

export function isRefreshEligibleError(error) {

    const { status, code } =
        getAuthErrorDetails(error);

    return (
        status === 401 &&
        REFRESH_ELIGIBLE_CODES.has(code)
    );
}


// ==================================================
// Check terminal authentication failure
// ==================================================

export function isTerminalAuthError(error) {

    const { status, code } =
        getAuthErrorDetails(error);

    return (
        status === 401 &&
        TERMINAL_AUTH_CODES.has(code)
    );
}


// ==================================================
// Check unauthorized response
// ==================================================

export function isUnauthorizedError(error) {

    const { status } =
        getAuthErrorDetails(error);

    return status === 401;
}


// ==================================================
// Check forbidden response
// ==================================================

export function isForbiddenError(error) {

    const { status } =
        getAuthErrorDetails(error);

    return status === 403;
}


// ==================================================
// Check request cancellation
// ==================================================

export function isCancelledRequest(error) {

    return (
        axios.isCancel(error) ||
        (
            axios.isAxiosError(error) &&
            error.code === "ERR_CANCELED"
        )
    );
}


// ==================================================
// Check temporary request failure
// ==================================================

export function isTemporaryAuthError(error) {

    if (
        !axios.isAxiosError(error) ||
        isCancelledRequest(error)
    ) {
        return false;
    }

    const { status } =
        getAuthErrorDetails(error);

    if (
        error.code === "ECONNABORTED" ||
        error.code === "ETIMEDOUT" ||
        error.code === "ERR_NETWORK"
    ) {
        return true;
    }

    if (!error.response && error.request) {
        return true;
    }

    return (
        status === 408 ||
        status === 429 ||
        (status !== null && status >= 500 && status <= 599)
    );
}