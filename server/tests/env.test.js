const { test } = require("node:test");
const assert = require("node:assert/strict");
const { spawnSync } = require("node:child_process");
const path = require("node:path");

const envPath = path.resolve(
    __dirname,
    "../src/config/env.js"
);

const baseEnv = {
    NODE_ENV: "development",
    PORT: "5000",
    MONGODB_URI: "mongodb://localhost:27017",
    MONGODB_DB_NAME: "happus_erp_dev",
    CLIENT_URL: "http://localhost:5173",
    TRUST_PROXY_HOPS: "0",
};

const cases = [
    ["Valid development configuration", {}, true],

    ["Invalid port", {
        PORT: "99999"
    }, false],

    ["Invalid environment", {
        NODE_ENV: "staging"
    }, false],

    ["Missing MongoDB URI", {
        MONGODB_URI: ""
    }, false],

    ["Invalid MongoDB URI", {
        MONGODB_URI: "invalid-uri"
    }, false],

    ["Invalid client URL", {
        CLIENT_URL: "invalid-url"
    }, false],

    ["Client URL with path", {
        CLIENT_URL: "http://localhost:5173/admin"
    }, false],

    ["Invalid proxy hops", {
        TRUST_PROXY_HOPS: "6"
    }, false],

    ["Negative proxy hops", {
        TRUST_PROXY_HOPS: "-1"
    }, false],

    ["Development using production database", {
        MONGODB_DB_NAME: "happus_erp_prod"
    }, false],

    ["Valid test configuration", {
        NODE_ENV: "test",
        MONGODB_DB_NAME: "happus_erp_test"
    }, true],

    ["Valid production configuration", {
        NODE_ENV: "production",
        CLIENT_URL: "https://happus.in",
        MONGODB_DB_NAME: "happus_erp_prod"
    }, true],

    ["Production without HTTPS", {
        NODE_ENV: "production",
        CLIENT_URL: "http://happus.in",
        MONGODB_DB_NAME: "happus_erp_prod"
    }, false],

    ["Production using localhost", {
        NODE_ENV: "production",
        CLIENT_URL: "https://localhost",
        MONGODB_DB_NAME: "happus_erp_prod"
    }, false],

    ["Production using development database", {
        NODE_ENV: "production",
        CLIENT_URL: "https://happus.in",
        MONGODB_DB_NAME: "happus_erp_dev"
    }, false],
];

for (const [name, overrides, expected] of cases) {
    test(name, () => {
        const result = spawnSync(
            process.execPath,
            [
                "-e",
                `require(${JSON.stringify(envPath)})`,
            ],
            {
                env: {
                    ...process.env,
                    ...baseEnv,
                    ...overrides,
                },
                encoding: "utf8",
                timeout: 10000,
            }
        );

        assert.ifError(result.error);

        if (expected) {
            assert.equal(result.status, 0, result.stderr);
        } else {
            assert.equal(result.status, 1);

            assert.match(
                result.stderr,
                /Environment validation failed/
            );
        }
    });
}