import {
    CircleAlert,
    WifiOff,
    ServerCrash,
    ShieldAlert,
    FileQuestion,
    Clock,
    RefreshCw,
} from "lucide-react";

import FeedbackState from "../FeedbackState/FeedbackState";

import Button from "../../ui/Button/Button";

const ERROR_STATE_PRESETS = {

    default: {
        icon: CircleAlert,
        title: "Something went wrong",
        description:
            "We couldn't complete your request. Please try again.",
        variant: "danger",
        retryable: true,
    },

    network: {
        icon: WifiOff,
        title: "Connection failed",
        description:
            "Check your internet connection and try again.",
        variant: "warning",
        retryable: true,
    },

    server: {
        icon: ServerCrash,
        title: "Server unavailable",
        description:
            "The server couldn't complete your request. Please try again later.",
        variant: "danger",
        retryable: true,
    },

    forbidden: {
        icon: ShieldAlert,
        title: "Access denied",
        description:
            "You don't have permission to access this resource.",
        variant: "warning",
        retryable: false,
    },

    notFound: {
        icon: FileQuestion,
        title: "Resource not found",
        description:
            "The requested resource may have been removed or is no longer available.",
        variant: "neutral",
        retryable: false,
    },

    timeout: {
        icon: Clock,
        title: "Request timed out",
        description:
            "The request took longer than expected.",
        variant: "warning",
        retryable: true,
    },

};


const ErrorState = ({
    preset = "default",

    icon,
    title,
    description,
    variant,

    onRetry,
    retrying = false,
    retryLabel = "Try Again",

    action,
    secondaryAction,

    requestId,

    announce = true,

    ...props
}) => {

    const configuration = Object.hasOwn(
        ERROR_STATE_PRESETS,
        preset
    )
        ? ERROR_STATE_PRESETS[preset]
        : ERROR_STATE_PRESETS.default;

    const canRetry =
        configuration.retryable &&
        typeof onRetry === "function";

    const retryAction = canRetry
        ? (
            <Button
                variant="outline"
                leftIcon={RefreshCw}
                loading={retrying}
                disabled={retrying}
                onClick={onRetry}
            >
                {retrying
                    ? "Retrying..."
                    : retryLabel}
            </Button>
        )
        : undefined;

    const safeRequestId =
        typeof requestId === "string" &&
            /^[a-zA-Z0-9_-]{1,80}$/.test(requestId)
            ? requestId
            : null;


    return (
        <FeedbackState
            {...props}

            variant={
                variant ??
                configuration.variant
            }

            icon={
                icon === undefined
                    ? configuration.icon
                    : icon
            }

            title={
                title ??
                configuration.title
            }

            description={
                description ??
                configuration.description
            }

            action={
                action ??
                retryAction
            }

            secondaryAction={secondaryAction}

            announcement={
                announce
                    ? "alert"
                    : undefined
            }
        >

            {safeRequestId && (
                <small className="erp-text-muted">
                    Reference ID: {safeRequestId}
                </small>
            )}

        </FeedbackState>
    );
};

export default ErrorState;