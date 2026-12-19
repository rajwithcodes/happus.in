import { useEffect, useRef } from "react";
import { Link } from "react-router-dom";
import { ArrowLeft, Clock3, UtensilsCrossed } from "lucide-react";

import gsap from "gsap";
import { useGSAP } from "@gsap/react";

import "./ComingSoon.css";

gsap.registerPlugin(useGSAP);

const ComingSoon = ({
    pageName = "Something Exciting",
    description = "We're working on something special for you. Stay tuned for an exceptional HAPPUS experience.",
    status = "Coming Soon",
    icon: PageIcon = UtensilsCrossed,
}) => {
    const sectionRef = useRef(null);

    // Page Scroll & SEO
    useEffect(() => {
        window.scrollTo(0, 0);

        const previousTitle = document.title;

        document.title = `${pageName} | HAPPUS`;

        const robotsMeta = document.querySelector(
            'meta[name="robots"]'
        );

        const previousRobots =
            robotsMeta?.getAttribute("content");

        robotsMeta?.setAttribute(
            "content",
            "noindex, follow"
        );

        return () => {
            document.title = previousTitle;

            robotsMeta?.setAttribute(
                "content",
                previousRobots || "index, follow"
            );
        };
    }, [pageName]);

    // GSAP Entrance Animations
    useGSAP(
        () => {
            const media = gsap.matchMedia();

            media.add(
                "(prefers-reduced-motion: no-preference)",
                () => {
                    gsap.from(".coming-soon-reveal", {
                        y: 30,
                        opacity: 0,
                        duration: 0.9,
                        stagger: 0.15,
                        ease: "power3.out",
                    });

                    gsap.from(".coming-soon-icon", {
                        scale: 0.7,
                        opacity: 0,
                        duration: 1,
                        ease: "back.out(1.5)",
                    });
                }
            );

            return () => media.revert();
        },
        {
            scope: sectionRef,
            dependencies: [pageName],
            revertOnUpdate: true,
        }
    );

    return (
        <section
            className="coming-soon"
            ref={sectionRef}
            aria-labelledby="coming-soon-title"
        >
            <div
                className="coming-soon-glow"
                aria-hidden="true"
            />

            <div className="coming-soon-content">

                <div className="coming-soon-icon">
                    <PageIcon size={42} strokeWidth={1.3} />
                </div>

                <div className="coming-soon-status coming-soon-reveal">
                    <Clock3 size={13} />
                    <span>EXPERIENCE IN THE MAKING</span>
                </div>

                <h1
                    id="coming-soon-title"
                    className="coming-soon-title coming-soon-reveal"
                >
                    {pageName}
                    <span>{status}.</span>
                </h1>

                <div
                    className="coming-soon-divider coming-soon-reveal"
                    aria-hidden="true"
                />

                <p className="coming-soon-description coming-soon-reveal">
                    {description}
                </p>

                <div className="coming-soon-actions coming-soon-reveal">
                    <Link
                        to="/"
                        className="coming-soon-home-button press-effect"
                    >
                        <ArrowLeft size={18} />
                        Back to Home
                    </Link>
                </div>

                <div className="coming-soon-brand coming-soon-reveal">
                    <span>HAPPUS RESTAURANT</span>
                    <p>A Taste Worth Remembering</p>
                </div>

            </div>
        </section>
    );
};

export default ComingSoon;