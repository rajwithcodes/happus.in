import { authService } from "./auth.service";

import {
    withAuthLock,
    AuthLockError,
} from "../utils/authLock";

import {
    isRefreshEligibleError,
} from "../utils/authErrors";

import {
    readAuthSessionState,
    setAuthRefreshState,
} from "../utils/authSessionState";


// ==================================================
// Single-flight refresh state
// ==================================================

let refreshPromise = null;

let activeGeneration = null;


// ==================================================
// Validate authentication generation
// ==================================================

function requireCurrentSession(expectedGeneration) {

    const state = readAuthSessionState();

    if (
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
// Execute coordinated session refresh
// ==================================================

async function executeRefresh(expectedGeneration) {

    return withAuthLock(async () => {

        // 1. Verify that the authentication generation
        // has not changed while waiting for the lock.

        const state = requireCurrentSession(
            expectedGeneration
        );


        // 2. Block refresh when a previous authentication
        // operation has an uncertain outcome.

        if (state.refreshState === "pending") {

            throw new AuthLockError(

                "Session recovery required. Please sign in again.",

                "AUTH_RECOVERY_REQUIRED"

            );

        }


        // 3. Check whether another browser tab
        // has already refreshed the session.

        try {

            const user =
                await authService.getCurrentUser();

            requireCurrentSession(
                expectedGeneration
            );

            return user;

        } catch (error) {

            if (!isRefreshEligibleError(error)) {

                throw error;

            }

        }


        // 4. Persist pending state BEFORE sending
        // the refresh request.

        setAuthRefreshState(
            expectedGeneration,
            "pending"
        );


        // 5. Rotate refresh token exactly once.
        //
        // Any failure leaves the pending marker
        // intact to prevent another rotation attempt.

        await authService.refreshSession();


        // 6. Verify the refreshed session.

        const user =
            await authService.getCurrentUser();


        // 7. Confirm generation consistency.

        requireCurrentSession(
            expectedGeneration
        );


        // 8. Clear pending state only after
        // successful refresh and verification.

        setAuthRefreshState(
            expectedGeneration,
            "idle"
        );


        return user;

    });

}


// ==================================================
// Single-flight authentication refresh
// ==================================================

export function refreshAuthentication(
    expectedGeneration
) {

    if (
        typeof expectedGeneration !== "string" ||
        expectedGeneration.length === 0
    ) {

        return Promise.reject(

            new AuthLockError(

                "Authentication generation is required.",

                "AUTH_GENERATION_REQUIRED"

            )

        );

    }


    // Share an existing refresh operation only
    // when it belongs to the same generation.

    if (refreshPromise !== null) {

        if (
            activeGeneration !== expectedGeneration
        ) {

            return Promise.reject(

                new AuthLockError(

                    "Authentication session has changed.",

                    "AUTH_SESSION_CHANGED"

                )

            );

        }

        return refreshPromise;

    }


    activeGeneration = expectedGeneration;


    refreshPromise = executeRefresh(
        expectedGeneration
    ).finally(() => {

        refreshPromise = null;

        activeGeneration = null;

    });


    return refreshPromise;

}


// ==================================================
// Check whether refresh is currently in progress
// ==================================================

export function isRefreshInProgress() {

    return refreshPromise !== null;

}