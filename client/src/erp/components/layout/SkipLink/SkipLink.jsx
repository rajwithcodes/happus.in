import {
    ERP_ACCESSIBILITY_IDS,
} from "../../../constants/accessibility";

import "./SkipLink.css";


// ==================================================
// Accessible Skip Navigation Link
// ==================================================

export default function SkipLink({

    targetId = ERP_ACCESSIBILITY_IDS.MAIN_CONTENT,

    children = "Skip to main content",

}) {

    // ==============================================
    // Transfer Focus to Main Content
    // ==============================================

    function handleClick(event) {

        const target = document.getElementById(
            targetId
        );

        if (!target) {

            return;

        }

        event.preventDefault();

        target.focus({
            preventScroll: true,
        });

        target.scrollIntoView({

            behavior: "instant",

            block: "start",

            inline: "nearest",

        });

    }


    // ==============================================
    // Accessible Navigation Link
    // ==============================================

    return (

        <a

            href={`#${targetId}`}

            className="erp-skip-link"

            onClick={handleClick}

        >

            {children}

        </a>

    );

}