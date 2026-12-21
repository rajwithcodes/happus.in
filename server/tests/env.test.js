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
    JWT_ACCESS_SECRET: "a".repeat(64),
    JWT_ACCESS_EXPIRES_IN: "15m",
    REFRESH_TOKEN_EXPIRES_DAYS: "7",
    BCRYPT_SALT_ROUNDS: "12",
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

        // Authentication configuration tests

    ["Valid authentication configuration", {
        JWT_ACCESS_SECRET: "b".repeat(64),
        JWT_ACCESS_EXPIRES_IN: "15m",
        REFRESH_TOKEN_EXPIRES_DAYS: "7",
        BCRYPT_SALT_ROUNDS: "12",
    }, true],

    ["Missing JWT access secret", {
        JWT_ACCESS_SECRET: undefined,
    }, false],

    ["Empty JWT access secret", {
        JWT_ACCESS_SECRET: "",
    }, false],

    ["JWT access secret too short", {
        JWT_ACCESS_SECRET: "a".repeat(63),
    }, false],

    ["JWT access secret too long", {
        JWT_ACCESS_SECRET: "a".repeat(65),
    }, false],

    ["Non-hexadecimal JWT access secret", {
        JWT_ACCESS_SECRET: "g".repeat(64),
    }, false],

    ["Minimum access token expiry", {
        JWT_ACCESS_EXPIRES_IN: "1m",
    }, true],

    ["Maximum access token expiry", {
        JWT_ACCESS_EXPIRES_IN: "15m",
    }, true],

    ["Access token expiry exceeds limit", {
        JWT_ACCESS_EXPIRES_IN: "30m",
    }, false],

    ["Zero access token expiry", {
        JWT_ACCESS_EXPIRES_IN: "0m",
    }, false],

    ["Invalid access token expiry unit", {
        JWT_ACCESS_EXPIRES_IN: "1h",
    }, false],

    ["Minimum refresh token expiry", {
        REFRESH_TOKEN_EXPIRES_DAYS: "1",
    }, true],

    ["Maximum refresh token expiry", {
        REFRESH_TOKEN_EXPIRES_DAYS: "30",
    }, true],

    ["Zero refresh token expiry", {
        REFRESH_TOKEN_EXPIRES_DAYS: "0",
    }, false],

    ["Refresh token expiry exceeds limit", {
        REFRESH_TOKEN_EXPIRES_DAYS: "31",
    }, false],

    ["Fractional refresh token expiry", {
        REFRESH_TOKEN_EXPIRES_DAYS: "7.5",
    }, false],

    ["Minimum bcrypt salt rounds", {
        BCRYPT_SALT_ROUNDS: "10",
    }, true],

    ["Maximum bcrypt salt rounds", {
        BCRYPT_SALT_ROUNDS: "14",
    }, true],

    ["bcrypt salt rounds below minimum", {
        BCRYPT_SALT_ROUNDS: "9",
    }, false],

    ["bcrypt salt rounds above maximum", {
        BCRYPT_SALT_ROUNDS: "15",
    }, false],

    ["Fractional bcrypt salt rounds", {
        BCRYPT_SALT_ROUNDS: "12.5",
    }, false],

    ["Default authentication configuration", {
        JWT_ACCESS_EXPIRES_IN: undefined,
        REFRESH_TOKEN_EXPIRES_DAYS: undefined,
        BCRYPT_SALT_ROUNDS: undefined,
    }, true],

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
test("Authentication defaults contain expected values", () => {
    const result = spawnSync(
        process.execPath,
        [
            "-e",
            `
                const env = require(${JSON.stringify(envPath)});

                console.log(JSON.stringify({
                    accessTokenExpiry: env.JWT_ACCESS_EXPIRES_IN,
                    refreshTokenDays: env.REFRESH_TOKEN_EXPIRES_DAYS,
                    bcryptRounds: env.BCRYPT_SALT_ROUNDS,
                }));
            `,
        ],
        {
            env: {
                ...process.env,
                ...baseEnv,
                JWT_ACCESS_EXPIRES_IN: undefined,
                REFRESH_TOKEN_EXPIRES_DAYS: undefined,
                BCRYPT_SALT_ROUNDS: undefined,
            },
            encoding: "utf8",
            timeout: 10000,
        }
    );

    assert.ifError(result.error);

    assert.equal(result.status, 0, result.stderr);

    const config = JSON.parse(result.stdout);

    assert.deepEqual(config, {
        accessTokenExpiry: "15m",
        refreshTokenDays: 7,
        bcryptRounds: 12,
    });
});