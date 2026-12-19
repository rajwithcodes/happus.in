import { Link } from "react-router-dom";

import {
    Camera,
    Phone,
    MapPin,
    Clock3,
    MessageCircle,
    ArrowUp,
    ArrowUpRight,
    ChevronRight,
} from "lucide-react";

import restaurantInfo from "../../../constants/restaurantInfo";

import "./Footer.css";

const quickLinks = [
    { name: "Home", path: "/" },
    { name: "Our Menu", path: "/menu" },
    { name: "Exclusive Offers", path: "/offers" },
    { name: "About Us", path: "/about" },
    { name: "Contact Us", path: "/contact" },
    { name: "Reserve a Table", path: "/reservation" },
];

const Footer = () => {
    const currentYear = new Date().getFullYear();

    const scrollToTop = () => {
        const prefersReducedMotion = window.matchMedia(
            "(prefers-reduced-motion: reduce)"
        ).matches;

        window.scrollTo({
            top: 0,
            behavior: prefersReducedMotion ? "instant" : "smooth",
        });
    };

    return (
        <footer className="footer">

            <div className="footer-top-decoration" />

            <div className="container">

                <div className="footer-grid">

                    {/* Brand */}

                    <div className="footer-brand">

                        <Link
                            to="/"
                            aria-label="HAPPUS Home"
                        >
                            <img
                                src="/images/brand/happus-logo.webp"
                                alt="HAPPUS"
                                className="footer-logo"
                                loading="lazy"
                            />
                        </Link>

                        <p className="footer-tagline">
                            {restaurantInfo.tagline}
                        </p>

                        <p className="footer-description">
                            Exceptional flavours, warm hospitality
                            and memorable moments. Discover a dining
                            experience worth coming back for.
                        </p>

                        <div className="footer-socials">

                            <a
                                href={restaurantInfo.instagram}
                                target="_blank"
                                rel="noopener noreferrer"
                                className="footer-social-link"
                                aria-label="HAPPUS on Instagram"
                            >
                                <Camera size={20} />
                            </a>

                            <a
                                href={restaurantInfo.whatsapp}
                                target="_blank"
                                rel="noopener noreferrer"
                                className="footer-social-link"
                                aria-label="Contact HAPPUS on WhatsApp"
                            >
                                <MessageCircle size={20} />
                            </a>

                            <a
                                href={`tel:${restaurantInfo.phoneLink}`}
                                className="footer-social-link"
                                aria-label="Call HAPPUS"
                            >
                                <Phone size={19} />
                            </a>

                        </div>

                    </div>

                    {/* Quick Links */}

                    <div className="footer-column">

                        <h3 className="footer-heading">
                            Quick Links
                        </h3>

                        <nav
                            className="footer-links"
                            aria-label="Footer navigation"
                        >
                            {quickLinks.map((link) => (
                                <Link
                                    key={link.path}
                                    to={link.path}
                                    onClick={scrollToTop}
                                >
                                    <ChevronRight size={14} />
                                    {link.name}
                                </Link>
                            ))}
                        </nav>

                    </div>

                    {/* Restaurant Location */}

                    <div className="footer-column">

                        <h3 className="footer-heading">
                            Visit Us
                        </h3>

                        <div className="footer-info-item">

                            <MapPin size={19} />

                            <address>
                                {restaurantInfo.address}
                            </address>

                        </div>

                        <a
                            href={restaurantInfo.googleMaps}
                            target="_blank"
                            rel="noopener noreferrer"
                            className="footer-directions"
                        >
                            Get Directions
                            <ArrowUpRight size={16} />
                        </a>

                    </div>

                    {/* Contact & Opening Hours */}

                    <div className="footer-column">

                        <h3 className="footer-heading">
                            Opening Hours
                        </h3>

                        <div className="footer-info-item">

                            <Clock3 size={19} />

                            <div>
                                <p>
                                    {restaurantInfo.openingDays}
                                </p>

                                <p className="footer-opening-time">
                                    {restaurantInfo.openingHours}
                                </p>
                            </div>

                        </div>

                        <h3 className="footer-heading footer-contact-heading">
                            Contact Us
                        </h3>

                        <a
                            href={`tel:${restaurantInfo.phoneLink}`}
                            className="footer-info-item footer-phone"
                        >
                            <Phone size={18} />
                            {restaurantInfo.phone}
                        </a>

                        <a
                            href={restaurantInfo.whatsapp}
                            target="_blank"
                            rel="noopener noreferrer"
                            className="footer-whatsapp"
                        >
                            <MessageCircle size={17} />
                            Chat on WhatsApp
                        </a>

                    </div>

                </div>

                {/* Footer Bottom */}

                <div className="footer-bottom">

                    <p className="footer-copyright">
                        © {currentYear} HAPPUS Restaurant.
                        All rights reserved.
                    </p>

                    <p className="footer-made-with">
                        Crafted with passion in Bihar Sharif.
                    </p>

                    <button
                        type="button"
                        className="footer-back-to-top"
                        onClick={scrollToTop}
                        aria-label="Back to top"
                    >
                        Back to Top
                        <ArrowUp size={16} />
                    </button>

                </div>

            </div>

        </footer>
    );
};

export default Footer;