import { Navigate } from "react-router-dom";

import {
    LayoutDashboard,
    ShieldCheck,
} from "lucide-react";

import { useAuth } from "../../hooks/useAuth";

import "./Dashboard.css";


// ==================================================
// ERP Dashboard
// ==================================================

const Dashboard = () => {

    const {
        user,
        isAuthenticated,
    } = useAuth();


    // Temporary authentication guard.
    // Centralized route protection will be added in F6.

    if (!isAuthenticated) {

        return (

            <Navigate
                to="/erp/login"
                replace
            />

        );

    }


    return (

        <main className="erp-dashboard">

            <section className="erp-dashboard__welcome">

                <div
                    className="erp-dashboard__icon"
                    aria-hidden="true"
                >

                    <LayoutDashboard size={28} />

                </div>


                <span className="erp-dashboard__eyebrow">

                    HAPPUS WORKSPACE

                </span>


                <h1>

                    Welcome, {user.name}.

                </h1>


                <p>

                    Your restaurant workspace is ready.

                </p>


                <div
                    className="erp-dashboard__session"
                    role="status"
                >

                    <ShieldCheck
                        size={18}
                        aria-hidden="true"
                    />

                    <span>

                        Authenticated staff session

                    </span>

                </div>


                <div className="erp-dashboard__notice">

                    Dashboard modules are under development.

                </div>

            </section>

        </main>

    );

};

export default Dashboard;