import { useId } from "react";

import {
    ChevronDown,
    CircleAlert,
} from "lucide-react";

import "./Select.css";


const VALID_SIZES = [
    "sm",
    "md",
    "lg",
];


const Select = ({
    id,
    label,
    options = [],
    placeholder = "Select an option",
    size = "md",
    error,
    helperText,
    required = false,
    disabled = false,
    leftIcon: LeftIcon,
    className = "",
    ref,
    value,
    defaultValue,
    "aria-describedby": describedBy,
    "aria-invalid": ariaInvalid,
    ...props
}) => {

    const generatedId = useId();

    const selectId = id || generatedId;
    const helperId = `${selectId}-helper`;
    const errorId = `${selectId}-error`;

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
        "erp-select",
        `erp-select--${safeSize}`,
        hasError && "erp-select--error",
        disabled && "erp-select--disabled",
        className,
    ]
        .filter(Boolean)
        .join(" ");

    const selectionProps = value !== undefined
        ? { value }
        : { defaultValue: defaultValue ?? "" };

    return (
        <div className={fieldClassName}>

            {label && (
                <label
                    htmlFor={selectId}
                    className="erp-select__label"
                >
                    {label}

                    {required && (
                        <span
                            className="erp-select__required"
                            aria-hidden="true"
                        >
                            *
                        </span>
                    )}
                </label>
            )}

            <div className="erp-select__control">

                {LeftIcon && (
                    <LeftIcon
                        className="erp-select__leading-icon"
                        aria-hidden="true"
                    />
                )}

                <select
                    {...props}
                    {...selectionProps}
                    ref={ref}
                    id={selectId}
                    required={required}
                    disabled={disabled}
                    aria-invalid={
                        hasError ? true : ariaInvalid
                    }
                    aria-describedby={descriptionIds}
                    className={[
                        "erp-select__element",
                        LeftIcon &&
                        "erp-select__element--with-icon",
                    ]
                        .filter(Boolean)
                        .join(" ")}
                >

                    <option
                        value=""
                        disabled={required}
                    >
                        {placeholder}
                    </option>

                    {options.map((option) => (
                        <option
                            key={String(option.value)}
                            value={option.value}
                            disabled={option.disabled}
                        >
                            {option.label}
                        </option>
                    ))}

                </select>

                <div
                    className="erp-select__indicators"
                    aria-hidden="true"
                >

                    {hasError && (
                        <CircleAlert
                            className="erp-select__error-icon"
                        />
                    )}

                    <ChevronDown
                        className="erp-select__chevron"
                    />

                </div>

            </div>

            {helperText && (
                <p
                    id={helperId}
                    className="erp-select__helper"
                >
                    {helperText}
                </p>
            )}

            {hasError && (
                <p
                    id={errorId}
                    className="erp-select__error"
                    role="alert"
                >
                    {error}
                </p>
            )}

        </div>
    );
};

export default Select;