import { ShieldAlert } from "lucide-react";

import SidebarItem from "./SidebarItem";


// ==================================================
// Sidebar Navigation
// ==================================================

export default function SidebarNavigation({

    groups = [],

    collapsed = false,

    onNavigate,

}) {

    return (

        <nav

            className="erp-sidebar__navigation"

            aria-label="ERP main navigation"

        >

            {/* Empty navigation state */}

            {groups.length === 0 ? (

                <div

                    className="erp-sidebar__empty"

                    role="status"

                >

                    <ShieldAlert

                        size={24}

                        strokeWidth={1.8}

                        aria-hidden="true"

                    />

                    <span

                        className={

                            collapsed

                                ? "erp-sidebar__visually-hidden"

                                : "erp-sidebar__empty-title"

                        }

                    >

                        No accessible modules

                    </span>

                    {!collapsed && (

                        <p className="erp-sidebar__empty-description">

                            Contact your administrator for access.

                        </p>

                    )}

                </div>

            ) : (

                groups.map((group) => (

                    <div

                        key={group.id}

                        className="erp-sidebar__group"

                    >

                        {/* Navigation group heading */}

                        <h2

                            className={

                                collapsed

                                    ? "erp-sidebar__visually-hidden"

                                    : "erp-sidebar__group-label"

                            }

                        >

                            {group.label}

                        </h2>


                        {/* Navigation items */}

                        <ul

                            className="erp-sidebar__group-items"

                            aria-label={group.label}

                            role="list"

                        >

                            {group.items.map((item) => (

                                <li

                                    key={item.id}

                                    className="erp-sidebar__list-item"

                                >

                                    <SidebarItem

                                        item={item}

                                        collapsed={collapsed}

                                        onNavigate={onNavigate}

                                    />

                                </li>

                            ))}

                        </ul>

                    </div>

                ))

            )}

        </nav>

    );

}