import { ShieldCheck } from "lucide-react";

import Tooltip from "../../ui/Tooltip/Tooltip";


// ==================================================
// Sidebar Footer
// ==================================================

export default function SidebarFooter({

    collapsed = false,

}) {

    return (

        <footer className="erp-sidebar__footer">

            {collapsed ? (

                <Tooltip

                    content="HAPPUS ERP · Powered by DAETOS"

                    placement="right"

                    delay={250}

                    offset={12}

                >

                    <div className="erp-sidebar__footer-compact">

                        <ShieldCheck

                            size={20}

                            strokeWidth={1.8}

                            aria-hidden="true"

                        />

                        <span className="erp-sidebar__visually-hidden">

                            HAPPUS ERP — Powered by DAETOS

                        </span>

                    </div>

                </Tooltip>

            ) : (

                <>

                    <div className="erp-sidebar__footer-status">

                        <ShieldCheck

                            size={16}

                            strokeWidth={1.8}

                            aria-hidden="true"

                        />

                        <span>Staff Workspace</span>

                    </div>


                    <div className="erp-sidebar__footer-brand">

                        <span className="erp-sidebar__footer-credit">

                            Powered by

                        </span>

                        <span className="erp-sidebar__footer-company">

                            DAETOS

                        </span>

                    </div>

                </>

            )}

        </footer>

    );

}