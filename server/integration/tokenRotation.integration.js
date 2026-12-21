const { test, before, after } = require("node:test");
const assert = require("node:assert/strict");
const path = require("node:path");
const fs = require("node:fs");
const dotenv = require("dotenv");
const mongoose = require("mongoose");
const { randomUUID } = require("node:crypto");
const {
    ACCOUNT_TYPES
} = require("../src/constants/accountTypes");

const {
    ACCOUNT_STATUSES
} = require("../src/constants/accountStatuses");




const TEST_DATABASE = "happus_erp_test";

const TEST_ENV_PATH = path.resolve(
    __dirname,
    "../.env.test"
);

// Load only the dedicated test environment.
const testEnv = dotenv.parse(
    fs.readFileSync(TEST_ENV_PATH)
);

// Prevent accidental use of an unsafe environment.
if (testEnv.NODE_ENV !== "test") {
    throw new Error(
        "Integration tests require NODE_ENV=test"
    );
}

if (testEnv.MONGODB_DB_NAME !== TEST_DATABASE) {
    throw new Error(
        "Integration tests require the dedicated test database"
    );
}

if (!testEnv.MONGODB_URI) {
    throw new Error(
        "Test database connection string is missing"
    );
}

// Explicitly override environment variables.
Object.assign(process.env, testEnv);

const env = require("../src/config/env");
const User = require("../src/models/User");
const Role = require("../src/models/Role");
const Session = require("../src/models/Session");
const ConsumedRefreshToken = require(
    "../src/models/ConsumedRefreshToken"
);
const {
    verifyAccessToken
} = require("../src/services/token.service");

const {
    createSession,
    revokeSession
} = require("../src/services/session.service");

const {
    rotateRefreshToken
} = require("../src/services/tokenRotation.service");

const {
    hashRefreshToken
} = require("../src/services/refreshToken.service");

const fixtureUserIds = new Set();
const fixtureSessionIds = new Set();

async function createTestUser({
    status = ACCOUNT_STATUSES.ACTIVE
} = {}) {
    const userId = new mongoose.Types.ObjectId();

    fixtureUserIds.add(userId.toString());

    const user = await User.create({
        _id: userId,
        name: "Integration Test User",
        accountType: ACCOUNT_TYPES.STAFF,
        username: `it_${randomUUID().replace(/-/g, "")}`,
        passwordHash: "$2b$12$" + "a".repeat(53),
        roles: [new mongoose.Types.ObjectId()],
        status
    });

    return user;
}

async function createTestSession(userId) {
    const session = await createSession({
        userId,
        ipAddress: "127.0.0.1",
        userAgent: "HAPPUS Integration Test"
    });

    fixtureSessionIds.add(session.sessionId);

    return session;
}

async function cleanupTestFixtures() {
    const userIds = [...fixtureUserIds];

    // Discover sessions even if session creation
    // succeeded but the helper failed afterward.
    if (userIds.length > 0) {
        const sessions = await Session.find({
            user: { $in: userIds }
        })
            .select("_id")
            .lean();

        for (const session of sessions) {
            fixtureSessionIds.add(
                session._id.toString()
            );
        }
    }

    const sessionIds = [...fixtureSessionIds];

    // Delete dependent token records first.
    if (sessionIds.length > 0) {
        await ConsumedRefreshToken.deleteMany({
            session: { $in: sessionIds }
        });

        await Session.deleteMany({
            _id: { $in: sessionIds }
        });
    }

    // Delete temporary users last.
    if (userIds.length > 0) {
        await User.deleteMany({
            _id: { $in: userIds }
        });
    }
    // Independently verify that no tracked fixture records remain.
if (sessionIds.length > 0) {
    const remainingTokens =
        await ConsumedRefreshToken.countDocuments({
            session: { $in: sessionIds }
        });

    const remainingSessions =
        await Session.countDocuments({
            _id: { $in: sessionIds }
        });

    assert.equal(
        remainingTokens,
        0,
        "Residual consumed token fixtures detected"
    );

    assert.equal(
        remainingSessions,
        0,
        "Residual session fixtures detected"
    );
}

if (userIds.length > 0) {
    const remainingUsers =
        await User.countDocuments({
            _id: { $in: userIds }
        });

    const remainingUserSessions =
        await Session.countDocuments({
            user: { $in: userIds }
        });

    assert.equal(
        remainingUsers,
        0,
        "Residual user fixtures detected"
    );

    assert.equal(
        remainingUserSessions,
        0,
        "Residual user sessions detected"
    );
}

console.log(
    "[Integration Cleanup] Verified: no tracked fixture records remain"
);

    fixtureSessionIds.clear();
    fixtureUserIds.clear();
}

before(async () => {
    await mongoose.connect(env.MONGODB_URI, {
        dbName: TEST_DATABASE,
        serverSelectionTimeoutMS: 10000,
        autoIndex: false,
        autoCreate: false
    });

    // Verify the actual connected database.
    assert.equal(
        mongoose.connection.name,
        TEST_DATABASE,
        "Unsafe database connection"
    );

    const client = mongoose.connection.getClient();

    const status = await client
        .db("admin")
        .command({ connectionStatus: 1 });

    // Require the dedicated database user.
    assert.deepEqual(
        status.authInfo.authenticatedUsers.map(
            ({ user }) => user
        ),
        ["happus_erp_test_user"],
        "Unexpected database user"
    );

    // Reject broader database privileges.
    assert.deepEqual(
        status.authInfo.authenticatedUserRoles,
        [
            {
                role: "readWrite",
                db: TEST_DATABASE
            }
        ],
        "Unsafe database privileges"
    );

    // Verify transaction-compatible topology.
    const topology = await client
        .db(TEST_DATABASE)
        .command({ hello: 1 });

    assert.ok(
        topology.setName,
        "Replica set is required"
    );

    assert.ok(
        Number.isInteger(
            topology.logicalSessionTimeoutMinutes
        ),
        "Logical sessions are required"
    );
    // Create indexes only after all safety guards pass.
    await User.createIndexes();
    await Role.createIndexes();
    await Session.createIndexes();
    await ConsumedRefreshToken.createIndexes();
});

after(async () => {
    try {
        if (
            fixtureUserIds.size > 0 ||
            fixtureSessionIds.size > 0
        ) {
            assert.equal(env.NODE_ENV, "test");

            assert.equal(
                mongoose.connection.name,
                TEST_DATABASE
            );

            assert.equal(
                mongoose.connection.readyState,
                1
            );

            await cleanupTestFixtures();
        }
    } finally {
        await mongoose.disconnect();
    }
});

test("connects safely to the dedicated test database", () => {
    assert.equal(mongoose.connection.readyState, 1);
    assert.equal(mongoose.connection.name, TEST_DATABASE);
    assert.equal(env.NODE_ENV, "test");
});

test("creates required User indexes", async () => {
    const indexes = await User.collection.indexes();

    const usernameIndex = indexes.find(
        (index) => index.key.username === 1
    );

    const phoneIndex = indexes.find(
        (index) => index.key.phone === 1
    );

    assert.ok(usernameIndex);
    assert.equal(usernameIndex.unique, true);

    assert.deepEqual(
        usernameIndex.partialFilterExpression,
        {
            accountType: "STAFF",
            username: { $type: "string" }
        }
    );

    assert.ok(phoneIndex);
    assert.equal(phoneIndex.unique, true);

    assert.deepEqual(
        phoneIndex.partialFilterExpression,
        {
            accountType: "CUSTOMER",
            phone: { $type: "string" }
        }
    );
});

test("creates required Role indexes", async () => {
    const indexes = await Role.collection.indexes();

    const nameIndex = indexes.find(
        (index) => index.key.name === 1
    );

    assert.ok(nameIndex);
    assert.equal(nameIndex.unique, true);
});

test("creates required Session indexes", async () => {
    const indexes = await Session.collection.indexes();

    const tokenIndex = indexes.find(
        (index) => index.key.refreshTokenHash === 1
    );

    const lookupIndex = indexes.find(
        (index) =>
            JSON.stringify(Object.entries(index.key)) ===
            JSON.stringify([
                ["user", 1],
                ["revokedAt", 1],
                ["expiresAt", 1]
            ])
    );

    const ttlIndex = indexes.find(
        (index) =>
            index.key.expiresAt === 1 &&
            Object.keys(index.key).length === 1
    );

    assert.ok(tokenIndex);
    assert.equal(tokenIndex.unique, true);

    assert.ok(lookupIndex);

    assert.ok(ttlIndex);
    assert.equal(ttlIndex.expireAfterSeconds, 0);
});

test("creates required ConsumedRefreshToken indexes", async () => {
    const indexes =
        await ConsumedRefreshToken.collection.indexes();

    const tokenIndex = indexes.find(
        (index) => index.key.tokenHash === 1
    );

    const lookupIndex = indexes.find(
        (index) =>
            JSON.stringify(Object.entries(index.key)) ===
            JSON.stringify([
                ["session", 1],
                ["consumedAt", -1]
            ])
    );

    const ttlIndex = indexes.find(
        (index) =>
            index.key.expiresAt === 1 &&
            Object.keys(index.key).length === 1
    );

    assert.ok(tokenIndex);
    assert.equal(tokenIndex.unique, true);

    assert.ok(lookupIndex);

    assert.ok(ttlIndex);
    assert.equal(ttlIndex.expireAfterSeconds, 0);
});

test("rotates refresh token using a real MongoDB transaction", async () => {
    const user = await createTestUser();

    const original = await createTestSession(
        user._id
    );

    const originalHash = hashRefreshToken(
        original.refreshToken
    );

    const rotated = await rotateRefreshToken(
        original.refreshToken
    );

    // Verify token replacement.
    assert.notEqual(
        rotated.refreshToken,
        original.refreshToken
    );

    assert.notEqual(
        rotated.accessToken,
        original.accessToken
    );

    // Verify session identity remains unchanged.
    assert.equal(
        rotated.sessionId,
        original.sessionId
    );

    // Verify fixed session expiration.
    assert.equal(
        rotated.refreshTokenExpiresAt.getTime(),
        original.refreshTokenExpiresAt.getTime()
    );

    // Verify the new access token.
    const payload = verifyAccessToken(
        rotated.accessToken
    );

    assert.equal(
        payload.userId,
        user._id.toString()
    );

    assert.equal(
        payload.sessionId,
        original.sessionId
    );

    // Verify persisted session state.
    const storedSession = await Session
        .findById(original.sessionId)
        .select("+refreshTokenHash")
        .lean();

    assert.ok(storedSession);

    assert.equal(
        storedSession.refreshTokenHash,
        hashRefreshToken(rotated.refreshToken)
    );

    assert.notEqual(
        storedSession.refreshTokenHash,
        originalHash
    );

    assert.equal(storedSession.revokedAt, null);
    assert.equal(storedSession.revokedReason, null);

    assert.equal(
        storedSession.expiresAt.getTime(),
        original.refreshTokenExpiresAt.getTime()
    );

    // Verify consumed token persistence.
    const consumedToken =
        await ConsumedRefreshToken.findOne({
            tokenHash: originalHash
        })
            .select("+tokenHash")
            .lean();

    assert.ok(consumedToken);

    assert.equal(
        consumedToken.session.toString(),
        original.sessionId
    );

    assert.equal(
        consumedToken.tokenHash,
        originalHash
    );

    assert.equal(
        consumedToken.expiresAt.getTime(),
        original.refreshTokenExpiresAt.getTime()
    );

    assert.ok(
        consumedToken.consumedAt instanceof Date
    );

    assert.equal(
        await ConsumedRefreshToken.countDocuments({
            session: original.sessionId
        }),
        1
    );
});

test("detects refresh token replay and permanently revokes the affected session", async () => {
    const user = await createTestUser();

    const original = await createTestSession(
        user._id
    );

    const rotated = await rotateRefreshToken(
        original.refreshToken
    );

    // Attempt to reuse the consumed refresh token.
    await assert.rejects(
        () => rotateRefreshToken(
            original.refreshToken
        ),
        (error) => {
            assert.equal(error.statusCode, 401);

            assert.equal(
                error.code,
                "TOKEN_REUSE_DETECTED"
            );

            return true;
        }
    );

    // Verify that revocation was committed.
    const revokedSession = await Session
        .findById(original.sessionId)
        .select("+refreshTokenHash")
        .lean();

    assert.ok(revokedSession);

    assert.ok(
        revokedSession.revokedAt instanceof Date
    );

    assert.equal(
        revokedSession.revokedReason,
        "TOKEN_REUSE_DETECTED"
    );

    // The latest token hash must remain unchanged.
    assert.equal(
        revokedSession.refreshTokenHash,
        hashRefreshToken(rotated.refreshToken)
    );

    // The replacement token must also be rejected.
    await assert.rejects(
        () => rotateRefreshToken(
            rotated.refreshToken
        ),
        (error) => {
            assert.equal(error.statusCode, 401);

            assert.equal(
                error.code,
                "INVALID_REFRESH_TOKEN"
            );

            return true;
        }
    );

    // Verify replay history remains available.
    assert.equal(
        await ConsumedRefreshToken.countDocuments({
            session: original.sessionId
        }),
        1
    );

    // Verify subsequent attempts cannot reactivate
    // or modify the revoked session.
    const finalSession = await Session
        .findById(original.sessionId)
        .lean();

    assert.ok(finalSession);

    assert.equal(
        finalSession.revokedAt.getTime(),
        revokedSession.revokedAt.getTime()
    );

    assert.equal(
        finalSession.revokedReason,
        "TOKEN_REUSE_DETECTED"
    );
});

test("rolls back session update when consumed token insertion fails", async () => {
    const user = await createTestUser();

    const original = await createTestSession(
        user._id
    );

    const originalHash = hashRefreshToken(
        original.refreshToken
    );

    // Capture the original persisted session state.
    const sessionBefore = await Session
        .findById(original.sessionId)
        .select("+refreshTokenHash")
        .lean();

    assert.ok(sessionBefore);

    assert.equal(
        sessionBefore.refreshTokenHash,
        originalHash
    );

    // Intentionally create a conflicting token record
    // to trigger a real MongoDB duplicate key error.
    const conflictingToken =
        await ConsumedRefreshToken.create({
            session: original.sessionId,
            tokenHash: originalHash,
            consumedAt: new Date(),
            expiresAt: original.refreshTokenExpiresAt
        });

    // Rotation must fail during consumed token insertion.
    await assert.rejects(
        () => rotateRefreshToken(
            original.refreshToken
        ),
        (error) => {
            assert.equal(error.code, 11000);
            return true;
        }
    );

    // Verify the session update was rolled back.
    const sessionAfter = await Session
        .findById(original.sessionId)
        .select("+refreshTokenHash")
        .lean();

    assert.ok(sessionAfter);

    assert.equal(
        sessionAfter.refreshTokenHash,
        originalHash
    );

    assert.equal(
        sessionAfter.lastUsedAt.getTime(),
        sessionBefore.lastUsedAt.getTime()
    );

    assert.equal(
        sessionAfter.updatedAt.getTime(),
        sessionBefore.updatedAt.getTime()
    );

    assert.equal(
        sessionAfter.expiresAt.getTime(),
        sessionBefore.expiresAt.getTime()
    );

    assert.equal(sessionAfter.revokedAt, null);
    assert.equal(sessionAfter.revokedReason, null);

    // Verify no additional consumed token was inserted.
    assert.equal(
        await ConsumedRefreshToken.countDocuments({
            session: original.sessionId
        }),
        1
    );

    const existingToken =
        await ConsumedRefreshToken.findById(
            conflictingToken._id
        ).lean();

    assert.ok(existingToken);

    // Remove only the deliberately created conflict.
    const removal =
        await ConsumedRefreshToken.deleteOne({
            _id: conflictingToken._id,
            session: original.sessionId
        });

    assert.equal(removal.deletedCount, 1);

    // Verify normal rotation works after recovery.
    const recovered = await rotateRefreshToken(
        original.refreshToken
    );

    assert.equal(
        recovered.sessionId,
        original.sessionId
    );

    assert.notEqual(
        recovered.refreshToken,
        original.refreshToken
    );

    const recoveredSession = await Session
        .findById(original.sessionId)
        .select("+refreshTokenHash")
        .lean();

    assert.ok(recoveredSession);

    assert.equal(
        recoveredSession.refreshTokenHash,
        hashRefreshToken(recovered.refreshToken)
    );

    assert.equal(
        recoveredSession.revokedAt,
        null
    );

    assert.equal(
        await ConsumedRefreshToken.countDocuments({
            session: original.sessionId
        }),
        1
    );
});
test("handles concurrent refresh requests without creating multiple valid tokens", async () => {
    const user = await createTestUser();

    const original = await createTestSession(
        user._id
    );

    const originalHash = hashRefreshToken(
        original.refreshToken
    );

    // Execute two refresh requests concurrently.
    const results = await Promise.allSettled([
        rotateRefreshToken(original.refreshToken),
        rotateRefreshToken(original.refreshToken)
    ]);

    const successful = results.filter(
        (result) => result.status === "fulfilled"
    );

    const failed = results.filter(
        (result) => result.status === "rejected"
    );

    // Exactly one request must succeed.
    assert.equal(successful.length, 1);
    assert.equal(failed.length, 1);

    const winner = successful[0].value;
    const failure = failed[0].reason;

    assert.equal(failure.statusCode, 401);

    assert.equal(
        failure.code,
        "TOKEN_REUSE_DETECTED"
    );

    // Verify the successful rotation.
    assert.equal(
        winner.sessionId,
        original.sessionId
    );

    assert.notEqual(
        winner.refreshToken,
        original.refreshToken
    );

    // Verify final persisted session state.
    const storedSession = await Session
        .findById(original.sessionId)
        .select("+refreshTokenHash")
        .lean();

    assert.ok(storedSession);

    assert.equal(
        storedSession.refreshTokenHash,
        hashRefreshToken(winner.refreshToken)
    );

    assert.ok(
        storedSession.revokedAt instanceof Date
    );

    assert.equal(
        storedSession.revokedReason,
        "TOKEN_REUSE_DETECTED"
    );

    // Verify only one consumed token was created.
    assert.equal(
        await ConsumedRefreshToken.countDocuments({
            session: original.sessionId
        }),
        1
    );

    const consumedToken =
        await ConsumedRefreshToken.findOne({
            session: original.sessionId,
            tokenHash: originalHash
        }).lean();

    assert.ok(consumedToken);

    // Even the winning refresh token must now fail
    // because the session has been revoked.
    await assert.rejects(
        () => rotateRefreshToken(
            winner.refreshToken
        ),
        (error) => {
            assert.equal(error.statusCode, 401);

            assert.equal(
                error.code,
                "INVALID_REFRESH_TOKEN"
            );

            return true;
        }
    );
});

test("revokes only the affected device session during token replay", async () => {
    const user = await createTestUser();

    const deviceA = await createTestSession(user._id);
    const deviceB = await createTestSession(user._id);

    assert.notEqual(
        deviceA.sessionId,
        deviceB.sessionId
    );

    const rotatedA = await rotateRefreshToken(
        deviceA.refreshToken
    );

    // Replay the consumed token from device A.
    await assert.rejects(
        () => rotateRefreshToken(deviceA.refreshToken),
        (error) => {
            assert.equal(error.statusCode, 401);
            assert.equal(error.code, "TOKEN_REUSE_DETECTED");
            return true;
        }
    );

    const storedA = await Session
        .findById(deviceA.sessionId)
        .lean();

    const storedB = await Session
        .findById(deviceB.sessionId)
        .select("+refreshTokenHash")
        .lean();

    assert.ok(storedA);
    assert.ok(storedB);

    // Device A must be revoked.
    assert.ok(storedA.revokedAt instanceof Date);

    assert.equal(
        storedA.revokedReason,
        "TOKEN_REUSE_DETECTED"
    );

    // Device B must remain unaffected.
    assert.equal(storedB.revokedAt, null);
    assert.equal(storedB.revokedReason, null);

    assert.equal(
        storedB.refreshTokenHash,
        hashRefreshToken(deviceB.refreshToken)
    );

    // Device A cannot refresh anymore.
    await assert.rejects(
        () => rotateRefreshToken(rotatedA.refreshToken),
        (error) => {
            assert.equal(error.statusCode, 401);
            assert.equal(error.code, "INVALID_REFRESH_TOKEN");
            return true;
        }
    );

    // Device B can still rotate normally.
    const rotatedB = await rotateRefreshToken(
        deviceB.refreshToken
    );

    assert.equal(
        rotatedB.sessionId,
        deviceB.sessionId
    );

    assert.notEqual(
        rotatedB.refreshToken,
        deviceB.refreshToken
    );

    const finalB = await Session
        .findById(deviceB.sessionId)
        .select("+refreshTokenHash")
        .lean();

    assert.ok(finalB);
    assert.equal(finalB.revokedAt, null);

    assert.equal(
        finalB.refreshTokenHash,
        hashRefreshToken(rotatedB.refreshToken)
    );
});

test("rejects refresh tokens belonging to expired sessions", async () => {
    const user = await createTestUser();

    const original = await createTestSession(user._id);

    // Intentionally expire the temporary session.
    const result = await Session.updateOne(
        { _id: original.sessionId },
        {
            $set: {
                expiresAt: new Date(Date.now() - 60000)
            }
        },
        { runValidators: true }
    );

    assert.equal(result.modifiedCount, 1);

    await assert.rejects(
        () => rotateRefreshToken(original.refreshToken),
        (error) => {
            assert.equal(error.statusCode, 401);
            assert.equal(error.code, "INVALID_REFRESH_TOKEN");
            return true;
        }
    );

    const storedSession = await Session
        .findById(original.sessionId)
        .select("+refreshTokenHash")
        .lean();

    // TTL may already have removed the expired session.
    if (storedSession) {
        assert.equal(
            storedSession.refreshTokenHash,
            hashRefreshToken(original.refreshToken)
        );

        assert.ok(
            storedSession.expiresAt.getTime() <= Date.now()
        );
    }

    assert.equal(
        await ConsumedRefreshToken.countDocuments({
            session: original.sessionId
        }),
        0
    );
});

test("rejects refresh tokens belonging to explicitly revoked sessions", async () => {
    const user = await createTestUser();

    const original = await createTestSession(user._id);

    const revoked = await revokeSession({
        userId: user._id,
        sessionId: original.sessionId,
        reason: "LOGOUT"
    });

    assert.equal(revoked, true);

    await assert.rejects(
        () => rotateRefreshToken(original.refreshToken),
        (error) => {
            assert.equal(error.statusCode, 401);
            assert.equal(error.code, "INVALID_REFRESH_TOKEN");
            return true;
        }
    );

    const storedSession = await Session
        .findById(original.sessionId)
        .select("+refreshTokenHash")
        .lean();

    assert.ok(storedSession);

    assert.ok(
        storedSession.revokedAt instanceof Date
    );

    assert.equal(
        storedSession.revokedReason,
        "LOGOUT"
    );

    assert.equal(
        storedSession.refreshTokenHash,
        hashRefreshToken(original.refreshToken)
    );

    assert.equal(
        await ConsumedRefreshToken.countDocuments({
            session: original.sessionId
        }),
        0
    );
});

for (const status of [
    ACCOUNT_STATUSES.PENDING,
    ACCOUNT_STATUSES.SUSPENDED,
    ACCOUNT_STATUSES.DEACTIVATED
]) {
    test(`rejects refresh token rotation for ${status} accounts`, async () => {
        const user = await createTestUser();

        const original = await createTestSession(user._id);

        const originalHash = hashRefreshToken(
            original.refreshToken
        );

        // Simulate account status changing after login.
        const result = await User.updateOne(
            { _id: user._id },
            {
                $set: { status }
            },
            { runValidators: true }
        );

        assert.equal(result.modifiedCount, 1);

        const updatedUser = await User
            .findById(user._id)
            .lean();

        assert.ok(updatedUser);
        assert.equal(updatedUser.status, status);

        // Inactive accounts must not receive new tokens.
        await assert.rejects(
            () => rotateRefreshToken(original.refreshToken),
            (error) => {
                assert.equal(error.statusCode, 401);
                assert.equal(error.code, "ACCOUNT_INACTIVE");
                return true;
            }
        );

        const storedSession = await Session
            .findById(original.sessionId)
            .select("+refreshTokenHash")
            .lean();

        assert.ok(storedSession);

        // Failed rotation must not modify the token hash.
        assert.equal(
            storedSession.refreshTokenHash,
            originalHash
        );

        assert.equal(
            storedSession.expiresAt.getTime(),
            original.refreshTokenExpiresAt.getTime()
        );

        assert.equal(
            await ConsumedRefreshToken.countDocuments({
                session: original.sessionId
            }),
            0
        );
    });
}

test("rejects refresh token rotation when the associated user no longer exists", async () => {
    const user = await createTestUser();

    const original = await createTestSession(user._id);

    // Delete only the temporary fixture user.
    const removal = await User.deleteOne({
        _id: user._id
    });

    assert.equal(removal.deletedCount, 1);

    await assert.rejects(
        () => rotateRefreshToken(original.refreshToken),
        (error) => {
            assert.equal(error.statusCode, 401);
            assert.equal(error.code, "ACCOUNT_INACTIVE");
            return true;
        }
    );

    const storedSession = await Session
        .findById(original.sessionId)
        .select("+refreshTokenHash")
        .lean();

    assert.ok(storedSession);

    assert.equal(
        storedSession.refreshTokenHash,
        hashRefreshToken(original.refreshToken)
    );

    assert.equal(
        await ConsumedRefreshToken.countDocuments({
            session: original.sessionId
        }),
        0
    );
});