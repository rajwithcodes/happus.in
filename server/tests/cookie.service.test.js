const { test } = require("node:test");
const assert = require("node:assert/strict");
const { spawnSync } = require("node:child_process");
const path = require("node:path");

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
    BCRYPT_SALT_ROUNDS: "10",
});

const {
    COOKIE_NAMES,
    setAccessTokenCookie,
    setRefreshTokenCookie,
    setAuthCookies,
    clearAuthCookies,
    getAccessTokenFromCookie,
    getRefreshTokenFromCookie,
} = require("../src/services/cookie.service");

const ACCESS_TOKEN = "test-access-token";
const REFRESH_TOKEN = "a".repeat(64);

const createExpiry = () =>
    new Date(Date.now() + 7 * 24 * 60 * 60 * 1000);

const createMockResponse = () => {
    const cookies = [];
    const clearedCookies = [];

    const res = {
        cookie(name, value, options) {
            cookies.push({
                name,
                value,
                options: { ...options },
            });

            return this;
        },

        clearCookie(name, options) {
            clearedCookies.push({
                name,
                options: { ...options },
            });

            return this;
        },
    };

    return {
        res,
        cookies,
        clearedCookies,
    };
};

const createAccessCookie = () => {
    const { res, cookies } = createMockResponse();

    setAccessTokenCookie(res, ACCESS_TOKEN);

    return cookies[0];
};

const createRefreshCookie = () => {
    const { res, cookies } = createMockResponse();

    setRefreshTokenCookie(
        res,
        REFRESH_TOKEN,
        createExpiry()
    );

    return cookies[0];
};

// Cookie constants

test("Defines correct access token cookie name", () => {
    assert.equal(
        COOKIE_NAMES.ACCESS_TOKEN,
        "happus_access_token"
    );
});

test("Defines correct refresh token cookie name", () => {
    assert.equal(
        COOKIE_NAMES.REFRESH_TOKEN,
        "happus_refresh_token"
    );
});

test("Cookie name constants are immutable", () => {
    assert.ok(Object.isFrozen(COOKIE_NAMES));
});

// Access token cookie

test("Sets correct access token cookie", () => {
    const cookie = createAccessCookie();

    assert.equal(
        cookie.name,
        COOKIE_NAMES.ACCESS_TOKEN
    );

    assert.equal(cookie.value, ACCESS_TOKEN);
});

test("Access token cookie is HttpOnly", () => {
    const cookie = createAccessCookie();

    assert.equal(cookie.options.httpOnly, true);
});

test("Access token cookie uses SameSite lax", () => {
    const cookie = createAccessCookie();

    assert.equal(cookie.options.sameSite, "lax");
});

test("Access token cookie is restricted to API path", () => {
    const cookie = createAccessCookie();

    assert.equal(cookie.options.path, "/api");
});

test("Access token cookie expires after fifteen minutes", () => {
    const cookie = createAccessCookie();

    assert.equal(
        cookie.options.maxAge,
        15 * 60 * 1000
    );
});

test("Access token cookie allows local HTTP in test environment", () => {
    const cookie = createAccessCookie();

    assert.equal(cookie.options.secure, false);
});

test("Access token cookie is host-only", () => {
    const cookie = createAccessCookie();

    assert.equal(
        Object.hasOwn(cookie.options, "domain"),
        false
    );
});

// Refresh token cookie

test("Sets correct refresh token cookie", () => {
    const cookie = createRefreshCookie();

    assert.equal(
        cookie.name,
        COOKIE_NAMES.REFRESH_TOKEN
    );

    assert.equal(cookie.value, REFRESH_TOKEN);
});

test("Refresh token cookie is HttpOnly", () => {
    const cookie = createRefreshCookie();

    assert.equal(cookie.options.httpOnly, true);
});

test("Refresh token cookie uses SameSite lax", () => {
    const cookie = createRefreshCookie();

    assert.equal(cookie.options.sameSite, "lax");
});

test("Refresh token cookie is restricted to authentication path", () => {
    const cookie = createRefreshCookie();

    assert.equal(
        cookie.options.path,
        "/api/auth"
    );
});

test("Refresh token cookie preserves session expiry", () => {
    const { res, cookies } = createMockResponse();

    const expiresAt = createExpiry();

    setRefreshTokenCookie(
        res,
        REFRESH_TOKEN,
        expiresAt
    );

    assert.deepEqual(
        cookies[0].options.expires,
        expiresAt
    );
});

test("Refresh token cookie allows local HTTP in test environment", () => {
    const cookie = createRefreshCookie();

    assert.equal(cookie.options.secure, false);
});

test("Refresh token cookie is host-only", () => {
    const cookie = createRefreshCookie();

    assert.equal(
        Object.hasOwn(cookie.options, "domain"),
        false
    );
});

test("Refresh token cookie does not override expiry with maxAge", () => {
    const cookie = createRefreshCookie();

    assert.equal(
        Object.hasOwn(cookie.options, "maxAge"),
        false
    );
});

// Invalid refresh token expiry

test("Rejects expired refresh token cookie", () => {
    const { res, cookies } = createMockResponse();

    assert.throws(() =>
        setRefreshTokenCookie(
            res,
            REFRESH_TOKEN,
            new Date(Date.now() - 60000)
        )
    );

    assert.equal(cookies.length, 0);
});

test("Rejects invalid refresh token expiry date", () => {
    const { res, cookies } = createMockResponse();

    assert.throws(() =>
        setRefreshTokenCookie(
            res,
            REFRESH_TOKEN,
            new Date("invalid")
        )
    );

    assert.equal(cookies.length, 0);
});

test("Rejects missing refresh token expiry", () => {
    const { res, cookies } = createMockResponse();

    assert.throws(() =>
        setRefreshTokenCookie(
            res,
            REFRESH_TOKEN,
            undefined
        )
    );

    assert.equal(cookies.length, 0);
});

test("Rejects string instead of refresh token expiry Date", () => {
    const { res, cookies } = createMockResponse();

    assert.throws(() =>
        setRefreshTokenCookie(
            res,
            REFRESH_TOKEN,
            createExpiry().toISOString()
        )
    );

    assert.equal(cookies.length, 0);
});

// Combined authentication cookies

test("Sets both authentication cookies", () => {
    const { res, cookies } = createMockResponse();

    setAuthCookies(res, {
        accessToken: ACCESS_TOKEN,
        refreshToken: REFRESH_TOKEN,
        refreshTokenExpiresAt: createExpiry(),
    });

    assert.equal(cookies.length, 2);

    assert.deepEqual(
        cookies.map((cookie) => cookie.name).sort(),
        [
            COOKIE_NAMES.ACCESS_TOKEN,
            COOKIE_NAMES.REFRESH_TOKEN,
        ].sort()
    );
});

test("Invalid refresh expiry prevents partial cookie assignment", () => {
    const { res, cookies } = createMockResponse();

    assert.throws(() =>
        setAuthCookies(res, {
            accessToken: ACCESS_TOKEN,
            refreshToken: REFRESH_TOKEN,
            refreshTokenExpiresAt: new Date("invalid"),
        })
    );

    assert.equal(cookies.length, 0);
});

// Cookie clearing

test("Clears both authentication cookies", () => {
    const { res, clearedCookies } =
        createMockResponse();

    clearAuthCookies(res);

    assert.equal(clearedCookies.length, 2);

    assert.deepEqual(
        clearedCookies.map((cookie) => cookie.name).sort(),
        [
            COOKIE_NAMES.ACCESS_TOKEN,
            COOKIE_NAMES.REFRESH_TOKEN,
        ].sort()
    );
});

test("Clears access token cookie using original path", () => {
    const { res, clearedCookies } =
        createMockResponse();

    clearAuthCookies(res);

    const cookie = clearedCookies.find(
        (item) =>
            item.name === COOKIE_NAMES.ACCESS_TOKEN
    );

    assert.equal(cookie.options.path, "/api");
});

test("Clears refresh token cookie using original path", () => {
    const { res, clearedCookies } =
        createMockResponse();

    clearAuthCookies(res);

    const cookie = clearedCookies.find(
        (item) =>
            item.name === COOKIE_NAMES.REFRESH_TOKEN
    );

    assert.equal(
        cookie.options.path,
        "/api/auth"
    );
});

test("Cookie clearing preserves original security options", () => {
    const { res, clearedCookies } =
        createMockResponse();

    clearAuthCookies(res);

    for (const cookie of clearedCookies) {
        assert.equal(cookie.options.httpOnly, true);
        assert.equal(cookie.options.sameSite, "lax");
        assert.equal(cookie.options.secure, false);

        assert.equal(
            Object.hasOwn(cookie.options, "domain"),
            false
        );
    }
});

test("Cookie clearing excludes custom expiration options", () => {
    const { res, clearedCookies } =
        createMockResponse();

    clearAuthCookies(res);

    for (const cookie of clearedCookies) {
        assert.equal(
            Object.hasOwn(cookie.options, "maxAge"),
            false
        );

        assert.equal(
            Object.hasOwn(cookie.options, "expires"),
            false
        );
    }
});

// Cookie extraction

test("Extracts access token from request cookies", () => {
    const req = {
        cookies: {
            [COOKIE_NAMES.ACCESS_TOKEN]: ACCESS_TOKEN,
        },
    };

    assert.equal(
        getAccessTokenFromCookie(req),
        ACCESS_TOKEN
    );
});

test("Extracts refresh token from request cookies", () => {
    const req = {
        cookies: {
            [COOKIE_NAMES.REFRESH_TOKEN]: REFRESH_TOKEN,
        },
    };

    assert.equal(
        getRefreshTokenFromCookie(req),
        REFRESH_TOKEN
    );
});

test("Returns null when access token cookie is missing", () => {
    assert.equal(
        getAccessTokenFromCookie({ cookies: {} }),
        null
    );
});

test("Returns null when refresh token cookie is missing", () => {
    assert.equal(
        getRefreshTokenFromCookie({ cookies: {} }),
        null
    );
});

test("Handles missing request cookies object safely", () => {
    assert.equal(
        getAccessTokenFromCookie({}),
        null
    );

    assert.equal(
        getRefreshTokenFromCookie({}),
        null
    );
});

test("Ignores unrelated cookies", () => {
    const req = {
        cookies: {
            unrelated_cookie: "unrelated-value",
        },
    };

    assert.equal(
        getAccessTokenFromCookie(req),
        null
    );

    assert.equal(
        getRefreshTokenFromCookie(req),
        null
    );
});

// Production security

test("Production authentication cookies enforce HTTPS", () => {
    const servicePath = path.resolve(
        __dirname,
        "../src/services/cookie.service.js"
    );

    const script = `
        const assert = require("node:assert/strict");
        const service = require(${JSON.stringify(servicePath)});

        const cookies = [];

        const res = {
            cookie(name, value, options) {
                cookies.push(options);
                return this;
            },
            clearCookie(name, options) {
                cookies.push(options);
                return this;
            }
        };

        service.setAuthCookies(res, {
            accessToken: "test-access-token",
            refreshToken: "a".repeat(64),
            refreshTokenExpiresAt:
                new Date(Date.now() + 60000)
        });

        service.clearAuthCookies(res);

        assert.equal(cookies.length, 4);

        for (const options of cookies) {
            assert.equal(options.secure, true);
            assert.equal(options.httpOnly, true);
            assert.equal(options.sameSite, "lax");
        }
    `;

    const result = spawnSync(
        process.execPath,
        ["-e", script],
        {
            env: {
                ...process.env,
                NODE_ENV: "production",
                MONGODB_DB_NAME: "happus_erp_prod",
                CLIENT_URL: "https://happus.in",
            },
            encoding: "utf8",
            timeout: 10000,
        }
    );

    assert.ifError(result.error);

    assert.equal(
        result.status,
        0,
        result.stderr || result.stdout
    );
});