import { useMemo } from "react";

import { useAuth } from "./useAuth";

import { ERP_NAVIGATION } from "../config/navigation.config.js";


// ==================================================
// Empty navigation fallback
// ==================================================

const EMPTY_NAVIGATION = Object.freeze([]);

const EMPTY_NAVIGATION_RESULT = Object.freeze({

    groups: EMPTY_NAVIGATION,

    items: EMPTY_NAVIGATION,

    firstAccessiblePath: null,

    hasAccessibleModules: false,

});


// ==================================================
// Validate navigation permission configuration
// ==================================================

function hasValidPermissions(item) {

    return (

        Array.isArray(item.permissions) &&

        item.permissions.length > 0 &&

        Array.from(item.permissions).every(

            (permission) =>

                typeof permission === "string" &&

                permission.trim().length > 0

        ) &&

        (
            item.permissionMode === "all" ||

            item.permissionMode === "any"
        )

    );

}


// ==================================================
// Permission-aware navigation hook
// ==================================================

export function useNavigation() {

    const {

        isAuthenticated,

        hasAllPermissions,

        hasAnyPermission,

    } = useAuth();


    return useMemo(() => {

        // Fail closed when staff authentication is unavailable.

        if (!isAuthenticated) {

            return EMPTY_NAVIGATION_RESULT;

        }


        // ==========================================
        // Filter authorized navigation groups
        // ==========================================

        const groups = ERP_NAVIGATION

            .map((group) => {

                const items = group.items.filter((item) => {

                    // Hide unimplemented modules.

                    if (item.enabled !== true) {

                        return false;

                    }


                    // Reject invalid permission configurations.

                    if (!hasValidPermissions(item)) {

                        return false;

                    }


                    // Evaluate the required permissions.

                    if (item.permissionMode === "any") {

                        return hasAnyPermission(
                            item.permissions
                        );

                    }


                    return hasAllPermissions(
                        item.permissions
                    );

                });


                return Object.freeze({

                    ...group,

                    items: Object.freeze(items),

                });

            })

            // Hide groups without accessible modules.

            .filter((group) => group.items.length > 0);


        // ==========================================
        // Flatten authorized navigation items
        // ==========================================

        const items = groups.flatMap(

            (group) => group.items

        );


        // ==========================================
        // Return navigation result
        // ==========================================

        return Object.freeze({

            groups: Object.freeze(groups),

            items: Object.freeze(items),

            firstAccessiblePath: items[0]?.path ?? null,

            hasAccessibleModules: items.length > 0,

        });


    }, [

        isAuthenticated,

        hasAllPermissions,

        hasAnyPermission,

    ]);

}