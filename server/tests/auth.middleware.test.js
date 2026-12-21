const { test } = require("node:test");
const assert = require("node:assert/strict");
const mongoose = require("mongoose");
const jwt = require("jsonwebtoken");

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

const User = require("../src/models/User");
const Role = require("../src/models/Role");
const Session = require("../src/models/Session");

const {
    authenticate,
} = require("../src/middleware/auth.middleware");

const {
    generateAccessToken,
} = require("../src/services/token.service");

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

const USER_ID = "507f1f77bcf86cd799439011";

const SESSION_ID = "507f1f77bcf86cd799439012";

const CASHIER_ROLE_ID = "507f1f77bcf86cd799439013";

const WAITER_ROLE_ID = "507f1f77bcf86cd799439014";

const CUSTOMER_ROLE_ID = "507f1f77bcf86cd799439015";

const SEVEN_DAYS_MS =
    7 * 24 * 60 * 60 * 1000;

const toObjectId = (id) =>
    new mongoose.Types.ObjectId(id);
const createMockSession = (overrides = {}) => ({
    _id: toObjectId(SESSION_ID),
    user: toObjectId(USER_ID),

    expiresAt: new Date(
        Date.now() + SEVEN_DAYS_MS
    ),

    ...overrides,
});

const createMockUser = (overrides = {}) => ({
    _id: toObjectId(USER_ID),

    accountType: ACCOUNT_TYPES.STAFF,

    roles: [
        toObjectId(CASHIER_ROLE_ID),
    ],

    ...overrides,
});

const createMockRole = (overrides = {}) => ({
    _id: toObjectId(CASHIER_ROLE_ID),

    name: ROLES.CASHIER,

    accountType: ACCOUNT_TYPES.STAFF,

    permissions: [
        ...ROLE_PERMISSIONS[ROLES.CASHIER],
    ],

    ...overrides,
});
const createMockRequest = (overrides = {}) => ({
    cookies: {
        [COOKIE_NAMES.ACCESS_TOKEN]:
            generateAccessToken({
                userId: USER_ID,
                sessionId: SESSION_ID,
            }),
    },

    ...overrides,
});
const createQueryMock = (
    t,
    model,
    method,
    result,
    error = null
) => {
    const lean = t.mock.fn(async () => {
        if (error) {
            throw error;
        }

        return result;
    });

    const select = t.mock.fn(() => ({
        lean,
    }));

    const query = t.mock.method(
        model,
        method,
        () => ({
            select,
        })
    );

    return {
        query,
        select,
        lean,
    };
};
const setupMocks = (t, options = {}) => {
    const {
        session = createMockSession(),
        user = createMockUser(),
        roles = [createMockRole()],

        sessionError = null,
        userError = null,
        roleError = null,
    } = options;

    const sessionLookup = createQueryMock(
        t,
        Session,
        "findOne",
        session,
        sessionError
    );

    const userLookup = createQueryMock(
        t,
        User,
        "findOne",
        user,
        userError
    );

    const roleLookup = createQueryMock(
        t,
        Role,
        "find",
        roles,
        roleError
    );

    return {
        sessionLookup,
        userLookup,
        roleLookup,
    };
};
const assertAuthenticationError = (
    next,
    expectedStatus,
    expectedCode
) => {
    assert.equal(
        next.mock.callCount(),
        1
    );

    const args =
        next.mock.calls[0].arguments;

    assert.equal(args.length, 1);

    const error = args[0];

    assert.ok(error instanceof Error);

    assert.equal(
        error.statusCode,
        expectedStatus
    );

    assert.equal(
        error.code,
        expectedCode
    );
};
// ==================================================
// Token authentication
// ==================================================

test("Rejects request without cookies", async (t) => {
    const mocks = setupMocks(t);

    const req = {};
    const next = t.mock.fn();

    await authenticate(req, {}, next);

    assertAuthenticationError(
        next,
        401,
        "AUTH_REQUIRED"
    );

    assert.equal(req.auth, undefined);

    assert.equal(
        mocks.sessionLookup.query.mock.callCount(),
        0
    );

    assert.equal(
        mocks.userLookup.query.mock.callCount(),
        0
    );

    assert.equal(
        mocks.roleLookup.query.mock.callCount(),
        0
    );
});

test("Rejects request without access token cookie", async (t) => {
    const mocks = setupMocks(t);

    const req = {
        cookies: {},
    };

    const next = t.mock.fn();

    await authenticate(req, {}, next);

    assertAuthenticationError(
        next,
        401,
        "AUTH_REQUIRED"
    );

    assert.equal(req.auth, undefined);

    assert.equal(
        mocks.sessionLookup.query.mock.callCount(),
        0
    );
});

test("Rejects empty access token cookie", async (t) => {
    const mocks = setupMocks(t);

    const req = {
        cookies: {
            [COOKIE_NAMES.ACCESS_TOKEN]: "",
        },
    };

    const next = t.mock.fn();

    await authenticate(req, {}, next);

    assertAuthenticationError(
        next,
        401,
        "AUTH_REQUIRED"
    );

    assert.equal(req.auth, undefined);

    assert.equal(
        mocks.sessionLookup.query.mock.callCount(),
        0
    );
});
test("Rejects malformed access token", async (t) => {
    const mocks = setupMocks(t);

    const req = {
        cookies: {
            [COOKIE_NAMES.ACCESS_TOKEN]:
                "invalid.jwt.token",
        },
    };

    const next = t.mock.fn();

    await authenticate(req, {}, next);

    assertAuthenticationError(
        next,
        401,
        "INVALID_ACCESS_TOKEN"
    );

    assert.equal(req.auth, undefined);

    assert.equal(
        mocks.sessionLookup.query.mock.callCount(),
        0
    );
});

test("Rejects access token with invalid signature", async (t) => {
    const mocks = setupMocks(t);

    const validToken = generateAccessToken({
        userId: USER_ID,
        sessionId: SESSION_ID,
    });

    const payload = jwt.decode(validToken);

    const invalidToken = jwt.sign(
        payload,
        Buffer.from("b".repeat(64), "hex"),
        {
            algorithm: "HS256",
        }
    );

    const req = {
        cookies: {
            [COOKIE_NAMES.ACCESS_TOKEN]:
                invalidToken,
        },
    };

    const next = t.mock.fn();

    await authenticate(req, {}, next);

    assertAuthenticationError(
        next,
        401,
        "INVALID_ACCESS_TOKEN"
    );

    assert.equal(req.auth, undefined);

    assert.equal(
        mocks.sessionLookup.query.mock.callCount(),
        0
    );
});

test("Rejects expired access token", async (t) => {
    const mocks = setupMocks(t);

    const validToken = generateAccessToken({
        userId: USER_ID,
        sessionId: SESSION_ID,
    });

    const payload = jwt.decode(validToken);

    const now = Math.floor(Date.now() / 1000);

    const expiredToken = jwt.sign(
        {
            ...payload,
            iat: now - 900,
            exp: now - 60,
        },
        Buffer.from(
            process.env.JWT_ACCESS_SECRET,
            "hex"
        ),
        {
            algorithm: "HS256",
        }
    );

    const req = {
        cookies: {
            [COOKIE_NAMES.ACCESS_TOKEN]:
                expiredToken,
        },
    };

    const next = t.mock.fn();

    await authenticate(req, {}, next);

    assertAuthenticationError(
        next,
        401,
        "ACCESS_TOKEN_EXPIRED"
    );

    assert.equal(req.auth, undefined);

    assert.equal(
        mocks.sessionLookup.query.mock.callCount(),
        0
    );
});
// ==================================================
// Session authentication
// ==================================================

test("Rejects request when active session is not found", async (t) => {
    const mocks = setupMocks(t, {
        session: null,
    });

    const req = createMockRequest();
    const next = t.mock.fn();

    await authenticate(req, {}, next);

    assertAuthenticationError(
        next,
        401,
        "SESSION_INVALID"
    );

    assert.equal(req.auth, undefined);

    assert.equal(
        mocks.sessionLookup.query.mock.callCount(),
        1
    );

    assert.equal(
        mocks.userLookup.query.mock.callCount(),
        0
    );

    assert.equal(
        mocks.roleLookup.query.mock.callCount(),
        0
    );
});

test("Queries session using verified token identities", async (t) => {
    const mocks = setupMocks(t);

    const req = createMockRequest();
    const next = t.mock.fn();

    await authenticate(req, {}, next);

    assert.equal(
        mocks.sessionLookup.query.mock.callCount(),
        1
    );

    const filter =
        mocks.sessionLookup.query.mock.calls[0]
            .arguments[0];

    assert.equal(
        String(filter._id),
        SESSION_ID
    );

    assert.equal(
        String(filter.user),
        USER_ID
    );

    assert.equal(
        next.mock.callCount(),
        1
    );

    assert.equal(
        next.mock.calls[0].arguments.length,
        0
    );
});

test("Requires session to be non-revoked", async (t) => {
    const mocks = setupMocks(t);

    const req = createMockRequest();
    const next = t.mock.fn();

    await authenticate(req, {}, next);

    const filter =
        mocks.sessionLookup.query.mock.calls[0]
            .arguments[0];

    assert.equal(
        filter.revokedAt,
        null
    );

    assert.equal(next.mock.callCount(), 1);

    assert.equal(
        next.mock.calls[0].arguments.length,
        0
    );
});

test("Requires session expiry to be in the future", async (t) => {
    const mocks = setupMocks(t);

    const req = createMockRequest();
    const next = t.mock.fn();

    const before = Date.now();

    await authenticate(req, {}, next);

    const after = Date.now();

    const filter =
        mocks.sessionLookup.query.mock.calls[0]
            .arguments[0];

    const expiryThreshold =
        filter.expiresAt.$gt;

    assert.ok(
        expiryThreshold instanceof Date
    );

    assert.ok(
        expiryThreshold.getTime() >= before
    );

    assert.ok(
        expiryThreshold.getTime() <= after
    );

    assert.equal(next.mock.callCount(), 1);

    assert.equal(
        next.mock.calls[0].arguments.length,
        0
    );
});

test("Retrieves only required session fields", async (t) => {
    const mocks = setupMocks(t);

    const req = createMockRequest();
    const next = t.mock.fn();

    await authenticate(req, {}, next);

    assert.equal(
        mocks.sessionLookup.select.mock.callCount(),
        1
    );

    const projection =
        mocks.sessionLookup.select.mock.calls[0]
            .arguments[0];

    assert.equal(
        projection,
        "_id user expiresAt"
    );

    assert.equal(next.mock.callCount(), 1);

    assert.equal(
        next.mock.calls[0].arguments.length,
        0
    );
});
test("Authenticates request with valid token and active session", async (t) => {
    const mocks = setupMocks(t);

    const req = createMockRequest();
    const next = t.mock.fn();

    await authenticate(req, {}, next);

    assert.equal(
        next.mock.callCount(),
        1
    );

    assert.equal(
        next.mock.calls[0].arguments.length,
        0
    );

    assert.ok(req.auth);

    assert.equal(
        req.auth.userId,
        USER_ID
    );

    assert.equal(
        req.auth.sessionId,
        SESSION_ID
    );

    assert.equal(
        mocks.sessionLookup.query.mock.callCount(),
        1
    );

    assert.equal(
        mocks.userLookup.query.mock.callCount(),
        1
    );

    assert.equal(
        mocks.roleLookup.query.mock.callCount(),
        1
    );
});
// ==================================================
// Account validation
// ==================================================

test("Rejects request when active account is not found", async (t) => {
    const mocks = setupMocks(t, {
        user: null,
    });

    const req = createMockRequest();
    const next = t.mock.fn();

    await authenticate(req, {}, next);

    assertAuthenticationError(
        next,
        401,
        "ACCOUNT_INACTIVE"
    );

    assert.equal(req.auth, undefined);

    assert.equal(
        mocks.sessionLookup.query.mock.callCount(),
        1
    );

    assert.equal(
        mocks.userLookup.query.mock.callCount(),
        1
    );

    assert.equal(
        mocks.roleLookup.query.mock.callCount(),
        0
    );
});

test("Queries account using verified user identity", async (t) => {
    const mocks = setupMocks(t);

    const req = createMockRequest();
    const next = t.mock.fn();

    await authenticate(req, {}, next);

    assert.equal(
        mocks.userLookup.query.mock.callCount(),
        1
    );

    const filter =
        mocks.userLookup.query.mock.calls[0]
            .arguments[0];

    assert.equal(
        String(filter._id),
        USER_ID
    );

    assert.equal(next.mock.callCount(), 1);

    assert.equal(
        next.mock.calls[0].arguments.length,
        0
    );
});

test("Requires account status to be ACTIVE", async (t) => {
    const mocks = setupMocks(t);

    const req = createMockRequest();
    const next = t.mock.fn();

    await authenticate(req, {}, next);

    const filter =
        mocks.userLookup.query.mock.calls[0]
            .arguments[0];

    assert.equal(
        filter.status,
        ACCOUNT_STATUSES.ACTIVE
    );

    assert.equal(next.mock.callCount(), 1);

    assert.equal(
        next.mock.calls[0].arguments.length,
        0
    );
});

test("Retrieves only required account fields", async (t) => {
    const mocks = setupMocks(t);

    const req = createMockRequest();
    const next = t.mock.fn();

    await authenticate(req, {}, next);

    assert.equal(
        mocks.userLookup.select.mock.callCount(),
        1
    );

    const projection =
        mocks.userLookup.select.mock.calls[0]
            .arguments[0];

    assert.equal(
        projection,
        "_id accountType roles"
    );

    assert.equal(next.mock.callCount(), 1);

    assert.equal(
        next.mock.calls[0].arguments.length,
        0
    );
});

test("Rejects invalid persisted account type", async (t) => {
    const mocks = setupMocks(t, {
        user: createMockUser({
            accountType: "UNKNOWN_ACCOUNT",
        }),
    });

    const req = createMockRequest();
    const next = t.mock.fn();

    await authenticate(req, {}, next);

    assertAuthenticationError(
        next,
        403,
        "INVALID_ACCOUNT_TYPE"
    );

    assert.equal(req.auth, undefined);

    assert.equal(
        mocks.roleLookup.query.mock.callCount(),
        0
    );
});
// ==================================================
// Invalid role assignments
// ==================================================

const invalidRoleAssignments = [
    {
        description: "missing role assignment",
        roles: undefined,
    },
    {
        description: "null role assignment",
        roles: null,
    },
    {
        description: "non-array role assignment",
        roles: CASHIER_ROLE_ID,
    },
    {
        description: "empty role assignment",
        roles: [],
    },
    {
        description: "more than ten assigned roles",
        roles: Array.from(
            { length: 11 },
            () => new mongoose.Types.ObjectId()
        ),
    },
    {
        description: "malformed role identifier",
        roles: ["invalid-role-id"],
    },
    {
        description: "null role identifier",
        roles: [null],
    },
    {
        description: "duplicate role identifiers",
        roles: [
            toObjectId(CASHIER_ROLE_ID),
            toObjectId(CASHIER_ROLE_ID),
        ],
    },
    {
        description: "case-insensitive duplicate role identifiers",
        roles: [
            CASHIER_ROLE_ID.toLowerCase(),
            CASHIER_ROLE_ID.toUpperCase(),
        ],
    },
];

for (const scenario of invalidRoleAssignments) {
    test(
        `Rejects ${scenario.description}`,
        async (t) => {
            const mocks = setupMocks(t, {
                user: createMockUser({
                    roles: scenario.roles,
                }),
            });

            const req = createMockRequest();
            const next = t.mock.fn();

            await authenticate(req, {}, next);

            assertAuthenticationError(
                next,
                403,
                "INVALID_ROLE_ASSIGNMENT"
            );

            assert.equal(req.auth, undefined);

            assert.equal(
                mocks.roleLookup.query.mock.callCount(),
                0
            );
        }
    );
}
// ==================================================
// Role query security
// ==================================================

test("Queries only assigned role identifiers", async (t) => {
    const mocks = setupMocks(t);

    const req = createMockRequest();
    const next = t.mock.fn();

    await authenticate(req, {}, next);

    assert.equal(
        mocks.roleLookup.query.mock.callCount(),
        1
    );

    const filter =
        mocks.roleLookup.query.mock.calls[0]
            .arguments[0];

    assert.deepEqual(
        filter._id.$in.map(String),
        [CASHIER_ROLE_ID]
    );

    assert.equal(next.mock.callCount(), 1);

    assert.equal(
        next.mock.calls[0].arguments.length,
        0
    );
});

test("Queries only active roles", async (t) => {
    const mocks = setupMocks(t);

    const req = createMockRequest();
    const next = t.mock.fn();

    await authenticate(req, {}, next);

    const filter =
        mocks.roleLookup.query.mock.calls[0]
            .arguments[0];

    assert.equal(
        filter.isActive,
        true
    );

    assert.equal(next.mock.callCount(), 1);

    assert.equal(
        next.mock.calls[0].arguments.length,
        0
    );
});

test("Queries roles matching account type", async (t) => {
    const mocks = setupMocks(t);

    const req = createMockRequest();
    const next = t.mock.fn();

    await authenticate(req, {}, next);

    const filter =
        mocks.roleLookup.query.mock.calls[0]
            .arguments[0];

    assert.equal(
        filter.accountType,
        ACCOUNT_TYPES.STAFF
    );

    assert.equal(next.mock.callCount(), 1);

    assert.equal(
        next.mock.calls[0].arguments.length,
        0
    );
});

test("Retrieves only required role fields", async (t) => {
    const mocks = setupMocks(t);

    const req = createMockRequest();
    const next = t.mock.fn();

    await authenticate(req, {}, next);

    assert.equal(
        mocks.roleLookup.select.mock.callCount(),
        1
    );

    const projection =
        mocks.roleLookup.select.mock.calls[0]
            .arguments[0];

    assert.equal(
        projection,
        "_id name accountType permissions"
    );

    assert.equal(next.mock.callCount(), 1);

    assert.equal(
        next.mock.calls[0].arguments.length,
        0
    );
});
// ==================================================
// Role resolution security
// ==================================================

test("Rejects account when assigned role cannot be resolved", async (t) => {
    const mocks = setupMocks(t, {
        roles: [],
    });

    const req = createMockRequest();
    const next = t.mock.fn();

    await authenticate(req, {}, next);

    assertAuthenticationError(
        next,
        403,
        "INVALID_ROLE_ASSIGNMENT"
    );

    assert.equal(req.auth, undefined);

    assert.equal(
        mocks.roleLookup.query.mock.callCount(),
        1
    );
});

test("Rejects partially resolved role assignments", async (t) => {
    setupMocks(t, {
        user: createMockUser({
            roles: [
                toObjectId(CASHIER_ROLE_ID),
                toObjectId(WAITER_ROLE_ID),
            ],
        }),

        roles: [
            createMockRole(),
        ],
    });

    const req = createMockRequest();
    const next = t.mock.fn();

    await authenticate(req, {}, next);

    assertAuthenticationError(
        next,
        403,
        "INVALID_ROLE_ASSIGNMENT"
    );

    assert.equal(req.auth, undefined);
});

test("Rejects unregistered role name", async (t) => {
    setupMocks(t, {
        roles: [
            createMockRole({
                name: "SUPER_UNKNOWN_ADMIN",
            }),
        ],
    });

    const req = createMockRequest();
    const next = t.mock.fn();

    await authenticate(req, {}, next);

    assertAuthenticationError(
        next,
        403,
        "INVALID_ROLE_ASSIGNMENT"
    );

    assert.equal(req.auth, undefined);
});

test("Rejects duplicate resolved role names", async (t) => {
    setupMocks(t, {
        user: createMockUser({
            roles: [
                toObjectId(CASHIER_ROLE_ID),
                toObjectId(WAITER_ROLE_ID),
            ],
        }),

        roles: [
            createMockRole(),

            createMockRole({
                _id: toObjectId(WAITER_ROLE_ID),
            }),
        ],
    });

    const req = createMockRequest();
    const next = t.mock.fn();

    await authenticate(req, {}, next);

    assertAuthenticationError(
        next,
        403,
        "INVALID_ROLE_ASSIGNMENT"
    );

    assert.equal(req.auth, undefined);
});

test("Rejects staff role assigned to customer account", async (t) => {
    setupMocks(t, {
        user: createMockUser({
            accountType: ACCOUNT_TYPES.CUSTOMER,
        }),

        roles: [
            createMockRole({
                accountType: ACCOUNT_TYPES.CUSTOMER,
            }),
        ],
    });

    const req = createMockRequest();
    const next = t.mock.fn();

    await authenticate(req, {}, next);

    assertAuthenticationError(
        next,
        403,
        "INVALID_ROLE_ASSIGNMENT"
    );

    assert.equal(req.auth, undefined);
});

test("Rejects customer role assigned to staff account", async (t) => {
    setupMocks(t, {
        user: createMockUser({
            roles: [
                toObjectId(CUSTOMER_ROLE_ID),
            ],
        }),

        roles: [
            createMockRole({
                _id: toObjectId(CUSTOMER_ROLE_ID),

                name: ROLES.CUSTOMER,

                accountType: ACCOUNT_TYPES.STAFF,

                permissions: [
                    ...ROLE_PERMISSIONS[ROLES.CUSTOMER],
                ],
            }),
        ],
    });

    const req = createMockRequest();
    const next = t.mock.fn();

    await authenticate(req, {}, next);

    assertAuthenticationError(
        next,
        403,
        "INVALID_ROLE_ASSIGNMENT"
    );

    assert.equal(req.auth, undefined);
});
// ==================================================
// Invalid role permissions
// ==================================================

const invalidRolePermissions = [
    {
        description: "missing permission array",
        permissions: undefined,
    },
    {
        description: "null permission array",
        permissions: null,
    },
    {
        description: "non-array permissions",
        permissions: PERMISSIONS.BILLS_VIEW,
    },
    {
        description: "empty permission array",
        permissions: [],
    },
    {
        description: "unregistered permission",
        permissions: ["unknown.permission"],
    },
    {
        description: "null permission",
        permissions: [null],
    },
    {
        description: "non-string permission",
        permissions: [123],
    },
    {
        description: "duplicate permissions within a role",
        permissions: [
            PERMISSIONS.BILLS_VIEW,
            PERMISSIONS.BILLS_VIEW,
        ],
    },
    {
        description: "permissions exceeding role allowlist size",
        permissions: [
            ...ROLE_PERMISSIONS[ROLES.CASHIER],
            PERMISSIONS.PAYROLL_PROCESS,
        ],
    },
];

for (const scenario of invalidRolePermissions) {
    test(
        `Rejects ${scenario.description}`,
        async (t) => {
            const mocks = setupMocks(t, {
                roles: [
                    createMockRole({
                        permissions: scenario.permissions,
                    }),
                ],
            });

            const req = createMockRequest();
            const next = t.mock.fn();

            await authenticate(req, {}, next);

            assertAuthenticationError(
                next,
                403,
                "INVALID_ROLE_PERMISSIONS"
            );

            assert.equal(req.auth, undefined);

            assert.equal(
                mocks.roleLookup.query.mock.callCount(),
                1
            );
        }
    );
}
// ==================================================
// Privilege escalation prevention
// ==================================================

const privilegeEscalationScenarios = [
    {
        role: ROLES.CASHIER,
        permission: PERMISSIONS.PAYROLL_PROCESS,
    },
    {
        role: ROLES.CASHIER,
        permission: PERMISSIONS.ROLES_ASSIGN,
    },
    {
        role: ROLES.CASHIER,
        permission: PERMISSIONS.PAYMENTS_REFUND,
    },
    {
        role: ROLES.CASHIER,
        permission: PERMISSIONS.BILLS_PAID_CORRECT,
    },
    {
        role: ROLES.ADMIN,
        permission: PERMISSIONS.ROLES_MANAGE,
    },
    {
        role: ROLES.CUSTOMER,
        permission: PERMISSIONS.BILLS_CREATE,
    },
];

for (const scenario of privilegeEscalationScenarios) {
    test(
        `Prevents ${scenario.role} from gaining ${scenario.permission}`,
        async (t) => {
            const accountType =
                scenario.role === ROLES.CUSTOMER
                    ? ACCOUNT_TYPES.CUSTOMER
                    : ACCOUNT_TYPES.STAFF;

            const roleId =
                new mongoose.Types.ObjectId();

            assert.equal(
                typeof scenario.permission,
                "string"
            );

            assert.equal(
                ROLE_PERMISSIONS[scenario.role]
                    .includes(scenario.permission),
                false
            );

            setupMocks(t, {
                user: createMockUser({
                    accountType,
                    roles: [roleId],
                }),

                roles: [
                    createMockRole({
                        _id: roleId,
                        name: scenario.role,
                        accountType,

                        permissions: [
                            scenario.permission,
                        ],
                    }),
                ],
            });

            const req = createMockRequest();
            const next = t.mock.fn();

            await authenticate(req, {}, next);

            assertAuthenticationError(
                next,
                403,
                "INVALID_ROLE_PERMISSIONS"
            );

            assert.equal(req.auth, undefined);
        }
    );
}
// ==================================================
// Restricted permission subset
// ==================================================

test("Accepts restricted role permissions without granting additional permissions", async (t) => {
    setupMocks(t, {
        roles: [
            createMockRole({
                permissions: [
                    PERMISSIONS.BILLS_VIEW,
                ],
            }),
        ],
    });

    const req = createMockRequest();
    const next = t.mock.fn();

    await authenticate(req, {}, next);

    assert.equal(next.mock.callCount(), 1);

    assert.equal(
        next.mock.calls[0].arguments.length,
        0
    );

    assert.deepEqual(
        req.auth.permissions,
        [PERMISSIONS.BILLS_VIEW]
    );

    assert.equal(
        req.auth.permissions.includes(
            PERMISSIONS.BILLS_CREATE
        ),
        false
    );
});




test("Rejects entire authentication when one of multiple roles has unauthorized permissions", async (t) => {
    setupMocks(t, {
        user: createMockUser({
            roles: [
                toObjectId(CASHIER_ROLE_ID),
                toObjectId(WAITER_ROLE_ID),
            ],
        }),

        roles: [
            createMockRole(),

            createMockRole({
                _id: toObjectId(WAITER_ROLE_ID),
                name: ROLES.WAITER,

                permissions: [
                    PERMISSIONS.ORDERS_VIEW,
                    PERMISSIONS.PAYROLL_PROCESS,
                ],
            }),
        ],
    });

    const req = createMockRequest();
    const next = t.mock.fn();

    await authenticate(req, {}, next);

    assertAuthenticationError(
        next,
        403,
        "INVALID_ROLE_PERMISSIONS"
    );

    assert.equal(req.auth, undefined);
});
test("Rejects role containing both approved and unauthorized permissions", async (t) => {
    setupMocks(t, {
        roles: [
            createMockRole({
                permissions: [
                    PERMISSIONS.BILLS_VIEW,
                    PERMISSIONS.PAYROLL_PROCESS,
                ],
            }),
        ],
    });

    const req = createMockRequest();
    const next = t.mock.fn();

    await authenticate(req, {}, next);

    assertAuthenticationError(
        next,
        403,
        "INVALID_ROLE_PERMISSIONS"
    );

    assert.equal(req.auth, undefined);
});

test("Rejects entire authentication when one of multiple roles has unauthorized permissions", async (t) => {
    setupMocks(t, {
        user: createMockUser({
            roles: [
                toObjectId(CASHIER_ROLE_ID),
                toObjectId(WAITER_ROLE_ID),
            ],
        }),

        roles: [
            createMockRole(),

            createMockRole({
                _id: toObjectId(WAITER_ROLE_ID),
                name: ROLES.WAITER,

                permissions: [
                    PERMISSIONS.ORDERS_VIEW,
                    PERMISSIONS.PAYROLL_PROCESS,
                ],
            }),
        ],
    });

    const req = createMockRequest();
    const next = t.mock.fn();

    await authenticate(req, {}, next);

    assertAuthenticationError(
        next,
        403,
        "INVALID_ROLE_PERMISSIONS"
    );

    assert.equal(req.auth, undefined);
});
// ==================================================
// Authentication context
// ==================================================

test("Creates authentication context with exact required fields", async (t) => {
    setupMocks(t);

    const req = createMockRequest();
    const next = t.mock.fn();

    await authenticate(req, {}, next);

    assert.equal(next.mock.callCount(), 1);

    assert.equal(
        next.mock.calls[0].arguments.length,
        0
    );

    assert.deepEqual(req.auth, {
        userId: USER_ID,
        sessionId: SESSION_ID,
        accountType: ACCOUNT_TYPES.STAFF,
        roles: [ROLES.CASHIER],

        permissions: [
            ...ROLE_PERMISSIONS[ROLES.CASHIER],
        ].sort(),
    });
});

test("Does not expose sensitive data in authentication context", async (t) => {
    setupMocks(t, {
        user: createMockUser({
            passwordHash: "sensitive-test-hash",
            email: "test@example.com",
            phone: "+919876543210",
        }),

        session: createMockSession({
            refreshTokenHash: "a".repeat(64),
        }),
    });

    const req = createMockRequest();
    const next = t.mock.fn();

    await authenticate(req, {}, next);

    assert.equal(next.mock.callCount(), 1);

    assert.equal(
        next.mock.calls[0].arguments.length,
        0
    );

    const forbiddenFields = [
        "passwordHash",
        "refreshTokenHash",
        "accessToken",
        "refreshToken",
        "email",
        "phone",
    ];

    for (const field of forbiddenFields) {
        assert.equal(
            Object.hasOwn(req.auth, field),
            false
        );
    }
});

test("Uses verified identity instead of client-supplied identity", async (t) => {
    setupMocks(t);

    const req = createMockRequest({
        body: {
            userId: "unauthorized-user",
            accountType: ACCOUNT_TYPES.STAFF,
            roles: [ROLES.OWNER],

            permissions: [
                PERMISSIONS.ROLES_ASSIGN,
            ],
        },
    });

    const next = t.mock.fn();

    await authenticate(req, {}, next);

    assert.equal(next.mock.callCount(), 1);

    assert.equal(
        next.mock.calls[0].arguments.length,
        0
    );

    assert.equal(req.auth.userId, USER_ID);

    assert.deepEqual(
        req.auth.roles,
        [ROLES.CASHIER]
    );

    assert.equal(
        req.auth.permissions.includes(
            PERMISSIONS.ROLES_ASSIGN
        ),
        false
    );
});
// ==================================================
// Multiple role resolution
// ==================================================

test("Combines permissions from multiple valid roles", async (t) => {
    const mocks = setupMocks(t, {
        user: createMockUser({
            roles: [
                toObjectId(CASHIER_ROLE_ID),
                toObjectId(WAITER_ROLE_ID),
            ],
        }),

        roles: [
            createMockRole(),

            createMockRole({
                _id: toObjectId(WAITER_ROLE_ID),
                name: ROLES.WAITER,

                permissions: [
                    ...ROLE_PERMISSIONS[ROLES.WAITER],
                ],
            }),
        ],
    });

    const req = createMockRequest();
    const next = t.mock.fn();

    await authenticate(req, {}, next);

    assert.equal(next.mock.callCount(), 1);

    assert.equal(
        next.mock.calls[0].arguments.length,
        0
    );

    const expectedPermissions = [
        ...new Set([
            ...ROLE_PERMISSIONS[ROLES.CASHIER],
            ...ROLE_PERMISSIONS[ROLES.WAITER],
        ]),
    ].sort();

    assert.deepEqual(
        req.auth.roles,
        [ROLES.CASHIER, ROLES.WAITER].sort()
    );

    assert.deepEqual(
        req.auth.permissions,
        expectedPermissions
    );

    assert.equal(
        mocks.roleLookup.query.mock.callCount(),
        1
    );
});

test("Deduplicates shared permissions across multiple roles", async (t) => {
    setupMocks(t, {
        user: createMockUser({
            roles: [
                toObjectId(CASHIER_ROLE_ID),
                toObjectId(WAITER_ROLE_ID),
            ],
        }),

        roles: [
            createMockRole({
                permissions: [
                    PERMISSIONS.ORDERS_VIEW,
                    PERMISSIONS.BILLS_VIEW,
                ],
            }),

            createMockRole({
                _id: toObjectId(WAITER_ROLE_ID),
                name: ROLES.WAITER,

                permissions: [
                    PERMISSIONS.ORDERS_VIEW,
                    PERMISSIONS.KOT_CREATE,
                ],
            }),
        ],
    });

    const req = createMockRequest();
    const next = t.mock.fn();

    await authenticate(req, {}, next);

    assert.equal(next.mock.callCount(), 1);

    assert.equal(
        next.mock.calls[0].arguments.length,
        0
    );

    assert.deepEqual(
        req.auth.permissions,
        [
            PERMISSIONS.ORDERS_VIEW,
            PERMISSIONS.BILLS_VIEW,
            PERMISSIONS.KOT_CREATE,
        ].sort()
    );

    assert.equal(
        req.auth.permissions.length,
        3
    );
});

test("Produces deterministic role and permission ordering", async (t) => {
    setupMocks(t, {
        user: createMockUser({
            roles: [
                toObjectId(WAITER_ROLE_ID),
                toObjectId(CASHIER_ROLE_ID),
            ],
        }),

        roles: [
            createMockRole({
                _id: toObjectId(WAITER_ROLE_ID),
                name: ROLES.WAITER,

                permissions: [
                    ...ROLE_PERMISSIONS[ROLES.WAITER],
                ].reverse(),
            }),

            createMockRole({
                permissions: [
                    ...ROLE_PERMISSIONS[ROLES.CASHIER],
                ].reverse(),
            }),
        ],
    });

    const req = createMockRequest();
    const next = t.mock.fn();

    await authenticate(req, {}, next);

    assert.equal(next.mock.callCount(), 1);

    assert.equal(
        next.mock.calls[0].arguments.length,
        0
    );

    assert.deepEqual(
        req.auth.roles,
        [ROLES.CASHIER, ROLES.WAITER]
    );

    assert.deepEqual(
        req.auth.permissions,
        [...req.auth.permissions].sort()
    );
});
// ==================================================
// Customer authentication
// ==================================================

test("Authenticates customer with approved customer permissions", async (t) => {
    const mocks = setupMocks(t, {
        user: createMockUser({
            accountType: ACCOUNT_TYPES.CUSTOMER,

            roles: [
                toObjectId(CUSTOMER_ROLE_ID),
            ],
        }),

        roles: [
            createMockRole({
                _id: toObjectId(CUSTOMER_ROLE_ID),
                name: ROLES.CUSTOMER,
                accountType: ACCOUNT_TYPES.CUSTOMER,

                permissions: [
                    ...ROLE_PERMISSIONS[ROLES.CUSTOMER],
                ],
            }),
        ],
    });

    const req = createMockRequest();
    const next = t.mock.fn();

    await authenticate(req, {}, next);

    assert.equal(next.mock.callCount(), 1);

    assert.equal(
        next.mock.calls[0].arguments.length,
        0
    );

    assert.equal(
        req.auth.accountType,
        ACCOUNT_TYPES.CUSTOMER
    );

    assert.deepEqual(
        req.auth.roles,
        [ROLES.CUSTOMER]
    );

    assert.deepEqual(
        req.auth.permissions,
        [
            ...ROLE_PERMISSIONS[ROLES.CUSTOMER],
        ].sort()
    );

    assert.equal(
        req.auth.permissions.includes(
            PERMISSIONS.BILLS_CREATE
        ),
        false
    );

    const filter =
        mocks.roleLookup.query.mock.calls[0]
            .arguments[0];

    assert.equal(
        filter.accountType,
        ACCOUNT_TYPES.CUSTOMER
    );
});
// ==================================================
// Authentication context immutability
// ==================================================

test("Freezes authentication context object", async (t) => {
    setupMocks(t);

    const req = createMockRequest();
    const next = t.mock.fn();

    await authenticate(req, {}, next);

    assert.equal(next.mock.callCount(), 1);

    assert.equal(
        next.mock.calls[0].arguments.length,
        0
    );

    assert.equal(
        Object.isFrozen(req.auth),
        true
    );
});

test("Prevents modification of authenticated user identity", async (t) => {
    setupMocks(t);

    const req = createMockRequest();
    const next = t.mock.fn();

    await authenticate(req, {}, next);

    assert.equal(next.mock.callCount(), 1);

    assert.equal(
        next.mock.calls[0].arguments.length,
        0
    );

    const modified = Reflect.set(
        req.auth,
        "userId",
        "unauthorized-user"
    );

    assert.equal(modified, false);

    assert.equal(
        req.auth.userId,
        USER_ID
    );
});

test("Prevents adding unauthorized role to authentication context", async (t) => {
    setupMocks(t);

    const req = createMockRequest();
    const next = t.mock.fn();

    await authenticate(req, {}, next);

    assert.equal(next.mock.callCount(), 1);

    assert.equal(
        next.mock.calls[0].arguments.length,
        0
    );

    assert.equal(
        Object.isFrozen(req.auth.roles),
        true
    );

    assert.throws(
        () => req.auth.roles.push(ROLES.OWNER),
        TypeError
    );

    assert.deepEqual(
        req.auth.roles,
        [ROLES.CASHIER]
    );
});

test("Prevents adding unauthorized permission to authentication context", async (t) => {
    setupMocks(t);

    const req = createMockRequest();
    const next = t.mock.fn();

    await authenticate(req, {}, next);

    assert.equal(next.mock.callCount(), 1);

    assert.equal(
        next.mock.calls[0].arguments.length,
        0
    );

    assert.equal(
        Object.isFrozen(req.auth.permissions),
        true
    );

    assert.throws(
        () => req.auth.permissions.push(
            PERMISSIONS.ROLES_ASSIGN
        ),
        TypeError
    );

    assert.equal(
        req.auth.permissions.includes(
            PERMISSIONS.ROLES_ASSIGN
        ),
        false
    );
});
// ==================================================
// Database failure handling
// ==================================================

test("Fails closed when session lookup fails", async (t) => {
    const databaseError = new Error(
        "Session database unavailable"
    );

    const mocks = setupMocks(t, {
        sessionError: databaseError,
    });

    const req = createMockRequest();
    const next = t.mock.fn();

    await authenticate(req, {}, next);

    assert.equal(next.mock.callCount(), 1);

    assert.deepEqual(
        next.mock.calls[0].arguments,
        [databaseError]
    );

    assert.strictEqual(
        next.mock.calls[0].arguments[0],
        databaseError
    );

    assert.equal(req.auth, undefined);

    assert.equal(
        mocks.sessionLookup.query.mock.callCount(),
        1
    );

    assert.equal(
        mocks.userLookup.query.mock.callCount(),
        0
    );

    assert.equal(
        mocks.roleLookup.query.mock.callCount(),
        0
    );
});
test("Fails closed when user lookup fails", async (t) => {
    const databaseError = new Error(
        "User database unavailable"
    );

    const mocks = setupMocks(t, {
        userError: databaseError,
    });

    const req = createMockRequest();
    const next = t.mock.fn();

    await authenticate(req, {}, next);

    assert.equal(next.mock.callCount(), 1);

    assert.deepEqual(
        next.mock.calls[0].arguments,
        [databaseError]
    );

    assert.strictEqual(
        next.mock.calls[0].arguments[0],
        databaseError
    );

    assert.equal(req.auth, undefined);

    assert.equal(
        mocks.sessionLookup.query.mock.callCount(),
        1
    );

    assert.equal(
        mocks.userLookup.query.mock.callCount(),
        1
    );

    assert.equal(
        mocks.roleLookup.query.mock.callCount(),
        0
    );
});
test("Fails closed when role lookup fails", async (t) => {
    const databaseError = new Error(
        "Role database unavailable"
    );

    const mocks = setupMocks(t, {
        roleError: databaseError,
    });

    const req = createMockRequest();
    const next = t.mock.fn();

    await authenticate(req, {}, next);

    assert.equal(next.mock.callCount(), 1);

    assert.deepEqual(
        next.mock.calls[0].arguments,
        [databaseError]
    );

    assert.strictEqual(
        next.mock.calls[0].arguments[0],
        databaseError
    );

    assert.equal(req.auth, undefined);

    assert.equal(
        mocks.sessionLookup.query.mock.callCount(),
        1
    );

    assert.equal(
        mocks.userLookup.query.mock.callCount(),
        1
    );

    assert.equal(
        mocks.roleLookup.query.mock.callCount(),
        1
    );
});