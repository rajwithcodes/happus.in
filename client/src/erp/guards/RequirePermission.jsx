import {
    Navigate,
    Outlet,
} from "react-router-dom";

import { useAuth } from "../hooks/useAuth";


// ==================================================
// Permission-based route guard
// ==================================================

export default function RequirePermission({

    permissions = [],

    mode = "all",

    children,

}) {

    const {
        isAuthenticated,
        hasAllPermissions,
        hasAnyPermission,
    } = useAuth();


    // Authentication is mandatory.

    if (!isAuthenticated) {

        return (

            <Navigate
                to="/erp/login"
                replace
            />

        );

    }


    // Reject invalid permission configurations.

    const isValidConfiguration =

        Array.isArray(permissions) &&

        permissions.length > 0 &&

        permissions.every(
            (permission) =>
                typeof permission === "string" &&
                permission.trim().length > 0
        ) &&

        (mode === "all" || mode === "any");


    // Fail closed when configuration is invalid.

    if (!isValidConfiguration) {

        return (

            <Navigate
                to="/erp/access-denied"
                replace
            />

        );

    }


    // Evaluate required permissions.

    const isAuthorized =

        mode === "all"

            ? hasAllPermissions(permissions)

            : hasAnyPermission(permissions);


    // Block unauthorized module access.

    if (!isAuthorized) {

        return (

            <Navigate
                to="/erp/access-denied"
                replace
            />

        );

    }


    // Render authorized content.

    return children ?? <Outlet />;

}