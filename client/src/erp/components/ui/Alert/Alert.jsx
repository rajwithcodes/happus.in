import {
    CircleCheck,
    CircleAlert,
    TriangleAlert,
    Info,
    X,
} from "lucide-react";

import "./Alert.css";


const VARIANT_ICONS = {
    success: CircleCheck,
    warning: TriangleAlert,
    danger: CircleAlert,
    info: Info,
};


const Alert = ({
    variant = "info",
    title,
    children,
    icon,
    showIcon = true,
    action,
    onDismiss,
    dismissLabel = "Dismiss notification",
    className = "",
    role,
    ...props
}) => {

    const safeVariant = Object.hasOwn(
        VARIANT_ICONS,
        variant
    )
        ? variant
        : "info";

    const Icon = icon || VARIANT_ICONS[safeVariant];

    const alertRole = role ?? (
        safeVariant === "danger"
            ? "alert"
            : "status"
    );

    const isDismissible =
        typeof onDismiss === "function";

    const alertClassName = [
        "erp-alert",
        `erp-alert--${safeVariant}`,
        className,
    ]
        .filter(Boolean)
        .join(" ");

    return (
        <div
            {...props}
            className={alertClassName}
        >

            {showIcon && (
                <Icon
                    className="erp-alert__icon"
                    aria-hidden="true"
                />
            )}

            <div className="erp-alert__body">

                <div
                    className="erp-alert__message"
                    role={alertRole}
                    aria-atomic="true"
                >

                    {title != null && (
                        <div className="erp-alert__title">
                            {title}
                        </div>
                    )}

                    {children != null && (
                        <div className="erp-alert__description">
                            {children}
                        </div>
                    )}

                </div>

                {action != null && (
                    <div className="erp-alert__action">
                        {action}
                    </div>
                )}

            </div>

            {isDismissible && (
                <button
                    type="button"
                    className="erp-alert__dismiss"
                    onClick={onDismiss}
                    aria-label={dismissLabel}
                >
                    <X
                        className="erp-alert__dismiss-icon"
                        aria-hidden="true"
                    />
                </button>
            )}

        </div>
    );
};

export default Alert;