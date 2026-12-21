const { test } = require("node:test");
const assert = require("node:assert/strict");
const mongoose = require("mongoose");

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

const Session = require("../src/models/Session");

const {
    createSession,
    getActiveSession,
    revokeSession,
    revokeAllUserSessions,
} = require("../src/services/session.service");

const {
    verifyAccessToken,
} = require("../src/services/token.service");

const {
    hashRefreshToken,
} = require("../src/services/refreshToken.service");

const USER_ID = "507f1f77bcf86cd799439011";
const SESSION_ID = "507f1f77bcf86cd799439012";

const SEVEN_DAYS_MS =
    7 * 24 * 60 * 60 * 1000;

const createMockSession = () => ({
    _id: new mongoose.Types.ObjectId(SESSION_ID),
    user: new mongoose.Types.ObjectId(USER_ID),
    expiresAt: new Date(
        Date.now() + SEVEN_DAYS_MS
    ),
});

const mockSessionCreation = (t) =>
    t.mock.method(
        Session,
        "create",
        async (document) => document
    );

const mockSessionLookup = (t, result) => {
    const select = t.mock.fn(() => ({
        lean: async () => result,
    }));

    const findOne = t.mock.method(
        Session,
        "findOne",
        () => ({ select })
    );

    return { findOne, select };
};

const assertAuthError = async (
    operation,
    expectedCode
) => {
    await assert.rejects(
        operation,
        (error) => {
            assert.equal(error.statusCode, 401);
            assert.equal(error.code, expectedCode);

            return true;
        }
    );
};

// Session creation

test("Creates a new authenticated session", async (t) => {
    const create = mockSessionCreation(t);

    const result = await createSession({
        userId: USER_ID,
    });

    assert.equal(create.mock.callCount(), 1);

    assert.ok(
        mongoose.isObjectIdOrHexString(
            result.sessionId
        )
    );

    assert.equal(
        typeof result.accessToken,
        "string"
    );

    assert.equal(
        typeof result.refreshToken,
        "string"
    );

    assert.ok(
        result.refreshTokenExpiresAt instanceof Date
    );
});

test("Creates session with correct user reference", async (t) => {
    const create = mockSessionCreation(t);

    await createSession({
        userId: USER_ID,
    });

    const document =
        create.mock.calls[0].arguments[0];

    assert.equal(
        String(document.user),
        USER_ID
    );
});

test("Stores refresh token hash instead of raw token", async (t) => {
    const create = mockSessionCreation(t);

    const result = await createSession({
        userId: USER_ID,
    });

    const document =
        create.mock.calls[0].arguments[0];

    assert.equal(
        document.refreshTokenHash,
        hashRefreshToken(result.refreshToken)
    );

    assert.notEqual(
        document.refreshTokenHash,
        result.refreshToken
    );

    assert.equal(
        Object.hasOwn(document, "refreshToken"),
        false
    );
});

test("Does not persist raw access token", async (t) => {
    const create = mockSessionCreation(t);

    await createSession({
        userId: USER_ID,
    });

    const document =
        create.mock.calls[0].arguments[0];

    assert.equal(
        Object.hasOwn(document, "accessToken"),
        false
    );
});

test("Generated access token references correct session", async (t) => {
    mockSessionCreation(t);

    const result = await createSession({
        userId: USER_ID,
    });

    const claims = verifyAccessToken(
        result.accessToken
    );

    assert.equal(claims.userId, USER_ID);

    assert.equal(
        claims.sessionId,
        result.sessionId
    );
});

test("Session ID matches persisted document ID", async (t) => {
    const create = mockSessionCreation(t);

    const result = await createSession({
        userId: USER_ID,
    });

    const document =
        create.mock.calls[0].arguments[0];

    assert.equal(
        String(document._id),
        result.sessionId
    );
});

test("Session expiry matches refresh token expiry", async (t) => {
    const create = mockSessionCreation(t);

    const result = await createSession({
        userId: USER_ID,
    });

    const document =
        create.mock.calls[0].arguments[0];

    assert.deepEqual(
        document.expiresAt,
        result.refreshTokenExpiresAt
    );
});

test("Session expires after configured seven days", async (t) => {
    mockSessionCreation(t);

    const before = Date.now();

    const result = await createSession({
        userId: USER_ID,
    });

    const after = Date.now();

    const expiry =
        result.refreshTokenExpiresAt.getTime();

    assert.ok(
        expiry >= before + SEVEN_DAYS_MS
    );

    assert.ok(
        expiry <= after + SEVEN_DAYS_MS
    );
});

test("Records session last-used timestamp", async (t) => {
    const create = mockSessionCreation(t);

    const before = Date.now();

    await createSession({
        userId: USER_ID,
    });

    const after = Date.now();

    const document =
        create.mock.calls[0].arguments[0];

    assert.ok(
        document.lastUsedAt instanceof Date
    );

    assert.ok(
        document.lastUsedAt.getTime() >= before
    );

    assert.ok(
        document.lastUsedAt.getTime() <= after
    );
});

test("Stores normalized session metadata", async (t) => {
    const create = mockSessionCreation(t);

    await createSession({
        userId: USER_ID,
        ipAddress: "  127.0.0.1  ",
        userAgent: "  Test Browser  ",
    });

    const document =
        create.mock.calls[0].arguments[0];

    assert.equal(
        document.ipAddress,
        "127.0.0.1"
    );

    assert.equal(
        document.userAgent,
        "Test Browser"
    );
});

test("Limits IP address metadata to 45 characters", async (t) => {
    const create = mockSessionCreation(t);

    await createSession({
        userId: USER_ID,
        ipAddress: "a".repeat(100),
    });

    const document =
        create.mock.calls[0].arguments[0];

    assert.equal(
        document.ipAddress.length,
        45
    );
});

test("Limits user-agent metadata to 500 characters", async (t) => {
    const create = mockSessionCreation(t);

    await createSession({
        userId: USER_ID,
        userAgent: "a".repeat(1000),
    });

    const document =
        create.mock.calls[0].arguments[0];

    assert.equal(
        document.userAgent.length,
        500
    );
});

test("Handles missing session metadata", async (t) => {
    const create = mockSessionCreation(t);

    await createSession({
        userId: USER_ID,
    });

    const document =
        create.mock.calls[0].arguments[0];

    assert.equal(document.ipAddress, null);
    assert.equal(document.userAgent, null);
});

test("Handles non-string session metadata safely", async (t) => {
    const create = mockSessionCreation(t);

    await createSession({
        userId: USER_ID,
        ipAddress: 12345,
        userAgent: {},
    });

    const document =
        create.mock.calls[0].arguments[0];

    assert.equal(document.ipAddress, null);
    assert.equal(document.userAgent, null);
});

test("Rejects invalid user ID before database operation", async (t) => {
    const create = mockSessionCreation(t);

    await assert.rejects(() =>
        createSession({
            userId: "invalid-user-id",
        })
    );

    assert.equal(create.mock.callCount(), 0);
});

test("Propagates session persistence failure", async (t) => {
    const databaseError =
        new Error("Database unavailable");

    t.mock.method(
        Session,
        "create",
        async () => {
            throw databaseError;
        }
    );

    await assert.rejects(
        () => createSession({
            userId: USER_ID,
        }),
        (error) => error === databaseError
    );
});

// Active session retrieval

test("Returns valid active session", async (t) => {
    const session = createMockSession();

    mockSessionLookup(t, session);

    const result = await getActiveSession({
        userId: USER_ID,
        sessionId: SESSION_ID,
    });

    assert.deepEqual(result, session);
});

test("Active session query enforces user ownership", async (t) => {
    const { findOne } = mockSessionLookup(
        t,
        createMockSession()
    );

    await getActiveSession({
        userId: USER_ID,
        sessionId: SESSION_ID,
    });

    const query =
        findOne.mock.calls[0].arguments[0];

    assert.equal(String(query.user), USER_ID);

    assert.equal(
        String(query._id),
        SESSION_ID
    );
});

test("Active session query excludes revoked sessions", async (t) => {
    const { findOne } = mockSessionLookup(
        t,
        createMockSession()
    );

    await getActiveSession({
        userId: USER_ID,
        sessionId: SESSION_ID,
    });

    const query =
        findOne.mock.calls[0].arguments[0];

    assert.equal(query.revokedAt, null);
});

test("Active session query excludes expired sessions", async (t) => {
    const { findOne } = mockSessionLookup(
        t,
        createMockSession()
    );

    const before = Date.now();

    await getActiveSession({
        userId: USER_ID,
        sessionId: SESSION_ID,
    });

    const after = Date.now();

    const query =
        findOne.mock.calls[0].arguments[0];

    const cutoff = query.expiresAt.$gt;

    assert.ok(cutoff instanceof Date);

    assert.ok(cutoff.getTime() >= before);
    assert.ok(cutoff.getTime() <= after);
});

test("Active session query selects only required fields", async (t) => {
    const { select } = mockSessionLookup(
        t,
        createMockSession()
    );

    await getActiveSession({
        userId: USER_ID,
        sessionId: SESSION_ID,
    });

    const fields =
        select.mock.calls[0].arguments[0];

    assert.deepEqual(
        fields.split(/\s+/).sort(),
        ["_id", "user", "expiresAt"].sort()
    );
});

test("Rejects missing or inactive session", async (t) => {
    mockSessionLookup(t, null);

    await assertAuthError(
        () => getActiveSession({
            userId: USER_ID,
            sessionId: SESSION_ID,
        }),
        "SESSION_INVALID"
    );
});

test("Rejects invalid user ID during session lookup", async (t) => {
    const { findOne } = mockSessionLookup(
        t,
        null
    );

    await assertAuthError(
        () => getActiveSession({
            userId: "invalid",
            sessionId: SESSION_ID,
        }),
        "INVALID_SESSION"
    );

    assert.equal(findOne.mock.callCount(), 0);
});

test("Rejects invalid session ID during lookup", async (t) => {
    const { findOne } = mockSessionLookup(
        t,
        null
    );

    await assertAuthError(
        () => getActiveSession({
            userId: USER_ID,
            sessionId: "invalid",
        }),
        "INVALID_SESSION"
    );

    assert.equal(findOne.mock.callCount(), 0);
});

// Individual session revocation

test("Successfully revokes individual session", async (t) => {
    t.mock.method(
        Session,
        "updateOne",
        async () => ({
            modifiedCount: 1,
        })
    );

    const result = await revokeSession({
        userId: USER_ID,
        sessionId: SESSION_ID,
    });

    assert.equal(result, true);
});

test("Individual revocation enforces session ownership", async (t) => {
    const updateOne = t.mock.method(
        Session,
        "updateOne",
        async () => ({
            modifiedCount: 1,
        })
    );

    await revokeSession({
        userId: USER_ID,
        sessionId: SESSION_ID,
    });

    const filter =
        updateOne.mock.calls[0].arguments[0];

    assert.equal(String(filter.user), USER_ID);

    assert.equal(
        String(filter._id),
        SESSION_ID
    );

    assert.equal(filter.revokedAt, null);
});

test("Records default logout revocation reason", async (t) => {
    const updateOne = t.mock.method(
        Session,
        "updateOne",
        async () => ({
            modifiedCount: 1,
        })
    );

    await revokeSession({
        userId: USER_ID,
        sessionId: SESSION_ID,
    });

    const update =
        updateOne.mock.calls[0].arguments[1];

    assert.equal(
        update.$set.revokedReason,
        "LOGOUT"
    );

    assert.ok(
        update.$set.revokedAt instanceof Date
    );
});

test("Preserves custom session revocation reason", async (t) => {
    const updateOne = t.mock.method(
        Session,
        "updateOne",
        async () => ({
            modifiedCount: 1,
        })
    );

    await revokeSession({
        userId: USER_ID,
        sessionId: SESSION_ID,
        reason: "ADMIN_REVOKED",
    });

    const update =
        updateOne.mock.calls[0].arguments[1];

    assert.equal(
        update.$set.revokedReason,
        "ADMIN_REVOKED"
    );
});

test("Enables database validators during revocation", async (t) => {
    const updateOne = t.mock.method(
        Session,
        "updateOne",
        async () => ({
            modifiedCount: 1,
        })
    );

    await revokeSession({
        userId: USER_ID,
        sessionId: SESSION_ID,
    });

    const options =
        updateOne.mock.calls[0].arguments[2];

    assert.equal(options.runValidators, true);
});

test("Returns false when no session is modified", async (t) => {
    t.mock.method(
        Session,
        "updateOne",
        async () => ({
            modifiedCount: 0,
        })
    );

    const result = await revokeSession({
        userId: USER_ID,
        sessionId: SESSION_ID,
    });

    assert.equal(result, false);
});

test("Rejects invalid user ID before session revocation", async (t) => {
    const updateOne = t.mock.method(
        Session,
        "updateOne",
        async () => ({
            modifiedCount: 0,
        })
    );

    await assert.rejects(() =>
        revokeSession({
            userId: "invalid",
            sessionId: SESSION_ID,
        })
    );

    assert.equal(
        updateOne.mock.callCount(),
        0
    );
});

test("Rejects invalid session ID before revocation", async (t) => {
    const updateOne = t.mock.method(
        Session,
        "updateOne",
        async () => ({
            modifiedCount: 0,
        })
    );

    await assert.rejects(() =>
        revokeSession({
            userId: USER_ID,
            sessionId: "invalid",
        })
    );

    assert.equal(
        updateOne.mock.callCount(),
        0
    );
});

// All-session revocation

test("Returns number of revoked user sessions", async (t) => {
    t.mock.method(
        Session,
        "updateMany",
        async () => ({
            modifiedCount: 3,
        })
    );

    const result = await revokeAllUserSessions({
        userId: USER_ID,
    });

    assert.equal(result, 3);
});

test("Bulk revocation is restricted to specified user", async (t) => {
    const updateMany = t.mock.method(
        Session,
        "updateMany",
        async () => ({
            modifiedCount: 3,
        })
    );

    await revokeAllUserSessions({
        userId: USER_ID,
    });

    const filter =
        updateMany.mock.calls[0].arguments[0];

    assert.equal(String(filter.user), USER_ID);
    assert.equal(filter.revokedAt, null);
});

test("Bulk revocation records default logout-all reason", async (t) => {
    const updateMany = t.mock.method(
        Session,
        "updateMany",
        async () => ({
            modifiedCount: 3,
        })
    );

    await revokeAllUserSessions({
        userId: USER_ID,
    });

    const update =
        updateMany.mock.calls[0].arguments[1];

    assert.equal(
        update.$set.revokedReason,
        "LOGOUT_ALL"
    );

    assert.ok(
        update.$set.revokedAt instanceof Date
    );
});

test("Bulk revocation supports password-change reason", async (t) => {
    const updateMany = t.mock.method(
        Session,
        "updateMany",
        async () => ({
            modifiedCount: 3,
        })
    );

    await revokeAllUserSessions({
        userId: USER_ID,
        reason: "PASSWORD_CHANGED",
    });

    const update =
        updateMany.mock.calls[0].arguments[1];

    assert.equal(
        update.$set.revokedReason,
        "PASSWORD_CHANGED"
    );
});

test("Bulk revocation enables database validators", async (t) => {
    const updateMany = t.mock.method(
        Session,
        "updateMany",
        async () => ({
            modifiedCount: 3,
        })
    );

    await revokeAllUserSessions({
        userId: USER_ID,
    });

    const options =
        updateMany.mock.calls[0].arguments[2];

    assert.equal(options.runValidators, true);
});

test("Returns zero when no user sessions are modified", async (t) => {
    t.mock.method(
        Session,
        "updateMany",
        async () => ({
            modifiedCount: 0,
        })
    );

    const result = await revokeAllUserSessions({
        userId: USER_ID,
    });

    assert.equal(result, 0);
});

test("Rejects invalid user ID before bulk revocation", async (t) => {
    const updateMany = t.mock.method(
        Session,
        "updateMany",
        async () => ({
            modifiedCount: 0,
        })
    );

    await assert.rejects(() =>
        revokeAllUserSessions({
            userId: "invalid",
        })
    );

    assert.equal(
        updateMany.mock.callCount(),
        0
    );
});