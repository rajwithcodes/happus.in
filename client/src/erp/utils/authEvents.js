// ==================================================
// Authentication lifecycle event types
// ==================================================

export const AUTH_EVENTS = Object.freeze({

    SESSION_INVALIDATED: "session_invalidated",

    SESSION_REFRESHED: "session_refreshed",

});


const VALID_EVENTS = new Set(
    Object.values(AUTH_EVENTS)
);


// ==================================================
// In-memory authentication event subscribers
// ==================================================

const listeners = new Set();


// ==================================================
// Subscribe to authentication events
// ==================================================

export function subscribeToAuthEvents(listener) {

    if (typeof listener !== "function") {

        throw new TypeError(
            "Authentication listener must be a function."
        );

    }


    listeners.add(listener);


    return () => {

        listeners.delete(listener);

    };

}


// ==================================================
// Publish authentication lifecycle event
// ==================================================

export function publishAuthEvent({
    type,
    authGeneration,
    user = null,
}) {

    if (!VALID_EVENTS.has(type)) {

        throw new TypeError(
            "Invalid authentication event type."
        );

    }


    if (
        typeof authGeneration !== "string" ||
        authGeneration.length === 0
    ) {

        throw new TypeError(
            "Authentication generation is required."
        );

    }


    if (
        type === AUTH_EVENTS.SESSION_REFRESHED &&
        (
            user === null ||
            typeof user !== "object"
        )
    ) {

        throw new TypeError(
            "Refreshed user identity is required."
        );

    }


    const event = Object.freeze({

        type,

        authGeneration,

        user,

    });


    // Use a snapshot to avoid subscription changes
    // interfering with the current notification.

    for (const listener of [...listeners]) {

        try {

            listener(event);

        } catch {

            // Subscriber failures must not interrupt
            // authentication or token rotation.

            console.error(
                "Authentication event subscriber failed."
            );

        }

    }

}