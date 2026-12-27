import { NavLink } from "react-router-dom";

import Tooltip from "../../ui/Tooltip/Tooltip";


// ==================================================
// Sidebar Navigation Item
// ==================================================

export default function SidebarItem({

    item,

    collapsed = false,

    onNavigate,

}) {

    const {

        label,

        path,

        icon: Icon,

    } = item;


    // ==============================================
    // Navigation handler
    // ==============================================

    function handleClick(event) {

        if (

            event.defaultPrevented ||

            event.button !== 0 ||

            event.ctrlKey ||

            event.metaKey ||

            event.shiftKey ||

            event.altKey

        ) {

            return;

        }


        if (typeof onNavigate === "function") {

            onNavigate();

        }

    }


    // ==============================================
    // Navigation link
    // ==============================================

    const navigationLink = (

        <NavLink

            to={path}

            end={item.id === "dashboard"}

            aria-label={label}

            onClick={handleClick}

            className={({ isActive }) => [

                "erp-sidebar__item",

                isActive && "erp-sidebar__item--active",

                collapsed && "erp-sidebar__item--collapsed",

            ]

                .filter(Boolean)

                .join(" ")}

        >

            <span

                className="erp-sidebar__item-icon"

                aria-hidden="true"

            >

                <Icon

                    size={20}

                    strokeWidth={1.8}

                    aria-hidden="true"

                />

            </span>


            {!collapsed && (

                <span className="erp-sidebar__item-label">

                    {label}

                </span>

            )}

        </NavLink>

    );


    // ==============================================
    // Render navigation item
    // ==============================================

    return (

        <Tooltip

            content={label}

            placement="right"

            delay={250}

            offset={12}

            disabled={!collapsed}

            className="erp-sidebar__item-tooltip"

        >

            {navigationLink}

        </Tooltip>

    );

}