import {
    useState,
    useCallback,
    useEffect,
} from "react";

import { useLocation } from "react-router-dom";

import { useMediaQuery } from "./useMediaQuery";

import {
    readSidebarPreference,
    saveSidebarPreference,
    clearSidebarPreference,
} from "../utils/sidebarPreferences";


// ==================================================
// Sidebar Breakpoints
// ==================================================

const SIDEBAR_BREAKPOINTS = Object.freeze({

    MOBILE: "(width < 768px)",

    TABLET: "(768px <= width < 1024px)",

});


// ==================================================
// Sidebar State Management
// ==================================================

export function useSidebar() {

    const location = useLocation();

    const isMobile = useMediaQuery(
        SIDEBAR_BREAKPOINTS.MOBILE
    );

    const isTablet = useMediaQuery(
        SIDEBAR_BREAKPOINTS.TABLET
    );


    // ==============================================
    // Restore Desktop Preference
    // ==============================================

    const [collapsedPreference, setCollapsedPreference] =
        useState(readSidebarPreference);


    // ==============================================
    // Persist Desktop Preference
    // ==============================================

    useEffect(() => {

        if (collapsedPreference === null) {

            clearSidebarPreference();

            return;

        }

        saveSidebarPreference(collapsedPreference);

    }, [collapsedPreference]);


    // ==============================================
    // Mobile Navigation State
    // ==============================================

    const [mobileState, setMobileState] = useState({

        isMobile,

        locationKey: location.key,

        open: false,

    });


    // ==============================================
    // Reset on Route or Viewport Change
    // ==============================================

    if (

        mobileState.isMobile !== isMobile ||

        mobileState.locationKey !== location.key

    ) {

        setMobileState({

            isMobile,

            locationKey: location.key,

            open: false,

        });

    }


    // ==============================================
    // Derived State
    // ==============================================

    const isCollapsed = !isMobile && (

        collapsedPreference ?? isTablet

    );


    const isMobileOpen =

        isMobile &&

        mobileState.isMobile === isMobile &&

        mobileState.locationKey === location.key &&

        mobileState.open;


    // ==============================================
    // Desktop Controls
    // ==============================================

    const collapseSidebar = useCallback(() => {

        if (isMobile) {

            return;

        }

        setCollapsedPreference(true);

    }, [isMobile]);


    const expandSidebar = useCallback(() => {

        if (isMobile) {

            return;

        }

        setCollapsedPreference(false);

    }, [isMobile]);


    // ==============================================
    // Mobile Drawer Controls
    // ==============================================

    const openMobileSidebar = useCallback(() => {

        if (!isMobile) {

            return;

        }

        setMobileState({

            isMobile: true,

            locationKey: location.key,

            open: true,

        });

    }, [isMobile, location.key]);


    const closeMobileSidebar = useCallback(() => {

        setMobileState((current) => {

            if (!current.open) {

                return current;

            }

            return {

                ...current,

                open: false,

            };

        });

    }, []);


    // ==============================================
    // Context-Aware Toggle
    // ==============================================

    const toggleSidebar = useCallback(() => {

        if (isMobile) {

            setMobileState((current) => ({

                isMobile: true,

                locationKey: location.key,

                open: !(

                    current.isMobile &&

                    current.locationKey === location.key &&

                    current.open

                ),

            }));

            return;

        }


        setCollapsedPreference(

            (current) => !(current ?? isTablet)

        );

    }, [isMobile, isTablet, location.key]);


    // ==============================================
    // Reset Desktop Preference
    // ==============================================

    const resetSidebarPreference = useCallback(() => {

        setCollapsedPreference(null);

    }, []);


    // ==============================================
    // Public Hook API
    // ==============================================

    return {

        isMobile,

        isTablet,

        isDesktop: !isMobile && !isTablet,

        isCollapsed,

        isMobileOpen,

        collapseSidebar,

        expandSidebar,

        toggleSidebar,

        openMobileSidebar,

        closeMobileSidebar,

        resetSidebarPreference,

    };

}