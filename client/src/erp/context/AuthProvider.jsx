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

    const [status, setStatus] = useState(
        AUTH_STATUS.INITIALIZING
    );

    const [operation, setOperation] = useState(null);

    const [error, setError] = useState(null);

    const operationRef = useRef(null);
    // ==================================================
    // Clear local authenticated session
    // ==================================================

    const clearAuthenticatedSession = useCallback(() => {

        authGenerationRef.current = null;

        setAuthGeneration(null);

        setUser(null);

        setStatus(AUTH_STATUS.UNAUTHENTICATED);

    }, []);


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