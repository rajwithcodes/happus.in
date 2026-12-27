import {
    Navigate,
    Outlet,
} from "react-router-dom";

import { useAuth } from "../hooks/useAuth";

import WorkspaceLoader from
    "../components/common/WorkspaceLoader/WorkspaceLoader";

import { ERP_PERMISSIONS } from "../constants/permissions";


// ==================================================
// Guest-only route guard
// ==================================================

export default function RequireGuest({ children }) {

    const {
        isAuthenticated,
        isInitializing,
        isLoggingOut,
        status,
        hasPermission,
    } = useAuth();


    // Wait for session verification.

    if (isInitializing) {

        return (

            <WorkspaceLoader
                message="Verifying your session"
            />

        );

    }


    // Wait for logout completion.

    if (isLoggingOut) {

        return (

            <WorkspaceLoader
                message="Signing you out"
            />

        );

    }


    // SessionGate handles session recovery errors.

    if (status === "error") {

        return null;

    }


    // Redirect authenticated staff.

    if (isAuthenticated) {

        const destination = hasPermission(
            ERP_PERMISSIONS.DASHBOARD_VIEW
        )
            ? "/erp/dashboard"
            : "/erp/access-denied";


        return (

            <Navigate
                to={destination}
                replace
            />

        );

    }


    // Allow unauthenticated users.

    return children ?? <Outlet />;

}