import Modal from "../Modal/Modal";

import "./Drawer.css";


const VALID_SIDES = [
    "left",
    "right",
    "bottom",
];

const VALID_SIZES = [
    "sm",
    "md",
    "lg",
    "xl",
    "full",
];


const Drawer = ({
    side = "right",
    size = "md",
    closeOnBackdrop = false,
    className = "",
    ...props
}) => {

    const safeSide = VALID_SIDES.includes(side)
        ? side
        : "right";

    const safeSize = VALID_SIZES.includes(size)
        ? size
        : "md";

    const drawerClassName = [
        "erp-drawer",
        `erp-drawer--${safeSide}`,
        `erp-drawer--${safeSize}`,
        className,
    ]
        .filter(Boolean)
        .join(" ");

    return (
        <Modal
            {...props}
            size={safeSize}
            placement={safeSide}
            closeOnBackdrop={closeOnBackdrop}
            className={drawerClassName}
        />
    );
};

export default Drawer;