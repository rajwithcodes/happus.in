import {
    useState,
    useEffect,
    useRef,
} from "react";

import {
    CircleCheck,
    CircleAlert,
    TriangleAlert,
    Info,
    X,
} from "lucide-react";

import "./Toast.css";


const TOAST_ICONS = {
    success: CircleCheck,
    danger: CircleAlert,
    warning: TriangleAlert,
    info: Info,
};


const Toast = ({
    toast,
    onDismiss,
}) => {

    const {
        id,
        variant,
        title,
        description,
        duration,
    } = toast;

    const [hovered, setHovered] = useState(false);
    const [focused, setFocused] = useState(false);

    const [pageHidden, setPageHidden] = useState(
        () => document.hidden
    );

    const remainingTimeRef = useRef(duration);

    const isPersistent = duration === 0;

    const isPaused =
        hovered ||
        focused ||
        pageHidden;

    const Icon =
        TOAST_ICONS[variant] ||
        TOAST_ICONS.info;


    /* ==========================================
       Page Visibility
    ========================================== */

    useEffect(() => {

        function handleVisibilityChange() {
            setPageHidden(document.hidden);
        }

        document.addEventListener(
            "visibilitychange",
            handleVisibilityChange
        );

        return () => {
            document.removeEventListener(
                "visibilitychange",
                handleVisibilityChange
            );
        };

    }, []);


    /* ==========================================
       Automatic Dismissal
    ========================================== */

    useEffect(() => {

        if (isPersistent || isPaused) {
            return;
        }

        const startedAt = performance.now();

        const timeoutId = window.setTimeout(
            () => onDismiss(id),
            Math.max(remainingTimeRef.current, 0)
        );

        return () => {

            window.clearTimeout(timeoutId);

            const elapsed =
                performance.now() - startedAt;

            remainingTimeRef.current = Math.max(
                remainingTimeRef.current - elapsed,
                0
            );
        };

    }, [
        id,
        isPaused,
        isPersistent,
        onDismiss,
    ]);


    /* ==========================================
       Focus Handling
    ========================================== */

    function handleBlur(event) {

        if (
            !event.currentTarget.contains(
                event.relatedTarget
            )
        ) {
            setFocused(false);
        }
    }


    return (
        <div
            className={[
                "erp-toast",
                `erp-toast--${variant}`,
            ].join(" ")}

            onMouseEnter={() => setHovered(true)}
            onMouseLeave={() => setHovered(false)}

            onFocusCapture={() => setFocused(true)}
            onBlurCapture={handleBlur}
        >

            <div className="erp-toast__main">

                <div className="erp-toast__icon-wrapper">

                    <Icon
                        className="erp-toast__icon"
                        aria-hidden="true"
                    />

                </div>

                <div
                    className="erp-toast__message"
                    role={
                        variant === "danger"
                            ? "alert"
                            : "status"
                    }
                    aria-atomic="true"
                >

                    <div className="erp-toast__title">
                        {title}
                    </div>

                    {description && (
                        <div className="erp-toast__description">
                            {description}
                        </div>
                    )}

                </div>

                <button
                    type="button"
                    className="erp-toast__dismiss"
                    aria-label={`Dismiss notification: ${title}`}
                    onClick={() => onDismiss(id)}
                >

                    <X aria-hidden="true" />

                </button>

            </div>

            {!isPersistent && (
                <div
                    className="erp-toast__progress-track"
                    aria-hidden="true"
                >

                    <div
                        className="erp-toast__progress"
                        style={{
                            animationDuration:
                                `${duration}ms`,

                            animationPlayState:
                                isPaused
                                    ? "paused"
                                    : "running",
                        }}
                    />

                </div>
            )}

        </div>
    );
};

export default Toast;