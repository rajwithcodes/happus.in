const { test, before, after } = require("node:test");
const assert = require("node:assert/strict");

Object.assign(process.env, {
    NODE_ENV: "test",
    PORT: "5000",
    MONGODB_URI: "mongodb://localhost:27017",
    JWT_ACCESS_SECRET: "a".repeat(64),
    JWT_ACCESS_EXPIRES_IN: "15m",
    REFRESH_TOKEN_EXPIRES_DAYS: "7",
    BCRYPT_SALT_ROUNDS: "12",
    MONGODB_DB_NAME: "happus_erp_test",
    CLIENT_URL: "http://localhost:5173",
    TRUST_PROXY_HOPS: "0",
});

const express = require("express");

const {
    apiLimiter,
    authLimiter,
    otpSendLimiter,
    otpVerifyLimiter,
    orderLimiter,
} = require("../src/middleware/rateLimit.middleware");

const requestId = require(
    "../src/middleware/requestId.middleware"
);

const errorHandler = require(
    "../src/middleware/error.middleware"
);

const app = express();

app.use(requestId);
app.use(express.json());

// Isolated test routes

app.get("/api-test", apiLimiter, (req, res) => {
    res.status(200).json({ success: true });
});

app.post("/auth-test", authLimiter, (req, res) => {
    const success = req.body.success === true;

    res.status(success ? 200 : 401).json({
        success,
    });
});

app.post("/otp-send-test", otpSendLimiter, (req, res) => {
    res.status(200).json({ success: true });
});

app.post("/otp-verify-test", otpVerifyLimiter, (req, res) => {
    res.status(200).json({ success: true });
});

app.post("/order-test", orderLimiter, (req, res) => {
    res.status(201).json({ success: true });
});

app.use(errorHandler);

let server;
let baseUrl;

before(async () => {
    await new Promise((resolve, reject) => {
        server = app.listen(0, "127.0.0.1", resolve);
        server.once("error", reject);
    });

    baseUrl = `http://127.0.0.1:${server.address().port}`;
});

after(async () => {
    if (!server) return;

    await new Promise((resolve, reject) => {
        server.close((error) => {
            if (error) return reject(error);
            resolve();
        });
    });
});

const sendRequest = async (
    endpoint,
    method = "POST",
    body = {}
) => {
    const options = {
        method,
        signal: AbortSignal.timeout(5000),
    };

    if (method !== "GET") {
        options.headers = {
            "Content-Type": "application/json",
        };

        options.body = JSON.stringify(body);
    }

    const response = await fetch(
        `${baseUrl}${endpoint}`,
        options
    );

    return {
        status: response.status,
        headers: response.headers,
        body: await response.json(),
    };
};

const verifyRateLimitError = (response, code) => {
    assert.equal(response.status, 429);
    assert.equal(response.body.statusCode, 429);
    assert.equal(response.body.success, false);
    assert.equal(response.body.code, code);

    assert.ok(response.headers.get("retry-after"));

    assert.equal(
        response.body.requestId,
        response.headers.get("x-request-id")
    );
};

// ========================================
// General API Limiter
// ========================================

test("General API limiter allows normal requests", async () => {
    const response = await sendRequest(
        "/api-test",
        "GET"
    );

    assert.equal(response.status, 200);
});

test("General API limiter exposes standard headers", async () => {
    const response = await sendRequest(
        "/api-test",
        "GET"
    );

    assert.ok(response.headers.get("ratelimit"));

    assert.ok(
        response.headers.get("ratelimit-policy")
    );

    assert.match(
        response.headers.get("ratelimit-policy"),
        /q=1000/
    );

    assert.equal(
        response.headers.get("x-ratelimit-limit"),
        null
    );
});

// ========================================
// Authentication Limiter
// ========================================

test("Successful authentication requests do not exhaust limit", async () => {
    for (let i = 0; i < 12; i++) {
        const response = await sendRequest(
            "/auth-test",
            "POST",
            { success: true }
        );

        assert.equal(response.status, 200);
    }
});

test("Authentication limiter blocks excessive failed attempts", async () => {
    for (let i = 0; i < 10; i++) {
        const response = await sendRequest(
            "/auth-test",
            "POST",
            { success: false }
        );

        assert.equal(response.status, 401);
    }

    const blocked = await sendRequest(
        "/auth-test",
        "POST",
        { success: false }
    );

    verifyRateLimitError(
        blocked,
        "AUTH_RATE_LIMIT_EXCEEDED"
    );
});

// ========================================
// OTP Send Limiter
// ========================================

test("OTP send limiter blocks the sixth request", async () => {
    for (let i = 0; i < 5; i++) {
        const response = await sendRequest(
            "/otp-send-test"
        );

        assert.equal(response.status, 200);
    }

    const blocked = await sendRequest(
        "/otp-send-test"
    );

    verifyRateLimitError(
        blocked,
        "OTP_SEND_RATE_LIMIT_EXCEEDED"
    );
});

// ========================================
// OTP Verification Limiter
// ========================================

test("OTP verification limiter blocks the sixth request", async () => {
    for (let i = 0; i < 5; i++) {
        const response = await sendRequest(
            "/otp-verify-test"
        );

        assert.equal(response.status, 200);
    }

    const blocked = await sendRequest(
        "/otp-verify-test"
    );

    verifyRateLimitError(
        blocked,
        "OTP_VERIFY_RATE_LIMIT_EXCEEDED"
    );
});

// ========================================
// Order Limiter
// ========================================

test("Order limiter blocks the twenty-first request", async () => {
    for (let i = 0; i < 20; i++) {
        const response = await sendRequest(
            "/order-test"
        );

        assert.equal(response.status, 201);
    }

    const blocked = await sendRequest(
        "/order-test"
    );

    verifyRateLimitError(
        blocked,
        "ORDER_RATE_LIMIT_EXCEEDED"
    );
});

test("Specialized rate limiters maintain independent counters", async () => {
    const response = await sendRequest(
        "/api-test",
        "GET"
    );

    assert.equal(response.status, 200);
});