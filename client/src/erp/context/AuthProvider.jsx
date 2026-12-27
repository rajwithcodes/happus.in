import {
    useState,
    useRef,
    useCallback,
    useMemo,
    useEffect,
} from "react";

import AuthContext from "./AuthContext";

import { authService } from "../services/auth.service";
import { AuthLockError } from "../utils/authLock";

import {
    readAuthSessionState,
    subscribeToAuthSessionState,
} from "../utils/authSessionState";

import {
    restoreStaffSession,
    RESTORATION_STATUS,
} from "../services/sessionRestoration";
import {
    AUTH_EVENTS,
    subscribeToAuthEvents,
} from "../utils/authEvents";


// ==================================================
// Authentication states
// ==================================================

const AUTH_STATUS = Object.freeze({

    INITIALIZING: "initializing",

    AUTHENTICATED: "authenticated",

    UNAUTHENTICATED: "unauthenticated",

    ERROR: "error",

});


// ==================================================
// Safe authentication error messages
// ==================================================

function getAuthErrorMessage(error, operation) {

    const status = error?.response?.status;

    if (error?.code === "ECONNABORTED") {
        return "Request timed out. Please try again.";
    }

    if (status === 429) {
        return "Too many requests. Please try again later.";
    }

    if (operation === "login" && status === 401) {
        return "Invalid username or password.";
    }

    if (status === 403) {
        return "Access denied.";
    }

    if (status >= 500) {
        return "Server unavailable. Please try again.";
    }

    if (!error?.response && error?.request) {
        return "Unable to connect. Check your internet connection.";
    }

    return operation === "login"
        ? "Unable to sign in. Please try again."
        : "Unable to complete the request. Please try again.";
}


// ==================================================
// Authentication provider
// ==================================================

export default function AuthProvider({ children }) {

    const [user, setUser] = useState(null);
    const [authGeneration, setAuthGeneration] =
        useState(null);

    const authGenerationRef = useRef(null);
    const authenticatedUserIdRef = useRef(null);

    const [status, setStatus] = useState(
        AUTH_STATUS.INITIALIZING
    );

    const [operation, setOperation] = useState(null);

    const [error, setError] = useState(null);

    const operationRef = useRef(null);
    const [restorationAttempt, setRestorationAttempt] =
        useState(0);

    const [canRetryRestoration, setCanRetryRestoration] =
        useState(false);

    const restorationGenerationRef =
        useRef(undefined);
    // ==================================================
    // Clear local authenticated session
    // ==================================================

    const clearAuthenticatedSession = useCallback(() => {

        authGenerationRef.current = null;
        authenticatedUserIdRef.current = null;

        setAuthGeneration(null);

        setUser(null);

        setStatus(AUTH_STATUS.UNAUTHENTICATED);

    }, []);

    // ==================================================
    // Automatic staff session restoration
    // ==================================================

    useEffect(() => {

        let isActive = true;


        async function initializeSession() {

            const result = await restoreStaffSession(
                restorationGenerationRef.current
            );


            // Ignore results from an obsolete effect.

            if (!isActive) {

                return;

            }
            restorationGenerationRef.current =
                result.retryGeneration ?? undefined;


            if (
                result.status ===
                RESTORATION_STATUS.AUTHENTICATED
            ) {

                try {

                    // Verify generation again before
                    // committing authentication state.

                    const state = readAuthSessionState();


                    if (
                        state === null ||
                        state.generation !==
                        result.authGeneration ||
                        state.refreshState !== "idle"
                    ) {

                        throw new AuthLockError(

                            "Authentication session has changed.",

                            "AUTH_SESSION_CHANGED"

                        );

                    }


                    authGenerationRef.current =
                        result.authGeneration;

                    setAuthGeneration(
                        result.authGeneration
                    );
                    authenticatedUserIdRef.current = result.user.id;

                    setUser(result.user);

                    setError(null);

                    setCanRetryRestoration(false);

                    setStatus(
                        AUTH_STATUS.AUTHENTICATED
                    );


                } catch {

                    clearAuthenticatedSession();

                    setCanRetryRestoration(false);

                    setError(
                        "Unable to verify your session. Please sign in again."
                    );

                }


                return;

            }


            clearAuthenticatedSession();

            setError(result.error ?? null);


            if (
                result.status ===
                RESTORATION_STATUS.ERROR
            ) {

                setCanRetryRestoration(
                    result.retryable === true
                );

                setStatus(
                    AUTH_STATUS.ERROR
                );

                return;

            }


            setCanRetryRestoration(false);

        }


        // Defer startup so that obsolete StrictMode
        // effects can be discarded before execution.

        queueMicrotask(() => {

            if (isActive) {

                void initializeSession();

            }

        });


        return () => {

            isActive = false;

        };

    }, [
        restorationAttempt,
        clearAuthenticatedSession,
    ]);
    // ==================================================
    // Retry session restoration
    // ==================================================

    const retrySessionRestoration = useCallback(() => {

        if (
            status !== AUTH_STATUS.ERROR ||
            !canRetryRestoration ||
            operationRef.current !== null
        ) {

            return;

        }


        clearAuthenticatedSession();

        setError(null);

        setCanRetryRestoration(false);

        setStatus(
            AUTH_STATUS.INITIALIZING
        );

        setRestorationAttempt(
            (current) => current + 1
        );

    }, [
        status,
        canRetryRestoration,
        clearAuthenticatedSession,
    ]);


    // ==================================================
    // Synchronize authentication across browser tabs
    // ==================================================

    useEffect(() => {

        function synchronizeSession() {

            const currentGeneration =
                authGenerationRef.current;

            if (currentGeneration === null) {

                return;

            }

            try {

                const state = readAuthSessionState();

                if (
                    state === null ||
                    state.generation !== currentGeneration
                ) {

                    clearAuthenticatedSession();

                    setError(
                        "Your session has changed. Please sign in again."
                    );

                }

            } catch {

                clearAuthenticatedSession();

                setError(
                    "Unable to verify your session. Please sign in again."
                );

            }

        }


        const unsubscribe =
            subscribeToAuthSessionState(
                synchronizeSession
            );


        // Recheck when returning to a background tab.

        function handleVisibilityChange() {

            if (document.visibilityState === "visible") {

                synchronizeSession();

            }

        }


        document.addEventListener(
            "visibilitychange",
            handleVisibilityChange
        );

        window.addEventListener(
            "focus",
            synchronizeSession
        );


        return () => {

            unsubscribe();

            document.removeEventListener(
                "visibilitychange",
                handleVisibilityChange
            );

            window.removeEventListener(
                "focus",
                synchronizeSession
            );

        };

    }, [clearAuthenticatedSession]);

    // ==================================================
    // Authentication lifecycle event synchronization
    // ==================================================

    useEffect(() => {

        function handleAuthEvent(event) {

            const currentGeneration =
                authGenerationRef.current;


            // Ignore events belonging to an old session.

            if (
                currentGeneration === null ||
                event.authGeneration !== currentGeneration
            ) {

                return;

            }


            // Ignore events during explicit authentication
            // operations such as login and logout.

            if (operationRef.current !== null) {

                return;

            }


            // Handle terminal session invalidation.

            if (
                event.type ===
                AUTH_EVENTS.SESSION_INVALIDATED
            ) {

                clearAuthenticatedSession();

                setCanRetryRestoration(false);

                setError(
                    "Your session is no longer valid. Please sign in again."
                );

                return;

            }


            // Synchronize refreshed staff identity.

            if (
                event.type ===
                AUTH_EVENTS.SESSION_REFRESHED
            ) {

                try {

                    const state = readAuthSessionState();


                    if (
                        state === null ||
                        state.generation !== currentGeneration ||
                        state.refreshState !== "idle"
                    ) {

                        clearAuthenticatedSession();

                        setCanRetryRestoration(false);

                        setError(
                            "Your session has changed. Please sign in again."
                        );

                        return;

                    }


                    const refreshedUser = event.user;


                    if (
                        refreshedUser === null ||
                        refreshedUser.accountType !== "STAFF" ||
                        typeof refreshedUser.id !== "string" ||
                        !Array.isArray(refreshedUser.roles) ||
                        !Array.isArray(refreshedUser.permissions)
                    ) {

                        clearAuthenticatedSession();

                        setCanRetryRestoration(false);

                        setError(
                            "Unable to verify your staff account."
                        );

                        return;

                    }


                    // Never replace the current identity
                    // with a different staff account.

                    if (
                        authenticatedUserIdRef.current === null ||
                        authenticatedUserIdRef.current !== refreshedUser.id
                    ) {

                        clearAuthenticatedSession();

                        setCanRetryRestoration(false);

                        setError(
                            "Your account has changed. Please sign in again."
                        );

                        return;

                    }


                    // Update verified user identity,
                    // roles and permissions.

                    setUser(refreshedUser);

                } catch {

                    clearAuthenticatedSession();

                    setCanRetryRestoration(false);

                    setError(
                        "Unable to verify your session. Please sign in again."
                    );

                }

            }

        }


        return subscribeToAuthEvents(
            handleAuthEvent
        );

    }, [

        clearAuthenticatedSession,
    ]);


    // ==================================================
    // Operation locking
    // ==================================================

    const beginOperation = useCallback((name) => {

        if (operationRef.current !== null) {

            throw new Error(
                "An authentication operation is already in progress."
            );
        }

        operationRef.current = name;

        setOperation(name);

        setError(null);

    }, []);


    const endOperation = useCallback(() => {

        operationRef.current = null;

        setOperation(null);

    }, []);


    // ==================================================
    // Clear authentication error
    // ==================================================

    const clearError = useCallback(() => {

        setError(null);

    }, []);


    // ==================================================
    // Staff login
    // ==================================================

    const login = useCallback(async (credentials) => {

        beginOperation("login");

        clearAuthenticatedSession();

        try {

            const {
                user: authenticatedUser,
                authGeneration: generation,
            } = await authService.loginStaff(
                credentials
            );


            // Verify that another tab has not changed
            // the authentication session.

            const state = readAuthSessionState();

            if (
                state === null ||
                state.generation !== generation ||
                state.refreshState !== "idle"
            ) {

                throw new AuthLockError(

                    "Authentication session has changed.",

                    "AUTH_SESSION_CHANGED"

                );

            }


            // Bind the authenticated UI to its generation.

            authGenerationRef.current = generation;

            setAuthGeneration(generation);

            authenticatedUserIdRef.current =
                authenticatedUser.id;

            setUser(authenticatedUser);

            setStatus(AUTH_STATUS.AUTHENTICATED);


            return authenticatedUser;

        } catch (requestError) {

            const message = getAuthErrorMessage(
                requestError,
                "login"
            );

            clearAuthenticatedSession();

            setError(message);

            throw new Error(message, {
                cause: requestError,
            });

        } finally {

            endOperation();

        }

    }, [
        beginOperation,
        endOperation,
        clearAuthenticatedSession,
    ]);


    // ==================================================
    // Current device logout
    // ==================================================

    const logout = useCallback(async () => {

        beginOperation("logout");

        try {

            await authService.logout(authGeneration);

            clearAuthenticatedSession();

        } catch (requestError) {

            const message = getAuthErrorMessage(
                requestError,
                "logout"
            );

            clearAuthenticatedSession();

            setError(message);

            throw new Error(message, {
                cause: requestError,
            });

        } finally {

            endOperation();

        }

    }, [
        beginOperation,
        endOperation,
        clearAuthenticatedSession,
        authGeneration,
    ]);


    // ==================================================
    // All-device logout
    // ==================================================

    const logoutAll = useCallback(async () => {

        beginOperation("logoutAll");

        try {

            const result = await authService.logoutAll(
                authGeneration
            );

            clearAuthenticatedSession();

            return result;

        } catch (requestError) {

            const message = getAuthErrorMessage(
                requestError,
                "logoutAll"
            );

            clearAuthenticatedSession();

            setError(message);

            throw new Error(message, {
                cause: requestError,
            });

        } finally {

            endOperation();

        }

    }, [
        beginOperation,
        endOperation,
        clearAuthenticatedSession,
        authGeneration,
    ]);


    // ==================================================
    // Derived authentication state
    // ==================================================

    const isAuthenticated =
        status === AUTH_STATUS.AUTHENTICATED &&
        user !== null &&
        authGeneration !== null;

    const isInitializing =
        status === AUTH_STATUS.INITIALIZING;

    const isAuthenticating =
        operation === "login";

    const isLoggingOut =
        operation === "logout" ||
        operation === "logoutAll";

    const isBusy =
        operation !== null;


    // ==================================================
    // Role and permission lookups
    // ==================================================

    const roleSet = useMemo(() => {

        return new Set(
            isAuthenticated ? user.roles : []
        );

    }, [user, isAuthenticated]);


    const permissionSet = useMemo(() => {

        return new Set(
            isAuthenticated ? user.permissions : []
        );

    }, [user, isAuthenticated]);


    // ==================================================
    // Role checking
    // ==================================================

    const hasRole = useCallback((role) => {

        return (
            isAuthenticated &&
            typeof role === "string" &&
            roleSet.has(role)
        );

    }, [isAuthenticated, roleSet]);


    // ==================================================
    // Individual permission checking
    // ==================================================

    const hasPermission = useCallback((permission) => {

        return (
            isAuthenticated &&
            typeof permission === "string" &&
            permissionSet.has(permission)
        );

    }, [isAuthenticated, permissionSet]);


    // ==================================================
    // Any permission checking
    // ==================================================

    const hasAnyPermission = useCallback((permissions) => {

        if (
            !isAuthenticated ||
            !Array.isArray(permissions) ||
            permissions.length === 0
        ) {
            return false;
        }

        return permissions.some(
            (permission) => permissionSet.has(permission)
        );

    }, [isAuthenticated, permissionSet]);


    // ==================================================
    // All permissions checking
    // ==================================================

    const hasAllPermissions = useCallback((permissions) => {

        if (
            !isAuthenticated ||
            !Array.isArray(permissions) ||
            permissions.length === 0
        ) {
            return false;
        }

        return permissions.every(
            (permission) => permissionSet.has(permission)
        );

    }, [isAuthenticated, permissionSet]);


    // ==================================================
    // Memoized context value
    // ==================================================

    const value = useMemo(() => ({
        authGeneration,

        user,

        status,

        error,

        isAuthenticated,

        isInitializing,

        isAuthenticating,

        isLoggingOut,

        isBusy,

        login,

        logout,

        logoutAll,

        clearError,
        canRetryRestoration,

        retrySessionRestoration,

        hasRole,

        hasPermission,

        hasAnyPermission,

        hasAllPermissions,

    }), [

        user,
        authGeneration,

        status,

        error,

        isAuthenticated,

        isInitializing,

        isAuthenticating,

        isLoggingOut,

        isBusy,

        login,

        logout,

        logoutAll,

        clearError,
        canRetryRestoration,

        retrySessionRestoration,

        hasRole,

        hasPermission,

        hasAnyPermission,

        hasAllPermissions,

    ]);


    // ==================================================
    // Context provider
    // ==================================================

    return (

        <AuthContext.Provider value={value}>

            {children}

        </AuthContext.Provider>

    );

}