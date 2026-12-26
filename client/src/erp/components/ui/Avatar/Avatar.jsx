import { useState } from "react";
import { UserRound } from "lucide-react";

import "./Avatar.css";


const VALID_SIZES = [
    "xs",
    "sm",
    "md",
    "lg",
    "xl",
    "2xl",
];

const VALID_SHAPES = [
    "circle",
    "rounded",
];

const STATUS_LABELS = {
    online: "Online",
    offline: "Offline",
    busy: "Busy",
    away: "Away",
};


/* ==============================================
   Name Initials
============================================== */

function getInitials(name) {
    if (typeof name !== "string") {
        return "";
    }

    const words = name
        .trim()
        .split(/\s+/)
        .filter(Boolean);

    if (words.length === 0) {
        return "";
    }

    const firstInitial = Array.from(words[0])[0];

    const lastInitial = words.length > 1
        ? Array.from(words[words.length - 1])[0]
        : "";

    return `${firstInitial}${lastInitial}`.toUpperCase();
}


/* ==============================================
   Avatar Color
============================================== */

function getColorIndex(name) {
    const normalizedName = typeof name === "string"
        ? name.trim().toLowerCase()
        : "";

    let hash = 0;

    for (const character of normalizedName) {
        hash = (
            Math.imul(31, hash) +
            character.codePointAt(0)
        ) | 0;
    }

    return (hash >>> 0) % 6;
}


/* ==============================================
   Avatar Image
============================================== */

const AvatarImage = ({
    src,
    initials,
}) => {

    const [hasError, setHasError] = useState(false);

    if (src && !hasError) {
        return (
            <img
                src={src}
                alt=""
                className="erp-avatar__image"
                onError={() => setHasError(true)}
                decoding="async"
                draggable={false}
            />
        );
    }

    if (initials) {
        return (
            <span
                className="erp-avatar__initials"
                aria-hidden="true"
            >
                {initials}
            </span>
        );
    }

    return (
        <UserRound
            className="erp-avatar__fallback-icon"
            aria-hidden="true"
        />
    );
};


/* ==============================================
   Avatar Component
============================================== */

const Avatar = ({
    name = "",
    src,
    alt,
    size = "md",
    shape = "circle",
    status,
    decorative = false,
    className = "",
    ...props
}) => {

    const safeSize = VALID_SIZES.includes(size)
        ? size
        : "md";

    const safeShape = VALID_SHAPES.includes(shape)
        ? shape
        : "circle";

    const safeStatus = Object.hasOwn(
        STATUS_LABELS,
        status
    )
        ? status
        : null;

    const normalizedSrc =
        typeof src === "string" && src.trim()
            ? src.trim()
            : null;

    const initials = getInitials(name);
    const colorIndex = getColorIndex(name);

    const accessibleName =
        alt ||
        (typeof name === "string" && name.trim()) ||
        "User avatar";

    const accessibleLabel = safeStatus
        ? `${accessibleName}, ${STATUS_LABELS[safeStatus]}`
        : accessibleName;

    const avatarClassName = [
        "erp-avatar",
        `erp-avatar--${safeSize}`,
        `erp-avatar--${safeShape}`,
        `erp-avatar--color-${colorIndex}`,
        className,
    ]
        .filter(Boolean)
        .join(" ");

    return (
        <span
            {...props}
            className={avatarClassName}
            role={decorative ? undefined : "img"}
            aria-hidden={decorative || undefined}
            aria-label={
                decorative
                    ? undefined
                    : accessibleLabel
            }
        >

            <span className="erp-avatar__content">

                <AvatarImage
                    key={normalizedSrc || "fallback"}
                    src={normalizedSrc}
                    initials={initials}
                />

            </span>

            {safeStatus && (
                <span
                    className={[
                        "erp-avatar__status",
                        `erp-avatar__status--${safeStatus}`,
                    ].join(" ")}
                    aria-hidden="true"
                />
            )}

        </span>
    );
};

export default Avatar;