import { useRef } from "react";
import { Link } from "react-router-dom";
import {
    ArrowUpRight,
    ArrowRight,
    MoveHorizontal,
} from "lucide-react";

import gsap from "gsap";
import { ScrollTrigger } from "gsap/ScrollTrigger";
import { useGSAP } from "@gsap/react";

import foodCategories from "../../../constants/foodCategories";

import "./FoodCategories.css";

gsap.registerPlugin(ScrollTrigger, useGSAP);

const FoodCategories = () => {
    const sectionRef = useRef(null);

    useGSAP(
        () => {
            const media = gsap.matchMedia();

            media.add(
                "(prefers-reduced-motion: no-preference)",
                () => {
                    gsap.from(".categories-heading-reveal", {
                        y: 40,
                        opacity: 0,
                        duration: 0.9,
                        stagger: 0.15,
                        ease: "power3.out",

                        scrollTrigger: {
                            trigger: ".categories-heading",
                            start: "top 85%",
                            once: true,
                        },
                    });

                    gsap.utils
                        .toArray(".category-card")
                        .forEach((card) => {
                            gsap.from(card, {
                                y: 45,
                                opacity: 0,
                                duration: 0.85,
                                ease: "power3.out",

                                scrollTrigger: {
                                    trigger: card,
                                    start: "top 92%",
                                    once: true,
                                },
                            });
                        });

                    gsap.from(".categories-footer", {
                        y: 25,
                        opacity: 0,
                        duration: 0.8,
                        ease: "power3.out",

                        scrollTrigger: {
                            trigger: ".categories-footer",
                            start: "top 95%",
                            once: true,
                        },
                    });
                }
            );

            return () => media.revert();
        },
        { scope: sectionRef }
    );

    return (
        <section
            id="home-explore"
            className="food-categories section"
            ref={sectionRef}
            aria-labelledby="categories-title"
        >
            <div className="container">

                {/* Section Heading */}

                <div className="categories-heading">

                    <div className="categories-eyebrow categories-heading-reveal">
                        <span />
                        DISCOVER OUR FLAVOURS
                        <span />
                    </div>

                    <h2
                        id="categories-title"
                        className="categories-title categories-heading-reveal"
                    >
                        Explore Our
                        <span> Menu</span>
                    </h2>

                    <p className="categories-description categories-heading-reveal">
                        From timeless classics to bold new flavours,
                        discover something delicious for every craving.
                    </p>

                </div>

                {/* Mobile Swipe Indicator */}

                <div className="categories-swipe-indicator">
                    <MoveHorizontal size={16} />
                    <span>Swipe to explore</span>
                </div>

                {/* Category Cards */}

                <div className="categories-grid">

                    {foodCategories.map((category) => (
                        <Link
                            key={category.id}
                            to={`/menu?category=${category.slug}`}
                            className="category-card"
                        >
                            <div className="category-image-wrapper">

                                <img
                                    src={category.image}
                                    alt={category.name}
                                    className="category-image"
                                    loading="lazy"
                                    decoding="async"
                                    width="800"
                                    height="1000"
                                />

                            </div>

                            <div className="category-overlay" />

                            <div className="category-content">

                                <div className="category-text">

                                    <h3>{category.name}</h3>

                                    <p>
                                        {category.description}
                                    </p>

                                </div>

                                <div className="category-arrow">
                                    <ArrowUpRight size={22} />
                                </div>

                            </div>
                        </Link>
                    ))}

                </div>

                {/* View Full Menu */}

                <div className="categories-footer">

                    <Link
                        to="/menu"
                        className="categories-menu-button press-effect"
                    >
                        View Full Menu
                        <ArrowRight size={19} />
                    </Link>

                </div>

            </div>
        </section>
    );
};

export default FoodCategories;