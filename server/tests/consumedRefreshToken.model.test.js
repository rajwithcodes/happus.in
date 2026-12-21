const { test } = require("node:test");
const assert = require("node:assert/strict");
const mongoose = require("mongoose");

const ConsumedRefreshToken = require(
    "../src/models/ConsumedRefreshToken"
);

const TEST_TOKEN_HASH = "a".repeat(64);

const createConsumedToken = (overrides = {}) => {
    return new ConsumedRefreshToken({
        session: new mongoose.Types.ObjectId(),
        tokenHash: TEST_TOKEN_HASH,
        expiresAt: new Date(
            Date.now() + 7 * 24 * 60 * 60 * 1000
        ),
        ...overrides,
    });
};

const assertValidationError = async (token, field) => {
    await assert.rejects(
        () => token.validate(),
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

test("Consumed token accepts valid document", async () => {
    const token = createConsumedToken();

    await token.validate();
});

test("Consumed token requires session ID", async () => {
    const token = createConsumedToken({
        session: undefined,
    });

    await assertValidationError(token, "session");
});

test("Consumed token rejects invalid session ID", async () => {
    const token = createConsumedToken({
        session: "invalid-session-id",
    });

    await assertValidationError(token, "session");
});

test("Consumed token requires token hash", async () => {
    const token = createConsumedToken({
        tokenHash: undefined,
    });

    await assertValidationError(token, "tokenHash");
});

test("Consumed token rejects short hash", async () => {
    const token = createConsumedToken({
        tokenHash: "a".repeat(63),
    });

    await assertValidationError(token, "tokenHash");
});

test("Consumed token rejects excessively long hash", async () => {
    const token = createConsumedToken({
        tokenHash: "a".repeat(65),
    });

    await assertValidationError(token, "tokenHash");
});

test("Consumed token rejects non-hexadecimal hash", async () => {
    const token = createConsumedToken({
        tokenHash: "g".repeat(64),
    });

    await assertValidationError(token, "tokenHash");
});

test("Consumed token rejects uppercase hash", async () => {
    const token = createConsumedToken({
        tokenHash: "A".repeat(64),
    });

    await assertValidationError(token, "tokenHash");
});

test("Consumed token requires expiry date", async () => {
    const token = createConsumedToken({
        expiresAt: undefined,
    });

    await assertValidationError(token, "expiresAt");
});

test("Consumed token rejects invalid expiry date", async () => {
    const token = createConsumedToken({
        expiresAt: "invalid-date",
    });

    await assertValidationError(token, "expiresAt");
});

test("Consumed token defaults consumedAt to current time", () => {
    const before = Date.now();

    const token = createConsumedToken();

    const after = Date.now();

    assert.ok(token.consumedAt instanceof Date);

    assert.ok(
        token.consumedAt.getTime() >= before
    );

    assert.ok(
        token.consumedAt.getTime() <= after
    );
});

test("Consumed token rejects invalid consumedAt date", async () => {
    const token = createConsumedToken({
        consumedAt: "invalid-date",
    });

    await assertValidationError(token, "consumedAt");
});

test("Consumed token requires consumedAt", async () => {
    const token = createConsumedToken({
        consumedAt: null,
    });

    await assertValidationError(token, "consumedAt");
});

test("Consumed token session reference is immutable", () => {
    assert.equal(
        ConsumedRefreshToken.schema.path("session")
            .options.immutable,
        true
    );
});

test("Consumed token hash is immutable", () => {
    assert.equal(
        ConsumedRefreshToken.schema.path("tokenHash")
            .options.immutable,
        true
    );
});

test("Consumed token consumedAt is immutable", () => {
    assert.equal(
        ConsumedRefreshToken.schema.path("consumedAt")
            .options.immutable,
        true
    );
});

test("Consumed token expiry is immutable", () => {
    assert.equal(
        ConsumedRefreshToken.schema.path("expiresAt")
            .options.immutable,
        true
    );
});

test("Consumed token hash is excluded by default", () => {
    assert.equal(
        ConsumedRefreshToken.schema.path("tokenHash")
            .options.select,
        false
    );
});

test("Consumed token excludes hash from JSON", () => {
    const token = createConsumedToken();

    assert.equal(
        Object.hasOwn(token.toJSON(), "tokenHash"),
        false
    );
});

test("Consumed token disables version key", () => {
    assert.equal(
        ConsumedRefreshToken.schema.options.versionKey,
        false
    );
});

test("Consumed token defines unique hash index", () => {
    const index =
        ConsumedRefreshToken.schema.indexes().find(
            ([fields]) => fields.tokenHash === 1
        );

    assert.ok(index);
    assert.equal(index[1].unique, true);
});

test("Consumed token defines session history index", () => {
    const index =
        ConsumedRefreshToken.schema.indexes().find(
            ([fields]) =>
                fields.session === 1 &&
                fields.consumedAt === -1
        );

    assert.ok(index);
});

test("Consumed token defines expiry TTL index", () => {
    const index =
        ConsumedRefreshToken.schema.indexes().find(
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