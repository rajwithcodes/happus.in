import {
    useState,
    useCallback,
    useMemo,
    useRef,
} from "react";

import ToastContext from "./ToastContext";

import Toast from "../components/ui/Toast/Toast";


const MAX_VISIBLE_TOASTS = 3;
const MAX_TOTAL_TOASTS = 20;

const VALID_VARIANTS = [
    "success",
    "danger",
    "warning",
    "info",
];

const DEFAULT_DURATIONS = {
    success: 5000,
    danger: 0,
    warning: 8000,
    info: 5000,
};


/* ==============================================
   Normalize Toast
============================================== */

function normalizeToast(options, id) {

    const input =
        typeof options === "string"
            ? { title: options }
            : options || {};

    const variant = VALID_VARIANTS.includes(
        input.variant
    )
        ? input.variant
        : "info";

    const title =
        typeof input.title === "string"
            ? input.title.trim()
            : "";

    if (!title) {
        return null;
    }

    const description =
        typeof input.description === "string"
            ? input.description.trim()
            : "";

    const duration =
        typeof input.duration === "number" &&
            Number.isFinite(input.duration) &&
            input.duration >= 0

            ? input.duration === 0
                ? 0
                : Math.min(
                    Math.max(input.duration, 5000),
                    60000
                )

            : DEFAULT_DURATIONS[variant];

    return {
        id,
        variant,
        title,
        description,
        duration,
    };
}


/* ==============================================
   Toast Provider
============================================== */

const ToastProvider = ({ children }) => {

    const [toasts, setToasts] = useState([]);

    const nextIdRef = useRef(0);


    /* ==========================================
       Dismiss Single Toast
    ========================================== */

    const dismiss = useCallback((id) => {

        setToasts((current) =>
            current.filter(
                (toast) => toast.id !== id
            )
        );

    }, []);


    /* ==========================================
       Dismiss All Toasts
    ========================================== */

    const dismissAll = useCallback(() => {

        setToasts([]);

    }, []);


    /* ==========================================
       Add Toast
    ========================================== */

    const show = useCallback((options) => {

        nextIdRef.current += 1;

        const id = `erp-toast-${nextIdRef.current}`;

        const newToast = normalizeToast(
            options,
            id
        );

        if (!newToast) {
            return;
        }

        setToasts((current) => {

            const isDuplicate = current.some(
                (toast) =>
                    toast.variant === newToast.variant &&
                    toast.title === newToast.title &&
                    toast.description === newToast.description
            );

            if (isDuplicate) {
                return current;
            }

            if (current.length >= MAX_TOTAL_TOASTS) {
                return current;
            }

            return [
                ...current,
                newToast,
            ];
        });

    }, []);


    /* ==========================================
       Notification Helpers
    ========================================== */

    const success = useCallback(
        (title, description, options = {}) => {

            show({
                ...options,
                title,
                description,
                variant: "success",
            });

        },
        [show]
    );


    const error = useCallback(
        (title, description, options = {}) => {

            show({
                ...options,
                title,
                description,
                variant: "danger",
            });

        },
        [show]
    );


    const warning = useCallback(
        (title, description, options = {}) => {

            show({
                ...options,
                title,
                description,
                variant: "warning",
            });

        },
        [show]
    );


    const info = useCallback(
        (title, description, options = {}) => {

            show({
                ...options,
                title,
                description,
                variant: "info",
            });

        },
        [show]
    );


    /* ==========================================
       Stable Context Value
    ========================================== */

    const contextValue = useMemo(
        () => ({
            show,
            success,
            error,
            warning,
            info,
            dismiss,
            dismissAll,
        }),
        [
            show,
            success,
            error,
            warning,
            info,
            dismiss,
            dismissAll,
        ]
    );


    const visibleToasts = toasts.slice(
        0,
        MAX_VISIBLE_TOASTS
    );

    const queuedCount = Math.max(
        toasts.length - MAX_VISIBLE_TOASTS,
        0
    );


    return (
        <ToastContext.Provider value={contextValue}>

            {children}

            <section
                className="erp-toast-viewport"
                aria-label="Notifications"
            >

                {visibleToasts.map((toast) => (
                    <Toast
                        key={toast.id}
                        toast={toast}
                        onDismiss={dismiss}
                    />
                ))}

                {queuedCount > 0 && (
                    <div className="erp-toast-queue">

                        <span>
                            {queuedCount} more notification
                            {queuedCount > 1 ? "s" : ""}
                        </span>

                        <button
                            type="button"
                            onClick={dismissAll}
                        >
                            Clear all
                        </button>

                    </div>
                )}

            </section>

        </ToastContext.Provider>
    );
};

export default ToastProvider;