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
const User = require("../src/models/User");

const ConsumedRefreshToken = require(
    "../src/models/ConsumedRefreshToken"
);

const {
    rotateRefreshToken,
} = require("../src/services/tokenRotation.service");

const {
    hashRefreshToken,
} = require("../src/services/refreshToken.service");

const {
    verifyAccessToken,
} = require("../src/services/token.service");

const {
    ACCOUNT_STATUSES,
} = require("../src/constants/accountStatuses");

const USER_ID = new mongoose.Types.ObjectId(
    "507f1f77bcf86cd799439011"
);

const SESSION_ID = new mongoose.Types.ObjectId(
    "507f1f77bcf86cd799439012"
);

const OLD_TOKEN = "a".repeat(64);

const OLD_TOKEN_HASH =
    hashRefreshToken(OLD_TOKEN);

const createActiveSession = () => ({
    _id: SESSION_ID,
    user: USER_ID,
    expiresAt: new Date(
        Date.now() + 3 * 24 * 60 * 60 * 1000
    ),
});

const createQueryMock = (t, result) => {
    const lean = t.mock.fn(async () => result);

    const session = t.mock.fn(() => ({
        lean,
    }));

    const select = t.mock.fn(() => ({
        session,
    }));

    return {
        query: { select },
        select,
        session,
        lean,
    };
};

const setupMocks = (t, options = {}) => {
    const {
        activeSession = createActiveSession(),
        user = { _id: USER_ID },
        consumedToken = null,
        modifiedCount = 1,
        updateError = null,
        insertError = null,
    } = options;

    const dbSession = {};

    const transactionState = {
        completed: false,
        failed: false,
    };

    const transaction = t.mock.method(
        mongoose.connection,
        "transaction",
        async (callback) => {
            try {
                const result = await callback(dbSession);

                transactionState.completed = true;

                return result;
            } catch (error) {
                transactionState.failed = true;

                throw error;
            }
        }
    );

    const sessionQuery = createQueryMock(
        t,
        activeSession
    );

    const userQuery = createQueryMock(
        t,
        user
    );

    const consumedQuery = createQueryMock(
        t,
        consumedToken
    );

    const findSession = t.mock.method(
        Session,
        "findOne",
        () => sessionQuery.query
    );

    const findUser = t.mock.method(
        User,
        "findOne",
        () => userQuery.query
    );

    const findConsumedToken = t.mock.method(
        ConsumedRefreshToken,
        "findOne",
        () => consumedQuery.query
    );

    const updateSession = t.mock.method(
        Session,
        "updateOne",
        async () => {
            if (updateError) {
                throw updateError;
            }

            return { modifiedCount };
        }
    );

    const createConsumedToken = t.mock.method(
        ConsumedRefreshToken,
        "create",
        async (documents) => {
            if (insertError) {
                throw insertError;
            }

            return documents;
        }
    );

    return {
        activeSession,
        dbSession,
        transactionState,
        transaction,
        findSession,
        findUser,
        findConsumedToken,
        updateSession,
        createConsumedToken,
        sessionQuery,
        userQuery,
        consumedQuery,
    };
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

// Successful token rotation

test("Successfully rotates valid refresh token", async (t) => {
    setupMocks(t);

    const result = await rotateRefreshToken(
        OLD_TOKEN
    );

    assert.equal(
        result.sessionId,
        SESSION_ID.toString()
    );

    assert.equal(
        typeof result.accessToken,
        "string"
    );

    assert.match(
        result.refreshToken,
        /^[a-f0-9]{64}$/
    );
});

test("Rotation generates a different refresh token", async (t) => {
    setupMocks(t);

    const result = await rotateRefreshToken(
        OLD_TOKEN
    );

    assert.notEqual(
        result.refreshToken,
        OLD_TOKEN
    );
});

test("Rotation generates valid access token claims", async (t) => {
    setupMocks(t);

    const result = await rotateRefreshToken(
        OLD_TOKEN
    );

    const claims = verifyAccessToken(
        result.accessToken
    );

    assert.equal(
        claims.userId,
        USER_ID.toString()
    );

    assert.equal(
        claims.sessionId,
        SESSION_ID.toString()
    );
});

test("Rotation preserves original session expiration", async (t) => {
    const mocks = setupMocks(t);

    const result = await rotateRefreshToken(
        OLD_TOKEN
    );

    assert.deepEqual(
        result.refreshTokenExpiresAt,
        mocks.activeSession.expiresAt
    );
});

test("Rotation returns only approved response fields", async (t) => {
    setupMocks(t);

    const result = await rotateRefreshToken(
        OLD_TOKEN
    );

    assert.deepEqual(
        Object.keys(result).sort(),
        [
            "sessionId",
            "accessToken",
            "refreshToken",
            "refreshTokenExpiresAt",
        ].sort()
    );
});

// Transaction configuration

test("Rotation executes inside a database transaction", async (t) => {
    const mocks = setupMocks(t);

    await rotateRefreshToken(OLD_TOKEN);

    assert.equal(
        mocks.transaction.mock.callCount(),
        1
    );

    assert.equal(
        mocks.transactionState.completed,
        true
    );
});

test("Transaction uses primary snapshot and majority settings", async (t) => {
    const mocks = setupMocks(t);

    await rotateRefreshToken(OLD_TOKEN);

    const options =
        mocks.transaction.mock.calls[0].arguments[1];

    assert.deepEqual(options, {
        readPreference: "primary",
        readConcern: {
            level: "snapshot",
        },
        writeConcern: {
            w: "majority",
        },
    });
});

// Session and account validation

test("Session lookup uses hashed incoming token", async (t) => {
    const mocks = setupMocks(t);

    await rotateRefreshToken(OLD_TOKEN);

    const filter =
        mocks.findSession.mock.calls[0].arguments[0];

    assert.equal(
        filter.refreshTokenHash,
        OLD_TOKEN_HASH
    );
});

test("Session lookup excludes revoked sessions", async (t) => {
    const mocks = setupMocks(t);

    await rotateRefreshToken(OLD_TOKEN);

    const filter =
        mocks.findSession.mock.calls[0].arguments[0];

    assert.equal(filter.revokedAt, null);
});

test("Session lookup excludes expired sessions", async (t) => {
    const mocks = setupMocks(t);

    const before = Date.now();

    await rotateRefreshToken(OLD_TOKEN);

    const after = Date.now();

    const filter =
        mocks.findSession.mock.calls[0].arguments[0];

    const cutoff = filter.expiresAt.$gt;

    assert.ok(cutoff instanceof Date);
    assert.ok(cutoff.getTime() >= before);
    assert.ok(cutoff.getTime() <= after);
});

test("Session lookup uses minimal field projection", async (t) => {
    const mocks = setupMocks(t);

    await rotateRefreshToken(OLD_TOKEN);

    const fields =
        mocks.sessionQuery.select.mock.calls[0]
            .arguments[0];

    assert.deepEqual(
        fields.split(/\s+/).sort(),
        ["_id", "user", "expiresAt"].sort()
    );
});

test("Account lookup requires active user status", async (t) => {
    const mocks = setupMocks(t);

    await rotateRefreshToken(OLD_TOKEN);

    const filter =
        mocks.findUser.mock.calls[0].arguments[0];

    assert.deepEqual(filter, {
        _id: USER_ID,
        status: ACCOUNT_STATUSES.ACTIVE,
    });
});

test("Session and account lookups use same transaction session", async (t) => {
    const mocks = setupMocks(t);

    await rotateRefreshToken(OLD_TOKEN);

    assert.equal(
        mocks.sessionQuery.session.mock.calls[0]
            .arguments[0],
        mocks.dbSession
    );

    assert.equal(
        mocks.userQuery.session.mock.calls[0]
            .arguments[0],
        mocks.dbSession
    );
});

// Atomic token replacement

test("Token replacement requires original token hash", async (t) => {
    const mocks = setupMocks(t);

    await rotateRefreshToken(OLD_TOKEN);

    const filter =
        mocks.updateSession.mock.calls[0].arguments[0];

    assert.equal(
        filter.refreshTokenHash,
        OLD_TOKEN_HASH
    );

    assert.equal(filter._id, SESSION_ID);
});

test("Token replacement requires active unexpired session", async (t) => {
    const mocks = setupMocks(t);

    await rotateRefreshToken(OLD_TOKEN);

    const filter =
        mocks.updateSession.mock.calls[0].arguments[0];

    assert.equal(filter.revokedAt, null);

    assert.ok(
        filter.expiresAt.$gt instanceof Date
    );
});

test("Token replacement stores new token hash", async (t) => {
    const mocks = setupMocks(t);

    const result = await rotateRefreshToken(
        OLD_TOKEN
    );

    const update =
        mocks.updateSession.mock.calls[0].arguments[1];

    assert.equal(
        update.$set.refreshTokenHash,
        hashRefreshToken(result.refreshToken)
    );

    assert.notEqual(
        update.$set.refreshTokenHash,
        result.refreshToken
    );
});

test("Token replacement updates last-used timestamp", async (t) => {
    const mocks = setupMocks(t);

    const before = Date.now();

    await rotateRefreshToken(OLD_TOKEN);

    const after = Date.now();

    const update =
        mocks.updateSession.mock.calls[0].arguments[1];

    const lastUsedAt = update.$set.lastUsedAt;

    assert.ok(lastUsedAt instanceof Date);
    assert.ok(lastUsedAt.getTime() >= before);
    assert.ok(lastUsedAt.getTime() <= after);
});

test("Token replacement does not extend session expiry", async (t) => {
    const mocks = setupMocks(t);

    await rotateRefreshToken(OLD_TOKEN);

    const update =
        mocks.updateSession.mock.calls[0].arguments[1];

    assert.equal(
        Object.hasOwn(update.$set, "expiresAt"),
        false
    );
});

test("Token replacement uses transaction and validators", async (t) => {
    const mocks = setupMocks(t);

    await rotateRefreshToken(OLD_TOKEN);

    const options =
        mocks.updateSession.mock.calls[0].arguments[2];

    assert.equal(
        options.session,
        mocks.dbSession
    );

    assert.equal(options.runValidators, true);
});

// Consumed token tracking

test("Records consumed token after successful replacement", async (t) => {
    const mocks = setupMocks(t);

    await rotateRefreshToken(OLD_TOKEN);

    assert.equal(
        mocks.createConsumedToken.mock.callCount(),
        1
    );

    const documents =
        mocks.createConsumedToken.mock.calls[0]
            .arguments[0];

    assert.equal(documents.length, 1);

    assert.equal(
        documents[0].tokenHash,
        OLD_TOKEN_HASH
    );

    assert.equal(
        documents[0].session,
        SESSION_ID
    );
});

test("Consumed token record preserves original session expiry", async (t) => {
    const mocks = setupMocks(t);

    await rotateRefreshToken(OLD_TOKEN);

    const documents =
        mocks.createConsumedToken.mock.calls[0]
            .arguments[0];

    assert.deepEqual(
        documents[0].expiresAt,
        mocks.activeSession.expiresAt
    );

    assert.ok(
        documents[0].consumedAt instanceof Date
    );
});

test("Consumed token insertion uses same transaction session", async (t) => {
    const mocks = setupMocks(t);

    await rotateRefreshToken(OLD_TOKEN);

    const options =
        mocks.createConsumedToken.mock.calls[0]
            .arguments[1];

    assert.equal(
        options.session,
        mocks.dbSession
    );
});

// Invalid token and account handling

test("Rejects malformed token before transaction starts", async (t) => {
    const mocks = setupMocks(t);

    await assertAuthError(
        () => rotateRefreshToken("invalid-token"),
        "INVALID_REFRESH_TOKEN"
    );

    assert.equal(
        mocks.transaction.mock.callCount(),
        0
    );
});

test("Rejects unknown refresh token", async (t) => {
    const mocks = setupMocks(t, {
        activeSession: null,
        consumedToken: null,
    });

    await assertAuthError(
        () => rotateRefreshToken(OLD_TOKEN),
        "INVALID_REFRESH_TOKEN"
    );

    assert.equal(
        mocks.updateSession.mock.callCount(),
        0
    );

    assert.equal(
        mocks.createConsumedToken.mock.callCount(),
        0
    );
});

test("Rejects inactive user account", async (t) => {
    const mocks = setupMocks(t, {
        user: null,
    });

    await assertAuthError(
        () => rotateRefreshToken(OLD_TOKEN),
        "ACCOUNT_INACTIVE"
    );

    assert.equal(
        mocks.updateSession.mock.callCount(),
        0
    );

    assert.equal(
        mocks.createConsumedToken.mock.callCount(),
        0
    );
});

test("Rejects unsuccessful atomic token replacement", async (t) => {
    const mocks = setupMocks(t, {
        modifiedCount: 0,
    });

    await assertAuthError(
        () => rotateRefreshToken(OLD_TOKEN),
        "INVALID_REFRESH_TOKEN"
    );

    assert.equal(
        mocks.createConsumedToken.mock.callCount(),
        0
    );
});

// Replay detection

test("Checks consumed token hash when active session is missing", async (t) => {
    const mocks = setupMocks(t, {
        activeSession: null,
    });

    await assertAuthError(
        () => rotateRefreshToken(OLD_TOKEN),
        "INVALID_REFRESH_TOKEN"
    );

    const filter =
        mocks.findConsumedToken.mock.calls[0]
            .arguments[0];

    assert.equal(
        filter.tokenHash,
        OLD_TOKEN_HASH
    );

    assert.ok(
        filter.expiresAt.$gt instanceof Date
    );

    assert.equal(
        mocks.consumedQuery.session.mock.calls[0]
            .arguments[0],
        mocks.dbSession
    );
});

test("Detects consumed refresh token reuse", async (t) => {
    setupMocks(t, {
        activeSession: null,
        consumedToken: {
            session: SESSION_ID,
        },
    });

    await assertAuthError(
        () => rotateRefreshToken(OLD_TOKEN),
        "TOKEN_REUSE_DETECTED"
    );
});

test("Replay detection revokes only affected session", async (t) => {
    const mocks = setupMocks(t, {
        activeSession: null,
        consumedToken: {
            session: SESSION_ID,
        },
    });

    await assertAuthError(
        () => rotateRefreshToken(OLD_TOKEN),
        "TOKEN_REUSE_DETECTED"
    );

    const filter =
        mocks.updateSession.mock.calls[0].arguments[0];

    assert.deepEqual(filter, {
        _id: SESSION_ID,
        revokedAt: null,
    });
});

test("Replay detection records security revocation reason", async (t) => {
    const mocks = setupMocks(t, {
        activeSession: null,
        consumedToken: {
            session: SESSION_ID,
        },
    });

    await assertAuthError(
        () => rotateRefreshToken(OLD_TOKEN),
        "TOKEN_REUSE_DETECTED"
    );

    const update =
        mocks.updateSession.mock.calls[0].arguments[1];

    assert.equal(
        update.$set.revokedReason,
        "TOKEN_REUSE_DETECTED"
    );

    assert.ok(
        update.$set.revokedAt instanceof Date
    );
});

test("Replay revocation uses transaction and validators", async (t) => {
    const mocks = setupMocks(t, {
        activeSession: null,
        consumedToken: {
            session: SESSION_ID,
        },
    });

    await assertAuthError(
        () => rotateRefreshToken(OLD_TOKEN),
        "TOKEN_REUSE_DETECTED"
    );

    const options =
        mocks.updateSession.mock.calls[0].arguments[2];

    assert.equal(
        options.session,
        mocks.dbSession
    );

    assert.equal(options.runValidators, true);
});

test("Replay error is thrown after transaction callback completes", async (t) => {
    const mocks = setupMocks(t, {
        activeSession: null,
        consumedToken: {
            session: SESSION_ID,
        },
    });

    await assertAuthError(
        () => rotateRefreshToken(OLD_TOKEN),
        "TOKEN_REUSE_DETECTED"
    );

    assert.equal(
        mocks.transactionState.completed,
        true
    );

    assert.equal(
        mocks.transactionState.failed,
        false
    );
});

test("Replay detection does not generate another consumed token record", async (t) => {
    const mocks = setupMocks(t, {
        activeSession: null,
        consumedToken: {
            session: SESSION_ID,
        },
    });

    await assertAuthError(
        () => rotateRefreshToken(OLD_TOKEN),
        "TOKEN_REUSE_DETECTED"
    );

    assert.equal(
        mocks.createConsumedToken.mock.callCount(),
        0
    );

    assert.equal(
        mocks.findUser.mock.callCount(),
        0
    );
});

// Database failure handling

test("Propagates token replacement database failure", async (t) => {
    const databaseError =
        new Error("Session update failed");

    const mocks = setupMocks(t, {
        updateError: databaseError,
    });

    await assert.rejects(
        () => rotateRefreshToken(OLD_TOKEN),
        (error) => error === databaseError
    );

    assert.equal(
        mocks.transactionState.failed,
        true
    );

    assert.equal(
        mocks.createConsumedToken.mock.callCount(),
        0
    );
});

test("Propagates consumed token insertion failure", async (t) => {
    const databaseError =
        new Error("Consumed token insertion failed");

    const mocks = setupMocks(t, {
        insertError: databaseError,
    });

    await assert.rejects(
        () => rotateRefreshToken(OLD_TOKEN),
        (error) => error === databaseError
    );

    assert.equal(
        mocks.transactionState.failed,
        true
    );

    assert.equal(
        mocks.transactionState.completed,
        false
    );
});

test("Propagates transaction infrastructure failure", async (t) => {
    const databaseError =
        new Error("Transaction unavailable");

    t.mock.method(
        mongoose.connection,
        "transaction",
        async () => {
            throw databaseError;
        }
    );

    await assert.rejects(
        () => rotateRefreshToken(OLD_TOKEN),
        (error) => error === databaseError
    );
});