import { useRef } from "react";

import {
    ERP_ACCESSIBILITY_IDS,
} from "../../../constants/accessibility";

import Drawer from "../../ui/Drawer/Drawer";

import Sidebar from "../Sidebar/Sidebar";

import "./MobileSidebar.css";


// ==================================================
// Mobile Navigation Sidebar
// ==================================================

export default function MobileSidebar({

    open = false,

    onClose,

}) {

    // ==============================================
    // Initial Focus Reference
    // ==============================================

    const closeButtonRef = useRef(null);


    // ==============================================
    // Close Handler Validation
    // ==============================================

    const canClose = typeof onClose === "function";


    function handleClose() {

        if (!canClose) {

            return;

        }

        onClose();

    }


    // ==============================================
    // Mobile Drawer
    // ==============================================

    return (

        <Drawer

            id={ERP_ACCESSIBILITY_IDS.MOBILE_SIDEBAR}

            open={open}

            onClose={canClose ? handleClose : undefined}

            side="left"

            size="sm"

            ariaLabel="HAPPUS ERP mobile navigation"

            showCloseButton={false}

            closeOnEscape={true}

            closeOnBackdrop={true}

            initialFocusRef={closeButtonRef}

            className="erp-mobile-sidebar"

        >

            <Sidebar

                collapsed={false}

                isMobile={true}

                onClose={canClose ? handleClose : undefined}

                closeButtonRef={closeButtonRef}

            />

        </Drawer>

    );

}