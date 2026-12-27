import { ShieldAlert } from "lucide-react";

import { useAuth } from "../../hooks/useAuth";

import Button from "../ui/Button/Button";
import WorkspaceLoader from "../common/WorkspaceLoader/WorkspaceLoader";

import "./SessionGate.css";


// ==================================================
// Session initialization gate
// ==================================================

export default function SessionGate({ children }) {

    const {
        status,
        error,
        isInitializing,
        canRetryRestoration,
        retrySessionRestoration,
    } = useAuth();


    // Block ERP routes until authentication
    // initialization has completed.

    if (isInitializing) {

        return (

            <WorkspaceLoader
                message="Verifying your session"
            />

        );

    }


    // Prevent protected content from rendering
    // when session verification fails.

    if (status === "error") {

        return (

            <main className="erp-session-error">

                <section
                    className="erp-session-error__card"
                    aria-labelledby="erp-session-error-title"
                >

                    <div className="erp-session-error__icon">

                        <ShieldAlert
                            size={28}
                            aria-hidden="true"
                        />

                    </div>


                    <h1 id="erp-session-error-title">

                        Session verification failed

                    </h1>


                    <p role="alert">

                        {error ||
                            "Unable to verify your session."}

                    </p>


                    {canRetryRestoration && (

                        <Button
                            type="button"
                            variant="primary"
                            size="lg"
                            fullWidth
                            onClick={retrySessionRestoration}
                        >

                            Try Again

                        </Button>

                    )}

                </section>

            </main>

        );

    }


    return children;

}