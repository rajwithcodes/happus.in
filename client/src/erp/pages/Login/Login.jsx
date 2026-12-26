import {
    useState,
    useRef,
} from "react";

import {
    UserRound,
    ArrowRight,
    ShieldCheck,
    LayoutDashboard,
    CookingPot,
    ReceiptIndianRupee,
    CircleHelp,
} from "lucide-react";

import Input from "../../components/ui/Input/Input";
import PasswordInput from "../../components/ui/PasswordInput/PasswordInput";
import Button from "../../components/ui/Button/Button";
import Alert from "../../components/ui/Alert/Alert";

import "./Login.css";


const WORKSPACE_FEATURES = [
    {
        icon: CookingPot,
        title: "Restaurant Operations",
        description: "Orders, tables and kitchen management",
    },
    {
        icon: ReceiptIndianRupee,
        title: "Billing & Inventory",
        description: "Manage transactions and restaurant stock",
    },
    {
        icon: LayoutDashboard,
        title: "Business Intelligence",
        description: "Track performance and manage your team",
    },
];


const INITIAL_FORM = {
    username: "",
    password: "",
};


const USERNAME_PATTERN = /^[a-z0-9._-]{3,50}$/i;


/* ==============================================
   Login Form Validation
============================================== */

function validateLoginForm(values) {

    const errors = {};

    const username = values.username.trim();

    if (!username) {

        errors.username =
            "Username is required.";

    } else if (!USERNAME_PATTERN.test(username)) {

        errors.username =
            "Enter a valid username (3–50 characters).";
    }

    if (!values.password) {

        errors.password =
            "Password is required.";

    } else if (
        new TextEncoder()
            .encode(values.password)
            .length > 72
    ) {

        errors.password =
            "Password exceeds the supported length.";
    }

    return errors;
}


/* ==============================================
   Staff Login Page
============================================== */

const Login = () => {

    const [form, setForm] =
        useState(INITIAL_FORM);

    const [errors, setErrors] =
        useState({});

    const [formError, setFormError] =
        useState("");

    const usernameRef = useRef(null);
    const passwordRef = useRef(null);


    /* ==========================================
       Input Handler
    ========================================== */

    function handleChange(event) {

        const {
            name,
            value,
        } = event.target;

        setForm((current) => ({
            ...current,
            [name]: value,
        }));

        setErrors((current) => {

            if (!current[name]) {
                return current;
            }

            return {
                ...current,
                [name]: undefined,
            };
        });

        if (formError) {
            setFormError("");
        }
    }


    /* ==========================================
       Form Submission
    ========================================== */

    function handleSubmit(event) {

        event.preventDefault();

        setFormError("");

        const validationErrors =
            validateLoginForm(form);

        setErrors(validationErrors);

        if (
            Object.keys(validationErrors).length > 0
        ) {

            if (validationErrors.username) {

                usernameRef.current?.focus();

            } else if (validationErrors.password) {

                passwordRef.current?.focus();
            }

            return;
        }

        /*
         * Authentication will be connected
         * during the next development phase.
         *
         * No simulated authentication.
         * No hardcoded credentials.
         * No client-side session creation.
         */

        setFormError(
            "Staff authentication is not connected yet."
        );

        setForm((current) => ({
            ...current,
            password: "",
        }));
    }


    return (
        <main className="erp-login">

            {/* ==================================
                Branding Panel
            ================================== */}

            <aside
                className="erp-login__branding"
                aria-label="About HAPPUS Workspace"
            >

                <div
                    className="erp-login__decoration"
                    aria-hidden="true"
                />

                <header className="erp-login__brand-header">

                    <img
                        src="/images/brand/happus-logo.webp"
                        alt="HAPPUS"
                        className="erp-login__logo"
                        width="160"
                        height="80"
                        decoding="async"
                    />

                    <span className="erp-login__brand-label">
                        RESTAURANT WORKSPACE
                    </span>

                </header>


                <div className="erp-login__brand-content">

                    <span className="erp-login__brand-eyebrow">

                        <span aria-hidden="true" />

                        BUILT FOR RESTAURANT TEAMS

                    </span>

                    <h2 className="erp-login__brand-title">

                        Great service.

                        <span>
                            Better operations.
                        </span>

                    </h2>

                    <p className="erp-login__brand-description">

                        Your entire restaurant,
                        connected in one workspace.

                        Simplify everyday operations
                        and focus on what matters.

                    </p>


                    <ul className="erp-login__features">

                        {WORKSPACE_FEATURES.map(
                            ({
                                icon: Icon,
                                title,
                                description,
                            }) => (

                                <li
                                    key={title}
                                    className="erp-login__feature"
                                >

                                    <div className="erp-login__feature-icon">

                                        <Icon
                                            size={21}
                                            strokeWidth={1.7}
                                            aria-hidden="true"
                                        />

                                    </div>

                                    <div className="erp-login__feature-text">

                                        <strong>
                                            {title}
                                        </strong>

                                        <p>
                                            {description}
                                        </p>

                                    </div>

                                </li>
                            )
                        )}

                    </ul>

                </div>


                <footer className="erp-login__brand-footer">

                    <span>
                        Powered by
                    </span>

                    <strong>
                        DAETOS
                    </strong>

                </footer>

            </aside>


            {/* ==================================
                Login Panel
            ================================== */}

            <section
                className="erp-login__workspace"
                aria-labelledby="erp-login-title"
            >

                <div className="erp-login__mobile-brand">

                    <img
                        src="/images/brand/happus-logo.webp"
                        alt="HAPPUS"
                        width="140"
                        height="70"
                        decoding="async"
                    />

                    <span>
                        RESTAURANT WORKSPACE
                    </span>

                </div>


                <div className="erp-login__card erp-animate-slide-up">

                    <header className="erp-login__header">

                        <span className="erp-login__eyebrow">

                            <ShieldCheck
                                size={16}
                                aria-hidden="true"
                            />

                            STAFF ACCESS

                        </span>

                        <h1 id="erp-login-title">
                            Welcome back.
                        </h1>

                        <p>
                            Sign in to your restaurant workspace.
                        </p>

                    </header>


                    <form
                        className="erp-login__form"
                        onSubmit={handleSubmit}
                        noValidate
                    >

                        {formError && (

                            <Alert
                                variant="info"
                                title="Authentication unavailable"
                                onDismiss={() =>
                                    setFormError("")
                                }
                            >
                                {formError}
                            </Alert>

                        )}


                        <Input
                            ref={usernameRef}
                            name="username"
                            label="Username"
                            type="text"

                            placeholder="Enter your username"

                            value={form.username}
                            onChange={handleChange}

                            error={errors.username}

                            leftIcon={UserRound}

                            autoComplete="username"
                            autoCapitalize="none"
                            autoCorrect="off"
                            spellCheck={false}

                            maxLength={50}

                            required
                        />


                        <PasswordInput
                            ref={passwordRef}
                            name="password"
                            label="Password"

                            placeholder="Enter your password"

                            value={form.password}
                            onChange={handleChange}

                            error={errors.password}

                            autoComplete="current-password"

                            required
                        />


                        <Button
                            type="submit"
                            variant="primary"
                            size="lg"
                            fullWidth
                            rightIcon={ArrowRight}
                            className="erp-login__submit"
                        >
                            Sign In
                        </Button>

                    </form>


                    <div className="erp-login__help">

                        <CircleHelp
                            size={17}
                            aria-hidden="true"
                        />

                        <p>
                            Need help signing in?

                            <span>
                                Contact your restaurant administrator.
                            </span>
                        </p>

                    </div>

                </div>


                <footer className="erp-login__footer">

                    <div className="erp-login__access-note">

                        <ShieldCheck
                            size={15}
                            aria-hidden="true"
                        />

                        <span>
                            Authorized staff access only
                        </span>

                    </div>

                    <p>
                        © {new Date().getFullYear()} HAPPUS.
                        All rights reserved.
                    </p>

                    <span className="erp-login__mobile-credit">
                        Powered by DAETOS
                    </span>

                </footer>

            </section>

        </main>
    );
};

export default Login;