const { test } = require("node:test");
const assert = require("node:assert/strict");
const { createHash } = require("node:crypto");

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
    generateRefreshToken,
    isValidRefreshToken,
    hashRefreshToken,
    verifyRefreshToken,
    getRefreshTokenExpiry,
    createRefreshToken,
} = require("../src/services/refreshToken.service");

const TOKEN_PATTERN = /^[a-f0-9]{64}$/;

const VALID_TOKEN = "a".repeat(64);

const SEVEN_DAYS_MS =
    7 * 24 * 60 * 60 * 1000;

const assertInvalidTokenError = (token) => {
    assert.throws(
        () => hashRefreshToken(token),
        (error) => {
            assert.equal(error.statusCode, 401);
            assert.equal(
                error.code,
                "INVALID_REFRESH_TOKEN"
            );

            return true;
        }
    );
};

// Token generation

test("Generates refresh token as string", () => {
    assert.equal(
        typeof generateRefreshToken(),
        "string"
    );
});

test("Generates refresh token with 64 characters", () => {
    assert.equal(
        generateRefreshToken().length,
        64
    );
});

test("Generates lowercase hexadecimal refresh token", () => {
    assert.match(
        generateRefreshToken(),
        TOKEN_PATTERN
    );
});

test("Generates different refresh tokens", () => {
    assert.notEqual(
        generateRefreshToken(),
        generateRefreshToken()
    );
});

test("Generates 100 unique refresh tokens", () => {
    const tokens = new Set();

    for (let index = 0; index < 100; index++) {
        tokens.add(generateRefreshToken());
    }

    assert.equal(tokens.size, 100);
});

// Token format validation

test("Accepts valid refresh token", () => {
    assert.equal(
        isValidRefreshToken(VALID_TOKEN),
        true
    );
});

test("Accepts generated refresh token", () => {
    assert.equal(
        isValidRefreshToken(generateRefreshToken()),
        true
    );
});

test("Rejects undefined refresh token", () => {
    assert.equal(
        isValidRefreshToken(undefined),
        false
    );
});

test("Rejects null refresh token", () => {
    assert.equal(
        isValidRefreshToken(null),
        false
    );
});

test("Rejects numeric refresh token", () => {
    assert.equal(
        isValidRefreshToken(123456),
        false
    );
});

test("Rejects empty refresh token", () => {
    assert.equal(
        isValidRefreshToken(""),
        false
    );
});

test("Rejects short refresh token", () => {
    assert.equal(
        isValidRefreshToken("a".repeat(63)),
        false
    );
});

test("Rejects excessively long refresh token", () => {
    assert.equal(
        isValidRefreshToken("a".repeat(65)),
        false
    );
});

test("Rejects non-hexadecimal refresh token", () => {
    assert.equal(
        isValidRefreshToken("g".repeat(64)),
        false
    );
});

test("Rejects uppercase hexadecimal refresh token", () => {
    assert.equal(
        isValidRefreshToken("A".repeat(64)),
        false
    );
});

test("Rejects refresh token containing whitespace", () => {
    assert.equal(
        isValidRefreshToken(
            " " + "a".repeat(63)
        ),
        false
    );
});

// Token hashing

test("Generates valid SHA-256 token hash", () => {
    const hash = hashRefreshToken(VALID_TOKEN);

    assert.match(hash, TOKEN_PATTERN);
});

test("Token hash differs from raw token", () => {
    assert.notEqual(
        hashRefreshToken(VALID_TOKEN),
        VALID_TOKEN
    );
});

test("Token hashing is deterministic", () => {
    assert.equal(
        hashRefreshToken(VALID_TOKEN),
        hashRefreshToken(VALID_TOKEN)
    );
});

test("Token hashing matches SHA-256 reference implementation", () => {
    const expectedHash = createHash("sha256")
        .update(VALID_TOKEN, "utf8")
        .digest("hex");

    assert.equal(
        hashRefreshToken(VALID_TOKEN),
        expectedHash
    );
});

test("Different tokens generate different hashes", () => {
    assert.notEqual(
        hashRefreshToken("a".repeat(64)),
        hashRefreshToken("b".repeat(64))
    );
});

test("Hashing rejects malformed refresh token", () => {
    assertInvalidTokenError("invalid-token");
});

test("Hashing rejects missing refresh token", () => {
    assertInvalidTokenError(undefined);
});

// Token verification

test("Verifies matching refresh token and hash", () => {
    const hash = hashRefreshToken(VALID_TOKEN);

    assert.equal(
        verifyRefreshToken(VALID_TOKEN, hash),
        true
    );
});

test("Rejects incorrect refresh token", () => {
    const hash = hashRefreshToken(VALID_TOKEN);

    assert.equal(
        verifyRefreshToken(
            "b".repeat(64),
            hash
        ),
        false
    );
});

test("Rejects malformed token during verification", () => {
    const hash = hashRefreshToken(VALID_TOKEN);

    assert.equal(
        verifyRefreshToken(
            "invalid-token",
            hash
        ),
        false
    );
});

test("Rejects missing token during verification", () => {
    const hash = hashRefreshToken(VALID_TOKEN);

    assert.equal(
        verifyRefreshToken(undefined, hash),
        false
    );
});

test("Rejects malformed stored hash", () => {
    assert.equal(
        verifyRefreshToken(
            VALID_TOKEN,
            "invalid-hash"
        ),
        false
    );
});

test("Rejects missing stored hash", () => {
    assert.equal(
        verifyRefreshToken(
            VALID_TOKEN,
            undefined
        ),
        false
    );
});

test("Rejects stored hash with incorrect length", () => {
    assert.equal(
        verifyRefreshToken(
            VALID_TOKEN,
            "a".repeat(63)
        ),
        false
    );
});

test("Rejects uppercase stored hash", () => {
    const hash = hashRefreshToken(VALID_TOKEN);

    assert.equal(
        verifyRefreshToken(
            VALID_TOKEN,
            hash.toUpperCase()
        ),
        false
    );
});

test("Rejects raw token used as stored hash", () => {
    assert.equal(
        verifyRefreshToken(
            VALID_TOKEN,
            VALID_TOKEN
        ),
        false
    );
});

// Token expiration

test("Returns refresh token expiry as Date", () => {
    assert.ok(
        getRefreshTokenExpiry() instanceof Date
    );
});

test("Returns valid future expiration date", () => {
    const expiresAt = getRefreshTokenExpiry();

    assert.ok(
        Number.isFinite(expiresAt.getTime())
    );

    assert.ok(
        expiresAt.getTime() > Date.now()
    );
});

test("Refresh token expiry matches configured seven days", () => {
    const before = Date.now();

    const expiresAt = getRefreshTokenExpiry();

    const after = Date.now();

    assert.ok(
        expiresAt.getTime() >=
            before + SEVEN_DAYS_MS
    );

    assert.ok(
        expiresAt.getTime() <=
            after + SEVEN_DAYS_MS
    );
});

// Complete refresh token creation

test("Creates complete refresh token object", () => {
    const result = createRefreshToken();

    assert.deepEqual(
        Object.keys(result).sort(),
        ["expiresAt", "token", "tokenHash"]
    );
});

test("Created refresh token has valid format", () => {
    const result = createRefreshToken();

    assert.match(
        result.token,
        TOKEN_PATTERN
    );
});

test("Created refresh token hash has valid format", () => {
    const result = createRefreshToken();

    assert.match(
        result.tokenHash,
        TOKEN_PATTERN
    );
});

test("Created refresh token hash matches raw token", () => {
    const result = createRefreshToken();

    assert.equal(
        result.tokenHash,
        hashRefreshToken(result.token)
    );
});

test("Created refresh token passes verification", () => {
    const result = createRefreshToken();

    assert.equal(
        verifyRefreshToken(
            result.token,
            result.tokenHash
        ),
        true
    );
});

test("Created refresh token has correct expiration", () => {
    const before = Date.now();

    const result = createRefreshToken();

    const after = Date.now();

    assert.ok(
        result.expiresAt instanceof Date
    );

    assert.ok(
        result.expiresAt.getTime() >=
            before + SEVEN_DAYS_MS
    );

    assert.ok(
        result.expiresAt.getTime() <=
            after + SEVEN_DAYS_MS
    );
});

test("Separate refresh token objects contain unique tokens and hashes", () => {
    const first = createRefreshToken();
    const second = createRefreshToken();

    assert.notEqual(
        first.token,
        second.token
    );

    assert.notEqual(
        first.tokenHash,
        second.tokenHash
    );
});