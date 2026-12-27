import {
    useState,
    useRef,
    useId,
    useEffect,
    useLayoutEffect,
    useCallback,
    cloneElement,
    isValidElement,
} from "react";

import { createPortal } from "react-dom";

import "./Tooltip.css";


const VALID_PLACEMENTS = [
    "top",
    "bottom",
    "left",
    "right",
];

const VIEWPORT_PADDING = 8;

const OPPOSITE_PLACEMENTS = {
    top: "bottom",
    bottom: "top",
    left: "right",
    right: "left",
};


/* ==============================================
   Position Calculation
============================================== */

function calculatePosition(
    trigger,
    tooltip,
    placement,
    offset
) {

    const triggerRect =
        trigger.getBoundingClientRect();

    const tooltipRect =
        tooltip.getBoundingClientRect();

    const viewportWidth =
        document.documentElement.clientWidth;

    const viewportHeight =
        document.documentElement.clientHeight;

    const availableSpace = {
        top:
            triggerRect.top -
            VIEWPORT_PADDING,

        bottom:
            viewportHeight -
            triggerRect.bottom -
            VIEWPORT_PADDING,

        left:
            triggerRect.left -
            VIEWPORT_PADDING,

        right:
            viewportWidth -
            triggerRect.right -
            VIEWPORT_PADDING,
    };

    function requiredSpace(side) {

        return (
            side === "top" ||
                side === "bottom"
                ? tooltipRect.height
                : tooltipRect.width
        ) + offset;
    }

    const candidates = [
        placement,
        OPPOSITE_PLACEMENTS[placement],
        ...VALID_PLACEMENTS.filter(
            (side) =>
                side !== placement &&
                side !== OPPOSITE_PLACEMENTS[placement]
        ),
    ];

    const resolvedPlacement =
        candidates.find(
            (side) =>
                availableSpace[side] >=
                requiredSpace(side)
        ) ??
        candidates.reduce(
            (best, side) =>
                availableSpace[side] -
                    requiredSpace(side) >
                    availableSpace[best] -
                    requiredSpace(best)
                    ? side
                    : best
        );

    let top;
    let left;

    switch (resolvedPlacement) {

        case "bottom":

            top =
                triggerRect.bottom +
                offset;

            left =
                triggerRect.left +
                (
                    triggerRect.width -
                    tooltipRect.width
                ) / 2;

            break;

        case "left":

            top =
                triggerRect.top +
                (
                    triggerRect.height -
                    tooltipRect.height
                ) / 2;

            left =
                triggerRect.left -
                tooltipRect.width -
                offset;

            break;

        case "right":

            top =
                triggerRect.top +
                (
                    triggerRect.height -
                    tooltipRect.height
                ) / 2;

            left =
                triggerRect.right +
                offset;

            break;

        default:

            top =
                triggerRect.top -
                tooltipRect.height -
                offset;

            left =
                triggerRect.left +
                (
                    triggerRect.width -
                    tooltipRect.width
                ) / 2;
    }

    top = Math.max(
        VIEWPORT_PADDING,
        Math.min(
            top,
            viewportHeight -
            tooltipRect.height -
            VIEWPORT_PADDING
        )
    );

    left = Math.max(
        VIEWPORT_PADDING,
        Math.min(
            left,
            viewportWidth -
            tooltipRect.width -
            VIEWPORT_PADDING
        )
    );

    return {
        top,
        left,
    };
}


/* ==============================================
   Tooltip Component
============================================== */

const Tooltip = ({
    content,
    children,

    placement = "top",

    delay = 350,
    hideDelay = 150,
    offset = 8,

    disabled = false,

    className = "",
}) => {

    const tooltipId = useId();

    const triggerRef = useRef(null);
    const tooltipRef = useRef(null);

    const timerRef = useRef(null);

    const triggerHoveredRef = useRef(false);
    const tooltipHoveredRef = useRef(false);
    const focusedRef = useRef(false);
    const dismissedRef = useRef(false);

    const [open, setOpen] = useState(false);

    const [position, setPosition] =
        useState(null);

    const [portalTarget, setPortalTarget] =
        useState(null);

    const safePlacement =
        VALID_PLACEMENTS.includes(placement)
            ? placement
            : "top";

    const safeDelay =
        Number.isFinite(delay)
            ? Math.min(Math.max(delay, 0), 3000)
            : 350;

    const safeHideDelay =
        Number.isFinite(hideDelay)
            ? Math.min(
                Math.max(hideDelay, 100),
                1000
            )
            : 150;

    const safeOffset =
        Number.isFinite(offset)
            ? Math.min(Math.max(offset, 4), 24)
            : 8;

    const enabled =
        !disabled &&
        typeof content === "string" &&
        content.trim().length > 0;

    /* ==========================================
Reset Disabled Tooltip State
========================================== */

    if (!enabled && (open || position !== null || portalTarget !== null)) {

        setOpen(false);

        setPosition(null);

        setPortalTarget(null);

    }


    /* ==========================================
       Timer Management
    ========================================== */

    const clearTimer = useCallback(() => {

        if (timerRef.current !== null) {

            window.clearTimeout(
                timerRef.current
            );

            timerRef.current = null;
        }

    }, []);


    const showTooltip = useCallback(
        (wait = safeDelay) => {

            if (
                !enabled ||
                dismissedRef.current
            ) {
                return;
            }

            clearTimer();

            const show = () => {

                timerRef.current = null;

                const trigger =
                    triggerRef.current;

                if (!trigger) {
                    return;
                }

                const target =
                    trigger.closest("dialog[open]") ??
                    trigger.closest(".erp-root");

                if (!target) {
                    return;
                }

                setPortalTarget(target);

                setOpen(true);
            };

            if (wait === 0) {
                show();
                return;
            }

            timerRef.current =
                window.setTimeout(show, wait);

        },
        [enabled, safeDelay, clearTimer]
    );


    const closeTooltip = useCallback(() => {

        clearTimer();

        setOpen(false);
        setPosition(null);

    }, [clearTimer]);


    const scheduleHide = useCallback(() => {

        clearTimer();

        if (
            triggerHoveredRef.current ||
            tooltipHoveredRef.current ||
            focusedRef.current
        ) {
            return;
        }

        dismissedRef.current = false;

        timerRef.current =
            window.setTimeout(
                closeTooltip,
                safeHideDelay
            );

    }, [
        clearTimer,
        closeTooltip,
        safeHideDelay,
    ]);


    /* ==========================================
       Position Updates
    ========================================== */

    useLayoutEffect(() => {

        if (
            !open ||
            !enabled ||
            !portalTarget
        ) {
            return;
        }

        let frameId = null;

        function updatePosition() {

            const trigger =
                triggerRef.current;

            const tooltip =
                tooltipRef.current;

            if (!trigger || !tooltip) {
                return;
            }

            setPosition(
                calculatePosition(
                    trigger,
                    tooltip,
                    safePlacement,
                    safeOffset
                )
            );
        }

        function scheduleUpdate() {

            if (frameId !== null) {
                return;
            }

            frameId =
                window.requestAnimationFrame(() => {

                    frameId = null;

                    updatePosition();
                });
        }

        updatePosition();

        window.addEventListener(
            "resize",
            scheduleUpdate
        );

        window.addEventListener(
            "scroll",
            scheduleUpdate,
            true
        );

        const observer =
            typeof ResizeObserver !== "undefined"
                ? new ResizeObserver(scheduleUpdate)
                : null;

        if (triggerRef.current) {
            observer?.observe(triggerRef.current);
        }

        if (tooltipRef.current) {
            observer?.observe(tooltipRef.current);
        }

        return () => {

            window.removeEventListener(
                "resize",
                scheduleUpdate
            );

            window.removeEventListener(
                "scroll",
                scheduleUpdate,
                true
            );

            observer?.disconnect();

            if (frameId !== null) {
                window.cancelAnimationFrame(frameId);
            }
        };

    }, [
        open,
        enabled,
        portalTarget,
        safePlacement,
        safeOffset,
        content,
    ]);


    /* ==========================================
       Escape Key Dismissal
    ========================================== */

    useEffect(() => {

        if (!open || !enabled) {
            return;
        }

        function handleKeyDown(event) {

            if (event.key === "Escape") {

                dismissedRef.current = true;
                tooltipHoveredRef.current = false;

                closeTooltip();

                event.preventDefault();
                event.stopPropagation();
            }
        }

        document.addEventListener(
            "keydown",
            handleKeyDown,
            true
        );

        return () => {

            document.removeEventListener(
                "keydown",
                handleKeyDown,
                true
            );
        };

    }, [open, enabled, closeTooltip]);


    /* ==========================================
    Lifecycle Cleanup
 ========================================== */

    useEffect(() => {

        if (!enabled) {

            clearTimer();

            triggerHoveredRef.current = false;

            tooltipHoveredRef.current = false;

            focusedRef.current = false;

            dismissedRef.current = false;

        }

        return clearTimer;

    }, [clearTimer, enabled]);


    /* ==========================================
       Trigger Event Handlers
    ========================================== */

    function handlePointerEnter(event) {

        if (event.pointerType === "touch") {
            return;
        }

        triggerHoveredRef.current = true;

        showTooltip();
    }


    function handlePointerLeave() {

        triggerHoveredRef.current = false;

        scheduleHide();
    }


    function handleFocus() {

        focusedRef.current = true;

        showTooltip(0);
    }


    function handleBlur(event) {

        if (
            event.currentTarget.contains(
                event.relatedTarget
            )
        ) {
            return;
        }

        focusedRef.current = false;

        scheduleHide();
    }


    /* ==========================================
       Accessible Trigger
    ========================================== */

    const describedBy = isValidElement(children)
        ? [
            children.props["aria-describedby"],
            enabled && open
                ? tooltipId
                : null,
        ]
            .filter(Boolean)
            .join(" ")
        : undefined;

    const trigger = isValidElement(children)
        ? cloneElement(children, {
            "aria-describedby":
                describedBy || undefined,
        })
        : children;


    return (
        <>
            <span
                ref={triggerRef}
                className={[
                    "erp-tooltip-trigger",
                    className,
                ]
                    .filter(Boolean)
                    .join(" ")}
                onPointerEnter={handlePointerEnter}
                onPointerLeave={handlePointerLeave}
                onFocus={handleFocus}
                onBlur={handleBlur}
            >
                {trigger}
            </span>

            {enabled &&
                open &&
                portalTarget &&
                createPortal(

                    <div
                        ref={tooltipRef}
                        id={tooltipId}
                        role="tooltip"
                        className="erp-tooltip"
                        style={{
                            top: position?.top ?? 0,
                            left: position?.left ?? 0,
                            visibility: position
                                ? "visible"
                                : "hidden",
                        }}
                        onPointerEnter={() => {

                            tooltipHoveredRef.current = true;

                            clearTimer();
                        }}
                        onPointerLeave={() => {

                            tooltipHoveredRef.current = false;

                            scheduleHide();
                        }}
                    >
                        {content}
                    </div>,

                    portalTarget
                )
            }
        </>
    );
};

export default Tooltip;