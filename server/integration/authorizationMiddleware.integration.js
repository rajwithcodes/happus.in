const { test, before, after } = require("node:test");
const assert = require("node:assert/strict");
const { randomUUID } = require("node:crypto");


// ==================================================
// Isolated test environment
// ==================================================

Object.assign(process.env, {
    NODE_ENV: "test",
    PORT: "5001",
    MONGODB_URI: "mongodb://127.0.0.1:27017",
    MONGODB_DB_NAME: "happus_erp_test",
    CLIENT_URL: "http://localhost:5173",
    TRUST_PROXY_HOPS: "0",
    JWT_ACCESS_SECRET: "a".repeat(64),
    JWT_ACCESS_EXPIRES_IN: "15m",
    REFRESH_TOKEN_EXPIRES_DAYS: "7",
    BCRYPT_SALT_ROUNDS: "10",
});

const express = require("express");

const ApiError = require("../src/utils/ApiError");
const errorHandler = require("../src/middleware/error.middleware");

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
// Authentication fixtures
// ==================================================

function createAuth(role, overrides = {}) {
    return Object.freeze({
        userId: "507f1f77bcf86cd799439011",
        sessionId: "507f1f77bcf86cd799439012",

        accountType:
            role === ROLES.CUSTOMER
                ? ACCOUNT_TYPES.CUSTOMER
                : ACCOUNT_TYPES.STAFF,

        roles: Object.freeze([role]),

        permissions: Object.freeze([
            ...ROLE_PERMISSIONS[role],
        ]),

        ...overrides,
    });
}

const fixtures = new Map([
    ["owner", createAuth(ROLES.OWNER)],
    ["admin", createAuth(ROLES.ADMIN)],
    ["manager", createAuth(ROLES.MANAGER)],
    ["cashier", createAuth(ROLES.CASHIER)],
    ["waiter", createAuth(ROLES.WAITER)],
    ["kitchen", createAuth(ROLES.KITCHEN_STAFF)],
    ["customer", createAuth(ROLES.CUSTOMER)],

    [
        "restricted-owner",
        createAuth(ROLES.OWNER, {
            permissions: Object.freeze([
                PERMISSIONS.BILLS_VIEW,
            ]),
        }),
    ],

    [
        "restricted-cashier",
        createAuth(ROLES.CASHIER, {
            permissions: Object.freeze([
                PERMISSIONS.BILLS_VIEW,
            ]),
        }),
    ],

    [
        "invalid-context",
        Object.freeze({
            userId: "invalid",
        }),
    ],

    [
        "duplicate-permissions",
        createAuth(ROLES.CASHIER, {
            permissions: Object.freeze([
                PERMISSIONS.BILLS_VIEW,
                PERMISSIONS.BILLS_VIEW,
            ]),
        }),
    ],

    [
        "sparse-permissions",
        createAuth(ROLES.CASHIER, {
            permissions: Object.freeze(
                new Array(2)
            ),
        }),
    ],

    [
        "invalid-role-assignment",
        createAuth(ROLES.CUSTOMER, {
            roles: Object.freeze([ROLES.OWNER]),
        }),
    ],
]);


// ==================================================
// Test-only authentication middleware
// ==================================================

function simulatedAuthentication(req, res, next) {
    const fixtureName = req.get("x-test-identity");

    if (fixtureName && fixtures.has(fixtureName)) {
        req.auth = fixtures.get(fixtureName);
    }

    return next();
}


// ==================================================
// Protected controller tracking
// ==================================================

const controllerExecutions = new Set();

function protectedController(req, res) {
    controllerExecutions.add(req.id);

    return res.status(200).json({
        success: true,
        message: "Access granted",
        requestId: req.id,
        data: {
            accountType: req.auth.accountType,
            roles: req.auth.roles,
        },
    });
}


// ==================================================
// Express integration application
// ==================================================

const app = express();

app.disable("x-powered-by");

app.use((req, res, next) => {
    req.id = randomUUID();

    res.setHeader("X-Request-ID", req.id);

    next();
});

app.use(express.json({ limit: "1mb" }));

app.use(simulatedAuthentication);


// Single permission

app.get(
    "/test/single-permission",
    requirePermission(PERMISSIONS.BILLS_CREATE),
    protectedController
);


// All permissions

app.get(
    "/test/all-permissions",
    requireAllPermissions(
        PERMISSIONS.BILLS_VIEW,
        PERMISSIONS.BILLS_CREATE
    ),
    protectedController
);


// Any permission

app.get(
    "/test/any-permission",
    requireAnyPermission(
        PERMISSIONS.ORDERS_VIEW,
        PERMISSIONS.KOT_VIEW
    ),
    protectedController
);


// Role authorization

app.get(
    "/test/role",
    requireRole(ROLES.OWNER, ROLES.ADMIN),
    protectedController
);


// Staff-only access

app.get(
    "/test/staff",
    requireAccountType(ACCOUNT_TYPES.STAFF),
    protectedController
);


// Customer-only access

app.get(
    "/test/customer",
    requireAccountType(ACCOUNT_TYPES.CUSTOMER),
    protectedController
);


// Shared account access

app.get(
    "/test/shared",
    requireAccountType(
        ACCOUNT_TYPES.STAFF,
        ACCOUNT_TYPES.CUSTOMER
    ),
    protectedController
);


// Combined authorization

app.patch(
    "/test/paid-bill-correction",
    requireAccountType(ACCOUNT_TYPES.STAFF),
    requireRole(ROLES.OWNER, ROLES.ADMIN),
    requireAllPermissions(
        PERMISSIONS.BILLS_VIEW,
        PERMISSIONS.BILLS_PAID_CORRECT
    ),
    protectedController
);


// Client manipulation test

app.post(
    "/test/privileged-action",
    requireAccountType(ACCOUNT_TYPES.STAFF),
    requirePermission(PERMISSIONS.PAYROLL_APPROVE),
    protectedController
);


// Unexpected downstream error

app.get(
    "/test/downstream-error",
    requirePermission(PERMISSIONS.BILLS_VIEW),
    (req, res, next) => {
        return next(
            new Error("Internal test failure")
        );
    }
);


// Unknown routes

app.use((req, res, next) => {
    return next(
        new ApiError(
            404,
            "Route not found",
            [],
            "ROUTE_NOT_FOUND"
        )
    );
});

app.use(errorHandler);


// ==================================================
// Server lifecycle
// ==================================================

let server;
let baseUrl;

before(async () => {
    await new Promise((resolve, reject) => {
        server = app.listen(
            0,
            "127.0.0.1",
            resolve
        );

        server.once("error", reject);
    });

    const address = server.address();

    assert.ok(address);
    assert.equal(address.address, "127.0.0.1");

    baseUrl = `http://127.0.0.1:${address.port}`;
});

after(async () => {
    try {
        if (server && server.listening) {
            await new Promise((resolve, reject) => {
                server.close((error) => {
                    if (error) {
                        return reject(error);
                    }

                    resolve();
                });

                server.closeAllConnections();
            });
        }
    } finally {
        controllerExecutions.clear();
    }
});


// ==================================================
// HTTP request helpers
// ==================================================

async function request(
    path,
    {
        identity,
        method = "GET",
        headers = {},
        body,
    } = {}
) {
    const requestHeaders = {
        ...headers,
    };

    if (identity !== undefined) {
        requestHeaders["x-test-identity"] = identity;
    }

    const options = {
        method,
        headers: requestHeaders,
        signal: AbortSignal.timeout(5000),
    };

    if (body !== undefined) {
        requestHeaders["Content-Type"] = "application/json";
        options.body = JSON.stringify(body);
    }

    const response = await fetch(
        `${baseUrl}${path}`,
        options
    );

    const data = await response.json();

    const requestId = response.headers.get(
        "x-request-id"
    );

    assert.ok(requestId);
    assert.equal(data.requestId, requestId);

    return {
        status: response.status,
        data,
        requestId,
        controllerExecuted:
            controllerExecutions.has(requestId),
    };
}

function assertAllowed(result) {
    assert.equal(result.status, 200);
    assert.equal(result.data.success, true);
    assert.equal(result.data.message, "Access granted");
    assert.equal(result.controllerExecuted, true);
}

function assertDenied(result, statusCode, code) {
    assert.equal(result.status, statusCode);
    assert.equal(result.data.statusCode, statusCode);
    assert.equal(result.data.success, false);
    assert.equal(result.data.code, code);

    assert.equal(
        typeof result.data.message,
        "string"
    );

    assert.ok(result.data.message.length > 0);

    assert.deepEqual(result.data.errors, []);

    assert.equal(
        result.controllerExecuted,
        false
    );

    assert.equal(
        Object.hasOwn(result.data, "debug"),
        false
    );
}


// ==================================================
// Server safety
// ==================================================

test("integration server uses isolated test environment", () => {
    assert.equal(process.env.NODE_ENV, "test");

    assert.equal(
        process.env.MONGODB_DB_NAME,
        "happus_erp_test"
    );

    assert.ok(server.listening);

    assert.equal(
        server.address().address,
        "127.0.0.1"
    );
});


// ==================================================
// Single permission tests
// ==================================================

test("cashier can access bill creation endpoint", async () => {
    assertAllowed(
        await request("/test/single-permission", {
            identity: "cashier",
        })
    );
});

test("waiter cannot access bill creation endpoint", async () => {
    assertDenied(
        await request("/test/single-permission", {
            identity: "waiter",
        }),
        403,
        "INSUFFICIENT_PERMISSIONS"
    );
});

test("customer cannot access bill creation endpoint", async () => {
    assertDenied(
        await request("/test/single-permission", {
            identity: "customer",
        }),
        403,
        "INSUFFICIENT_PERMISSIONS"
    );
});

test("restricted OWNER receives no automatic bypass", async () => {
    assertDenied(
        await request("/test/single-permission", {
            identity: "restricted-owner",
        }),
        403,
        "INSUFFICIENT_PERMISSIONS"
    );
});


// ==================================================
// All permissions tests
// ==================================================

test("cashier with all permissions is allowed", async () => {
    assertAllowed(
        await request("/test/all-permissions", {
            identity: "cashier",
        })
    );
});

test("cashier missing one permission is denied", async () => {
    assertDenied(
        await request("/test/all-permissions", {
            identity: "restricted-cashier",
        }),
        403,
        "INSUFFICIENT_PERMISSIONS"
    );
});

test("customer missing all required permissions is denied", async () => {
    assertDenied(
        await request("/test/all-permissions", {
            identity: "customer",
        }),
        403,
        "INSUFFICIENT_PERMISSIONS"
    );
});


// ==================================================
// Any permission tests
// ==================================================

test("waiter can access alternative permission endpoint", async () => {
    assertAllowed(
        await request("/test/any-permission", {
            identity: "waiter",
        })
    );
});

test("kitchen staff can access endpoint using KOT permission", async () => {
    assertAllowed(
        await request("/test/any-permission", {
            identity: "kitchen",
        })
    );
});

test("restricted cashier without either permission is denied", async () => {
    assertDenied(
        await request("/test/any-permission", {
            identity: "restricted-cashier",
        }),
        403,
        "INSUFFICIENT_PERMISSIONS"
    );
});


// ==================================================
// Role authorization tests
// ==================================================

for (const identity of ["owner", "admin"]) {
    test(`${identity} can access privileged role endpoint`, async () => {
        assertAllowed(
            await request("/test/role", {
                identity,
            })
        );
    });
}

for (const identity of [
    "manager",
    "cashier",
    "waiter",
    "kitchen",
    "customer",
]) {
    test(`${identity} cannot access privileged role endpoint`, async () => {
        assertDenied(
            await request("/test/role", {
                identity,
            }),
            403,
            "INSUFFICIENT_ROLE"
        );
    });
}


// ==================================================
// Account type isolation tests
// ==================================================

test("staff can access staff-only endpoint", async () => {
    assertAllowed(
        await request("/test/staff", {
            identity: "cashier",
        })
    );
});

test("customer cannot access staff-only endpoint", async () => {
    assertDenied(
        await request("/test/staff", {
            identity: "customer",
        }),
        403,
        "INSUFFICIENT_ACCOUNT_TYPE"
    );
});

test("customer can access customer-only endpoint", async () => {
    assertAllowed(
        await request("/test/customer", {
            identity: "customer",
        })
    );
});

test("OWNER cannot bypass customer-only restriction", async () => {
    assertDenied(
        await request("/test/customer", {
            identity: "owner",
        }),
        403,
        "INSUFFICIENT_ACCOUNT_TYPE"
    );
});

for (const identity of ["cashier", "customer"]) {
    test(`${identity} can access shared endpoint`, async () => {
        assertAllowed(
            await request("/test/shared", {
                identity,
            })
        );
    });
}


// ==================================================
// Missing authentication tests
// ==================================================

for (const path of [
    "/test/single-permission",
    "/test/all-permissions",
    "/test/any-permission",
    "/test/role",
    "/test/staff",
    "/test/customer",
    "/test/shared",
]) {
    test(`${path} rejects unauthenticated requests`, async () => {
        assertDenied(
            await request(path),
            401,
            "AUTH_REQUIRED"
        );
    });
}

test("unknown authentication fixture is rejected", async () => {
    assertDenied(
        await request("/test/staff", {
            identity: "unknown",
        }),
        401,
        "AUTH_REQUIRED"
    );
});


// ==================================================
// Malformed authentication context tests
// ==================================================

for (const identity of [
    "invalid-context",
    "duplicate-permissions",
    "sparse-permissions",
    "invalid-role-assignment",
]) {
    test(`rejects ${identity} over HTTP`, async () => {
        assertDenied(
            await request("/test/single-permission", {
                identity,
            }),
            403,
            "INVALID_AUTH_CONTEXT"
        );
    });
}


// ==================================================
// Combined authorization policy tests
// ==================================================

for (const identity of ["owner", "admin"]) {
    test(`${identity} can access paid bill correction`, async () => {
        assertAllowed(
            await request("/test/paid-bill-correction", {
                identity,
                method: "PATCH",
            })
        );
    });
}

test("restricted OWNER cannot correct paid bill", async () => {
    assertDenied(
        await request("/test/paid-bill-correction", {
            identity: "restricted-owner",
            method: "PATCH",
        }),
        403,
        "INSUFFICIENT_PERMISSIONS"
    );
});

test("cashier cannot correct paid bill", async () => {
    assertDenied(
        await request("/test/paid-bill-correction", {
            identity: "cashier",
            method: "PATCH",
        }),
        403,
        "INSUFFICIENT_ROLE"
    );
});

test("customer cannot correct paid bill", async () => {
    assertDenied(
        await request("/test/paid-bill-correction", {
            identity: "customer",
            method: "PATCH",
        }),
        403,
        "INSUFFICIENT_ACCOUNT_TYPE"
    );
});

test("unauthenticated user cannot correct paid bill", async () => {
    assertDenied(
        await request("/test/paid-bill-correction", {
            method: "PATCH",
        }),
        401,
        "AUTH_REQUIRED"
    );
});


// ==================================================
// Client privilege manipulation tests
// ==================================================

test("request body cannot grant payroll approval permission", async () => {
    assertDenied(
        await request("/test/privileged-action", {
            identity: "cashier",
            method: "POST",
            body: {
                permissions: [
                    PERMISSIONS.PAYROLL_APPROVE,
                ],
                roles: [ROLES.OWNER],
                accountType: ACCOUNT_TYPES.STAFF,
            },
        }),
        403,
        "INSUFFICIENT_PERMISSIONS"
    );
});

test("query parameters cannot grant OWNER role", async () => {
    assertDenied(
        await request(
            "/test/role?role=OWNER&roles=OWNER",
            {
                identity: "cashier",
            }
        ),
        403,
        "INSUFFICIENT_ROLE"
    );
});

test("headers cannot convert customer into staff", async () => {
    assertDenied(
        await request("/test/staff", {
            identity: "customer",
            headers: {
                "x-account-type": "STAFF",
                "x-role": "OWNER",
            },
        }),
        403,
        "INSUFFICIENT_ACCOUNT_TYPE"
    );
});

test("client body cannot create authentication context", async () => {
    assertDenied(
        await request("/test/privileged-action", {
            method: "POST",
            body: {
                auth: createAuth(ROLES.OWNER),
            },
        }),
        401,
        "AUTH_REQUIRED"
    );
});

test("authorized OWNER can access payroll approval endpoint", async () => {
    assertAllowed(
        await request("/test/privileged-action", {
            identity: "owner",
            method: "POST",
            body: {},
        })
    );
});

test("ADMIN cannot access restricted payroll approval endpoint", async () => {
    assertDenied(
        await request("/test/privileged-action", {
            identity: "admin",
            method: "POST",
            body: {},
        }),
        403,
        "INSUFFICIENT_PERMISSIONS"
    );
});


// ==================================================
// Concurrent request isolation
// ==================================================

test("concurrent requests do not leak authorization privileges", async () => {
    const identities = Array.from(
        { length: 20 },
        (_, index) =>
            index % 2 === 0
                ? "owner"
                : "customer"
    );

    const results = await Promise.all(
        identities.map((identity) =>
            request("/test/single-permission", {
                identity,
            })
        )
    );

    for (let index = 0; index < results.length; index++) {
        const result = results[index];

        if (identities[index] === "owner") {
            assertAllowed(result);
        } else {
            assertDenied(
                result,
                403,
                "INSUFFICIENT_PERMISSIONS"
            );
        }
    }

    const requestIds = new Set(
        results.map((result) => result.requestId)
    );

    assert.equal(
        requestIds.size,
        results.length
    );
});


// ==================================================
// Error handler compatibility
// ==================================================

test("unexpected downstream errors return safe HTTP 500", async () => {
    const result = await request(
        "/test/downstream-error",
        {
            identity: "cashier",
        }
    );

    assertDenied(
        result,
        500,
        "INTERNAL_SERVER_ERROR"
    );

    assert.equal(
        result.data.message,
        "Internal server error"
    );

    assert.equal(
        JSON.stringify(result.data).includes(
            "Internal test failure"
        ),
        false
    );
});

test("unknown routes preserve standardized HTTP 404 response", async () => {
    assertDenied(
        await request("/test/nonexistent"),
        404,
        "ROUTE_NOT_FOUND"
    );
});