// ==================================================
// Sidebar Preference Storage Configuration
// ==================================================

const STORAGE_KEY = "happus.erp.sidebar-preferences.v1";

const STORAGE_VERSION = 1;


// ==================================================
// Read Sidebar Preference
// ==================================================

export function readSidebarPreference() {

    try {

        if (typeof window === "undefined") {

            return null;

        }


        const rawValue = window.localStorage.getItem(
            STORAGE_KEY
        );


        if (rawValue === null) {

            return null;

        }


        const preference = JSON.parse(rawValue);


        // ==========================================
        // Validate Stored Preference
        // ==========================================

        if (

            preference === null ||

            typeof preference !== "object" ||

            Array.isArray(preference) ||

            preference.version !== STORAGE_VERSION ||

            typeof preference.collapsed !== "boolean"

        ) {

            return null;

        }


        return preference.collapsed;

    } catch {

        return null;

    }

}


// ==================================================
// Save Sidebar Preference
// ==================================================

export function saveSidebarPreference(collapsed) {

    if (typeof collapsed !== "boolean") {

        return false;

    }


    try {

        if (typeof window === "undefined") {

            return false;

        }


        const preference = {

            version: STORAGE_VERSION,

            collapsed,

        };


        window.localStorage.setItem(

            STORAGE_KEY,

            JSON.stringify(preference)

        );


        return true;

    } catch {

        return false;

    }

}


// ==================================================
// Clear Sidebar Preference
// ==================================================

export function clearSidebarPreference() {

    try {

        if (typeof window === "undefined") {

            return false;

        }


        window.localStorage.removeItem(
            STORAGE_KEY
        );


        return true;

    } catch {

        return false;

    }

}