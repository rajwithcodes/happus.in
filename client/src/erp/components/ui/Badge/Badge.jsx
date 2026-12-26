import "./Badge.css";


const VALID_VARIANTS = [
    "neutral",
    "brand",
    "success",
    "warning",
    "danger",
    "info",
];

const VALID_SIZES = [
    "sm",
    "md",
    "lg",
];


const Badge = ({
    children,
    variant = "neutral",
    size = "md",
    dot = false,
    icon: Icon,
    className = "",
    ...props
}) => {

    const safeVariant = VALID_VARIANTS.includes(variant)
        ? variant
        : "neutral";

    const safeSize = VALID_SIZES.includes(size)
        ? size
        : "md";

    const badgeClassName = [
        "erp-badge",
        `erp-badge--${safeVariant}`,
        `erp-badge--${safeSize}`,
        className,
    ]
        .filter(Boolean)
        .join(" ");

    return (
        <span
            {...props}
            className={badgeClassName}
        >

            {Icon ? (
                <Icon
                    className="erp-badge__icon"
                    aria-hidden="true"
                />
            ) : dot ? (
                <span
                    className="erp-badge__dot"
                    aria-hidden="true"
                />
            ) : null}

            <span className="erp-badge__label">
                {children}
            </span>

        </span>
    );
};

export default Badge;