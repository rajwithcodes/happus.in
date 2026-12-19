import { useEffect, useState } from "react";
import { Link, NavLink, useLocation } from "react-router-dom";
import {
    Menu,
    X,
    ShoppingBag,
    UserRound,
    ArrowUpRight,
} from "lucide-react";

import "./Navbar.css";

const navigationLinks = [
    { name: "Home", path: "/" },
    { name: "Menu", path: "/menu" },
    { name: "Offers", path: "/offers" },
    { name: "About", path: "/about" },
    { name: "Contact", path: "/contact" },
];

const Navbar = () => {
    const [isMenuOpen, setIsMenuOpen] = useState(false);
    const [isScrolled, setIsScrolled] = useState(false);

    const location = useLocation();

    // Temporary cart count
    const cartCount = 0;

    useEffect(() => {
        const handleScroll = () => {
            setIsScrolled(window.scrollY > 20);
        };

        handleScroll();

        window.addEventListener("scroll", handleScroll, {
            passive: true,
        });

        return () => {
            window.removeEventListener("scroll", handleScroll);
        };
    }, []);

    useEffect(() => {
        if (!isMenuOpen) return;

        const previousOverflow = document.body.style.overflow;

        document.body.style.overflow = "hidden";

        const handleKeyDown = (event) => {
            if (event.key === "Escape") {
                setIsMenuOpen(false);
            }
        };

        const desktopMedia = window.matchMedia(
            "(min-width: 1025px)"
        );

        const handleResize = (event) => {
            if (event.matches) {
                setIsMenuOpen(false);
            }
        };

        document.addEventListener("keydown", handleKeyDown);
        desktopMedia.addEventListener("change", handleResize);

        return () => {
            document.body.style.overflow = previousOverflow;

            document.removeEventListener(
                "keydown",
                handleKeyDown
            );

            desktopMedia.removeEventListener(
                "change",
                handleResize
            );
        };
    }, [isMenuOpen]);

    const closeMenu = () => {
        setIsMenuOpen(false);
    };

    return (
        <header
            className={`navbar ${
                isScrolled ? "navbar-scrolled" : ""
            }`}
        >
            <div className="container navbar-container">

                {/* Mobile Menu Button */}
                <button
                    type="button"
                    className="navbar-icon-button navbar-mobile-toggle"
                    onClick={() => setIsMenuOpen(!isMenuOpen)}
                    aria-label={
                        isMenuOpen ? "Close menu" : "Open menu"
                    }
                    aria-expanded={isMenuOpen}
                    aria-controls="mobile-navigation"
                >
                    {isMenuOpen ? (
                        <X size={25} />
                    ) : (
                        <Menu size={25} />
                    )}
                </button>

                {/* Brand Logo */}
                <Link
                    to="/"
                    className="navbar-brand"
                    onClick={closeMenu}
                    aria-label="HAPPUS Home"
                >
                    <img
                        src="/images/brand/happus-logo.webp"
                        alt="HAPPUS"
                        className="navbar-logo"
                    />
                </Link>

                {/* Desktop Navigation */}
                <nav
                    className="navbar-desktop-nav"
                    aria-label="Main navigation"
                >
                    {navigationLinks.map((link) => (
                        <NavLink
                            key={link.path}
                            to={link.path}
                            end={link.path === "/"}
                            className={({ isActive }) =>
                                `navbar-link ${
                                    isActive ? "active" : ""
                                }`
                            }
                        >
                            {link.name}
                        </NavLink>
                    ))}
                </nav>

                {/* Navbar Actions */}
                <div className="navbar-actions">

                    <Link
                        to="/profile"
                        className="navbar-icon-button navbar-profile"
                        aria-label="My account"
                        onClick={closeMenu}
                    >
                        <UserRound size={22} />
                    </Link>

                    <Link
                        to="/cart"
                        className="navbar-icon-button navbar-cart"
                        aria-label={`Cart, ${cartCount} items`}
                        onClick={closeMenu}
                    >
                        <ShoppingBag size={22} />

                        <span className="navbar-cart-count">
                            {cartCount}
                        </span>
                    </Link>

                    <Link
                        to="/menu"
                        className="navbar-order-button press-effect"
                    >
                        Order Now
                        <ArrowUpRight size={17} />
                    </Link>
                </div>
            </div>

            {/* Mobile Overlay */}
            {isMenuOpen && (
                <div
                    className="navbar-mobile-overlay"
                    onClick={closeMenu}
                    aria-hidden="true"
                />
            )}

            {/* Mobile Navigation */}
            <nav
                id="mobile-navigation"
                className={`navbar-mobile-nav ${
                    isMenuOpen ? "open" : ""
                }`}
                aria-label="Mobile navigation"
                inert={!isMenuOpen}
            >
                <div className="navbar-mobile-heading">
                    <span>EXPLORE HAPPUS</span>
                </div>

                {navigationLinks.map((link) => (
                    <NavLink
                        key={link.path}
                        to={link.path}
                        end={link.path === "/"}
                        onClick={closeMenu}
                        className={({ isActive }) =>
                            `navbar-mobile-link ${
                                isActive ? "active" : ""
                            }`
                        }
                    >
                        {link.name}
                        <ArrowUpRight size={18} />
                    </NavLink>
                ))}

                <Link
                    to="/profile"
                    onClick={closeMenu}
                    className={`navbar-mobile-link ${
                        location.pathname === "/profile"
                            ? "active"
                            : ""
                    }`}
                >
                    My Account
                    <UserRound size={19} />
                </Link>

                <Link
                    to="/menu"
                    onClick={closeMenu}
                    className="navbar-mobile-order press-effect"
                >
                    Order Now
                    <ArrowUpRight size={20} />
                </Link>

                <div className="navbar-mobile-footer">
                    <p>HAPPUS Restaurant</p>
                    <span>A Taste Worth Remembering</span>
                </div>
            </nav>
        </header>
    );
};

export default Navbar;