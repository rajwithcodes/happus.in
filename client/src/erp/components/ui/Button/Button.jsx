import { LoaderCircle } from "lucide-react";

import "./Button.css";


const VALID_VARIANTS = [
    "primary",
    "secondary",
    "outline",
    "ghost",
    "danger",
    "success",
];

const VALID_SIZES = [
    "sm",
    "md",
    "lg",
];


const Button = ({
    children,
    variant = "primary",
    size = "md",
    type = "button",
    loading = false,
    loadingText,
    disabled = false,
    fullWidth = false,
    leftIcon: LeftIcon,
    rightIcon: RightIcon,
    className = "",
    ...props
}) => {

    const safeVariant = VALID_VARIANTS.includes(variant)
        ? variant
        : "primary";

    const safeSize = VALID_SIZES.includes(size)
        ? size
        : "md";

    const isDisabled = disabled || loading;

    const buttonClassName = [
        "erp-button",
        `erp-button--${safeVariant}`,
        `erp-button--${safeSize}`,
        fullWidth && "erp-button--full",
        loading && "erp-button--loading",
        className,
    ]
        .filter(Boolean)
        .join(" ");

    return (
        <button
            {...props}
            type={type}
            className={buttonClassName}
            disabled={isDisabled}
            aria-busy={loading || undefined}
        >

            {loading ? (
                <LoaderCircle
                    className="erp-button__icon erp-animate-spin"
                    aria-hidden="true"
                />
            ) : LeftIcon ? (
                <LeftIcon
                    className="erp-button__icon"
                    aria-hidden="true"
                />
            ) : null}

            <span className="erp-button__label">
                {loading
                    ? loadingText ?? children
                    : children}
            </span>

            {!loading && RightIcon && (
                <RightIcon
                    className="erp-button__icon"
                    aria-hidden="true"
                />
            )}

        </button>
    );
};

export default Button;