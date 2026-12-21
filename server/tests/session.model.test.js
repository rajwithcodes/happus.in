const { test } = require("node:test");
const assert = require("node:assert/strict");
const mongoose = require("mongoose");

const Session = require("../src/models/Session");

const TEST_TOKEN_HASH = "a".repeat(64);

const createSession = (overrides = {}) => {
    return new Session({
        user: new mongoose.Types.ObjectId(),
        refreshTokenHash: TEST_TOKEN_HASH,
        expiresAt: new Date(
            Date.now() + 7 * 24 * 60 * 60 * 1000
        ),
        ...overrides,
    });
};

const assertValidationError = async (session, field) => {
    await assert.rejects(
        () => session.validate(),
        (error) => {
            assert.equal(
                error.name,
                "ValidationError"
            );

            assert.ok(
                error.errors[field],
                `Expected validation error for ${field}`
            );

            return true;
        }
    );
};

test("Session accepts valid session document", async () => {
    const session = createSession();

    await session.validate();
});

test("Session requires user ID", async () => {
    const session = createSession({
        user: undefined,
    });

    await assertValidationError(session, "user");
});

test("Session rejects invalid user ID", async () => {
    const session = createSession({
        user: "invalid-user-id",
    });

    await assertValidationError(session, "user");
});

test("Session requires refresh token hash", async () => {
    const session = createSession({
        refreshTokenHash: undefined,
    });

    await assertValidationError(
        session,
        "refreshTokenHash"
    );
});

test("Session rejects short token hash", async () => {
    const session = createSession({
        refreshTokenHash: "a".repeat(63),
    });

    await assertValidationError(
        session,
        "refreshTokenHash"
    );
});

test("Session rejects excessively long token hash", async () => {
    const session = createSession({
        refreshTokenHash: "a".repeat(65),
    });

    await assertValidationError(
        session,
        "refreshTokenHash"
    );
});

test("Session rejects non-hexadecimal token hash", async () => {
    const session = createSession({
        refreshTokenHash: "g".repeat(64),
    });

    await assertValidationError(
        session,
        "refreshTokenHash"
    );
});

test("Session rejects uppercase token hash", async () => {
    const session = createSession({
        refreshTokenHash: "A".repeat(64),
    });

    await assertValidationError(
        session,
        "refreshTokenHash"
    );
});

test("Session requires expiry date", async () => {
    const session = createSession({
        expiresAt: undefined,
    });

    await assertValidationError(
        session,
        "expiresAt"
    );
});

test("Session rejects invalid expiry date", async () => {
    const session = createSession({
        expiresAt: "invalid-date",
    });

    await assertValidationError(
        session,
        "expiresAt"
    );
});

test("Session defaults revocation fields to null", () => {
    const session = createSession();

    assert.equal(session.revokedAt, null);
    assert.equal(session.revokedReason, null);
});

test("Session defaults device metadata to null", () => {
    const session = createSession();

    assert.equal(session.ipAddress, null);
    assert.equal(session.userAgent, null);
});

test("Session defaults lastUsedAt to current time", () => {
    const before = Date.now();

    const session = createSession();

    const after = Date.now();

    assert.ok(session.lastUsedAt instanceof Date);

    assert.ok(
        session.lastUsedAt.getTime() >= before
    );

    assert.ok(
        session.lastUsedAt.getTime() <= after
    );
});

test("Session trims device metadata", async () => {
    const session = createSession({
        ipAddress: "  127.0.0.1  ",
        userAgent: "  Test Browser  ",
    });

    await session.validate();

    assert.equal(
        session.ipAddress,
        "127.0.0.1"
    );

    assert.equal(
        session.userAgent,
        "Test Browser"
    );
});

test("Session rejects excessively long IP address", async () => {
    const session = createSession({
        ipAddress: "a".repeat(46),
    });

    await assertValidationError(
        session,
        "ipAddress"
    );
});

test("Session rejects excessively long user agent", async () => {
    const session = createSession({
        userAgent: "a".repeat(501),
    });

    await assertValidationError(
        session,
        "userAgent"
    );
});

test("Session accepts valid revocation reasons", async () => {
    const reasons = [
        "LOGOUT",
        "LOGOUT_ALL",
        "PASSWORD_CHANGED",
        "ACCOUNT_SUSPENDED",
        "ACCOUNT_DEACTIVATED",
        "ROLE_CHANGED",
        "TOKEN_REUSE_DETECTED",
        "ADMIN_REVOKED",
        "SECURITY_EVENT",
    ];

    for (const reason of reasons) {
        const session = createSession({
            revokedAt: new Date(),
            revokedReason: reason,
        });

        await session.validate();
    }
});

test("Session rejects unknown revocation reason", async () => {
    const session = createSession({
        revokedAt: new Date(),
        revokedReason: "UNKNOWN_REASON",
    });

    await assertValidationError(
        session,
        "revokedReason"
    );
});

test("Session user reference is immutable in schema", () => {
    assert.equal(
        Session.schema.path("user")
            .options.immutable,
        true
    );
});

test("Session token hash is excluded by default", () => {
    assert.equal(
        Session.schema.path("refreshTokenHash")
            .options.select,
        false
    );
});

test("Session excludes token hash from JSON", () => {
    const session = createSession();

    const serialized = session.toJSON();

    assert.equal(
        Object.hasOwn(
            serialized,
            "refreshTokenHash"
        ),
        false
    );
});

test("Session excludes version key from JSON", () => {
    const session = createSession({
        __v: 0,
    });

    assert.equal(
        Object.hasOwn(session.toJSON(), "__v"),
        false
    );
});

test("Session defines unique refresh token hash index", () => {
    const index = Session.schema.indexes().find(
        ([fields]) => fields.refreshTokenHash === 1
    );

    assert.ok(index);
    assert.equal(index[1].unique, true);
});

test("Session defines compound user session index", () => {
    const index = Session.schema.indexes().find(
        ([fields]) =>
            fields.user === 1 &&
            fields.revokedAt === 1 &&
            fields.expiresAt === 1
    );

    assert.ok(index);
});

test("Session defines expiry TTL index", () => {
    const index = Session.schema.indexes().find(
        ([fields]) =>
            fields.expiresAt === 1 &&
            Object.keys(fields).length === 1
    );

    assert.ok(index);

    assert.equal(
        index[1].expireAfterSeconds,
        0
    );
});