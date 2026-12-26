import { useId } from "react";
import { CircleAlert } from "lucide-react";

import "./Input.css";


const VALID_SIZES = [
    "sm",
    "md",
    "lg",
];


const Input = ({
    id,
    label,
    type = "text",
    size = "md",
    error,
    helperText,
    required = false,
    disabled = false,
    readOnly = false,
    leftIcon: LeftIcon,
    rightIcon: RightIcon,
    endAdornment,
    className = "",
    inputClassName = "",
    ref,
    "aria-describedby": describedBy,
    "aria-invalid": ariaInvalid,
    ...props
}) => {

    const generatedId = useId();

    const inputId = id || generatedId;
    const helperId = `${inputId}-helper`;
    const errorId = `${inputId}-error`;

    const hasError = Boolean(error);

    const safeSize = VALID_SIZES.includes(size)
        ? size
        : "md";

    const descriptionIds = [
        describedBy,
        helperText && helperId,
        hasError && errorId,
    ]
        .filter(Boolean)
        .join(" ") || undefined;

    const fieldClassName = [
        "erp-input",
        `erp-input--${safeSize}`,
        hasError && "erp-input--error",
        disabled && "erp-input--disabled",
        readOnly && "erp-input--readonly",
        className,
    ]
        .filter(Boolean)
        .join(" ");

    return (
        <div className={fieldClassName}>

            {label && (
                <label
                    htmlFor={inputId}
                    className="erp-input__label"
                >
                    {label}

                    {required && (
                        <span
                            className="erp-input__required"
                            aria-hidden="true"
                        >
                            *
                        </span>
                    )}
                </label>
            )}

            <div className="erp-input__control">

                {LeftIcon && (
                    <LeftIcon
                        className="erp-input__icon"
                        aria-hidden="true"
                    />
                )}

                <input
                    {...props}
                    ref={ref}
                    id={inputId}
                    type={type}
                    required={required}
                    disabled={disabled}
                    readOnly={readOnly}
                    aria-invalid={
                        hasError ? true : ariaInvalid
                    }
                    aria-describedby={descriptionIds}
                    className={[
                        "erp-input__element",
                        inputClassName,
                    ]
                        .filter(Boolean)
                        .join(" ")}
                />

                {hasError ? (
                    <CircleAlert
                        className="
            erp-input__icon
            erp-input__error-icon
        "
                        aria-hidden="true"
                    />
                ) : RightIcon ? (
                    <RightIcon
                        className="erp-input__icon"
                        aria-hidden="true"
                    />
                ) : null}

                {endAdornment && (
                    <span className="erp-input__adornment">
                        {endAdornment}
                    </span>
                )}

            </div>

            {helperText && (
                <p
                    id={helperId}
                    className="erp-input__helper"
                >
                    {helperText}
                </p>
            )}

            {hasError && (
                <p
                    id={errorId}
                    className="erp-input__error"
                    role="alert"
                >
                    {error}
                </p>
            )}

        </div>
    );
};

export default Input;