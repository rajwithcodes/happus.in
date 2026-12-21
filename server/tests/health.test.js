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
const mongoose = require("mongoose");

let server;
let baseUrl;

before(async () => {
    assert.equal(mongoose.connection.readyState, 0);

    await new Promise((resolve, reject) => {
        server = app.listen(0, "127.0.0.1", resolve);
        server.once("error", reject);
    });

    const { port } = server.address();

    baseUrl = `http://127.0.0.1:${port}`;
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

test("Liveness remains healthy without database", async () => {
    const response = await fetch(
        `${baseUrl}/api/health/live`
    );

    const body = await response.json();

    assert.equal(response.status, 200);
    assert.equal(body.statusCode, 200);
    assert.equal(body.success, true);
    assert.equal(body.data.status, "alive");
});

test("Readiness fails when database is disconnected", async () => {
    const response = await fetch(
        `${baseUrl}/api/health/ready`
    );

    const body = await response.json();

    assert.equal(response.status, 503);
    assert.equal(body.statusCode, 503);
    assert.equal(body.success, false);
    assert.equal(body.code, "SERVICE_UNAVAILABLE");
});

test("Readiness response prevents caching", async () => {
    const response = await fetch(
        `${baseUrl}/api/health/ready`
    );

    await response.json();

    assert.equal(
        response.headers.get("cache-control"),
        "no-store"
    );
});

test("Readiness error contains matching request ID", async () => {
    const response = await fetch(
        `${baseUrl}/api/health/ready`
    );

    const body = await response.json();

    const requestId = response.headers.get("x-request-id");

    assert.ok(requestId);
    assert.equal(body.requestId, requestId);
});

test("Health endpoints bypass general API rate limiter", async () => {
    for (const endpoint of ["live", "ready"]) {
        const response = await fetch(
            `${baseUrl}/api/health/${endpoint}`
        );

        await response.json();

        assert.equal(response.headers.get("ratelimit"), null);
        assert.equal(
            response.headers.get("ratelimit-policy"),
            null
        );
    }
});