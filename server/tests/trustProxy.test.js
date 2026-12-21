const { test } = require("node:test");
const assert = require("node:assert/strict");
const { spawnSync } = require("node:child_process");
const path = require("node:path");

const appPath = path.resolve(
    __dirname,
    "../src/app.js"
);

const baseEnv = {
    NODE_ENV: "test",
    PORT: "5000",
    MONGODB_URI: "mongodb://localhost:27017",
    JWT_ACCESS_SECRET: "a".repeat(64),
    JWT_ACCESS_EXPIRES_IN: "15m",
    REFRESH_TOKEN_EXPIRES_DAYS: "7",
    BCRYPT_SALT_ROUNDS: "12",
    MONGODB_DB_NAME: "happus_erp_test",
    CLIENT_URL: "http://localhost:5173",
};

const executeProxyTest = (hops, assertions) => {
    const script = `
        const assert = require("node:assert/strict");
        const app = require(${JSON.stringify(appPath)});

        ${assertions}
    `;

    const result = spawnSync(
        process.execPath,
        ["-e", script],
        {
            env: {
                ...process.env,
                ...baseEnv,
                TRUST_PROXY_HOPS: String(hops),
            },
            encoding: "utf8",
            timeout: 10000,
        }
    );

    assert.ifError(result.error);
    assert.equal(result.status, 0, result.stderr);
};

test("Disables trusted proxy when hops is zero", () => {
    executeProxyTest(0, `
        assert.equal(app.get("trust proxy"), false);
    `);
});

test("Supports a single trusted proxy hop", () => {
    executeProxyTest(1, `
        assert.equal(app.get("trust proxy"), 1);
    `);
});

test("Supports two trusted proxy hops", () => {
    executeProxyTest(2, `
        assert.equal(app.get("trust proxy"), 2);
    `);
});

test("Direct connections are not trusted with zero hops", () => {
    executeProxyTest(0, `
        const trust = app.get("trust proxy fn");

        assert.equal(trust("127.0.0.1", 0), false);
        assert.equal(trust("192.0.2.10", 0), false);
    `);
});

test("Single hop configuration trusts only first hop", () => {
    executeProxyTest(1, `
        const trust = app.get("trust proxy fn");

        assert.equal(trust("127.0.0.1", 0), true);
        assert.equal(trust("192.0.2.10", 1), false);
    `);
});

test("Two hop configuration respects hop boundaries", () => {
    executeProxyTest(2, `
        const trust = app.get("trust proxy fn");

        assert.equal(trust("127.0.0.1", 0), true);
        assert.equal(trust("192.0.2.10", 1), true);
        assert.equal(trust("192.0.2.20", 2), false);
    `);
});