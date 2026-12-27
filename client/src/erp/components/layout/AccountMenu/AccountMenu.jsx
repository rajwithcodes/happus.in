import {
    useState,
    useEffect,
    useRef,
    useId,
} from "react";

import {
    ChevronDown,
    LogOut,
    MonitorSmartphone,
    ShieldCheck,
} from "lucide-react";

import { useAuth } from "../../../hooks/useAuth";

import Avatar from "../../ui/Avatar/Avatar";
import Modal from "../../ui/Modal/Modal";

import "./AccountMenu.css";


/* ==============================================
   Role Display Formatting
============================================== */

function formatRole(role) {

    return role
        .toLowerCase()
        .split("_")
        .map(
            (word) =>
                word.charAt(0).toUpperCase() +
                word.slice(1)
        )
        .join(" ");

}


/* ==============================================
   Account Menu
============================================== */

export default function AccountMenu() {

    const {
        user,
        logout,
        logoutAll,
        isBusy,
    } = useAuth();

    const [open, setOpen] = useState(false);

    const [confirmation, setConfirmation] =
        useState(null);

    const menuRef = useRef(null);
    const triggerRef = useRef(null);
    const cancelRef = useRef(null);

    const operationRef = useRef(false);

    const menuId = useId();


    /* ==========================================
       Outside Click & Keyboard Dismissal
    ========================================== */

    useEffect(() => {

        if (!open) {
            return;
        }

        function handlePointerDown(event) {

            if (!menuRef.current?.contains(event.target)) {
                setOpen(false);
            }

        }

        function handleKeyDown(event) {

            if (event.key === "Escape") {

                event.preventDefault();

                setOpen(false);

                triggerRef.current?.focus();

            }

        }

        document.addEventListener(
            "pointerdown",
            handlePointerDown
        );

        document.addEventListener(
            "keydown",
            handleKeyDown
        );

        return () => {

            document.removeEventListener(
                "pointerdown",
                handlePointerDown
            );

            document.removeEventListener(
                "keydown",
                handleKeyDown
            );

        };

    }, [open]);


    /* ==========================================
       Account Identity
    ========================================== */

    if (!user) {
        return null;
    }

    const roles = Array.isArray(user.roles)
        ? user.roles
            .filter((role) => typeof role === "string")
            .map(formatRole)
        : [];

    const roleLabel = roles.length
        ? roles.join(", ")
        : "Staff";


    /* ==========================================
       Sign-out Confirmation
    ========================================== */

    function requestLogout(type) {

        if (isBusy || operationRef.current) {
            return;
        }

        setOpen(false);

        triggerRef.current?.focus();

        setConfirmation(type);

    }

    function closeConfirmation() {

        if (!isBusy && !operationRef.current) {
            setConfirmation(null);
        }

    }


    /* ==========================================
       Secure Session Termination
    ========================================== */

    async function handleLogout() {

        if (
            !confirmation ||
            isBusy ||
            operationRef.current
        ) {
            return;
        }

        operationRef.current = true;

        try {

            if (confirmation === "all") {

                await logoutAll();

            } else {

                await logout();

            }

        } catch {

            // AuthProvider clears local authentication
            // and records a safe error message.
            // Existing route guards handle redirection.

        } finally {

            operationRef.current = false;

        }

    }

    const isAllDevices = confirmation === "all";


    /* ==========================================
       Account Interface
    ========================================== */

    return (

        <div
            ref={menuRef}
            className="erp-account-menu"
            onBlur={(event) => {

                if (
                    !event.currentTarget.contains(
                        event.relatedTarget
                    )
                ) {
                    setOpen(false);
                }

            }}
        >

            <button

                ref={triggerRef}

                type="button"

                className="erp-account-menu__trigger"

                aria-label={`Account options for ${user.name}`}

                aria-expanded={open}

                aria-controls={menuId}

                disabled={isBusy}

                onClick={() => setOpen((current) => !current)}

            >

                <Avatar
                    name={user.name}
                    size="md"
                    decorative
                />

                <span className="erp-account-menu__identity">

                    <span className="erp-account-menu__name">
                        {user.name}
                    </span>

                    <span className="erp-account-menu__role">
                        {roleLabel}
                    </span>

                </span>

                <ChevronDown

                    size={16}

                    aria-hidden="true"

                    className={[
                        "erp-account-menu__chevron",
                        open && "erp-account-menu__chevron--open",
                    ].filter(Boolean).join(" ")}

                />

            </button>


            <div

                id={menuId}

                className="erp-account-menu__dropdown"

                hidden={!open}

            >

                <div className="erp-account-menu__profile">

                    <Avatar
                        name={user.name}
                        size="lg"
                        decorative
                    />

                    <div className="erp-account-menu__profile-details">

                        <strong>{user.name}</strong>

                        <span>@{user.username}</span>

                    </div>

                </div>


                <div className="erp-account-menu__roles">

                    <ShieldCheck
                        size={16}
                        aria-hidden="true"
                    />

                    <span>{roleLabel}</span>

                </div>


                <div className="erp-account-menu__divider" />


                <div className="erp-account-menu__actions">

                    <button

                        type="button"

                        className="erp-account-menu__action"

                        disabled={isBusy}

                        onClick={() => requestLogout("all")}

                    >

                        <MonitorSmartphone
                            size={18}
                            aria-hidden="true"
                        />

                        <span>Sign out all devices</span>

                    </button>


                    <button

                        type="button"

                        className="erp-account-menu__action erp-account-menu__action--danger"

                        disabled={isBusy}

                        onClick={() => requestLogout("current")}

                    >

                        <LogOut
                            size={18}
                            aria-hidden="true"
                        />

                        <span>Sign out</span>

                    </button>

                </div>

            </div>


            <Modal

                open={confirmation !== null}

                onClose={closeConfirmation}

                title={
                    isAllDevices
                        ? "Sign out all devices?"
                        : "Sign out?"
                }

                size="sm"

                busy={isBusy}

                initialFocusRef={cancelRef}

                footer={

                    <div className="erp-account-menu__confirmation-actions">

                        <button

                            ref={cancelRef}

                            type="button"

                            className="erp-account-menu__cancel"

                            disabled={isBusy}

                            onClick={closeConfirmation}

                        >
                            Cancel
                        </button>

                        <button

                            type="button"

                            className="erp-account-menu__confirm"

                            disabled={isBusy}

                            onClick={handleLogout}

                        >

                            {isBusy
                                ? "Signing out..."
                                : "Sign out"}

                        </button>

                    </div>

                }

            >

                <p className="erp-account-menu__confirmation-text">

                    {isAllDevices

                        ? "This will request termination of your active sessions across all devices, including this device. You will need to sign in again."

                        : "You will be signed out of this device and will need to sign in again to access the workspace."

                    }

                </p>

            </Modal>

        </div>

    );

}