import { useState } from "react";

import { useNavigate } from "react-router-dom";

import {
    ShieldAlert,
    Info,
    LogOut,
    LayoutDashboard,
} from "lucide-react";

import { useAuth } from "../../hooks/useAuth";

import Button from "../../components/ui/Button/Button";

import { ERP_PERMISSIONS } from "../../constants/permissions";

import "./AccessDenied.css";


// ==================================================
// Access denied page
// ==================================================

export default function AccessDenied() {

    const navigate = useNavigate();

    const {
        logout,
        isBusy,
        isLoggingOut,
        hasPermission,
    } = useAuth();
    const canAccessDashboard = hasPermission(
        ERP_PERMISSIONS.DASHBOARD_VIEW
    );

    const [logoutError, setLogoutError] =
        useState("");


    // ==================================================
    // Sign out
    // ==================================================

    async function handleLogout() {

        if (isBusy) {

            return;

        }

        setLogoutError("");

        try {

            await logout();

            navigate("/erp/login", {
                replace: true,
            });

        } catch {

            setLogoutError(
                "Unable to confirm sign out. Please sign in again."
            );

        }

    }


    return (

        <main className="erp-access-denied">

            <div className="erp-access-denied__brand">

                <img
                    src="/images/brand/happus-logo.webp"
                    alt="HAPPUS"
                    className="erp-access-denied__logo"
                />

                <span>STAFF WORKSPACE</span>

            </div>


            <section
                className="erp-access-denied__card"
                aria-labelledby="erp-access-denied-title"
            >

                <div
                    className="erp-access-denied__icon"
                    aria-hidden="true"
                >

                    <ShieldAlert size={36} />

                </div>


                <span className="erp-access-denied__eyebrow">

                    ERROR 403 · RESTRICTED ACCESS

                </span>


                <h1 id="erp-access-denied-title">

                    Access denied

                </h1>


                <p className="erp-access-denied__description">

                    You don't have the required permissions
                    to access this section of the HAPPUS
                    workspace.

                </p>


                <div className="erp-access-denied__help">

                    <Info
                        size={20}
                        aria-hidden="true"
                    />

                    <div>

                        <h2>Need access?</h2>

                        <p>

                            Contact your restaurant administrator
                            to request the appropriate permissions.

                        </p>

                    </div>

                </div>


                {logoutError && (

                    <p
                        className="erp-access-denied__error"
                        role="alert"
                    >

                        {logoutError}

                    </p>

                )}


                <div className="erp-access-denied__actions">

                    {canAccessDashboard && (

                        <Button
                            type="button"
                            variant="primary"
                            size="lg"
                            fullWidth
                            disabled={isBusy}
                            leftIcon={<LayoutDashboard size={18} />}
                            onClick={() => {

                                navigate("/erp/dashboard", {
                                    replace: true,
                                });

                            }}
                        >

                            Return to Dashboard

                        </Button>

                    )}

                    <Button
                        type="button"
                        variant="outline"
                        size="lg"
                        fullWidth
                        disabled={isBusy}
                        loading={isLoggingOut}
                        leftIcon={<LogOut size={18} />}
                        onClick={handleLogout}
                    >

                        {isLoggingOut
                            ? "Signing out..."
                            : "Sign Out"}

                    </Button>

                </div>

            </section>


            <footer className="erp-access-denied__footer">

                Secure workspace · Powered by DAETOS

            </footer>

        </main>

    );

}