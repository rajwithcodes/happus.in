import apiClient from "../../services/apiClient";
import {
    withAuthLock,
    AuthLockError,
} from "../utils/authLock";

import {
    resetAuthSessionState,
    setAuthRefreshState,
    readAuthSessionState,
} from "../utils/authSessionState";

// ==================================================
// Authentication endpoints
// ==================================================

const AUTH_ENDPOINTS = Object.freeze({

    STAFF_LOGIN: "/auth/staff/login",

    CURRENT_USER: "/auth/me",

    REFRESH: "/auth/refresh",

    LOGOUT: "/auth/logout",

    LOGOUT_ALL: "/auth/logout-all",

});


// ==================================================
// Validate authenticated user response
// ==================================================

function extractAuthenticatedUser(response) {

    const user = response.data?.data?.user;

    if (
        response.data?.success !== true ||
        !user ||
        typeof user.id !== "string" ||
        !user.id ||
        typeof user.name !== "string" ||
        typeof user.username !== "string" ||
        user.accountType !== "STAFF" ||
        !Array.isArray(user.roles) ||
        user.roles.length === 0 ||
        !user.roles.every(
            (role) => typeof role === "string"
        ) ||
        !Array.isArray(user.permissions) ||
        !user.permissions.every(
            (permission) => typeof permission === "string"
        )
    ) {
        throw new Error(
            "Invalid authentication response."
        );
    }

    return {

        id: user.id,

        name: user.name,

        username: user.username,

        accountType: user.accountType,

        roles: [...user.roles],

        permissions: [...user.permissions],

    };
}
function requireAuthGeneration(expectedGeneration) {

    const state = readAuthSessionState();

    if (
        typeof expectedGeneration !== "string" ||
        state === null ||
        state.generation !== expectedGeneration
    ) {

        throw new AuthLockError(

            "Authentication session has changed.",

            "AUTH_SESSION_CHANGED"

        );

    }

    return state;

}
// ==================================================
// Execute coordinated authentication mutation
// ==================================================

async function executeAuthMutation(
    operation,
    {
        includeGeneration = false,
        requireGeneration = false,
        expectedGeneration = null,
    } = {}
) {

    return withAuthLock(async () => {

        // Validate the initiating session while
        // holding the shared authentication lock.

        if (requireGeneration) {

            requireAuthGeneration(
                expectedGeneration
            );

        }


        // Invalidate previous authentication generation.

        const state = resetAuthSessionState();


        // Prevent refresh during authentication mutation.

        setAuthRefreshState(
            state.generation,
            "pending"
        );


        const result = await operation();


        // Establish fresh generation after success.

        const nextState = resetAuthSessionState();


        if (includeGeneration) {

            return {

                result,

                authGeneration: nextState.generation,

            };

        }


        return result;

    });

}

// ==================================================
// Staff login
// ==================================================

async function loginStaff({ username, password }) {

    const {
        result: user,
        authGeneration,
    } = await executeAuthMutation(

        async () => {

            const response = await apiClient.post(

                AUTH_ENDPOINTS.STAFF_LOGIN,

                {
                    username: username.trim().toLowerCase(),

                    password,
                }

            );

            return extractAuthenticatedUser(response);

        },

        {
            includeGeneration: true,
        }

    );


    return {

        user,

        authGeneration,

    };

}


// ==================================================
// Retrieve current authenticated user
// ==================================================

async function getCurrentUser({ signal } = {}) {

    const response = await apiClient.get(

        AUTH_ENDPOINTS.CURRENT_USER,

        {
            signal,
        }

    );

    return extractAuthenticatedUser(response);
}


// ==================================================
// Refresh authentication session
// ==================================================

async function refreshSession() {

    const response = await apiClient.post(
        AUTH_ENDPOINTS.REFRESH
    );

    if (response.data?.success !== true) {

        throw new Error(
            "Session refresh failed."
        );
    }
}


// ==================================================
// Logout current device
// ==================================================

async function logout(expectedGeneration) {

    return executeAuthMutation(

        async () => {

            const response = await apiClient.post(
                AUTH_ENDPOINTS.LOGOUT
            );

            if (response.data?.success !== true) {

                throw new Error(
                    "Logout failed."
                );

            }

        },

        {
            requireGeneration: true,

            expectedGeneration,
        }

    );

}


// ==================================================
// Logout all devices
// ==================================================

async function logoutAll(expectedGeneration) {

    return executeAuthMutation(

        async () => {

            const response = await apiClient.post(
                AUTH_ENDPOINTS.LOGOUT_ALL
            );

            const revokedSessions =
                response.data?.data?.revokedSessions;

            if (
                response.data?.success !== true ||
                !Number.isSafeInteger(revokedSessions) ||
                revokedSessions < 0
            ) {

                throw new Error(
                    "Invalid logout response."
                );

            }

            return {
                revokedSessions,
            };

        },

        {
            requireGeneration: true,

            expectedGeneration,
        }

    );

}


// ==================================================
// Export authentication service
// ==================================================

export const authService = Object.freeze({

    loginStaff,

    getCurrentUser,

    refreshSession,

    logout,

    logoutAll,

});