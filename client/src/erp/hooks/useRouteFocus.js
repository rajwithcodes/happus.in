import { useEffect, useRef } from "react";
import { useLocation } from "react-router-dom";


// ==================================================
// ERP Route Focus Management
// ==================================================

export function useRouteFocus(mainContentRef) {

    const { pathname } = useLocation();

    const previousPathRef = useRef(pathname);

    useEffect(() => {

        if (previousPathRef.current === pathname) {
            return;
        }

        const frameId = window.requestAnimationFrame(() => {

            const mainContent = mainContentRef.current;

            if (!mainContent?.isConnected) {
                return;
            }

            previousPathRef.current = pathname;

            mainContent.focus({
                preventScroll: true,
            });

        });

        return () => {
            window.cancelAnimationFrame(frameId);
        };

    }, [pathname, mainContentRef]);

}