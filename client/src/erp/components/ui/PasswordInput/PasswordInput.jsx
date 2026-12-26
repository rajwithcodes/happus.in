import { useState } from "react";

import {
    Eye,
    EyeOff,
    LockKeyhole,
} from "lucide-react";

import Input from "../Input/Input";

import "./PasswordInput.css";


const PasswordInput = ({
    label = "Password",
    name = "password",
    autoComplete = "current-password",
    disabled = false,
    leftIcon = LockKeyhole,
    className = "",
    ...props
}) => {

    const [isVisible, setIsVisible] = useState(false);

    const showPassword = isVisible && !disabled;

    const VisibilityIcon = showPassword
        ? EyeOff
        : Eye;

    const toggleVisibility = () => {
        if (disabled) {
            return;
        }

        setIsVisible((previous) => !previous);
    };

    return (
        <Input
            {...props}
            label={label}
            name={name}
            type={showPassword ? "text" : "password"}
            autoComplete={autoComplete}
            autoCapitalize="none"
            autoCorrect="off"
            spellCheck={false}
            disabled={disabled}
            leftIcon={leftIcon}
            className={[
                "erp-password-input",
                className,
            ]
                .filter(Boolean)
                .join(" ")}
            endAdornment={
                <button
                    type="button"
                    className="
                        erp-password-input__toggle
                    "
                    onClick={toggleVisibility}
                    disabled={disabled}
                    aria-label={
                        showPassword
                            ? "Hide password"
                            : "Show password"
                    }
                >
                    <VisibilityIcon
                        className="
                            erp-password-input__icon
                        "
                        aria-hidden="true"
                    />
                </button>
            }
        />
    );
};

export default PasswordInput;