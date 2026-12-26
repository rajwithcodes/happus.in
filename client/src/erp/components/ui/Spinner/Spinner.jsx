import { LoaderCircle } from "lucide-react";

import "./Spinner.css";


const VALID_SIZES = [
    "xs",
    "sm",
    "md",
    "lg",
    "xl",
];

const VALID_VARIANTS = [
    "brand",
    "neutral",
    "inverse",
    "current",
];


const Spinner = ({
    size = "md",
    variant = "brand",
    label = "Loading...",
    showLabel = false,
    centered = false,
    decorative = false,
    className = "",
    ...props
}) => {

    const safeSize = VALID_SIZES.includes(size)
        ? size
        : "md";

    const safeVariant = VALID_VARIANTS.includes(variant)
        ? variant
        : "brand";

    const spinnerClassName = [
        "erp-spinner",
        `erp-spinner--${safeSize}`,
        `erp-spinner--${safeVariant}`,
        centered && "erp-spinner--centered",
        className,
    ]
        .filter(Boolean)
        .join(" ");

    return (
        <span
            {...props}
            className={spinnerClassName}
            role={decorative ? undefined : "status"}
            aria-hidden={decorative || undefined}
        >

            <LoaderCircle
                className="erp-spinner__icon"
                aria-hidden="true"
            />

            {!decorative && (
                <span
                    className={
                        showLabel
                            ? "erp-spinner__label"
                            : "erp-spinner__sr-only"
                    }
                >
                    {label}
                </span>
            )}

        </span>
    );
};

export default Spinner;