import { Routes, Route } from "react-router-dom";

import {
    UtensilsCrossed,
    Gift,
    Info,
    Phone,
    UserRound,
    ShoppingBag,
    CalendarDays,
    Compass,
} from "lucide-react";

import MainLayout from "../layouts/MainLayout";
import Home from "../pages/Home/Home";

import ComingSoon from "../components/common/ComingSoon/ComingSoon";

const AppRoutes = () => {
    return (
        <Routes>

            <Route element={<MainLayout />}>

                {/* Home */}
                <Route index element={<Home />} />

                {/* Menu & Order Now */}
                <Route
                    path="menu"
                    element={
                        <ComingSoon
                            pageName="Our Menu"
                            icon={UtensilsCrossed}
                            description="We're preparing our digital menu and online ordering experience. Your favourite HAPPUS flavours will be just a tap away."
                        />
                    }
                />

                {/* Offers */}
                <Route
                    path="offers"
                    element={
                        <ComingSoon
                            pageName="Exclusive Offers"
                            icon={Gift}
                            description="Delicious surprises, exclusive deals and special dining experiences are on their way."
                        />
                    }
                />

                {/* About */}
                <Route
                    path="about"
                    element={
                        <ComingSoon
                            pageName="Our Story"
                            icon={Info}
                            description="Discover the passion, people and flavours behind HAPPUS. We look forward to sharing our story with you."
                        />
                    }
                />

                {/* Contact */}
                <Route
                    path="contact"
                    element={
                        <ComingSoon
                            pageName="Get in Touch"
                            icon={Phone}
                            description="We're building a better way for you to connect with HAPPUS."
                        />
                    }
                />

                {/* User Profile */}
                <Route
                    path="profile"
                    element={
                        <ComingSoon
                            pageName="Your Account"
                            status="Under Development"
                            icon={UserRound}
                            description="Manage your orders, favourite dishes, rewards and dining experiences from your personal HAPPUS account."
                        />
                    }
                />

                {/* Cart */}
                <Route
                    path="cart"
                    element={
                        <ComingSoon
                            pageName="Your Cart"
                            status="Under Development"
                            icon={ShoppingBag}
                            description="We're creating a seamless ordering experience so you can enjoy your favourite dishes with ease."
                        />
                    }
                />

                {/* Reservation */}
                <Route
                    path="reservation"
                    element={
                        <ComingSoon
                            pageName="Reserve a Table"
                            icon={CalendarDays}
                            description="Your next memorable dining experience awaits. Online table reservations will be available soon."
                        />
                    }
                />

                {/* Unknown Routes */}
                <Route
                    path="*"
                    element={
                        <ComingSoon
                            pageName="Page Not Found"
                            status="404"
                            icon={Compass}
                            description="The page you're looking for is unavailable. Return to our homepage to continue exploring HAPPUS."
                        />
                    }
                />

            </Route>

        </Routes>
    );
};

export default AppRoutes;