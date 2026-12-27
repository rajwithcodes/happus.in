import {
    Menu,
    PanelLeftClose,
    PanelLeftOpen,
} from "lucide-react";

import {
    ERP_ACCESSIBILITY_IDS,
} from "../../../constants/accessibility";

import Tooltip from "../../ui/Tooltip/Tooltip";

import "./Navbar.css";

import AccountMenu from "../AccountMenu/AccountMenu";

import Breadcrumbs from "../Breadcrumbs/Breadcrumbs";

import { usePageMetadata } from "../../../hooks/usePageMetadata";


// ==================================================
// ERP Navbar
// ==================================================

export default function Navbar({

    isMobile = false,

    isCollapsed = false,

    isMobileOpen = false,

    onToggleSidebar,

}) {

    // ==============================================
    // Resolve Navigation Control
    // ==============================================
    const {
        pageTitle,
        groupTitle,
    } = usePageMetadata();

    const ToggleIcon = isMobile

        ? Menu

        : isCollapsed

            ? PanelLeftOpen

            : PanelLeftClose;


    const toggleLabel = isMobile

        ? isMobileOpen

            ? "Close navigation"

            : "Open navigation"

        : isCollapsed

            ? "Expand sidebar"

            : "Collapse sidebar";


    // ==============================================
    // Accessibility Relationships
    // ==============================================

    const controlledSidebarId = isMobile

        ? ERP_ACCESSIBILITY_IDS.MOBILE_SIDEBAR

        : ERP_ACCESSIBILITY_IDS.DESKTOP_SIDEBAR;


    // ==============================================
    // Navbar Layout
    // ==============================================

    return (

        <header className="erp-navbar">

            <div className="erp-navbar__leading">

                <Tooltip

                    content={toggleLabel}

                    placement="bottom"

                    delay={350}

                    disabled={isMobile}

                >

                    <button

                        type="button"

                        className="erp-navbar__sidebar-toggle"

                        aria-label={toggleLabel}

                        aria-controls={controlledSidebarId}

                        aria-expanded={

                            isMobile

                                ? isMobileOpen

                                : !isCollapsed

                        }

                        aria-haspopup={

                            isMobile

                                ? "dialog"

                                : undefined

                        }

                        disabled={

                            typeof onToggleSidebar !== "function"

                        }

                        onClick={onToggleSidebar}

                    >

                        <ToggleIcon

                            size={22}

                            strokeWidth={1.8}

                            aria-hidden="true"

                        />

                    </button>

                </Tooltip>


                <span

                    className="erp-navbar__separator"

                    aria-hidden="true"

                />


                <div className="erp-navbar__workspace">

                    <span className="erp-navbar__workspace-title">

                        HAPPUS ERP

                    </span>

                    <Breadcrumbs

                        pageTitle={pageTitle}

                        groupTitle={groupTitle}

                    />

                </div>

            </div>
            <AccountMenu />

        </header>

    );

}