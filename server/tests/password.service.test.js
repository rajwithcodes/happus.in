const { test } = require("node:test");
const assert = require("node:assert/strict");
const bcrypt = require("bcryptjs");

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
    validatePassword,
    hashPassword,
    verifyPassword,
    needsRehash,
} = require("../src/services/password.service");

const TEST_PASSWORD = "HappusTestPassword123!";

const assertPasswordError = (password, code) => {
    assert.throws(
        () => validatePassword(password),
        (error) => {
            assert.equal(error.statusCode, 400);
            assert.equal(error.code, code);

            return true;
        }
    );
};

// Password validation

test("Accepts valid password", () => {
    assert.doesNotThrow(
        () => validatePassword(TEST_PASSWORD)
    );
});

test("Rejects undefined password", () => {
    assertPasswordError(
        undefined,
        "INVALID_PASSWORD"
    );
});

test("Rejects null password", () => {
    assertPasswordError(
        null,
        "INVALID_PASSWORD"
    );
});

test("Rejects numeric password", () => {
    assertPasswordError(
        123456789012,
        "INVALID_PASSWORD"
    );
});

test("Rejects object password", () => {
    assertPasswordError(
        {},
        "INVALID_PASSWORD"
    );
});

test("Rejects empty password", () => {
    assertPasswordError(
        "",
        "PASSWORD_TOO_SHORT"
    );
});

test("Rejects password shorter than twelve characters", () => {
    assertPasswordError(
        "a".repeat(11),
        "PASSWORD_TOO_SHORT"
    );
});

test("Accepts twelve-character password", () => {
    assert.doesNotThrow(
        () => validatePassword("a".repeat(12))
    );
});

test("Accepts password containing exactly 72 bytes", () => {
    assert.doesNotThrow(
        () => validatePassword("a".repeat(72))
    );
});

test("Rejects password exceeding 72 bytes", () => {
    assertPasswordError(
        "a".repeat(73),
        "PASSWORD_TOO_LONG"
    );
});

test("Accepts Unicode password within byte limit", () => {
    assert.doesNotThrow(
        () => validatePassword("😀".repeat(18))
    );
});

test("Rejects Unicode password exceeding byte limit", () => {
    assertPasswordError(
        "😀".repeat(19),
        "PASSWORD_TOO_LONG"
    );
});

test("Counts Unicode code points for minimum length", () => {
    assertPasswordError(
        "😀".repeat(11),
        "PASSWORD_TOO_SHORT"
    );
});

// Password hashing

test("Generates valid bcrypt password hash", async () => {
    const hash = await hashPassword(TEST_PASSWORD);

    assert.match(
        hash,
        /^\$2[aby]\$\d{2}\$[./A-Za-z0-9]{53}$/
    );

    assert.equal(hash.length, 60);
});

test("Password hash does not equal plaintext", async () => {
    const hash = await hashPassword(TEST_PASSWORD);

    assert.notEqual(hash, TEST_PASSWORD);
});

test("Uses configured bcrypt salt rounds", async () => {
    const hash = await hashPassword(TEST_PASSWORD);

    assert.equal(
        bcrypt.getRounds(hash),
        10
    );
});

test("Identical passwords generate different hashes", async () => {
    const firstHash =
        await hashPassword(TEST_PASSWORD);

    const secondHash =
        await hashPassword(TEST_PASSWORD);

    assert.notEqual(firstHash, secondHash);
});

test("Hashing rejects invalid password", async () => {
    await assert.rejects(
        () => hashPassword("short"),
        (error) => {
            assert.equal(
                error.code,
                "PASSWORD_TOO_SHORT"
            );

            return true;
        }
    );
});

// Password verification

test("Correct password verification succeeds", async () => {
    const hash = await hashPassword(TEST_PASSWORD);

    assert.equal(
        await verifyPassword(TEST_PASSWORD, hash),
        true
    );
});

test("Incorrect password verification fails", async () => {
    const hash = await hashPassword(TEST_PASSWORD);

    assert.equal(
        await verifyPassword("WrongPassword123!", hash),
        false
    );
});

test("Verification rejects invalid password type", async () => {
    const hash = await hashPassword(TEST_PASSWORD);

    assert.equal(
        await verifyPassword(null, hash),
        false
    );
});

test("Verification rejects empty password", async () => {
    const hash = await hashPassword(TEST_PASSWORD);

    assert.equal(
        await verifyPassword("", hash),
        false
    );
});

test("Verification rejects password exceeding byte limit", async () => {
    const hash = await hashPassword(TEST_PASSWORD);

    assert.equal(
        await verifyPassword("a".repeat(73), hash),
        false
    );
});

test("Verification rejects malformed bcrypt hash", async () => {
    assert.equal(
        await verifyPassword(
            TEST_PASSWORD,
            "invalid-hash"
        ),
        false
    );
});

test("Verification rejects missing bcrypt hash", async () => {
    assert.equal(
        await verifyPassword(
            TEST_PASSWORD,
            undefined
        ),
        false
    );
});

test("Verification rejects excessive bcrypt cost", async () => {
    const invalidHash =
        "$2b$15$" + "a".repeat(53);

    assert.equal(
        await verifyPassword(
            TEST_PASSWORD,
            invalidHash
        ),
        false
    );
});

test("Password verification preserves whitespace", async () => {
    const password = "  SecurePassword123!  ";

    const hash = await hashPassword(password);

    assert.equal(
        await verifyPassword(password, hash),
        true
    );

    assert.equal(
        await verifyPassword(password.trim(), hash),
        false
    );
});

test("Verification rejects bcrypt truncation bypass", async () => {
    const password = "a".repeat(72);

    const hash = await hashPassword(password);

    assert.equal(
        await verifyPassword(password + "b", hash),
        false
    );
});

// Password rehashing

test("Current bcrypt cost does not require rehash", async () => {
    const hash = await hashPassword(TEST_PASSWORD);

    assert.equal(
        needsRehash(hash),
        false
    );
});

test("Older bcrypt cost requires rehash", async () => {
    const oldHash = await bcrypt.hash(
        TEST_PASSWORD,
        4
    );

    assert.equal(
        needsRehash(oldHash),
        true
    );
});

test("Invalid hash requires rehash", () => {
    assert.equal(
        needsRehash("invalid-hash"),
        true
    );
});

test("Missing hash requires rehash", () => {
    assert.equal(
        needsRehash(undefined),
        true
    );
});