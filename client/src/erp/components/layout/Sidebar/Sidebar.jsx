import { useNavigation } from "../../../hooks/useNavigation";

import {
    ERP_ACCESSIBILITY_IDS,
} from "../../../constants/accessibility";

import SidebarHeader from "./SidebarHeader";
import SidebarNavigation from "./SidebarNavigation";
import SidebarFooter from "./SidebarFooter";

import "./Sidebar.css";


// ==================================================
// ERP Sidebar
// ==================================================

export default function Sidebar({

    collapsed = false,

    isMobile = false,

    onClose,

    closeButtonRef,

}) {

    const { groups } = useNavigation();


    // ==============================================
    // Resolve Sidebar Display Mode
    // ==============================================

    const isCompact = collapsed && !isMobile;


    const sidebarClassName = [

        "erp-sidebar",

        isCompact && "erp-sidebar--collapsed",

        isMobile && "erp-sidebar--mobile",

    ]

        .filter(Boolean)

        .join(" ");


    // ==============================================
    // Sidebar Layout
    // ==============================================

    return (

        <aside

            id={

                isMobile

                    ? undefined

                    : ERP_ACCESSIBILITY_IDS.DESKTOP_SIDEBAR

            }

            className={sidebarClassName}

            aria-label="HAPPUS ERP sidebar"

        >

            <SidebarHeader

                collapsed={isCompact}

                isMobile={isMobile}

                onClose={onClose}

                closeButtonRef={closeButtonRef}

            />


            <SidebarNavigation

                groups={groups}

                collapsed={isCompact}

                onNavigate={isMobile ? onClose : undefined}

            />


            <SidebarFooter

                collapsed={isCompact}

            />

        </aside>

    );

}