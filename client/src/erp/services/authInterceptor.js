import apiClient from "../../services/apiClient";

import {
    refreshAuthentication,
} from "./refreshCoordinator";

import {
    AuthLockError,
} from "../utils/authLock";

import {
    readAuthSessionState,
} from "../utils/authSessionState";

import {
    isRefreshEligibleError,
    isCancelledRequest,
} from "../utils/authErrors";


// ==================================================
// Interceptor configuration
// ==================================================

const RETRYABLE_METHODS = new Set([
    "GET",
    "HEAD",
]);

let requestInterceptorId = null;

let responseInterceptorId = null;


// ==================================================
// Validate protected request URL
// ==================================================

function isProtectedRequest(config) {

    if (config?.requiresStaffAuth !== true) {

        return false;

    }

    const url = config.url;

    return (
        typeof url === "string" &&
        url.startsWith("/") &&
        !url.startsWith("//") &&
        !url.startsWith("/auth") &&
        !url.includes("\\") &&
        !url.includes("%") &&
        !url.split(/[?#]/)[0]
            .split("/")
            .some((segment) =>
                segment === "." ||
                segment === ".."
            )
    );

}


// ==================================================
// Validate authentication generation
// ==================================================

function requireCurrentGeneration(generation) {

    const state = readAuthSessionState();

    if (
        state === null ||
        typeof generation !== "string" ||
        state.generation !== generation
    ) {

        throw new AuthLockError(

            "Authentication session has changed.",

            "AUTH_SESSION_CHANGED"

        );

    }

    return state;

}


// ==================================================
// Attach authentication generation
// ==================================================

function handleRequest(config) {

    if (config.requiresStaffAuth !== true) {

        return config;

    }

    if (!isProtectedRequest(config)) {

        throw new AuthLockError(

            "Invalid protected request.",

            "AUTH_REQUEST_INVALID"

        );

    }


    // Requests must carry the generation belonging
    // to the authenticated UI that initiated them.

    const state = requireCurrentGeneration(
        config.authGeneration
    );


    if (state.refreshState === "pending") {

        throw new AuthLockError(

            "Authentication operation is pending.",

            "AUTH_OPERATION_PENDING"

        );

    }


    return config;

}


// ==================================================
// Reject stale successful responses
// ==================================================

function handleResponse(response) {

    const config = response.config;

    if (isProtectedRequest(config)) {

        requireCurrentGeneration(
            config.authGeneration
        );

    }

    return response;

}


// ==================================================
// Determine automatic refresh eligibility
// ==================================================

function canRefreshRequest(error) {

    const config = error?.config;

    if (
        !isProtectedRequest(config) ||
        config._authRetried ||
        config.signal?.aborted ||
        isCancelledRequest(error)
    ) {

        return false;

    }

    const method = (
        config.method || "GET"
    ).toUpperCase();

    return (
        RETRYABLE_METHODS.has(method) &&
        isRefreshEligibleError(error)
    );

}


// ==================================================
// Handle failed API responses
// ==================================================

async function handleResponseError(error) {

    const config = error?.config;


    if (isCancelledRequest(error)) {

        throw error;

    }


    // Reject errors belonging to an old session.

    if (isProtectedRequest(config)) {

        requireCurrentGeneration(
            config.authGeneration
        );

    }


    if (!canRefreshRequest(error)) {

        throw error;

    }


    const expectedGeneration =
        config.authGeneration;


    config._authRetried = true;


    // Refresh only the expected generation.

    await refreshAuthentication(
        expectedGeneration
    );


    // Check whether the session changed
    // while waiting for refresh completion.

    const state = requireCurrentGeneration(
        expectedGeneration
    );


    if (
        config.signal?.aborted ||
        state.refreshState !== "idle"
    ) {

        throw error;

    }


    // Retry eligible read-only request once.

    return apiClient.request(config);

}


// ==================================================
// Register authentication interceptors
// ==================================================

export function registerAuthInterceptor() {

    if (
        requestInterceptorId !== null ||
        responseInterceptorId !== null
    ) {

        return;

    }


    requestInterceptorId =
        apiClient.interceptors.request.use(
            handleRequest
        );


    responseInterceptorId =
        apiClient.interceptors.response.use(

            handleResponse,

            handleResponseError

        );

}


// ==================================================
// Remove authentication interceptors
// ==================================================

export function unregisterAuthInterceptor() {

    if (requestInterceptorId !== null) {

        apiClient.interceptors.request.eject(
            requestInterceptorId
        );

        requestInterceptorId = null;

    }


    if (responseInterceptorId !== null) {

        apiClient.interceptors.response.eject(
            responseInterceptorId
        );

        responseInterceptorId = null;

    }

}