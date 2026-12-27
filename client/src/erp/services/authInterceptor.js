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
    isTerminalAuthError,
    isUnauthorizedError,
    isForbiddenError,
} from "../utils/authErrors";
import {
    AUTH_EVENTS,
    publishAuthEvent,
} from "../utils/authEvents";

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
// Notify authenticated UI of session invalidation
// ==================================================

function notifySessionInvalidation(authGeneration) {

    requireCurrentGeneration(authGeneration);


    publishAuthEvent({

        type: AUTH_EVENTS.SESSION_INVALIDATED,

        authGeneration,

    });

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

// ==================================================
// Handle failed API responses
// ==================================================

async function handleResponseError(error) {

    const config = error?.config;


    // Ignore cancelled requests.

    if (isCancelledRequest(error)) {

        throw error;

    }


    // Public and authentication endpoints are
    // not handled by the staff interceptor.

    if (!isProtectedRequest(config)) {

        throw error;

    }


    const expectedGeneration =
        config.authGeneration;


    // Reject responses belonging to an old session.

    requireCurrentGeneration(
        expectedGeneration
    );


    // Invalidate terminal authentication failures.

    if (isTerminalAuthError(error)) {

        notifySessionInvalidation(
            expectedGeneration
        );

        throw error;

    }


    // Prevent repeated refresh attempts.

    if (
        config._authRetried &&
        isUnauthorizedError(error)
    ) {

        notifySessionInvalidation(
            expectedGeneration
        );

        throw error;

    }


    // Only eligible read-only requests can
    // trigger automatic refresh and retry.

    if (!canRefreshRequest(error)) {

        throw error;

    }


    config._authRetried = true;


    let refreshedUser;


    try {

        refreshedUser = await refreshAuthentication(
            expectedGeneration
        );

    } catch (refreshError) {

        const state = requireCurrentGeneration(
            expectedGeneration
        );


        // A failed rotation may leave the session
        // in an uncertain state. Require recovery.

        if (
            state.refreshState === "pending" ||
            isUnauthorizedError(refreshError) ||
            isForbiddenError(refreshError) ||
            (
                refreshError instanceof AuthLockError &&
                refreshError.code === "AUTH_RECOVERY_REQUIRED"
            )
        ) {

            notifySessionInvalidation(
                expectedGeneration
            );

        }


        throw refreshError;

    }


    // Confirm that the session has not changed
    // while refresh was in progress.

    const state = requireCurrentGeneration(
        expectedGeneration
    );


    if (state.refreshState !== "idle") {

        notifySessionInvalidation(
            expectedGeneration
        );

        throw new AuthLockError(

            "Session recovery required.",

            "AUTH_RECOVERY_REQUIRED"

        );

    }


    // Synchronize the latest verified identity,
    // roles and permissions with AuthProvider.

    publishAuthEvent({

        type: AUTH_EVENTS.SESSION_REFRESHED,

        authGeneration: expectedGeneration,

        user: refreshedUser,

    });


    // Do not retry a request that was cancelled
    // while authentication was being refreshed.

    if (config.signal?.aborted) {

        throw error;

    }


    // Retry the eligible read-only request once.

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