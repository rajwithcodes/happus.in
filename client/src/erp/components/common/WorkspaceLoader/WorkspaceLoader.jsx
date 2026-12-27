import "./WorkspaceLoader.css";


// ==================================================
// Branded workspace loader
// ==================================================

export default function WorkspaceLoader({

    message = "Preparing your workspace",

    embedded = false,

}) {

    return (

        <div
            className={[
                "happus-workspace-loader",
                embedded && "happus-workspace-loader--embedded",
            ]
                .filter(Boolean)
                .join(" ")}
        >

            <div className="happus-workspace-loader__content">

                <img
                    className="happus-workspace-loader__logo"
                    src="/images/brand/happus-erp-logo.webp"
                    alt="HAPPUS"
                    width={260}
                    height={80}
                />


                <span
                    className="happus-workspace-loader__label"
                >

                    RESTAURANT ERP

                </span>


                <div
                    className="happus-workspace-loader__track"
                    aria-hidden="true"
                >

                    <span
                        className="happus-workspace-loader__indicator"
                    />

                </div>


                <p
                    className="happus-workspace-loader__message"
                    role="status"
                    aria-live="polite"
                >

                    {message}

                </p>


                <span
                    className="happus-workspace-loader__credit"
                >

                    Powered by <strong>DAETOS</strong>

                </span>

            </div>

        </div>

    );

}