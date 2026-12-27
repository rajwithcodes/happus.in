import { ChevronRight } from "lucide-react";

import "./Breadcrumbs.css";


export default function Breadcrumbs({

    pageTitle = "Workspace",

    groupTitle,

}) {

    return (

        <nav
            className="erp-breadcrumbs"
            aria-label="Breadcrumb"
        >

            <ol className="erp-breadcrumbs__list">

                <li className="erp-breadcrumbs__root">
                    Workspace
                </li>

                {groupTitle && (

                    <li className="erp-breadcrumbs__group">

                        <ChevronRight
                            size={14}
                            aria-hidden="true"
                        />

                        <span>{groupTitle}</span>

                    </li>

                )}

                <li className="erp-breadcrumbs__current">

                    <ChevronRight
                        size={14}
                        aria-hidden="true"
                    />

                    <span aria-current="page">
                        {pageTitle}
                    </span>

                </li>

            </ol>

        </nav>

    );

}