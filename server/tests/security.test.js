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

const app = require("../src/app");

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

const sendRequest = async (options = {}) => {
    const response = await fetch(
        `${baseUrl}/api/health/live`,
        {
            ...options,
            signal: AbortSignal.timeout(5000),
        }
    );

    await response.text();

    return response;
};

// ========================================
// CORS Tests
// ========================================

test("Allows configured frontend origin", async () => {
    const response = await sendRequest({
        headers: {
            Origin: "http://localhost:5173",
        },
    });

    assert.equal(
        response.headers.get("access-control-allow-origin"),
        "http://localhost:5173"
    );
});

test("Does not authorize untrusted origins", async () => {
    const response = await sendRequest({
        headers: {
            Origin: "https://untrusted.example",
        },
    });

    assert.notEqual(
        response.headers.get("access-control-allow-origin"),
        "https://untrusted.example"
    );

    assert.notEqual(
        response.headers.get("access-control-allow-origin"),
        "*"
    );
});

test("Supports credentialed frontend requests", async () => {
    const response = await sendRequest({
        headers: {
            Origin: "http://localhost:5173",
        },
    });

    assert.equal(
        response.headers.get(
            "access-control-allow-credentials"
        ),
        "true"
    );
});

test("Handles CORS preflight requests", async () => {
    const response = await sendRequest({
        method: "OPTIONS",
        headers: {
            Origin: "http://localhost:5173",
            "Access-Control-Request-Method": "POST",
            "Access-Control-Request-Headers": "content-type",
        },
    });

    assert.equal(response.status, 204);

    assert.equal(
        response.headers.get("access-control-allow-origin"),
        "http://localhost:5173"
    );

    assert.match(
        response.headers.get("access-control-allow-methods"),
        /POST/
    );

    assert.match(
        response.headers.get("access-control-allow-headers"),
        /content-type/i
    );
});

test("Exposes request ID header to frontend", async () => {
    const response = await sendRequest();

    assert.match(
        response.headers.get("access-control-expose-headers"),
        /x-request-id/i
    );

    assert.ok(
        response.headers.get("x-request-id")
    );
});

// ========================================
// Helmet Security Tests
// ========================================

test("Content Security Policy is enabled", async () => {
    const response = await sendRequest();

    const csp = response.headers.get(
        "content-security-policy"
    );

    assert.ok(csp);
    assert.match(csp, /default-src 'self'/);
    assert.match(csp, /object-src 'none'/);
});

test("Clickjacking protection is enabled", async () => {
    const response = await sendRequest();

    assert.equal(
        response.headers.get("x-frame-options"),
        "SAMEORIGIN"
    );
});

test("MIME sniffing protection is enabled", async () => {
    const response = await sendRequest();

    assert.equal(
        response.headers.get("x-content-type-options"),
        "nosniff"
    );
});

test("Express identification header is removed", async () => {
    const response = await sendRequest();

    assert.equal(
        response.headers.get("x-powered-by"),
        null
    );
});

test("Strict Transport Security header is present", async () => {
    const response = await sendRequest();

    assert.match(
        response.headers.get("strict-transport-security"),
        /max-age=31536000/
    );
});