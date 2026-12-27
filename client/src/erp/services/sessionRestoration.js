import {
    refreshAuthentication,
} from "./refreshCoordinator";

import {
    readAuthSessionState,
} from "../utils/authSessionState";

import {
    AuthLockError,
} from "../utils/authLock";

import {
    isUnauthorizedError,
    isForbiddenError,
    isTemporaryAuthError,
} from "../utils/authErrors";


// ==================================================
// Session restoration statuses
// ==================================================

export const RESTORATION_STATUS = Object.freeze({

    AUTHENTICATED: "authenticated",

    UNAUTHENTICATED: "unauthenticated",

    ERROR: "error",

});


// ==================================================
// Unauthenticated restoration result
// ==================================================

function unauthenticatedResult(message = null) {

    return {

        status: RESTORATION_STATUS.UNAUTHENTICATED,

        user: null,

        authGeneration: null,

        error: message,

    };

}


// ==================================================
// Failed restoration result
// ==================================================

function failedResult(message, retryable = false) {

    return {

        status: RESTORATION_STATUS.ERROR,

        user: null,

        authGeneration: null,

        error: message,

        retryable,

    };

}


// ==================================================
// Classify session restoration failures
// ==================================================

function classifyRestorationError(error) {

    if (
        isUnauthorizedError(error) ||
        isForbiddenError(error)
    ) {

        return unauthenticatedResult(
            "Your session is no longer valid. Please sign in again."
        );

    }


    if (error instanceof AuthLockError) {

        switch (error.code) {

            case "AUTH_SESSION_CHANGED":

                return unauthenticatedResult(
                    "Your session has changed. Please sign in again."
                );


            case "AUTH_RECOVERY_REQUIRED":

                return unauthenticatedResult(
                    "Session recovery required. Please sign in again."
                );


            case "AUTH_LOCK_TIMEOUT":

                return failedResult(
                    "Authentication is busy. Please try again.",
                    true
                );


            case "AUTH_LOCK_UNSUPPORTED":

                return failedResult(
                    "Your browser does not support secure session coordination."
                );


            case "AUTH_STATE_UNAVAILABLE":

                return failedResult(
                    "Unable to access secure session state."
                );


            default:

                return failedResult(
                    "Unable to verify your session."
                );

        }

    }


    if (isTemporaryAuthError(error)) {

        return failedResult(
            "Unable to connect to the server. Please try again.",
            true
        );

    }


    return failedResult(
        "Unable to restore your session. Please try again.",
        true
    );

}


// ==================================================
// Restore authenticated staff session
// ==================================================

export async function restoreStaffSession(
    requiredGeneration = undefined
) {

    let expectedGeneration = null;


    try {

        const initialState = readAuthSessionState();


        if (initialState === null) {

            return unauthenticatedResult();

        }


        expectedGeneration =
            initialState.generation;


        // A retry must remain bound to the
        // original authentication generation.

        if (
            requiredGeneration !== undefined &&
            requiredGeneration !== expectedGeneration
        ) {

            return unauthenticatedResult(
                "Your session has changed. Please sign in again."
            );

        }


        const user = await refreshAuthentication(
            expectedGeneration
        );


        const currentState = readAuthSessionState();


        if (
            currentState === null ||
            currentState.generation !== expectedGeneration
        ) {

            return unauthenticatedResult(
                "Your session has changed. Please sign in again."
            );

        }


        if (currentState.refreshState !== "idle") {

            return unauthenticatedResult(
                "Session recovery required. Please sign in again."
            );

        }


        return {

            status: RESTORATION_STATUS.AUTHENTICATED,

            user,

            authGeneration: expectedGeneration,

            error: null,

        };


    } catch (error) {

        if (expectedGeneration !== null) {

            try {

                const currentState =
                    readAuthSessionState();


                if (
                    currentState === null ||
                    currentState.generation !==
                    expectedGeneration
                ) {

                    return unauthenticatedResult(
                        "Your session has changed. Please sign in again."
                    );

                }


                // Never retry an uncertain rotation.

                if (
                    currentState.refreshState === "pending"
                ) {

                    return unauthenticatedResult(
                        "Session recovery required. Please sign in again."
                    );

                }

            } catch {

                return failedResult(
                    "Unable to access secure session state."
                );

            }

        }


        const result = classifyRestorationError(error);


        return {

            ...result,

            retryable:
                result.retryable === true &&
                expectedGeneration !== null,

            retryGeneration: expectedGeneration,

        };

    }

}