import "./Skeleton.css";


const VALID_VARIANTS = [
    "text",
    "rectangular",
    "rounded",
    "circular",
];

const VALID_ANIMATIONS = [
    "shimmer",
    "pulse",
    "none",
];


const Skeleton = ({
    variant = "text",
    animation = "shimmer",
    width,
    height,
    className = "",
    style,
    ...props
}) => {

    const safeVariant = VALID_VARIANTS.includes(variant)
        ? variant
        : "text";

    const safeAnimation = VALID_ANIMATIONS.includes(animation)
        ? animation
        : "shimmer";

    const skeletonClassName = [
        "erp-skeleton",
        `erp-skeleton--${safeVariant}`,
        `erp-skeleton--${safeAnimation}`,
        className,
    ]
        .filter(Boolean)
        .join(" ");

    return (
        <span
            {...props}
            className={skeletonClassName}
            style={{
                ...style,
                ...(width != null ? { width } : {}),
                ...(height != null ? { height } : {}),
            }}
            aria-hidden="true"
        />
    );
};


/* ==============================================
   Multiple Text Lines
============================================== */

export const SkeletonText = ({
    lines = 3,
    animation = "shimmer",
    className = "",
}) => {

    const safeLines = Number.isInteger(lines)
        ? Math.min(Math.max(lines, 1), 20)
        : 3;

    return (
        <div
            className={[
                "erp-skeleton-text",
                className,
            ]
                .filter(Boolean)
                .join(" ")}
            aria-hidden="true"
        >

            {Array.from(
                { length: safeLines },
                (_, index) => (
                    <Skeleton
                        key={index}
                        variant="text"
                        animation={animation}
                        width={
                            index === safeLines - 1 &&
                                safeLines > 1
                                ? "65%"
                                : "100%"
                        }
                    />
                )
            )}

        </div>
    );
};


/* ==============================================
   Skeleton Group
============================================== */

export const SkeletonGroup = ({
    children,
    label = "Loading content...",
    className = "",
    ...props
}) => {

    return (
        <div
            {...props}
            className={[
                "erp-skeleton-group",
                className,
            ]
                .filter(Boolean)
                .join(" ")}
            role="status"
        >

            <span className="erp-skeleton__sr-only">
                {label}
            </span>

            <div
                className="erp-skeleton-group__content"
                aria-hidden="true"
            >
                {children}
            </div>

        </div>
    );
};

export default Skeleton;