const { test } = require("node:test");
const assert = require("node:assert/strict");

const ApiError = require("../src/utils/ApiError");

const {
    PERMISSIONS,
} = require("../src/constants/permissions");

const {
    ROLES,
} = require("../src/constants/roles");

const {
    ACCOUNT_TYPES,
} = require("../src/constants/accountTypes");

const {
    ROLE_PERMISSIONS,
} = require("../src/constants/rolePermissions");

const {
    requirePermission,
    requireAllPermissions,
    requireAnyPermission,
    requireRole,
    requireAccountType,
} = require("../src/middleware/authorization.middleware");


// ==================================================
// Test helpers
// ==================================================

function createAuth(overrides = {}) {
    return {
        userId: "507f1f77bcf86cd799439011",
        sessionId: "507f1f77bcf86cd799439012",
        accountType: ACCOUNT_TYPES.STAFF,
        roles: [ROLES.CASHIER],
        permissions: [
            PERMISSIONS.BILLS_VIEW,
            PERMISSIONS.BILLS_CREATE,
        ],
        ...overrides,
    };
}

function createCustomerAuth(overrides = {}) {
    return createAuth({
        accountType: ACCOUNT_TYPES.CUSTOMER,
        roles: [ROLES.CUSTOMER],
        permissions: [...ROLE_PERMISSIONS[ROLES.CUSTOMER]],
        ...overrides,
    });
}

function executeMiddleware(middleware, auth, request = {}) {
    const req = {
        ...request,
        auth,
    };

    const res = {};
    const calls = [];

    middleware(req, res, (...args) => {
        calls.push(args);
    });

    assert.equal(
        calls.length,
        1,
        "next() must be called exactly once"
    );

    return {
        req,
        args: calls[0],
        error: calls[0][0],
    };
}

function assertAllowed(result) {
    assert.deepEqual(result.args, []);
}

function assertDenied(result, statusCode, code) {
    assert.equal(result.args.length, 1);
    assert.ok(result.error instanceof ApiError);
    assert.equal(result.error.statusCode, statusCode);
    assert.equal(result.error.code, code);
}


// ==================================================
// Single permission authorization
// ==================================================

test("allows user with required permission", () => {
    const result = executeMiddleware(
        requirePermission(PERMISSIONS.BILLS_CREATE),
        createAuth()
    );

    assertAllowed(result);
});

test("rejects user without required permission", () => {
    const result = executeMiddleware(
        requirePermission(PERMISSIONS.PAYROLL_APPROVE),
        createAuth()
    );

    assertDenied(result, 403, "INSUFFICIENT_PERMISSIONS");
});

test("does not grant automatic permission bypass to OWNER", () => {
    const result = executeMiddleware(
        requirePermission(PERMISSIONS.PAYROLL_APPROVE),
        createAuth({
            roles: [ROLES.OWNER],
            permissions: [PERMISSIONS.BILLS_VIEW],
        })
    );

    assertDenied(result, 403, "INSUFFICIENT_PERMISSIONS");
});

test("does not grant automatic permission bypass to ADMIN", () => {
    const result = executeMiddleware(
        requirePermission(PERMISSIONS.PAYROLL_APPROVE),
        createAuth({
            roles: [ROLES.ADMIN],
        })
    );

    assertDenied(result, 403, "INSUFFICIENT_PERMISSIONS");
});


// ==================================================
// All permissions authorization
// ==================================================

test("allows user with all required permissions", () => {
    const result = executeMiddleware(
        requireAllPermissions(
            PERMISSIONS.BILLS_VIEW,
            PERMISSIONS.BILLS_CREATE
        ),
        createAuth()
    );

    assertAllowed(result);
});

test("rejects user when one required permission is missing", () => {
    const result = executeMiddleware(
        requireAllPermissions(
            PERMISSIONS.BILLS_VIEW,
            PERMISSIONS.PAYROLL_APPROVE
        ),
        createAuth()
    );

    assertDenied(result, 403, "INSUFFICIENT_PERMISSIONS");
});

test("rejects user when all required permissions are missing", () => {
    const result = executeMiddleware(
        requireAllPermissions(
            PERMISSIONS.PAYROLL_APPROVE,
            PERMISSIONS.PAYROLL_PROCESS
        ),
        createAuth()
    );

    assertDenied(result, 403, "INSUFFICIENT_PERMISSIONS");
});

test("supports a single permission in requireAllPermissions", () => {
    const result = executeMiddleware(
        requireAllPermissions(PERMISSIONS.BILLS_VIEW),
        createAuth()
    );

    assertAllowed(result);
});

test("all permission enforcement is independent of permission order", () => {
    const result = executeMiddleware(
        requireAllPermissions(
            PERMISSIONS.BILLS_CREATE,
            PERMISSIONS.BILLS_VIEW
        ),
        createAuth()
    );

    assertAllowed(result);
});


// ==================================================
// Any permission authorization
// ==================================================

test("allows user with first required permission", () => {
    const result = executeMiddleware(
        requireAnyPermission(
            PERMISSIONS.BILLS_VIEW,
            PERMISSIONS.PAYROLL_APPROVE
        ),
        createAuth()
    );

    assertAllowed(result);
});

test("allows user with second required permission", () => {
    const result = executeMiddleware(
        requireAnyPermission(
            PERMISSIONS.PAYROLL_APPROVE,
            PERMISSIONS.BILLS_CREATE
        ),
        createAuth()
    );

    assertAllowed(result);
});

test("allows user with every alternative permission", () => {
    const result = executeMiddleware(
        requireAnyPermission(
            PERMISSIONS.BILLS_VIEW,
            PERMISSIONS.BILLS_CREATE
        ),
        createAuth()
    );

    assertAllowed(result);
});

test("rejects user without any required permission", () => {
    const result = executeMiddleware(
        requireAnyPermission(
            PERMISSIONS.PAYROLL_APPROVE,
            PERMISSIONS.PAYROLL_PROCESS
        ),
        createAuth()
    );

    assertDenied(result, 403, "INSUFFICIENT_PERMISSIONS");
});

test("supports a single permission in requireAnyPermission", () => {
    const result = executeMiddleware(
        requireAnyPermission(PERMISSIONS.BILLS_VIEW),
        createAuth()
    );

    assertAllowed(result);
});


// ==================================================
// Role authorization
// ==================================================

test("allows user with required role", () => {
    const result = executeMiddleware(
        requireRole(ROLES.CASHIER),
        createAuth()
    );

    assertAllowed(result);
});

test("allows user with any configured role", () => {
    const result = executeMiddleware(
        requireRole(ROLES.OWNER, ROLES.CASHIER),
        createAuth()
    );

    assertAllowed(result);
});

test("rejects user without required role", () => {
    const result = executeMiddleware(
        requireRole(ROLES.OWNER, ROLES.ADMIN),
        createAuth()
    );

    assertDenied(result, 403, "INSUFFICIENT_ROLE");
});

test("supports users with multiple assigned roles", () => {
    const result = executeMiddleware(
        requireRole(ROLES.WAITER),
        createAuth({
            roles: [ROLES.CASHIER, ROLES.WAITER],
        })
    );

    assertAllowed(result);
});

test("does not grant automatic role bypass to OWNER", () => {
    const result = executeMiddleware(
        requireRole(ROLES.CASHIER),
        createAuth({
            roles: [ROLES.OWNER],
        })
    );

    assertDenied(result, 403, "INSUFFICIENT_ROLE");
});

test("allows customer with CUSTOMER role", () => {
    const result = executeMiddleware(
        requireRole(ROLES.CUSTOMER),
        createCustomerAuth()
    );

    assertAllowed(result);
});


// ==================================================
// Account type authorization
// ==================================================

test("allows staff on staff-only endpoint", () => {
    const result = executeMiddleware(
        requireAccountType(ACCOUNT_TYPES.STAFF),
        createAuth()
    );

    assertAllowed(result);
});

test("rejects customer on staff-only endpoint", () => {
    const result = executeMiddleware(
        requireAccountType(ACCOUNT_TYPES.STAFF),
        createCustomerAuth()
    );

    assertDenied(result, 403, "INSUFFICIENT_ACCOUNT_TYPE");
});

test("allows customer on customer-only endpoint", () => {
    const result = executeMiddleware(
        requireAccountType(ACCOUNT_TYPES.CUSTOMER),
        createCustomerAuth()
    );

    assertAllowed(result);
});

test("rejects staff on customer-only endpoint", () => {
    const result = executeMiddleware(
        requireAccountType(ACCOUNT_TYPES.CUSTOMER),
        createAuth()
    );

    assertDenied(result, 403, "INSUFFICIENT_ACCOUNT_TYPE");
});

test("allows staff on shared endpoint", () => {
    const result = executeMiddleware(
        requireAccountType(
            ACCOUNT_TYPES.STAFF,
            ACCOUNT_TYPES.CUSTOMER
        ),
        createAuth()
    );

    assertAllowed(result);
});

test("allows customer on shared endpoint", () => {
    const result = executeMiddleware(
        requireAccountType(
            ACCOUNT_TYPES.STAFF,
            ACCOUNT_TYPES.CUSTOMER
        ),
        createCustomerAuth()
    );

    assertAllowed(result);
});


// ==================================================
// Authentication context enforcement
// ==================================================

const middlewareFactories = [
    [
        "requirePermission",
        () => requirePermission(PERMISSIONS.BILLS_VIEW),
    ],
    [
        "requireAllPermissions",
        () => requireAllPermissions(PERMISSIONS.BILLS_VIEW),
    ],
    [
        "requireAnyPermission",
        () => requireAnyPermission(PERMISSIONS.BILLS_VIEW),
    ],
    [
        "requireRole",
        () => requireRole(ROLES.CASHIER),
    ],
    [
        "requireAccountType",
        () => requireAccountType(ACCOUNT_TYPES.STAFF),
    ],
];

for (const [name, factory] of middlewareFactories) {
    test(`${name} rejects missing authentication`, () => {
        const result = executeMiddleware(
            factory(),
            undefined
        );

        assertDenied(result, 401, "AUTH_REQUIRED");
    });

    test(`${name} rejects null authentication`, () => {
        const result = executeMiddleware(
            factory(),
            null
        );

        assertDenied(result, 401, "AUTH_REQUIRED");
    });

    test(`${name} rejects incomplete authentication context`, () => {
        const result = executeMiddleware(
            factory(),
            {}
        );

        assertDenied(result, 403, "INVALID_AUTH_CONTEXT");
    });
}


// ==================================================
// Malformed authentication contexts
// ==================================================

const inheritedRoles = new Array(1);

Object.setPrototypeOf(
    inheritedRoles,
    Object.assign(Object.create(Array.prototype), {
        0: ROLES.CASHIER,
    })
);

const inheritedPermissions = new Array(1);

Object.setPrototypeOf(
    inheritedPermissions,
    Object.assign(Object.create(Array.prototype), {
        0: PERMISSIONS.BILLS_VIEW,
    })
);

const malformedContexts = [
    ["boolean context", false],
    ["numeric context", 0],
    ["string context", "invalid"],
    ["array context", Object.assign([], createAuth())],

    ["missing userId", createAuth({ userId: undefined })],
    ["invalid userId", createAuth({ userId: "invalid" })],
    ["numeric userId", createAuth({ userId: 123 })],

    ["missing sessionId", createAuth({ sessionId: undefined })],
    ["invalid sessionId", createAuth({ sessionId: "invalid" })],
    ["numeric sessionId", createAuth({ sessionId: 123 })],

    ["missing account type", createAuth({ accountType: undefined })],
    ["invalid account type", createAuth({ accountType: "UNKNOWN" })],

    ["missing roles", createAuth({ roles: undefined })],
    ["null roles", createAuth({ roles: null })],
    ["non-array roles", createAuth({ roles: ROLES.CASHIER })],
    ["empty roles", createAuth({ roles: [] })],
    ["unknown role", createAuth({ roles: ["UNKNOWN"] })],
    ["null role", createAuth({ roles: [null] })],
    ["duplicate roles", createAuth({
        roles: [ROLES.CASHIER, ROLES.CASHIER],
    })],
    ["excessive roles", createAuth({
        roles: Array(11).fill(ROLES.CASHIER),
    })],
    ["sparse roles", createAuth({
        roles: new Array(2),
    })],
    ["partially sparse roles", createAuth({
        roles: [ROLES.CASHIER, , ROLES.WAITER],
    })],
    ["inherited role elements", createAuth({
        roles: inheritedRoles,
    })],

    ["missing permissions", createAuth({ permissions: undefined })],
    ["null permissions", createAuth({ permissions: null })],
    ["non-array permissions", createAuth({
        permissions: PERMISSIONS.BILLS_VIEW,
    })],
    ["empty permissions", createAuth({ permissions: [] })],
    ["unknown permission", createAuth({
        permissions: ["unknown.permission"],
    })],
    ["null permission", createAuth({
        permissions: [null],
    })],
    ["duplicate permissions", createAuth({
        permissions: [
            PERMISSIONS.BILLS_VIEW,
            PERMISSIONS.BILLS_VIEW,
        ],
    })],
    ["excessive permissions", createAuth({
        permissions: Array(
            Object.keys(PERMISSIONS).length + 1
        ).fill(PERMISSIONS.BILLS_VIEW),
    })],
    ["sparse permissions", createAuth({
        permissions: new Array(2),
    })],
    ["partially sparse permissions", createAuth({
        permissions: [
            PERMISSIONS.BILLS_VIEW,
            ,
            PERMISSIONS.BILLS_CREATE,
        ],
    })],
    ["inherited permission elements", createAuth({
        permissions: inheritedPermissions,
    })],

    ["customer assigned staff role", createCustomerAuth({
        roles: [ROLES.OWNER],
    })],
    ["staff assigned customer role", createAuth({
        roles: [ROLES.CUSTOMER],
    })],
    ["customer assigned mixed roles", createCustomerAuth({
        roles: [ROLES.CUSTOMER, ROLES.CASHIER],
    })],
    ["staff assigned mixed roles", createAuth({
        roles: [ROLES.CASHIER, ROLES.CUSTOMER],
    })],
];

for (const [description, auth] of malformedContexts) {
    test(`rejects ${description}`, () => {
        const result = executeMiddleware(
            requirePermission(PERMISSIONS.BILLS_VIEW),
            auth
        );

        assertDenied(result, 403, "INVALID_AUTH_CONTEXT");
    });
}


// ==================================================
// Authorization configuration validation
// ==================================================

const invalidConfigurations = [
    [
        "missing single permission",
        () => requirePermission(),
    ],
    [
        "undefined single permission",
        () => requirePermission(undefined),
    ],
    [
        "null single permission",
        () => requirePermission(null),
    ],
    [
        "unknown single permission",
        () => requirePermission("unknown.permission"),
    ],
    [
        "numeric single permission",
        () => requirePermission(123),
    ],
    [
        "empty single permission",
        () => requirePermission(""),
    ],
    [
        "array as single permission",
        () => requirePermission([PERMISSIONS.BILLS_VIEW]),
    ],

    [
        "empty all-permissions configuration",
        () => requireAllPermissions(),
    ],
    [
        "unknown all-permissions value",
        () => requireAllPermissions(
            PERMISSIONS.BILLS_VIEW,
            "unknown.permission"
        ),
    ],
    [
        "duplicate all-permissions values",
        () => requireAllPermissions(
            PERMISSIONS.BILLS_VIEW,
            PERMISSIONS.BILLS_VIEW
        ),
    ],
    [
        "null all-permissions value",
        () => requireAllPermissions(null),
    ],
    [
        "array as all-permissions argument",
        () => requireAllPermissions([PERMISSIONS.BILLS_VIEW]),
    ],

    [
        "empty any-permission configuration",
        () => requireAnyPermission(),
    ],
    [
        "unknown any-permission value",
        () => requireAnyPermission(
            PERMISSIONS.BILLS_VIEW,
            "unknown.permission"
        ),
    ],
    [
        "duplicate any-permission values",
        () => requireAnyPermission(
            PERMISSIONS.BILLS_VIEW,
            PERMISSIONS.BILLS_VIEW
        ),
    ],
    [
        "undefined any-permission value",
        () => requireAnyPermission(undefined),
    ],
    [
        "array as any-permission argument",
        () => requireAnyPermission([PERMISSIONS.BILLS_VIEW]),
    ],

    [
        "empty role configuration",
        () => requireRole(),
    ],
    [
        "unknown role configuration",
        () => requireRole("UNKNOWN"),
    ],
    [
        "duplicate role configuration",
        () => requireRole(ROLES.CASHIER, ROLES.CASHIER),
    ],
    [
        "null role configuration",
        () => requireRole(null),
    ],
    [
        "array as role argument",
        () => requireRole([ROLES.CASHIER]),
    ],

    [
        "empty account type configuration",
        () => requireAccountType(),
    ],
    [
        "unknown account type configuration",
        () => requireAccountType("UNKNOWN"),
    ],
    [
        "duplicate account type configuration",
        () => requireAccountType(
            ACCOUNT_TYPES.STAFF,
            ACCOUNT_TYPES.STAFF
        ),
    ],
    [
        "numeric account type configuration",
        () => requireAccountType(123),
    ],
    [
        "array as account type argument",
        () => requireAccountType([ACCOUNT_TYPES.STAFF]),
    ],
];

for (const [description, factory] of invalidConfigurations) {
    test(`rejects ${description} at initialization`, () => {
        assert.throws(factory, TypeError);
    });
}


// ==================================================
// Security and privilege escalation prevention
// ==================================================

test("ignores permissions supplied through request body", () => {
    const result = executeMiddleware(
        requirePermission(PERMISSIONS.PAYROLL_APPROVE),
        createAuth(),
        {
            body: {
                permissions: [PERMISSIONS.PAYROLL_APPROVE],
            },
        }
    );

    assertDenied(result, 403, "INSUFFICIENT_PERMISSIONS");
});

test("ignores roles supplied through request query", () => {
    const result = executeMiddleware(
        requireRole(ROLES.OWNER),
        createAuth(),
        {
            query: {
                roles: [ROLES.OWNER],
            },
        }
    );

    assertDenied(result, 403, "INSUFFICIENT_ROLE");
});

test("ignores account type supplied through request headers", () => {
    const result = executeMiddleware(
        requireAccountType(ACCOUNT_TYPES.STAFF),
        createCustomerAuth(),
        {
            headers: {
                "x-account-type": ACCOUNT_TYPES.STAFF,
            },
        }
    );

    assertDenied(result, 403, "INSUFFICIENT_ACCOUNT_TYPE");
});

test("ignores client-supplied authentication context in body", () => {
    const result = executeMiddleware(
        requirePermission(PERMISSIONS.BILLS_VIEW),
        undefined,
        {
            body: {
                auth: createAuth(),
            },
        }
    );

    assertDenied(result, 401, "AUTH_REQUIRED");
});

test("rejects customer without staff billing permission", () => {
    const result = executeMiddleware(
        requirePermission(PERMISSIONS.BILLS_CREATE),
        createCustomerAuth()
    );

    assertDenied(result, 403, "INSUFFICIENT_PERMISSIONS");
});


// ==================================================
// Authentication context immutability
// ==================================================

test("supports frozen authentication context", () => {
    const auth = createAuth();

    Object.freeze(auth.roles);
    Object.freeze(auth.permissions);
    Object.freeze(auth);

    const result = executeMiddleware(
        requirePermission(PERMISSIONS.BILLS_VIEW),
        auth
    );

    assertAllowed(result);
    assert.strictEqual(result.req.auth, auth);
});

test("does not mutate authentication context on success", () => {
    const auth = createAuth();
    const original = structuredClone(auth);

    const result = executeMiddleware(
        requireAllPermissions(
            PERMISSIONS.BILLS_VIEW,
            PERMISSIONS.BILLS_CREATE
        ),
        auth
    );

    assertAllowed(result);
    assert.deepEqual(auth, original);
    assert.strictEqual(result.req.auth, auth);
});

test("does not mutate authentication context on rejection", () => {
    const auth = createAuth();
    const original = structuredClone(auth);

    const result = executeMiddleware(
        requirePermission(PERMISSIONS.PAYROLL_APPROVE),
        auth
    );

    assertDenied(result, 403, "INSUFFICIENT_PERMISSIONS");
    assert.deepEqual(auth, original);
    assert.strictEqual(result.req.auth, auth);
});


// ==================================================
// Middleware execution behaviour
// ==================================================

for (const [name, factory] of middlewareFactories) {
    test(`${name} does not catch downstream next errors`, () => {
        const middleware = factory();
        const downstreamError = new Error("Downstream failure");

        let nextCalls = 0;

        assert.throws(
            () => middleware(
                { auth: createAuth() },
                {},
                () => {
                    nextCalls++;
                    throw downstreamError;
                }
            ),
            (error) => error === downstreamError
        );

        assert.equal(nextCalls, 1);
    });
}

test("middleware configuration can be safely reused", () => {
    const middleware = requirePermission(
        PERMISSIONS.BILLS_CREATE
    );

    assertAllowed(
        executeMiddleware(middleware, createAuth())
    );

    assertDenied(
        executeMiddleware(
            middleware,
            createAuth({
                permissions: [PERMISSIONS.BILLS_VIEW],
            })
        ),
        403,
        "INSUFFICIENT_PERMISSIONS"
    );

    assertAllowed(
        executeMiddleware(middleware, createAuth())
    );
});

test("middleware configuration is independent of original arguments", () => {
    const permissions = [PERMISSIONS.BILLS_VIEW];

    const middleware = requireAllPermissions(
        ...permissions
    );

    permissions[0] = PERMISSIONS.PAYROLL_APPROVE;

    assertAllowed(
        executeMiddleware(middleware, createAuth())
    );
});


// ==================================================
// Combined authorization policies
// ==================================================

function executePolicy(middlewares, auth) {
    const req = { auth };
    const res = {};

    let index = 0;
    let controllerCalls = 0;
    let error = null;

    function next(nextError) {
        if (nextError) {
            error = nextError;
            return;
        }

        if (index === middlewares.length) {
            controllerCalls++;
            return;
        }

        const middleware = middlewares[index++];

        middleware(req, res, next);
    }

    next();

    return {
        controllerCalls,
        error,
    };
}

const paidBillCorrectionPolicy = [
    requireAccountType(ACCOUNT_TYPES.STAFF),
    requireRole(ROLES.OWNER, ROLES.ADMIN),
    requireAllPermissions(
        PERMISSIONS.BILLS_VIEW,
        PERMISSIONS.BILLS_PAID_CORRECT
    ),
];

test("combined policy allows authorized OWNER", () => {
    const result = executePolicy(
        paidBillCorrectionPolicy,
        createAuth({
            roles: [ROLES.OWNER],
            permissions: [
                PERMISSIONS.BILLS_VIEW,
                PERMISSIONS.BILLS_PAID_CORRECT,
            ],
        })
    );

    assert.equal(result.controllerCalls, 1);
    assert.equal(result.error, null);
});

test("combined policy allows authorized ADMIN", () => {
    const result = executePolicy(
        paidBillCorrectionPolicy,
        createAuth({
            roles: [ROLES.ADMIN],
            permissions: [
                PERMISSIONS.BILLS_VIEW,
                PERMISSIONS.BILLS_PAID_CORRECT,
            ],
        })
    );

    assert.equal(result.controllerCalls, 1);
    assert.equal(result.error, null);
});

test("combined policy rejects OWNER without correction permission", () => {
    const result = executePolicy(
        paidBillCorrectionPolicy,
        createAuth({
            roles: [ROLES.OWNER],
            permissions: [PERMISSIONS.BILLS_VIEW],
        })
    );

    assert.equal(result.controllerCalls, 0);
    assert.equal(result.error.statusCode, 403);
    assert.equal(result.error.code, "INSUFFICIENT_PERMISSIONS");
});

test("combined policy rejects unauthorized CASHIER role", () => {
    const result = executePolicy(
        paidBillCorrectionPolicy,
        createAuth()
    );

    assert.equal(result.controllerCalls, 0);
    assert.equal(result.error.statusCode, 403);
    assert.equal(result.error.code, "INSUFFICIENT_ROLE");
});

test("combined policy rejects CUSTOMER account", () => {
    const result = executePolicy(
        paidBillCorrectionPolicy,
        createCustomerAuth()
    );

    assert.equal(result.controllerCalls, 0);
    assert.equal(result.error.statusCode, 403);
    assert.equal(result.error.code, "INSUFFICIENT_ACCOUNT_TYPE");
});

test("combined policy rejects unauthenticated request", () => {
    const result = executePolicy(
        paidBillCorrectionPolicy,
        undefined
    );

    assert.equal(result.controllerCalls, 0);
    assert.equal(result.error.statusCode, 401);
    assert.equal(result.error.code, "AUTH_REQUIRED");
});