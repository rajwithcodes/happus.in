import {
    useId,
    useRef,
    useLayoutEffect,
} from "react";

import { X } from "lucide-react";

import "./Modal.css";


const VALID_SIZES = [
    "sm",
    "md",
    "lg",
    "xl",
    "full",
];

const VALID_PLACEMENTS = [
    "center",
    "left",
    "right",
    "bottom",
];


/* ==============================================
   Shared Scroll Lock
============================================== */

let scrollLockCount = 0;
let previousOverflow = "";

function lockBodyScroll() {
    if (scrollLockCount === 0) {
        previousOverflow = document.body.style.overflow;
        document.body.style.overflow = "hidden";
    }

    scrollLockCount += 1;

    let released = false;

    return () => {
        if (released) {
            return;
        }

        released = true;

        scrollLockCount = Math.max(
            scrollLockCount - 1,
            0
        );

        if (scrollLockCount === 0) {
            document.body.style.overflow =
                previousOverflow;
        }
    };
}


/* ==============================================
   Modal Component
============================================== */

const Modal = ({
    id,
    open = false,
    onClose,
    title,
    description,
    children,
    footer,
    size = "md",
    placement = "center",
    closeOnEscape = true,
    closeOnBackdrop = false,
    showCloseButton = true,
    busy = false,
    initialFocusRef,
    ariaLabel = "Dialog",
    closeLabel = "Close dialog",
    className = "",
}) => {

    const dialogRef = useRef(null);
    const closeButtonRef = useRef(null);
    const pointerStartedOutside = useRef(false);

    const titleId = useId();
    const descriptionId = useId();

    const safeSize = VALID_SIZES.includes(size)
        ? size
        : "md";

    const safePlacement = VALID_PLACEMENTS.includes(
        placement
    )
        ? placement
        : "center";

    const canClose =
        !busy &&
        typeof onClose === "function";


    /* ==========================================
       Native Dialog Lifecycle
    ========================================== */

    useLayoutEffect(() => {
        const dialog = dialogRef.current;

        if (!open || !dialog) {
            return;
        }

        const previouslyFocused =
            document.activeElement;

        if (!dialog.open) {
            dialog.showModal();
        }

        const unlockScroll = lockBodyScroll();

        const requestedFocus =
            initialFocusRef?.current;

        if (
            requestedFocus &&
            dialog.contains(requestedFocus)
        ) {
            requestedFocus.focus({
                preventScroll: true,
            });
        }

        return () => {
            if (dialog.open) {
                dialog.close();
            }

            unlockScroll();

            if (
                previouslyFocused instanceof HTMLElement &&
                previouslyFocused.isConnected
            ) {
                previouslyFocused.focus({
                    preventScroll: true,
                });
            }
        };

    }, [open, initialFocusRef]);


    /* ==========================================
       Close Handling
    ========================================== */

    function requestClose(reason) {
        if (!canClose) {
            return;
        }

        onClose(reason);
    }

    function handleCancel(event) {
        event.preventDefault();

        if (closeOnEscape) {
            requestClose("escape");
        }
    }

    function isOutsideDialog(event) {
        if (event.target !== event.currentTarget) {
            return false;
        }

        const rect =
            event.currentTarget.getBoundingClientRect();

        return (
            event.clientX < rect.left ||
            event.clientX > rect.right ||
            event.clientY < rect.top ||
            event.clientY > rect.bottom
        );
    }

    function handlePointerDown(event) {
        pointerStartedOutside.current =
            isOutsideDialog(event);
    }

    function handleBackdropClick(event) {
        const startedOutside =
            pointerStartedOutside.current;

        pointerStartedOutside.current = false;

        if (
            closeOnBackdrop &&
            startedOutside &&
            isOutsideDialog(event)
        ) {
            requestClose("backdrop");
        }
    }


    /* ==========================================
       Component Classes
    ========================================== */

    const modalClassName = [
        "erp-modal",
        `erp-modal--${safeSize}`,
        `erp-modal--${safePlacement}`,
        className,
    ]
        .filter(Boolean)
        .join(" ");


    return (
        <dialog
            id={id}
            ref={dialogRef}
            className={modalClassName}
            aria-modal="true"
            aria-labelledby={
                title ? titleId : undefined
            }
            aria-label={
                title ? undefined : ariaLabel
            }
            aria-describedby={
                description
                    ? descriptionId
                    : undefined
            }
            aria-busy={busy || undefined}
            onCancel={handleCancel}
            onPointerDown={handlePointerDown}
            onClick={handleBackdropClick}
        >

            <div className="erp-modal__panel">

                {(title ||
                    description ||
                    showCloseButton) && (

                        <header className="erp-modal__header">

                            <div className="erp-modal__heading">

                                {title && (
                                    <h2
                                        id={titleId}
                                        className="erp-modal__title"
                                    >
                                        {title}
                                    </h2>
                                )}

                                {description && (
                                    <p
                                        id={descriptionId}
                                        className="erp-modal__description"
                                    >
                                        {description}
                                    </p>
                                )}

                            </div>

                            {showCloseButton && (
                                <button
                                    ref={closeButtonRef}
                                    type="button"
                                    className="erp-modal__close"
                                    disabled={!canClose}
                                    aria-label={closeLabel}
                                    onClick={() =>
                                        requestClose("button")
                                    }
                                >
                                    <X aria-hidden="true" />
                                </button>
                            )}

                        </header>
                    )}

                <div className="erp-modal__content">
                    {children}
                </div>

                {footer != null && (
                    <footer className="erp-modal__footer">
                        {footer}
                    </footer>
                )}

            </div>

        </dialog>
    );
};

export default Modal;