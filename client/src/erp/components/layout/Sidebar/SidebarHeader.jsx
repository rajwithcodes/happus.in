import { X } from "lucide-react";


// ==================================================
// Sidebar Header
// ==================================================

export default function SidebarHeader({

    collapsed = false,

    isMobile = false,

    onClose,

    closeButtonRef,

}) {

    const isCompact = collapsed && !isMobile;


    return (

        <header className="erp-sidebar__header">

            <div className="erp-sidebar__brand">

                {isCompact ? (

                    <div

                        className="erp-sidebar__brand-mark"

                        role="img"

                        aria-label="HAPPUS Restaurant ERP"

                    >

                        H

                    </div>

                ) : (

                    <div className="erp-sidebar__brand-content">

                        <img

                            className="erp-sidebar__logo"

                            src="/images/brand/happus-erp-logo.webp"

                            alt="HAPPUS Restaurant ERP"

                            draggable={false}

                            decoding="async"

                        />

                        <span className="erp-sidebar__brand-caption">

                            STAFF WORKSPACE

                        </span>

                    </div>

                )}

            </div>


            {/* Mobile navigation close control */}

            {isMobile && typeof onClose === "function" && (

                <button

                    ref={closeButtonRef}

                    type="button"

                    className="erp-sidebar__close-button"

                    aria-label="Close navigation"

                    onClick={onClose}

                >

                    <X

                        size={20}

                        strokeWidth={1.8}

                        aria-hidden="true"

                    />

                </button>

            )}

        </header>

    );

}