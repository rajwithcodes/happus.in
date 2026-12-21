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

const ApiError = require("../src/utils/ApiError");

const requestId = require(
    "../src/middleware/requestId.middleware"
);

const notFound = require(
    "../src/middleware/notFound.middleware"
);

const errorHandler = require(
    "../src/middleware/error.middleware"
);

const app = express();

app.use(requestId);
app.use(express.json({ limit: "1mb" }));

// Test-only routes

app.get("/custom-error", (req, res, next) => {
    next(new ApiError(
        400,
        "Invalid request",
        [],
        "CUSTOM_ERROR"
    ));
});

app.get("/validation-error", () => {
    const error = new Error("Database validation failed");
    error.name = "ValidationError";
    throw error;
});

app.get("/cast-error", () => {
    const error = new Error("Invalid database identifier");
    error.name = "CastError";
    throw error;
});

app.get("/duplicate-error", () => {
    const error = new Error("Duplicate record");
    error.code = 11000;
    throw error;
});

app.get("/unexpected-error", () => {
    throw new Error("SENSITIVE_INTERNAL_INFORMATION");
});

app.post("/json-test", (req, res) => {
    res.status(200).json({ success: true });
});

app.use(notFound);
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

const verifyError = async (
    endpoint,
    expectedStatus,
    expectedCode,
    options = {}
) => {
    const response = await fetch(
        `${baseUrl}${endpoint}`,
        options
    );

    const body = await response.json();

    assert.equal(response.status, expectedStatus);
    assert.equal(body.statusCode, expectedStatus);
    assert.equal(body.success, false);
    assert.equal(body.code, expectedCode);
    assert.ok(Array.isArray(body.errors));
    assert.equal(typeof body.message, "string");

    const id = response.headers.get("x-request-id");

    assert.ok(id);
    assert.equal(body.requestId, id);

    return body;
};

test("Unknown routes return standardized 404", async () => {
    await verifyError(
        "/unknown-route",
        404,
        "ROUTE_NOT_FOUND"
    );
});

test("Custom API errors preserve their error code", async () => {
    const body = await verifyError(
        "/custom-error",
        400,
        "CUSTOM_ERROR"
    );

    assert.equal(body.message, "Invalid request");
});

test("Database validation errors return 400", async () => {
    await verifyError(
        "/validation-error",
        400,
        "VALIDATION_ERROR"
    );
});

test("Invalid resource identifiers return 400", async () => {
    await verifyError(
        "/cast-error",
        400,
        "INVALID_ID"
    );
});

test("Duplicate database records return 409", async () => {
    await verifyError(
        "/duplicate-error",
        409,
        "DUPLICATE_RESOURCE"
    );
});

test("Malformed JSON returns standardized 400", async () => {
    await verifyError(
        "/json-test",
        400,
        "INVALID_JSON",
        {
            method: "POST",
            headers: {
                "Content-Type": "application/json",
            },
            body: '{"invalid":',
        }
    );
});

test("Oversized request payload returns 413", async () => {
    await verifyError(
        "/json-test",
        413,
        "PAYLOAD_TOO_LARGE",
        {
            method: "POST",
            headers: {
                "Content-Type": "application/json",
            },
            body: JSON.stringify({
                data: "x".repeat(1024 * 1024 + 1),
            }),
        }
    );
});

test("Unexpected errors return standardized 500", async () => {
    await verifyError(
        "/unexpected-error",
        500,
        "INTERNAL_SERVER_ERROR"
    );
});

test("Internal error information is not exposed", async () => {
    const body = await verifyError(
        "/unexpected-error",
        500,
        "INTERNAL_SERVER_ERROR"
    );

    assert.equal(body.message, "Internal server error");
    assert.deepEqual(body.errors, []);
    assert.equal(body.stack, undefined);
    assert.equal(body.debug, undefined);

    assert.ok(
        !JSON.stringify(body).includes(
            "SENSITIVE_INTERNAL_INFORMATION"
        )
    );
});