require("dotenv").config();

const app = require("./app");
const connectDB = require("./config/db");

const PORT = process.env.PORT || 5000;

const startServer = async () => {
    try {
        await connectDB();

        const server = app.listen(PORT, () => {
            console.log("================================");
            console.log("HAPPUS ERP Backend");
            console.log("================================");
            console.log(`Server running on port ${PORT}`);
            console.log(`Environment: ${process.env.NODE_ENV}`);
            console.log(`URL: http://localhost:${PORT}`);
            console.log("================================");
        });

        server.on("error", (error) => {
            console.error("Server Error:", error.message);
            process.exit(1);
        });

    } catch (error) {
        console.error("Server Startup Failed:", error.message);
        process.exit(1);
    }
};

startServer();