import { useId } from "react";

import "./Radio.css";


const Radio = ({
    id,
    label,
    description,
    disabled = false,
    required = false,
    className = "",
    ref,
    "aria-describedby": describedBy,
    ...props
}) => {

    const generatedId = useId();

    const inputId = id || generatedId;
    const descriptionId = `${inputId}-description`;

    const descriptionIds = [
        describedBy,
        description && descriptionId,
    ]
        .filter(Boolean)
        .join(" ") || undefined;

    const fieldClassName = [
        "erp-radio",
        disabled && "erp-radio--disabled",
        className,
    ]
        .filter(Boolean)
        .join(" ");

    return (
        <div className={fieldClassName}>

            <label
                htmlFor={inputId}
                className="erp-radio__label"
            >

                <input
                    {...props}
                    ref={ref}
                    id={inputId}
                    type="radio"
                    disabled={disabled}
                    required={required}
                    aria-describedby={descriptionIds}
                    className="erp-radio__input"
                />

                {label && (
                    <span className="erp-radio__text">
                        {label}
                    </span>
                )}

            </label>

            {description && (
                <p
                    id={descriptionId}
                    className="erp-radio__description"
                >
                    {description}
                </p>
            )}

        </div>
    );
};

export default Radio;