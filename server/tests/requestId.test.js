const { test } = require("node:test");
const assert = require("node:assert/strict");

const requestId = require(
    "../src/middleware/requestId.middleware"
);

const UUID_PATTERN =
    /^[0-9a-f]{8}-[0-9a-f]{4}-4[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i;

const executeMiddleware = (headers = {}) => {
    const req = { headers };
    const responseHeaders = {};

    let nextCalls = 0;

    const res = {
        setHeader(name, value) {
            responseHeaders[name.toLowerCase()] = value;
        },
    };

    requestId(req, res, () => {
        nextCalls++;
    });

    return {
        req,
        responseHeaders,
        nextCalls,
    };
};

test("Generates a valid UUID v4 request ID", () => {
    const { req } = executeMiddleware();

    assert.match(req.id, UUID_PATTERN);
});

test("Sets request ID in response header", () => {
    const { req, responseHeaders } = executeMiddleware();

    assert.equal(
        responseHeaders["x-request-id"],
        req.id
    );
});

test("Generates unique IDs for multiple requests", () => {
    const ids = new Set();

    for (let i = 0; i < 1000; i++) {
        const { req } = executeMiddleware();

        ids.add(req.id);
    }

    assert.equal(ids.size, 1000);
});

test("Does not trust client supplied request ID", () => {
    const clientId = "untrusted-client-id";

    const { req } = executeMiddleware({
        "x-request-id": clientId,
    });

    assert.notEqual(req.id, clientId);
    assert.match(req.id, UUID_PATTERN);
});

test("Calls next middleware exactly once", () => {
    const { nextCalls } = executeMiddleware();

    assert.equal(nextCalls, 1);
});