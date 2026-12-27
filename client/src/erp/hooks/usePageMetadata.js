import { useEffect } from "react";

import {
    useLocation,
    matchPath,
} from "react-router-dom";

import { useNavigation } from "./useNavigation";


export function usePageMetadata() {

    const { pathname } = useLocation();

    const { groups } = useNavigation();

    let activeGroup = null;
    let activeItem = null;

    for (const group of groups) {

        for (const item of group.items) {

            const matched = matchPath(
                {
                    path: item.path,
                    end: item.id === "dashboard",
                },
                pathname
            );

            if (
                matched &&
                (!activeItem ||
                    item.path.length > activeItem.path.length)
            ) {

                activeGroup = group;
                activeItem = item;

            }

        }

    }

    const pageTitle = activeItem?.label || "Workspace";

    const groupTitle = activeGroup?.label || null;

    useEffect(() => {

        const previousTitle = document.title;

        document.title = `${pageTitle} | HAPPUS ERP`;

        return () => {

            document.title = previousTitle;

        };

    }, [pageTitle]);

    return {

        pageTitle,

        groupTitle,

        activeItem,

    };

}