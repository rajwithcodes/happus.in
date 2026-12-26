// ==================================================
// Authentication lock configuration
// ==================================================

const AUTH_LOCK_NAME = "happus-erp-auth-session";

const DEFAULT_LOCK_TIMEOUT = 30000;


// ==================================================
// Authentication lock error
// ==================================================

export class AuthLockError extends Error {

    constructor(message, code, options = {}) {

        super(message, options);

        this.name = "AuthLockError";

        this.code = code;

    }
}


// ==================================================
// Check Web Locks API support
// ==================================================

export function supportsAuthLock() {

    return (
        typeof navigator !== "undefined" &&
        typeof navigator.locks?.request === "function"
    );
}


// ==================================================
// Execute authentication operation exclusively
// ==================================================

export async function withAuthLock(
    operation,
    {
        timeout = DEFAULT_LOCK_TIMEOUT,
    } = {}
) {

    // 1. Validate operation.

    if (typeof operation !== "function") {

        throw new TypeError(
            "Authentication operation must be a function."
        );

    }


    // 2. Validate lock timeout.

    if (
        !Number.isSafeInteger(timeout) ||
        timeout <= 0 ||
        timeout > 120000
    ) {

        throw new RangeError(
            "Invalid authentication lock timeout."
        );

    }


    // 3. Prevent unsafe cross-tab fallback.

    if (!supportsAuthLock()) {

        throw new AuthLockError(

            "Secure authentication coordination is unavailable.",

            "AUTH_LOCK_UNSUPPORTED"

        );

    }


    // 4. Configure lock acquisition timeout.

    const controller = new AbortController();

    let acquired = false;

    const timeoutId = setTimeout(() => {

        controller.abort();

    }, timeout);


    try {

        // 5. Acquire exclusive authentication lock.

        return await navigator.locks.request(

            AUTH_LOCK_NAME,

            {
                mode: "exclusive",

                signal: controller.signal,
            },

            async () => {

                acquired = true;

                // Timeout applies only to lock acquisition.

                clearTimeout(timeoutId);


                // Hold lock until operation settles.

                return await operation();

            }

        );

    } catch (error) {

        // 6. Handle lock acquisition timeout.

        if (
            !acquired &&
            controller.signal.aborted
        ) {

            throw new AuthLockError(

                "Authentication is busy. Please try again.",

                "AUTH_LOCK_TIMEOUT",

                {
                    cause: error,
                }

            );

        }

        throw error;

    } finally {

        // 7. Always clean up the acquisition timer.

        clearTimeout(timeoutId);

    }
}