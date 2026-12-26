import "./FeedbackState.css";


const VALID_VARIANTS = [
    "neutral",
    "danger",
    "warning",
    "info",
];

const VALID_SIZES = [
    "sm",
    "md",
    "lg",
];


const FeedbackState = ({
    icon: Icon,
    title,
    description,
    action,
    secondaryAction,
    children,

    variant = "neutral",
    size = "md",

    bordered = false,
    fullHeight = false,

    announcement,
    className = "",
}) => {

    const safeVariant = VALID_VARIANTS.includes(
        variant
    )
        ? variant
        : "neutral";

    const safeSize = VALID_SIZES.includes(size)
        ? size
        : "md";

    const feedbackClassName = [
        "erp-feedback-state",

        `erp-feedback-state--${safeVariant}`,

        `erp-feedback-state--${safeSize}`,

        bordered &&
        "erp-feedback-state--bordered",

        fullHeight &&
        "erp-feedback-state--full-height",

        className,
    ]
        .filter(Boolean)
        .join(" ");


    return (
        <div className={feedbackClassName}>

            {Icon && (
                <div className="erp-feedback-state__icon-wrapper">

                    <Icon
                        className="erp-feedback-state__icon"
                        aria-hidden="true"
                    />

                </div>
            )}

            <div
                className="erp-feedback-state__message"
                role={announcement}
                aria-atomic={
                    announcement
                        ? true
                        : undefined
                }
            >

                {title && (
                    <h2 className="erp-feedback-state__title">
                        {title}
                    </h2>
                )}

                {description && (
                    <p className="erp-feedback-state__description">
                        {description}
                    </p>
                )}

            </div>

            {children != null && (
                <div className="erp-feedback-state__content">
                    {children}
                </div>
            )}

            {(action != null ||
                secondaryAction != null) && (

                    <div className="erp-feedback-state__actions">

                        {action}

                        {secondaryAction}

                    </div>

                )}

        </div>
    );
};

export default FeedbackState;