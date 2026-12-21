const { test, before, after } = require("node:test");
const {
    randomUUID,
    randomInt,
} = require("node:crypto");
const jwt = require("jsonwebtoken");


const assert = require("node:assert/strict");

const path = require("node:path");
const fs = require("node:fs");

const dotenv = require("dotenv");
const mongoose = require("mongoose");

const TEST_DATABASE = "happus_erp_test";

const TEST_ENV_PATH = path.resolve(
    __dirname,
    "../.env.test"
);

// ==================================================
// Test environment safety
// ==================================================

const testEnv = dotenv.parse(
    fs.readFileSync(TEST_ENV_PATH)
);

assert.equal(
    testEnv.NODE_ENV,
    "test",
    "Integration tests require NODE_ENV=test"
);

assert.equal(
    testEnv.MONGODB_DB_NAME,
    TEST_DATABASE,
    "Integration tests must use the dedicated test database"
);

assert.ok(
    testEnv.MONGODB_URI,
    "Test database connection URI is required"
);

Object.assign(process.env, testEnv);

const env = require("../src/config/env");

const {
    generateAccessToken,
} = require("../src/services/token.service");

const {
    hashRefreshToken,
} = require("../src/services/refreshToken.service");

const User = require("../src/models/User");
const Role = require("../src/models/Role");
const Session = require("../src/models/Session");

const ConsumedRefreshToken = require(
    "../src/models/ConsumedRefreshToken"
);

const {
    authenticate,
} = require("../src/middleware/auth.middleware");

const {
    createSession,
    revokeSession,
} = require("../src/services/session.service");

const {
    COOKIE_NAMES,
} = require("../src/services/cookie.service");

const {
    ACCOUNT_TYPES,
} = require("../src/constants/accountTypes");

const {
    ACCOUNT_STATUSES,
} = require("../src/constants/accountStatuses");

const {
    ROLES,
} = require("../src/constants/roles");

const {
    PERMISSIONS,
} = require("../src/constants/permissions");

const {
    ROLE_PERMISSIONS,
} = require("../src/constants/rolePermissions");
// ==================================================
// Integration fixture tracking
// ==================================================

const fixtureUserIds = new Set();
const fixtureRoleIds = new Set();
const fixtureSessionIds = new Set();
const sharedRoles = new Map();

async function createStaffAuthFixture({
    roleIds = [
        getTestRole(ROLES.CASHIER)._id,
    ],

    status = ACCOUNT_STATUSES.ACTIVE,
} = {}) {
    const user = await createTestStaffUser({
        roleIds,
        status,
    });

    const session = await createTestSession(
        user._id
    );

    const req = createAuthenticatedRequest(
        session.accessToken
    );

    return {
        user,
        session,
        req,
    };
}
async function withTemporaryRoleChanges(
    roleName,
    changes,
    callback
) {
    const role = getTestRole(roleName);

    const filter = {
        _id: role._id,
        name: roleName,
    };

    const original = await Role.findOne(
        filter
    ).lean();

    assert.ok(original);

    const restore = {};

    for (const key of Object.keys(changes)) {
        assert.ok(
            ["permissions", "isActive"].includes(key),
            "Unsupported temporary role modification"
        );

        restore[key] = original[key];
    }

    try {
        const updated = await Role.updateOne(
            filter,
            {
                $set: changes,
            },
            {
                runValidators: true,
            }
        );

        assert.equal(updated.matchedCount, 1);

        await callback(role);
    } finally {
        const restored = await Role.updateOne(
            filter,
            {
                $set: restore,
            },
            {
                runValidators: true,
            }
        );

        assert.equal(restored.matchedCount, 1);
    }
}

async function createTestCustomer({
    roleIds,
    status = ACCOUNT_STATUSES.ACTIVE,
} = {}) {
    assert.ok(
        Array.isArray(roleIds) &&
        roleIds.length > 0
    );

    const userId = new mongoose.Types.ObjectId();

    fixtureUserIds.add(String(userId));

    const phone = `+91${randomInt(
        6000000000,
        10000000000
    )}`;

    return User.create({
        _id: userId,

        name: "Integration Test Customer",

        accountType: ACCOUNT_TYPES.CUSTOMER,

        phone,

        roles: roleIds,

        status,

        isPhoneVerified: true,
    });
}

function getTestRole(name) {
    const role = sharedRoles.get(name);

    assert.ok(
        role,
        `Missing shared test role: ${name}`
    );

    assert.ok(
        fixtureRoleIds.has(String(role._id)),
        "Role does not belong to current test run"
    );

    return role;
}
async function executeAuthentication(req) {
    const nextCalls = [];

    await authenticate(req, {}, (...args) => {
        nextCalls.push(args);
    });

    assert.equal(
        nextCalls.length,
        1,
        "Authentication must call next exactly once"
    );

    return {
        req,
        args: nextCalls[0],
        error: nextCalls[0][0],
    };
}

function assertAuthSuccess(result) {
    assert.equal(result.args.length, 0);
    assert.ok(result.req.auth);

    return result.req.auth;
}

function assertAuthFailure(
    result,
    statusCode,
    code
) {
    assert.equal(result.args.length, 1);

    assert.ok(
        result.error instanceof Error
    );

    assert.equal(
        result.error.statusCode,
        statusCode
    );

    assert.equal(
        result.error.code,
        code
    );

    assert.equal(
        result.req.auth,
        undefined
    );
}
async function createTestRole({
    name = ROLES.CASHIER,
    permissions = ROLE_PERMISSIONS[name],
    isActive = true,
} = {}) {
    const accountType =
        name === ROLES.CUSTOMER
            ? ACCOUNT_TYPES.CUSTOMER
            : ACCOUNT_TYPES.STAFF;

    const existingRole = await Role.exists({
        name,
    });

    assert.equal(
        existingRole,
        null,
        `Cannot create fixture: role ${name} already exists`
    );

    const roleId = new mongoose.Types.ObjectId();

    fixtureRoleIds.add(roleId.toString());

    const role = await Role.create({
        _id: roleId,
        name,
        displayName: `Integration ${name}`,
        description: "Temporary integration test role",
        accountType,
        permissions: [...permissions],
        isSystemRole: true,
        isActive,
    });

    return role;
}
async function createTestStaffUser({
    roleIds,
    status = ACCOUNT_STATUSES.ACTIVE,
} = {}) {
    assert.ok(
        Array.isArray(roleIds) && roleIds.length > 0,
        "At least one role is required"
    );

    const userId = new mongoose.Types.ObjectId();

    fixtureUserIds.add(userId.toString());

    const user = await User.create({
        _id: userId,

        name: "Integration Test Staff",

        accountType: ACCOUNT_TYPES.STAFF,

        username: `it_${randomUUID().replace(/-/g, "")}`,

        passwordHash: "$2b$12$" + "a".repeat(53),

        roles: roleIds,

        status,
    });

    return user;
}
async function createTestSession(userId) {
    const session = await createSession({
        userId,
        ipAddress: "127.0.0.1",
        userAgent: "HAPPUS Authentication Integration Test",
    });

    fixtureSessionIds.add(
        String(session.sessionId)
    );

    return session;
}
function createAuthenticatedRequest(
    accessToken,
    overrides = {}
) {
    return {
        cookies: {
            [COOKIE_NAMES.ACCESS_TOKEN]: accessToken,
        },

        ...overrides,
    };
}
// ==================================================
// Scoped integration fixture cleanup
// ==================================================

async function cleanupTestFixtures() {
    assert.equal(env.NODE_ENV, "test");

    assert.equal(
        mongoose.connection.name,
        TEST_DATABASE
    );

    assert.equal(
        mongoose.connection.readyState,
        1
    );

    const userIds = [...fixtureUserIds];
    const roleIds = [...fixtureRoleIds];

    // Discover sessions belonging to tracked test users.
    if (userIds.length > 0) {
        const sessions = await Session.find({
            user: {
                $in: userIds,
            },
        })
            .select("_id")
            .lean();

        for (const session of sessions) {
            fixtureSessionIds.add(
                String(session._id)
            );
        }
    }

    const sessionIds = [...fixtureSessionIds];

    // Remove consumed refresh tokens.
    if (sessionIds.length > 0) {
        await ConsumedRefreshToken.deleteMany({
            session: {
                $in: sessionIds,
            },
        });

        // Remove sessions.
        await Session.deleteMany({
            _id: {
                $in: sessionIds,
            },
        });
    }

    // Remove test users.
    if (userIds.length > 0) {
        await User.deleteMany({
            _id: {
                $in: userIds,
            },
        });
    }

    // Remove test roles.
    if (roleIds.length > 0) {
        await Role.deleteMany({
            _id: {
                $in: roleIds,
            },
        });
    }

    // Verify cleanup independently.
    await verifyFixtureCleanup({
        userIds,
        roleIds,
        sessionIds,
    });

    fixtureUserIds.clear();
    fixtureRoleIds.clear();
    fixtureSessionIds.clear();

    console.log(
        "[Integration] Fixture cleanup verified"
    );
}
async function verifyFixtureCleanup({
    userIds,
    roleIds,
    sessionIds,
}) {
    const [
        remainingUsers,
        remainingRoles,
        remainingSessions,
        remainingUserSessions,
        remainingConsumedTokens,
    ] = await Promise.all([
        User.countDocuments({
            _id: {
                $in: userIds,
            },
        }),

        Role.countDocuments({
            _id: {
                $in: roleIds,
            },
        }),

        Session.countDocuments({
            _id: {
                $in: sessionIds,
            },
        }),

        Session.countDocuments({
            user: {
                $in: userIds,
            },
        }),

        ConsumedRefreshToken.countDocuments({
            session: {
                $in: sessionIds,
            },
        }),
    ]);

    assert.equal(
        remainingUsers,
        0,
        "Test users remain after cleanup"
    );

    assert.equal(
        remainingRoles,
        0,
        "Test roles remain after cleanup"
    );

    assert.equal(
        remainingSessions,
        0,
        "Test sessions remain after cleanup"
    );

    assert.equal(
        remainingUserSessions,
        0,
        "Sessions belonging to test users remain"
    );

    assert.equal(
        remainingConsumedTokens,
        0,
        "Consumed refresh tokens remain after cleanup"
    );
}
// ==================================================
// Database connection and isolation verification
// ==================================================

before(async () => {
    await mongoose.connect(env.MONGODB_URI, {
        dbName: TEST_DATABASE,
        serverSelectionTimeoutMS: 10000,
        autoIndex: false,
        autoCreate: false,
    });

    assert.equal(
        mongoose.connection.readyState,
        1,
        "Test database connection must be active"
    );

    assert.equal(
        mongoose.connection.name,
        TEST_DATABASE,
        "Connected database is not the test database"
    );

    const connectionStatus = await mongoose.connection
        .getClient()
        .db("admin")
        .command({
            connectionStatus: 1,
        });

    const authenticatedUsers =
        connectionStatus.authInfo.authenticatedUsers;

    const authenticatedRoles =
        connectionStatus.authInfo.authenticatedUserRoles;

    assert.deepEqual(
        authenticatedUsers.map((user) => user.user),
        ["happus_erp_test_user"],
        "Unexpected database identity"
    );

    assert.deepEqual(
        authenticatedRoles,
        [
            {
                role: "readWrite",
                db: TEST_DATABASE,
            },
        ],
        "Database credentials have unexpected privileges"
    );

    const topology = await mongoose.connection.db.command({
        hello: 1,
    });

    assert.ok(
        topology.setName,
        "Replica set topology is required"
    );

    assert.ok(
        Number.isInteger(
            topology.logicalSessionTimeoutMinutes
        ),
        "Logical session support is required"
    );

    await User.createIndexes();
    await Role.createIndexes();
    await Session.createIndexes();
    await ConsumedRefreshToken.createIndexes();
    for (const name of [
        ROLES.CASHIER,
        ROLES.WAITER,
        ROLES.CUSTOMER,
    ]) {
        const role = await createTestRole({ name });

        sharedRoles.set(name, role);
    }

    console.log(
        "[Integration] Test database safety verified"
    );
});

// ==================================================
// Database disconnection
// ==================================================

// ==================================================
// Fixture cleanup and database disconnection
// ==================================================

after(async () => {
    try {
        const hasFixtures =
            fixtureUserIds.size > 0 ||
            fixtureRoleIds.size > 0 ||
            fixtureSessionIds.size > 0;

        if (hasFixtures) {
            await cleanupTestFixtures();
        }
    } finally {
        await mongoose.disconnect();

        console.log(
            "[Integration] Database connection closed"
        );
    }
});

// ==================================================
// Database safety verification
// ==================================================

test("Authentication integration uses isolated test database", () => {
    assert.equal(env.NODE_ENV, "test");

    assert.equal(
        env.MONGODB_DB_NAME,
        TEST_DATABASE
    );

    assert.equal(
        mongoose.connection.name,
        TEST_DATABASE
    );

    assert.equal(
        mongoose.connection.readyState,
        1
    );
});
// ==================================================
// Successful staff authentication
// ==================================================

test("Authenticates active staff using real database session and role", async () => {
    const role = getTestRole(ROLES.CASHIER);

    const user = await createTestStaffUser({
        roleIds: [role._id],
    });

    const session = await createTestSession(
        user._id
    );

    const req = createAuthenticatedRequest(
        session.accessToken
    );

    const nextCalls = [];

    const next = (...args) => {
        nextCalls.push(args);
    };

    await authenticate(req, {}, next);

    assert.equal(nextCalls.length, 1);

    assert.equal(nextCalls[0].length, 0);

    assert.ok(req.auth);

    assert.deepEqual(req.auth, {
        userId: String(user._id),

        sessionId: String(session.sessionId),

        accountType: ACCOUNT_TYPES.STAFF,

        roles: [ROLES.CASHIER],

        permissions: [
            ...ROLE_PERMISSIONS[ROLES.CASHIER],
        ].sort(),
    });

    assert.equal(
        Object.isFrozen(req.auth),
        true
    );

    assert.equal(
        Object.isFrozen(req.auth.roles),
        true
    );

    assert.equal(
        Object.isFrozen(req.auth.permissions),
        true
    );
});
test("Persists authentication session without storing raw refresh token", async () => {
    // Reuse only the role created by this test run.
    const role = await Role.findOne({
        _id: {
            $in: [...fixtureRoleIds],
        },
        name: ROLES.CASHIER,
    }).lean();

    assert.ok(role);

    const user = await createTestStaffUser({
        roleIds: [role._id],
    });

    const session = await createTestSession(
        user._id
    );

    const persistedSession = await Session.findById(
        session.sessionId
    )
        .select("+refreshTokenHash")
        .lean();

    assert.ok(persistedSession);

    assert.equal(
        String(persistedSession.user),
        String(user._id)
    );

    assert.match(
        persistedSession.refreshTokenHash,
        /^[a-f0-9]{64}$/
    );

    assert.notEqual(
        persistedSession.refreshTokenHash,
        session.refreshToken
    );

    assert.equal(
        Object.hasOwn(
            persistedSession,
            "refreshToken"
        ),
        false
    );

    assert.equal(
        persistedSession.revokedAt,
        null
    );
    assert.equal(
    persistedSession.refreshTokenHash,

    hashRefreshToken(session.refreshToken)
);

    assert.ok(
        persistedSession.expiresAt.getTime() >
        Date.now()
    );
});
// ==================================================
// Customer authentication
// ==================================================

test("Authenticates customer with real customer role and session", async () => {
    const role = getTestRole(ROLES.CUSTOMER);

    const user = await createTestCustomer({
        roleIds: [role._id],
    });

    const session = await createTestSession(
        user._id
    );

    const req = createAuthenticatedRequest(
        session.accessToken
    );

    const result = await executeAuthentication(
        req
    );

    const auth = assertAuthSuccess(result);

    assert.deepEqual(auth, {
        userId: String(user._id),

        sessionId: String(session.sessionId),

        accountType: ACCOUNT_TYPES.CUSTOMER,

        roles: [ROLES.CUSTOMER],

        permissions: [
            ...ROLE_PERMISSIONS[ROLES.CUSTOMER],
        ].sort(),
    });

    assert.equal(
        auth.permissions.includes(
            PERMISSIONS.BILLS_CREATE
        ),
        false
    );
});
// ==================================================
// Session security
// ==================================================

test("Rejects access token belonging to revoked session", async () => {
    const {
        user,
        session,
        req,
    } = await createStaffAuthFixture();

    const revoked = await revokeSession({
        userId: user._id,

        sessionId: session.sessionId,

        reason: "LOGOUT",
    });

    assert.equal(revoked, true);

    const result = await executeAuthentication(
        req
    );

    assertAuthFailure(
        result,
        401,
        "SESSION_INVALID"
    );
});
test("Rejects valid JWT when persisted session has expired", async () => {
    const {
        session,
        req,
    } = await createStaffAuthFixture();

    const updated = await Session.updateOne(
        {
            _id: session.sessionId,
        },
        {
            $set: {
                expiresAt: new Date(
                    Date.now() - 60000
                ),
            },
        }
    );

    assert.equal(updated.matchedCount, 1);

    const result = await executeAuthentication(
        req
    );

    assertAuthFailure(
        result,
        401,
        "SESSION_INVALID"
    );
});
test("Rejects access token when persisted session no longer exists", async () => {
    const {
        session,
        req,
    } = await createStaffAuthFixture();

    const deleted = await Session.deleteOne({
        _id: session.sessionId,
    });

    assert.equal(deleted.deletedCount, 1);

    const result = await executeAuthentication(
        req
    );

    assertAuthFailure(
        result,
        401,
        "SESSION_INVALID"
    );
});
test("Rejects signed token referencing another user's session", async () => {
    const first = await createStaffAuthFixture();

    const second = await createStaffAuthFixture();

    const mismatchedToken = generateAccessToken({
        userId: first.user._id,

        sessionId: second.session.sessionId,
    });

    const req = createAuthenticatedRequest(
        mismatchedToken
    );

    const result = await executeAuthentication(
        req
    );

    assertAuthFailure(
        result,
        401,
        "SESSION_INVALID"
    );
});

// ==================================================
// Account status validation
// ==================================================

for (const status of [
    ACCOUNT_STATUSES.PENDING,
    ACCOUNT_STATUSES.SUSPENDED,
    ACCOUNT_STATUSES.DEACTIVATED,
]) {
    test(
        `Rejects existing session after account becomes ${status}`,
        async () => {
            const {
                user,
                req,
            } = await createStaffAuthFixture();

            const updated = await User.updateOne(
                {
                    _id: user._id,
                },
                {
                    $set: {
                        status,
                    },
                },
                {
                    runValidators: true,
                }
            );

            assert.equal(
                updated.matchedCount,
                1
            );

            const result =
                await executeAuthentication(req);

            assertAuthFailure(
                result,
                401,
                "ACCOUNT_INACTIVE"
            );
        }
    );
}
test("Rejects valid session when account no longer exists", async () => {
    const {
        user,
        req,
    } = await createStaffAuthFixture();

    const deleted = await User.deleteOne({
        _id: user._id,
    });

    assert.equal(deleted.deletedCount, 1);

    const result = await executeAuthentication(
        req
    );

    assertAuthFailure(
        result,
        401,
        "ACCOUNT_INACTIVE"
    );
});
// ==================================================
// Role assignment security
// ==================================================

test("Rejects account referencing nonexistent role", async () => {
    const { req } = await createStaffAuthFixture({
        roleIds: [
            new mongoose.Types.ObjectId(),
        ],
    });

    const result = await executeAuthentication(
        req
    );

    assertAuthFailure(
        result,
        403,
        "INVALID_ROLE_ASSIGNMENT"
    );
});
test("Rejects account when only some assigned roles exist", async () => {
    const cashier = getTestRole(ROLES.CASHIER);

    const { req } = await createStaffAuthFixture({
        roleIds: [
            cashier._id,

            new mongoose.Types.ObjectId(),
        ],
    });

    const result = await executeAuthentication(
        req
    );

    assertAuthFailure(
        result,
        403,
        "INVALID_ROLE_ASSIGNMENT"
    );
});
test("Rejects authentication when assigned role becomes inactive", async () => {
    const { req } = await createStaffAuthFixture();

    await withTemporaryRoleChanges(
        ROLES.CASHIER,
        {
            isActive: false,
        },
        async () => {
            const result =
                await executeAuthentication(req);

            assertAuthFailure(
                result,
                403,
                "INVALID_ROLE_ASSIGNMENT"
            );
        }
    );
});
test("Rejects customer account assigned to staff role", async () => {
    const cashier = getTestRole(ROLES.CASHIER);

    const user = await createTestCustomer({
        roleIds: [cashier._id],
    });

    const session = await createTestSession(
        user._id
    );

    const req = createAuthenticatedRequest(
        session.accessToken
    );

    const result = await executeAuthentication(
        req
    );

    assertAuthFailure(
        result,
        403,
        "INVALID_ROLE_ASSIGNMENT"
    );
});
// ==================================================
// Permission escalation prevention
// ==================================================

test("Rejects cashier with unauthorized persisted payroll permission", async () => {
    const { req } = await createStaffAuthFixture();

    assert.equal(
        ROLE_PERMISSIONS[ROLES.CASHIER].includes(
            PERMISSIONS.PAYROLL_PROCESS
        ),
        false
    );

    await withTemporaryRoleChanges(
        ROLES.CASHIER,
        {
            permissions: [
                PERMISSIONS.BILLS_VIEW,
                PERMISSIONS.PAYROLL_PROCESS,
            ],
        },
        async () => {
            const result =
                await executeAuthentication(req);

            assertAuthFailure(
                result,
                403,
                "INVALID_ROLE_PERMISSIONS"
            );
        }
    );
});
test("Accepts restricted persisted permissions without granting additional access", async () => {
    const { req } = await createStaffAuthFixture();

    await withTemporaryRoleChanges(
        ROLES.CASHIER,
        {
            permissions: [
                PERMISSIONS.BILLS_VIEW,
            ],
        },
        async () => {
            const result =
                await executeAuthentication(req);

            const auth = assertAuthSuccess(result);

            assert.deepEqual(
                auth.permissions,
                [PERMISSIONS.BILLS_VIEW]
            );

            assert.equal(
                auth.permissions.includes(
                    PERMISSIONS.BILLS_CREATE
                ),
                false
            );
        }
    );
});
test("Rejects entire authentication when one assigned role contains unauthorized permissions", async () => {
    const cashier = getTestRole(ROLES.CASHIER);

    const waiter = getTestRole(ROLES.WAITER);

    const { req } = await createStaffAuthFixture({
        roleIds: [
            cashier._id,
            waiter._id,
        ],
    });

    await withTemporaryRoleChanges(
        ROLES.WAITER,
        {
            permissions: [
                PERMISSIONS.ORDERS_VIEW,
                PERMISSIONS.PAYROLL_PROCESS,
            ],
        },
        async () => {
            const result =
                await executeAuthentication(req);

            assertAuthFailure(
                result,
                403,
                "INVALID_ROLE_PERMISSIONS"
            );
        }
    );
});
// ==================================================
// Multiple role resolution
// ==================================================

test("Combines permissions from multiple persisted staff roles", async () => {
    const cashier = getTestRole(ROLES.CASHIER);

    const waiter = getTestRole(ROLES.WAITER);

    const { req } = await createStaffAuthFixture({
        roleIds: [
            waiter._id,
            cashier._id,
        ],
    });

    const result = await executeAuthentication(
        req
    );

    const auth = assertAuthSuccess(result);

    const expectedPermissions = [
        ...new Set([
            ...ROLE_PERMISSIONS[ROLES.CASHIER],
            ...ROLE_PERMISSIONS[ROLES.WAITER],
        ]),
    ].sort();

    assert.deepEqual(
        auth.roles,
        [
            ROLES.CASHIER,
            ROLES.WAITER,
        ].sort()
    );

    assert.deepEqual(
        auth.permissions,
        expectedPermissions
    );
});
test("Deduplicates shared permissions from persisted roles", async () => {
    const cashier = getTestRole(ROLES.CASHIER);

    const waiter = getTestRole(ROLES.WAITER);

    const sharedPermissions =
        ROLE_PERMISSIONS[ROLES.CASHIER].filter(
            (permission) =>
                ROLE_PERMISSIONS[ROLES.WAITER]
                    .includes(permission)
        );

    assert.ok(sharedPermissions.length > 0);

    const { req } = await createStaffAuthFixture({
        roleIds: [
            cashier._id,
            waiter._id,
        ],
    });

    const result = await executeAuthentication(
        req
    );

    const auth = assertAuthSuccess(result);

    assert.equal(
        auth.permissions.length,

        new Set(auth.permissions).size
    );

    for (const permission of sharedPermissions) {
        assert.equal(
            auth.permissions.filter(
                (value) => value === permission
            ).length,
            1
        );
    }
});
// ==================================================
// Token and identity security
// ==================================================

test("Rejects request without access token", async () => {
    const result = await executeAuthentication({
        cookies: {},
    });

    assertAuthFailure(
        result,
        401,
        "AUTH_REQUIRED"
    );
});
test("Rejects malformed JWT", async () => {
    const req = createAuthenticatedRequest(
        "invalid.jwt.token"
    );

    const result = await executeAuthentication(
        req
    );

    assertAuthFailure(
        result,
        401,
        "INVALID_ACCESS_TOKEN"
    );
});
test("Rejects expired JWT even when persisted session remains active", async () => {
    const {
        session,
    } = await createStaffAuthFixture();

    const payload = jwt.decode(
        session.accessToken
    );

    assert.ok(payload);

    const now = Math.floor(Date.now() / 1000);

    const expiredToken = jwt.sign(
        {
            ...payload,

            iat: now - 900,

            exp: now - 60,
        },
        Buffer.from(
            env.JWT_ACCESS_SECRET,
            "hex"
        ),
        {
            algorithm: "HS256",
        }
    );

    const req = createAuthenticatedRequest(
        expiredToken
    );

    const result = await executeAuthentication(
        req
    );

    assertAuthFailure(
        result,
        401,
        "ACCESS_TOKEN_EXPIRED"
    );
});
test("Ignores client-supplied identity roles and permissions", async () => {
    const {
        user,
        session,
    } = await createStaffAuthFixture();

    const req = createAuthenticatedRequest(
        session.accessToken,
        {
            body: {
                userId: String(
                    new mongoose.Types.ObjectId()
                ),

                accountType: ACCOUNT_TYPES.STAFF,

                roles: [
                    ROLES.OWNER,
                ],

                permissions: [
                    PERMISSIONS.ROLES_ASSIGN,
                    PERMISSIONS.PAYROLL_PROCESS,
                ],
            },
        }
    );

    const result = await executeAuthentication(
        req
    );

    const auth = assertAuthSuccess(result);

    assert.equal(
        auth.userId,
        String(user._id)
    );

    assert.deepEqual(
        auth.roles,
        [ROLES.CASHIER]
    );

    assert.equal(
        auth.permissions.includes(
            PERMISSIONS.ROLES_ASSIGN
        ),
        false
    );

    assert.equal(
        auth.permissions.includes(
            PERMISSIONS.PAYROLL_PROCESS
        ),
        false
    );
});