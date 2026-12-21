const { test } = require("node:test");
const assert = require("node:assert/strict");

Object.assign(process.env, {
    NODE_ENV: "test",
    PORT: "5000",
    MONGODB_URI: "mongodb://127.0.0.1:27017",
    MONGODB_DB_NAME: "happus_erp_test",
    CLIENT_URL: "http://localhost:5173",
    TRUST_PROXY_HOPS: "0",
    JWT_ACCESS_SECRET: "a".repeat(64),
    JWT_ACCESS_EXPIRES_IN: "15m",
    REFRESH_TOKEN_EXPIRES_DAYS: "7",
    BCRYPT_SALT_ROUNDS: "12",
});

const csrfProtection = require(
    "../src/middleware/csrf.middleware"
);

const TRUSTED_ORIGIN = "http://localhost:5173";
const UNTRUSTED_ORIGIN = "https://malicious.example";

const executeMiddleware = ({
    method = "POST",
    origin,
    csrfHeader,
} = {}) => {
    const headers = {
        origin,
        "x-csrf-protection": csrfHeader,
    };

    const req = {
        method,

        get(name) {
            return headers[name.toLowerCase()];
        },
    };

    const res = {};

    let nextCalls = 0;
    let receivedError;

    csrfProtection(req, res, (error) => {
        nextCalls++;
        receivedError = error;
    });

    assert.equal(nextCalls, 1);

    return receivedError;
};

const assertRejected = (error, expectedCode) => {
    assert.ok(error);
    assert.equal(error.statusCode, 403);
    assert.equal(error.code, expectedCode);
};

// Safe HTTP methods
for (const method of ["GET", "HEAD", "OPTIONS"]) {
    test(`CSRF allows ${method} without headers`, () => {
        const error = executeMiddleware({ method });

        assert.equal(error, undefined);
    });
}

// Valid state-changing requests
for (const method of ["POST", "PUT", "PATCH", "DELETE"]) {
    test(`CSRF allows valid ${method} request`, () => {
        const error = executeMiddleware({
            method,
            origin: TRUSTED_ORIGIN,
            csrfHeader: "1",
        });

        assert.equal(error, undefined);
    });
}

// Missing Origin
test("CSRF rejects missing origin", () => {
    const error = executeMiddleware({
        csrfHeader: "1",
    });

    assertRejected(error, "CSRF_ORIGIN_REJECTED");
});

// Untrusted Origin
test("CSRF rejects untrusted origin", () => {
    const error = executeMiddleware({
        origin: UNTRUSTED_ORIGIN,
        csrfHeader: "1",
    });

    assertRejected(error, "CSRF_ORIGIN_REJECTED");
});

// Null Origin
test("CSRF rejects null origin", () => {
    const error = executeMiddleware({
        origin: "null",
        csrfHeader: "1",
    });

    assertRejected(error, "CSRF_ORIGIN_REJECTED");
});

// Missing protection header
test("CSRF rejects missing protection header", () => {
    const error = executeMiddleware({
        origin: TRUSTED_ORIGIN,
    });

    assertRejected(error, "CSRF_HEADER_REQUIRED");
});

// Invalid protection header
test("CSRF rejects invalid protection header", () => {
    const error = executeMiddleware({
        origin: TRUSTED_ORIGIN,
        csrfHeader: "0",
    });

    assertRejected(error, "CSRF_HEADER_REQUIRED");
});

// Empty protection header
test("CSRF rejects empty protection header", () => {
    const error = executeMiddleware({
        origin: TRUSTED_ORIGIN,
        csrfHeader: "",
    });

    assertRejected(error, "CSRF_HEADER_REQUIRED");
});

// Similar but untrusted origin
test("CSRF rejects lookalike origin", () => {
    const error = executeMiddleware({
        origin: "http://localhost:51730",
        csrfHeader: "1",
    });

    assertRejected(error, "CSRF_ORIGIN_REJECTED");
});

// Different protocol
test("CSRF rejects origin with different protocol", () => {
    const error = executeMiddleware({
        origin: "https://localhost:5173",
        csrfHeader: "1",
    });

    assertRejected(error, "CSRF_ORIGIN_REJECTED");
});

// Unrecognized HTTP method
test("CSRF protects unrecognized HTTP methods", () => {
    const error = executeMiddleware({
        method: "CUSTOM",
    });

    assertRejected(error, "CSRF_ORIGIN_REJECTED");
});