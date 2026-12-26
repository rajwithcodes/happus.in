import { useEffect } from "react";
import { Outlet } from "react-router-dom";

import ToastProvider from "../context/ToastProvider";
import AuthProvider from "../context/AuthProvider";

import "../styles/base.css";
import "../styles/utilities.css";
import "../styles/motion.css";
import "./ERPRootLayout.css";


const ERPRootLayout = () => {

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


    return (
        <div className="erp-root">

            <ToastProvider>

                <AuthProvider>

                    <Outlet />

                </AuthProvider>

            </ToastProvider>

        </div>
    );
};

export default ERPRootLayout;