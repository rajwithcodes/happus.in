const express = require("express");
const cors = require("cors");
const helmet = require("helmet");
const cookieParser = require("cookie-parser");

const env = require("./config/env");

const notFound = require("./middleware/notFound.middleware");
const errorHandler = require("./middleware/error.middleware");
const {
    apiLimiter,
} = require("./middleware/rateLimit.middleware");
const requestId = require("./middleware/requestId.middleware");

const requestLogger = require(
    "./middleware/requestLogger.middleware"
);
const csrfProtection = require(
    "./middleware/csrf.middleware"
);

const healthRoutes = require("./routes/health.routes");
const authRoutes = require("./routes/auth.routes");
const menuCategoryRoutes = require(
    "./routes/menuCategory.routes"
);

const app = express();
// Application Lifecycle State
app.locals.isShuttingDown = false;
// Trusted Reverse Proxy Configuration
app.set(
    "trust proxy",
    env.TRUST_PROXY_HOPS === 0
        ? false
        : env.TRUST_PROXY_HOPS
);
// Request Identification
app.use(requestId);

// Structured Request Logging
app.use(requestLogger);

// Security Middleware
app.use(helmet());

// CORS Configuration
app.use(
    cors({
        origin: env.CLIENT_URL,
        credentials: true,
        exposedHeaders: ["X-Request-ID"],
    })
);

// Health Monitoring Routes
app.use("/api/health", healthRoutes);
// General API Rate Limiting
app.use("/api", apiLimiter);
// CSRF Protection Middleware
app.use("/api", csrfProtection);

// Request Parsing
app.use(express.json({ limit: "1mb" }));
app.use(express.urlencoded({ extended: true, limit: "1mb" }));
app.use(cookieParser());

// Authentication Routes
app.use("/api/auth", authRoutes);

// Menu Category Management
app.use("/api/categories", menuCategoryRoutes);


// Health Check
app.get("/api/health", (req, res) => {
    res.status(200).json({
        success: true,
        message: "HAPPUS ERP API is running",
        timestamp: new Date().toISOString(),
    });
});

// Route Not Found Middleware
app.use(notFound);

// Centralized Error Handling Middleware
app.use(errorHandler);

module.exports = app;