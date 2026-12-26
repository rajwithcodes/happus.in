const { test } = require("node:test");
const assert = require("node:assert/strict");

const {
    validateDatabasePrivileges,
} = require("../src/utils/validateDatabasePrivileges");


// ==================================================
// Test constants
// ==================================================

const DEV_DATABASE = "happus_erp_dev";

const TEST_DATABASE = "happus_erp_test";

const DEV_USER = "happus_erp_dev_user";

const TEST_USER = "happus_erp_test_user";


// ==================================================
// Test helpers
// ==================================================

function createAuthResponse(
    database = DEV_DATABASE,
    username = DEV_USER
) {
    return {
        authInfo: {
            authenticatedUsers: [
                {
                    user: username,
                    db: "admin",
                },
            ],

            authenticatedUserRoles: [
                {
                    role: "readWrite",
                    db: database,
                },
            ],
        },
    };
}


function createConnection({
    database = DEV_DATABASE,
    readyState = 1,
    response = createAuthResponse(),
    commandError = null,
} = {}) {
    const calls = [];

    const connection = {
        name: database,

        readyState,

        db: {
            async command(command) {
                calls.push(command);

                if (commandError) {
                    throw commandError;
                }

                return response;
            },
        },
    };

    return {
        connection,
        calls,
    };
}


// ==================================================
// Valid database configurations
// ==================================================

test("Accepts dedicated development database user", async () => {
    const { connection, calls } = createConnection();

    assert.equal(
        await validateDatabasePrivileges(
            connection,
            DEV_DATABASE
        ),
        true
    );

    assert.equal(calls.length, 1);
});


test("Accepts dedicated test database user", async () => {
    const { connection, calls } = createConnection({
        database: TEST_DATABASE,

        response: createAuthResponse(
            TEST_DATABASE,
            TEST_USER
        ),
    });

    assert.equal(
        await validateDatabasePrivileges(
            connection,
            TEST_DATABASE
        ),
        true
    );

    assert.equal(calls.length, 1);
});


test("Uses only the connectionStatus command", async () => {
    const { connection, calls } = createConnection();

    await validateDatabasePrivileges(
        connection,
        DEV_DATABASE
    );

    assert.deepEqual(calls, [
        {
            connectionStatus: 1,
        },
    ]);
});


// ==================================================
// Unsupported databases
// ==================================================

for (const [label, database] of [
    ["production", "happus_erp_prod"],
    ["admin", "admin"],
    ["local", "local"],
    ["unknown", "unknown_database"],
    ["empty", ""],
    ["undefined", undefined],
    ["null", null],
    ["prototype", "__proto__"],
    ["constructor", "constructor"],
    ["toString", "toString"],
]) {
    test(`Rejects ${label} database`, async () => {
        const { connection, calls } = createConnection();

        await assert.rejects(
            () => validateDatabasePrivileges(
                connection,
                database
            ),
            /Database is not approved for role seeding/
        );

        assert.equal(calls.length, 0);
    });
}


// ==================================================
// Invalid database connections
// ==================================================

for (const [label, connection] of [
    ["undefined", undefined],
    ["null", null],
    ["empty", {}],
    ["missing database handle", {
        readyState: 1,
        name: DEV_DATABASE,
    }],
]) {
    test(`Rejects ${label} connection`, async () => {
        await assert.rejects(
            () => validateDatabasePrivileges(
                connection,
                DEV_DATABASE
            ),
            /An active database connection is required/
        );
    });
}


for (const [label, readyState] of [
    ["disconnected", 0],
    ["connecting", 2],
    ["disconnecting", 3],
    ["uninitialized", 99],
    ["invalid string", "1"],
]) {
    test(`Rejects ${label} database connection`, async () => {
        const { connection, calls } = createConnection({
            readyState,
        });

        await assert.rejects(
            () => validateDatabasePrivileges(
                connection,
                DEV_DATABASE
            ),
            /An active database connection is required/
        );

        assert.equal(calls.length, 0);
    });
}


test("Rejects mismatched connected database", async () => {
    const { connection, calls } = createConnection({
        database: TEST_DATABASE,
    });

    await assert.rejects(
        () => validateDatabasePrivileges(
            connection,
            DEV_DATABASE
        ),
        /Connected database does not match expected database/
    );

    assert.equal(calls.length, 0);
});


// ==================================================
// Invalid authentication responses
// ==================================================

for (const [label, response] of [
    ["empty", {}],
    ["missing authInfo", {
        ok: 1,
    }],
    ["null authInfo", {
        authInfo: null,
    }],
    ["invalid authInfo", {
        authInfo: "invalid",
    }],
]) {
    test(`Rejects ${label} authentication response`, async () => {
        const { connection, calls } = createConnection({
            response,
        });

        await assert.rejects(
            () => validateDatabasePrivileges(
                connection,
                DEV_DATABASE
            ),
            /Unexpected database authentication configuration/
        );

        assert.equal(calls.length, 1);
    });
}


// ==================================================
// Authenticated identity validation
// ==================================================

for (const [label, users] of [
    ["missing", undefined],
    ["null", null],
    ["object", {}],
    ["string", DEV_USER],
    ["empty", []],
    ["multiple", [
        {
            user: DEV_USER,
            db: "admin",
        },
        {
            user: "another_user",
            db: "admin",
        },
    ]],
]) {
    test(`Rejects ${label} authenticated users`, async () => {
        const response = createAuthResponse();

        response.authInfo.authenticatedUsers = users;

        const { connection } = createConnection({
            response,
        });

        await assert.rejects(
            () => validateDatabasePrivileges(
                connection,
                DEV_DATABASE
            ),
            /Unexpected database authentication configuration/
        );
    });
}


for (const [label, user] of [
    ["incorrect username", {
        user: "unknown_user",
        db: "admin",
    }],
    ["test username", {
        user: TEST_USER,
        db: "admin",
    }],
    ["missing username", {
        db: "admin",
    }],
    ["incorrect authentication database", {
        user: DEV_USER,
        db: DEV_DATABASE,
    }],
    ["missing authentication database", {
        user: DEV_USER,
    }],
    ["null identity", null],
    ["empty identity", {}],
    ["string identity", DEV_USER],
]) {
    test(`Rejects ${label}`, async () => {
        const response = createAuthResponse();

        response.authInfo.authenticatedUsers = [user];

        const { connection } = createConnection({
            response,
        });

        await assert.rejects(
            () => validateDatabasePrivileges(
                connection,
                DEV_DATABASE
            ),
            /Unexpected authenticated database user/
        );
    });
}


test("Rejects development identity in test environment", async () => {
    const { connection } = createConnection({
        database: TEST_DATABASE,

        response: createAuthResponse(
            TEST_DATABASE,
            DEV_USER
        ),
    });

    await assert.rejects(
        () => validateDatabasePrivileges(
            connection,
            TEST_DATABASE
        ),
        /Unexpected authenticated database user/
    );
});


// ==================================================
// Invalid privilege containers
// ==================================================

for (const [label, roles] of [
    ["missing", undefined],
    ["null", null],
    ["object", {}],
    ["string", "readWrite"],
    ["empty", []],
]) {
    test(`Rejects ${label} authenticated roles`, async () => {
        const response = createAuthResponse();

        response.authInfo.authenticatedUserRoles = roles;

        const { connection } = createConnection({
            response,
        });

        await assert.rejects(
            () => validateDatabasePrivileges(
                connection,
                DEV_DATABASE
            ),
            /Unexpected database privilege configuration/
        );
    });
}


// ==================================================
// Excessive privilege rejection
// ==================================================

for (const role of [
    "atlasAdmin",
    "root",
    "dbOwner",
    "dbAdmin",
    "dbAdminAnyDatabase",
    "readWriteAnyDatabase",
    "readAnyDatabase",
    "userAdmin",
    "userAdminAnyDatabase",
    "clusterAdmin",
    "read",
]) {
    test(`Rejects ${role} database privilege`, async () => {
        const response = createAuthResponse();

        response.authInfo.authenticatedUserRoles = [
            {
                role,
                db: DEV_DATABASE,
            },
        ];

        const { connection } = createConnection({
            response,
        });

        await assert.rejects(
            () => validateDatabasePrivileges(
                connection,
                DEV_DATABASE
            ),
            /Database user does not satisfy least privilege requirements/
        );
    });
}


test("Rejects actual Atlas administrator configuration", async () => {
    const response = createAuthResponse();

    response.authInfo.authenticatedUserRoles = [
        {
            role: "atlasAdmin",
            db: "admin",
        },
    ];

    const { connection } = createConnection({
        response,
    });

    await assert.rejects(
        () => validateDatabasePrivileges(
            connection,
            DEV_DATABASE
        ),
        /Database user does not satisfy least privilege requirements/
    );
});


// ==================================================
// Cross-database privilege isolation
// ==================================================

for (const database of [
    TEST_DATABASE,
    "happus_erp_prod",
    "admin",
    "unknown_database",
]) {
    test(`Rejects readWrite privilege on ${database}`, async () => {
        const response = createAuthResponse();

        response.authInfo.authenticatedUserRoles = [
            {
                role: "readWrite",
                db: database,
            },
        ];

        const { connection } = createConnection({
            response,
        });

        await assert.rejects(
            () => validateDatabasePrivileges(
                connection,
                DEV_DATABASE
            ),
            /Database user does not satisfy least privilege requirements/
        );
    });
}


for (const [label, additionalRole] of [
    ["test database access", {
        role: "readWrite",
        db: TEST_DATABASE,
    }],
    ["production database access", {
        role: "readWrite",
        db: "happus_erp_prod",
    }],
    ["administrative access", {
        role: "atlasAdmin",
        db: "admin",
    }],
    ["duplicate privilege", {
        role: "readWrite",
        db: DEV_DATABASE,
    }],
    ["additional read access", {
        role: "read",
        db: DEV_DATABASE,
    }],
]) {
    test(`Rejects additional ${label}`, async () => {
        const response = createAuthResponse();

        response.authInfo.authenticatedUserRoles.push(
            additionalRole
        );

        const { connection } = createConnection({
            response,
        });

        await assert.rejects(
            () => validateDatabasePrivileges(
                connection,
                DEV_DATABASE
            ),
            /Unexpected database privilege configuration/
        );
    });
}


// ==================================================
// Malformed privilege entries
// ==================================================

for (const [label, role] of [
    ["null", null],
    ["undefined", undefined],
    ["empty", {}],
    ["string", "readWrite"],
    ["missing role", {
        db: DEV_DATABASE,
    }],
    ["missing database", {
        role: "readWrite",
    }],
]) {
    test(`Rejects ${label} privilege entry`, async () => {
        const response = createAuthResponse();

        response.authInfo.authenticatedUserRoles = [role];

        const { connection } = createConnection({
            response,
        });

        await assert.rejects(
            () => validateDatabasePrivileges(
                connection,
                DEV_DATABASE
            ),
            /Database user does not satisfy least privilege requirements/
        );
    });
}


// ==================================================
// Database failure handling
// ==================================================

test("Propagates database command failures", async () => {
    const commandError = new Error(
        "Simulated database command failure"
    );

    const { connection, calls } = createConnection({
        commandError,
    });

    await assert.rejects(
        () => validateDatabasePrivileges(
            connection,
            DEV_DATABASE
        ),
        (error) => {
            assert.equal(error, commandError);

            return true;
        }
    );

    assert.equal(calls.length, 1);
});


// ==================================================
// Immutability and repeated execution
// ==================================================

test("Does not mutate authentication response", async () => {
    const response = createAuthResponse();

    const original = structuredClone(response);

    const { connection } = createConnection({
        response,
    });

    await validateDatabasePrivileges(
        connection,
        DEV_DATABASE
    );

    assert.deepEqual(response, original);
});


test("Does not modify database connection identity", async () => {
    const { connection } = createConnection();

    const originalName = connection.name;

    const originalState = connection.readyState;

    const originalDatabase = connection.db;

    await validateDatabasePrivileges(
        connection,
        DEV_DATABASE
    );

    assert.equal(connection.name, originalName);

    assert.equal(connection.readyState, originalState);

    assert.equal(connection.db, originalDatabase);
});


test("Revalidates privileges on every execution", async () => {
    const { connection, calls } = createConnection();

    for (let index = 0; index < 10; index++) {
        assert.equal(
            await validateDatabasePrivileges(
                connection,
                DEV_DATABASE
            ),
            true
        );
    }

    assert.equal(calls.length, 10);
});


test("Rejects privileges changed after successful validation", async () => {
    const response = createAuthResponse();

    const { connection, calls } = createConnection({
        response,
    });

    assert.equal(
        await validateDatabasePrivileges(
            connection,
            DEV_DATABASE
        ),
        true
    );

    response.authInfo.authenticatedUserRoles = [
        {
            role: "atlasAdmin",
            db: "admin",
        },
    ];

    await assert.rejects(
        () => validateDatabasePrivileges(
            connection,
            DEV_DATABASE
        ),
        /Database user does not satisfy least privilege requirements/
    );

    assert.equal(calls.length, 2);
});