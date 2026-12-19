import { useRef } from "react";
import { Link } from "react-router-dom";
import {
    ArrowUpRight,
    ArrowDown,
    CalendarDays,
    MapPin,
} from "lucide-react";

import gsap from "gsap";
import { useGSAP } from "@gsap/react";

import "./Hero.css";

gsap.registerPlugin(useGSAP);

const Hero = () => {
    const heroRef = useRef(null);

    useGSAP(
        () => {
            const media = gsap.matchMedia();

            media.add(
                "(prefers-reduced-motion: no-preference)",
                () => {
                    const timeline = gsap.timeline({
                        defaults: {
                            ease: "power3.out",
                        },
                    });

                    timeline
                        .from(".hero-background-image", {
                            scale: 1.08,
                            duration: 2.5,
                        })
                        .from(
                            ".hero-reveal",
                            {
                                y: 35,
                                opacity: 0,
                                duration: 0.9,
                                stagger: 0.15,
                            },
                            0.2
                        )
                        .from(
                            ".hero-scroll-indicator",
                            {
                                opacity: 0,
                                y: -10,
                                duration: 0.8,
                            },
                            1.2
                        );
                }
            );

            return () => media.revert();
        },
        { scope: heroRef }
    );

    return (
        <section
            className="hero"
            ref={heroRef}
            aria-labelledby="hero-title"
        >
            {/* Responsive Background */}

            <div className="hero-background">
                <picture>
                    <source
                        media="(max-width: 768px)"
                        srcSet="/images/banners/hero-mobile.webp"
                    />

                    <img
                        src="/images/banners/hero-desktop.webp"
                        alt=""
                        className="hero-background-image"
                        fetchPriority="high"
                        loading="eager"
                    />
                </picture>
            </div>

            <div className="hero-overlay" />

            {/* Hero Content */}

            <div className="container hero-container">
                <div className="hero-content">

                    <div className="hero-eyebrow hero-reveal">
                        <span className="hero-eyebrow-line" />
                        THE HAPPUS EXPERIENCE
                    </div>

                    <h1
                        id="hero-title"
                        className="hero-title hero-reveal"
                    >
                        A Taste Worth
                        <span className="hero-title-accent">
                            Remembering.
                        </span>
                    </h1>

                    <p className="hero-description hero-reveal">
                        Discover exceptional flavours, comforting
                        favourites and memorable dining experiences.
                        Every meal is a reason to celebrate.
                    </p>

                    <div className="hero-actions hero-reveal">
                        <Link
                            to="/menu"
                            className="hero-primary-button press-effect"
                        >
                            Explore Menu
                            <ArrowUpRight size={20} />
                        </Link>

                        <Link
                            to="/reservation"
                            className="hero-secondary-button press-effect"
                        >
                            <CalendarDays size={19} />
                            Reserve a Table
                        </Link>
                    </div>

                    <div className="hero-location hero-reveal">
                        <MapPin size={17} />
                        <span>Bihar Sharif, Bihar</span>
                    </div>
                </div>
            </div>

            {/* Scroll Indicator */}

            <a
                href="#home-explore"
                className="hero-scroll-indicator"
                aria-label="Explore more about HAPPUS"
            >
                <span>SCROLL TO EXPLORE</span>

                <div className="hero-scroll-icon">
                    <ArrowDown size={18} />
                </div>
            </a>
        </section>
    );
};

export default Hero;