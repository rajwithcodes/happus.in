import {
    useEffect,
    useState,
} from "react";

import { Outlet } from "react-router-dom";

import ToastProvider from "../context/ToastProvider";
import AuthProvider from "../context/AuthProvider";
import SessionGate from "../components/auth/SessionGate";
import WorkspaceLoader from "../components/common/WorkspaceLoader/WorkspaceLoader";

import {
    registerAuthInterceptor,
    unregisterAuthInterceptor,
} from "../services/authInterceptor";

import "../styles/base.css";
import "../styles/utilities.css";
import "../styles/motion.css";
import "./ERPRootLayout.css";


// ==================================================
// ERP root layout
// ==================================================

const ERPRootLayout = () => {

    const [isInterceptorReady, setIsInterceptorReady] =
        useState(false);


    // ==================================================
    // ERP document metadata
    // ==================================================

    useEffect(() => {

        const previousTitle = document.title;

        document.title = "HAPPUS | Staff Workspace";

        const robotsMeta = document.createElement("meta");

        robotsMeta.name = "robots";

        robotsMeta.content = "noindex, nofollow";

        document.head.appendChild(robotsMeta);


        return () => {

            document.title = previousTitle;

            robotsMeta.remove();

        };

    }, []);


    // ==================================================
    // Authentication interceptor lifecycle
    // ==================================================

    useEffect(() => {

        let isActive = true;


        registerAuthInterceptor();


        // Defer readiness until interceptor registration
        // has completed.

        queueMicrotask(() => {

            if (isActive) {

                setIsInterceptorReady(true);

            }

        });


        return () => {

            isActive = false;

            unregisterAuthInterceptor();

        };

    }, []);


    // ==================================================
    // ERP workspace
    // ==================================================

    return (

        <div className="erp-root">

            {isInterceptorReady ? (

                <ToastProvider>

                    <AuthProvider>

                        <SessionGate>

                            <Outlet />

                        </SessionGate>

                    </AuthProvider>

                </ToastProvider>

            ) : (

                <WorkspaceLoader
                    message="Preparing your workspace"
                />

            )}

        </div>

    );

};

export default ERPRootLayout;