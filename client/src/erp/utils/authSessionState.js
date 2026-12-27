import { AuthLockError } from "./authLock";


// ==================================================
// Storage configuration
// ==================================================

const STORAGE_KEY = "happus.erp.auth-state.v1";

const VALID_REFRESH_STATES = new Set([
    "idle",
    "pending",
]);

const GENERATION_PATTERN =
    /^[a-f0-9]{8}-[a-f0-9]{4}-[a-f0-9]{4}-[a-f0-9]{4}-[a-f0-9]{12}$/i;


// ==================================================
// Validate authentication state
// ==================================================

function isValidState(state) {

    return (
        state !== null &&
        typeof state === "object" &&
        state.version === 1 &&
        typeof state.generation === "string" &&
        GENERATION_PATTERN.test(state.generation) &&
        VALID_REFRESH_STATES.has(state.refreshState)
    );

}


// ==================================================
// Read shared authentication state
// ==================================================

export function readAuthSessionState() {

    try {

        const rawState = localStorage.getItem(
            STORAGE_KEY
        );

        if (rawState === null) {

            return null;

        }

        const state = JSON.parse(rawState);

        if (!isValidState(state)) {

            throw new Error(
                "Invalid authentication state."
            );

        }

        return Object.freeze({
            version: state.version,
            generation: state.generation,
            refreshState: state.refreshState,
        });

    } catch (error) {

        throw new AuthLockError(

            "Authentication state is unavailable.",

            "AUTH_STATE_UNAVAILABLE",

            {
                cause: error,
            }

        );

    }

}


// ==================================================
// Persist shared authentication state
// ==================================================

function writeAuthSessionState(state) {

    if (!isValidState(state)) {

        throw new TypeError(
            "Invalid authentication state."
        );

    }

    try {

        localStorage.setItem(
            STORAGE_KEY,
            JSON.stringify(state)
        );

        return Object.freeze({
            ...state,
        });

    } catch (error) {

        throw new AuthLockError(

            "Unable to persist authentication state.",

            "AUTH_STATE_UNAVAILABLE",

            {
                cause: error,
            }

        );

    }

}


// ==================================================
// Start a new authentication generation
// ==================================================

// Must be called while holding the authentication lock.

export function resetAuthSessionState(
    refreshState = "idle"
) {

    if (!VALID_REFRESH_STATES.has(refreshState)) {

        throw new TypeError(
            "Invalid authentication refresh state."
        );

    }

    return writeAuthSessionState({

        version: 1,

        generation: crypto.randomUUID(),

        refreshState,

    });

}


// ==================================================
// Update refresh operation state
// ==================================================

// Must be called while holding the authentication lock.

export function setAuthRefreshState(
    generation,
    refreshState
) {

    const currentState = readAuthSessionState();

    if (
        currentState === null ||
        currentState.generation !== generation
    ) {

        throw new AuthLockError(

            "Authentication session has changed.",

            "AUTH_SESSION_CHANGED"

        );

    }

    return writeAuthSessionState({

        ...currentState,

        refreshState,

    });

}


// ==================================================
// Compare authentication generation
// ==================================================

export function isCurrentAuthGeneration(generation) {

    const state = readAuthSessionState();

    return (
        state !== null &&
        state.generation === generation
    );

}


// ==================================================
// Subscribe to cross-tab authentication changes
// ==================================================

export function subscribeToAuthSessionState(listener) {

    if (typeof listener !== "function") {

        throw new TypeError(
            "Authentication listener must be a function."
        );

    }

    function handleStorageChange(event) {

        if (
            event.storageArea === localStorage &&
            (
                event.key === STORAGE_KEY ||
                event.key === null
            )
        ) {

            listener();

        }

    }

    window.addEventListener(
        "storage",
        handleStorageChange
    );

    return () => {

        window.removeEventListener(
            "storage",
            handleStorageChange
        );

    };

}