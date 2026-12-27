import {
    Navigate,
    Outlet,
} from "react-router-dom";

import { useAuth } from "../hooks/useAuth";

import WorkspaceLoader from
    "../components/common/WorkspaceLoader/WorkspaceLoader";


// ==================================================
// Protected staff route guard
// ==================================================

export default function RequireAuth({ children }) {

    const {
        isAuthenticated,
        isInitializing,
        isLoggingOut,
        status,
    } = useAuth();


    // Wait for session initialization.

    if (isInitializing) {

        return (

            <WorkspaceLoader
                message="Verifying your session"
            />

        );

    }


    // Prevent protected content from remaining
    // visible during logout.

    if (isLoggingOut) {

        return (

            <WorkspaceLoader
                message="Signing you out"
            />

        );

    }


    // Fail closed when session verification fails.
    // SessionGate handles the recovery interface.

    if (status === "error") {

        return null;

    }


    // Redirect unauthenticated users.

    if (!isAuthenticated) {

        return (

            <Navigate
                to="/erp/login"
                replace
            />

        );

    }


    // Support both individual protected components
    // and nested protected route groups.

    return children ?? <Outlet />;

}