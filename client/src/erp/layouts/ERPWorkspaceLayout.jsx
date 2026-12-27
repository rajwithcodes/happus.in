import { useRef, Suspense } from "react";
import { Outlet } from "react-router-dom";

import Navbar from "../components/layout/Navbar/Navbar";
import Sidebar from "../components/layout/Sidebar/Sidebar";
import MobileSidebar from "../components/layout/MobileSidebar/MobileSidebar";
import SkipLink from "../components/layout/SkipLink/SkipLink";

import WorkspaceLoader from "../components/common/WorkspaceLoader/WorkspaceLoader";

import { useSidebar } from "../hooks/useSidebar";
import { useRouteFocus } from "../hooks/useRouteFocus";

import {
    ERP_ACCESSIBILITY_IDS,
} from "../constants/accessibility";

import "./ERPWorkspaceLayout.css";


// ==================================================
// ERP Workspace Layout
// ==================================================

export default function ERPWorkspaceLayout() {

    const mainContentRef = useRef(null);

    const {
        isMobile,
        isCollapsed,
        isMobileOpen,
        toggleSidebar,
        closeMobileSidebar,
    } = useSidebar();

    useRouteFocus(mainContentRef);


    return (

        <div className="erp-workspace">

            <SkipLink />

            {!isMobile && (

                <Sidebar
                    collapsed={isCollapsed}
                />

            )}

            <div className="erp-workspace__body">

                <Navbar

                    isMobile={isMobile}

                    isCollapsed={isCollapsed}

                    isMobileOpen={isMobileOpen}

                    onToggleSidebar={toggleSidebar}

                />

                <main

                    ref={mainContentRef}

                    id={ERP_ACCESSIBILITY_IDS.MAIN_CONTENT}

                    className="erp-workspace__main"

                    tabIndex={-1}

                    aria-label="Main content"

                >

                    <div className="erp-workspace__content">

                        <Suspense
                            fallback={
                                <WorkspaceLoader
                                    message="Loading workspace"
                                    embedded
                                />
                            }
                        >

                            <Outlet />

                        </Suspense>

                    </div>

                </main>

            </div>

            {isMobile && (

                <MobileSidebar

                    open={isMobileOpen}

                    onClose={closeMobileSidebar}

                />

            )}

        </div>

    );

}