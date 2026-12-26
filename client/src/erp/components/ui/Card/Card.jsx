import "./Card.css";


const VALID_VARIANTS = [
    "default",
    "outlined",
    "elevated",
    "flat",
];

const VALID_PADDING = [
    "none",
    "sm",
    "md",
    "lg",
];


const Card = ({
    children,
    variant = "default",
    padding = "md",
    className = "",
    as: Component = "div",
    ...props
}) => {

    const safeVariant = VALID_VARIANTS.includes(variant)
        ? variant
        : "default";

    const safePadding = VALID_PADDING.includes(padding)
        ? padding
        : "md";

    const cardClassName = [
        "erp-card",
        `erp-card--${safeVariant}`,
        `erp-card--padding-${safePadding}`,
        className,
    ]
        .filter(Boolean)
        .join(" ");

    return (
        <Component
            {...props}
            className={cardClassName}
        >
            {children}
        </Component>
    );
};


export const CardHeader = ({
    children,
    title,
    description,
    action,
    className = "",
    ...props
}) => {
    return (
        <div
            {...props}
            className={[
                "erp-card__header",
                className,
            ]
                .filter(Boolean)
                .join(" ")}
        >

            <div className="erp-card__heading">

                {title && (
                    <h2 className="erp-card__title">
                        {title}
                    </h2>
                )}

                {description && (
                    <p className="erp-card__description">
                        {description}
                    </p>
                )}

                {children}

            </div>

            {action != null && (
                <div className="erp-card__action">
                    {action}
                </div>
            )}

        </div>
    );
};


export const CardContent = ({
    children,
    className = "",
    ...props
}) => {
    return (
        <div
            {...props}
            className={[
                "erp-card__content",
                className,
            ]
                .filter(Boolean)
                .join(" ")}
        >
            {children}
        </div>
    );
};


export const CardFooter = ({
    children,
    className = "",
    ...props
}) => {
    return (
        <div
            {...props}
            className={[
                "erp-card__footer",
                className,
            ]
                .filter(Boolean)
                .join(" ")}
        >
            {children}
        </div>
    );
};


export default Card;