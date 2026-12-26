import { useId } from "react";

import "./Checkbox.css";


const Checkbox = ({
    id,
    label,
    description,
    error,
    disabled = false,
    required = false,
    className = "",
    ref,
    "aria-describedby": describedBy,
    "aria-invalid": ariaInvalid,
    ...props
}) => {

    const generatedId = useId();

    const inputId = id || generatedId;
    const descriptionId = `${inputId}-description`;
    const errorId = `${inputId}-error`;

    const descriptionIds = [
        describedBy,
        description && descriptionId,
        error && errorId,
    ]
        .filter(Boolean)
        .join(" ") || undefined;

    const fieldClassName = [
        "erp-checkbox",
        disabled && "erp-checkbox--disabled",
        error && "erp-checkbox--error",
        className,
    ]
        .filter(Boolean)
        .join(" ");

    return (
        <div className={fieldClassName}>

            <label
                htmlFor={inputId}
                className="erp-checkbox__label"
            >

                <input
                    {...props}
                    ref={ref}
                    id={inputId}
                    type="checkbox"
                    disabled={disabled}
                    required={required}
                    aria-invalid={
                        error ? true : ariaInvalid
                    }
                    aria-describedby={descriptionIds}
                    className="erp-checkbox__input"
                />

                {label && (
                    <span className="erp-checkbox__text">
                        {label}

                        {required && (
                            <span
                                className="erp-checkbox__required"
                                aria-hidden="true"
                            >
                                {" *"}
                            </span>
                        )}
                    </span>
                )}

            </label>

            {description && (
                <p
                    id={descriptionId}
                    className="erp-checkbox__description"
                >
                    {description}
                </p>
            )}

            {error && (
                <p
                    id={errorId}
                    className="erp-checkbox__error"
                    role="alert"
                >
                    {error}
                </p>
            )}

        </div>
    );
};

export default Checkbox;