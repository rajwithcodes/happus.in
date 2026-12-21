const {
    test,
    before,
    after,
} = require("node:test");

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

const app = require("../src/app");

const TRUSTED_ORIGIN = "http://localhost:5173";
const UNTRUSTED_ORIGIN = "https://malicious.example";

let server;
let baseURL;

before(async () => {
    await new Promise((resolve, reject) => {
        server = app.listen(
            0,
            "127.0.0.1",
            resolve
        );

        server.once("error", reject);
    });

    baseURL =
        `http://127.0.0.1:${server.address().port}`;
});

after(async () => {
    if (!server) return;

    await new Promise((resolve, reject) => {
        server.close((error) => {
            if (error) {
                return reject(error);
            }

            resolve();
        });
    });
});

const request = async ({
    method = "POST",
    headers = {},
    body,
    path = "/api/csrf-integration-test",
} = {}) => {
    const response = await fetch(
        `${baseURL}${path}`,
        {
            method,
            headers,
            body,
        }
    );

    const data = await response.text();

    return {
        status: response.status,
        headers: response.headers,
        data: data ? JSON.parse(data) : null,
    };
};

test("Actual API rejects POST without origin", async () => {
    const result = await request();

    assert.equal(result.status, 403);

    assert.equal(
        result.data.code,
        "CSRF_ORIGIN_REJECTED"
    );
});

test("Actual API rejects untrusted origin", async () => {
    const result = await request({
        headers: {
            Origin: UNTRUSTED_ORIGIN,
            "X-CSRF-Protection": "1",
        },
    });

    assert.equal(result.status, 403);

    assert.equal(
        result.data.code,
        "CSRF_ORIGIN_REJECTED"
    );
});

test("Actual API rejects missing CSRF header", async () => {
    const result = await request({
        headers: {
            Origin: TRUSTED_ORIGIN,
        },
    });

    assert.equal(result.status, 403);

    assert.equal(
        result.data.code,
        "CSRF_HEADER_REQUIRED"
    );
});

test("Actual API rejects incorrect CSRF header", async () => {
    const result = await request({
        headers: {
            Origin: TRUSTED_ORIGIN,
            "X-CSRF-Protection": "invalid",
        },
    });

    assert.equal(result.status, 403);

    assert.equal(
        result.data.code,
        "CSRF_HEADER_REQUIRED"
    );
});

test("Valid POST passes CSRF and reaches route handler chain", async () => {
    const result = await request({
        headers: {
            Origin: TRUSTED_ORIGIN,
            "X-CSRF-Protection": "1",
        },
    });

    assert.equal(result.status, 404);

    assert.equal(
        result.data.code,
        "ROUTE_NOT_FOUND"
    );
});

test("CSRF rejects request before malformed JSON parsing", async () => {
    const result = await request({
        headers: {
            "Content-Type": "application/json",
        },
        body: '{"invalid":',
    });

    assert.equal(result.status, 403);

    assert.equal(
        result.data.code,
        "CSRF_ORIGIN_REJECTED"
    );
});

test("Valid CSRF request reaches JSON parser", async () => {
    const result = await request({
        headers: {
            Origin: TRUSTED_ORIGIN,
            "X-CSRF-Protection": "1",
            "Content-Type": "application/json",
        },
        body: '{"invalid":',
    });

    assert.equal(result.status, 400);

    assert.equal(
        result.data.code,
        "INVALID_JSON"
    );
});

test("CSRF header is supported by CORS preflight", async () => {
    const result = await request({
        method: "OPTIONS",
        headers: {
            Origin: TRUSTED_ORIGIN,
            "Access-Control-Request-Method": "POST",
            "Access-Control-Request-Headers":
                "x-csrf-protection,content-type",
        },
    });

    assert.equal(result.status, 204);

    assert.equal(
        result.headers.get(
            "access-control-allow-origin"
        ),
        TRUSTED_ORIGIN
    );

    assert.match(
        result.headers.get(
            "access-control-allow-headers"
        ) || "",
        /x-csrf-protection/i
    );
});

test("CSRF does not block normal health requests", async () => {
    const result = await request({
        method: "GET",
        path: "/api/health/live",
    });

    assert.equal(result.status, 200);
});

test("CSRF errors contain matching request ID", async () => {
    const result = await request();

    assert.equal(result.status, 403);

    const requestId =
        result.headers.get("x-request-id");

    assert.ok(requestId);

    assert.equal(
        result.data.requestId,
        requestId
    );
});