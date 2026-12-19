import Hero from "../../components/home/Hero/Hero";

import FoodCategories from "../../components/home/FoodCategories/FoodCategories";

const Home = () => {
    return (
        <div className="home-page">

            <Hero />

            <FoodCategories />

        </div>
    );
};

export default Home;