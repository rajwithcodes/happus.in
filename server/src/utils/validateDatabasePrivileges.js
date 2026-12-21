const EXPECTED_DATABASE_USERS = Object.freeze({
    happus_erp_dev: "happus_erp_dev_user",
    happus_erp_test: "happus_erp_test_user",
});


async function validateDatabasePrivileges(
    connection,
    expectedDatabase
) {
    // Validate supported database

    if (
        !Object.hasOwn(
            EXPECTED_DATABASE_USERS,
            expectedDatabase
        )
    ) {
        throw new Error(
            "Database is not approved for role seeding"
        );
    }

    // Validate active connection

    if (
        !connection ||
        connection.readyState !== 1 ||
        !connection.db
    ) {
        throw new Error(
            "An active database connection is required"
        );
    }

    // Validate connected database

    if (connection.name !== expectedDatabase) {
        throw new Error(
            "Connected database does not match expected database"
        );
    }

    // Fetch authenticated identity and assigned privileges

    const result = await connection.db.command({
        connectionStatus: 1,
    });

    const authenticatedUsers =
        result.authInfo?.authenticatedUsers;

    const authenticatedRoles =
        result.authInfo?.authenticatedUserRoles;

    // Validate authenticated identity

    if (
        !Array.isArray(authenticatedUsers) ||
        authenticatedUsers.length !== 1
    ) {
        throw new Error(
            "Unexpected database authentication configuration"
        );
    }

    const expectedUsername =
        EXPECTED_DATABASE_USERS[expectedDatabase];

    const authenticatedUser = authenticatedUsers[0];

    if (
        authenticatedUser?.user !== expectedUsername ||
        authenticatedUser?.db !== "admin"
    ) {
        throw new Error(
            "Unexpected authenticated database user"
        );
    }

    // Reject missing or excessive privileges

    if (
        !Array.isArray(authenticatedRoles) ||
        authenticatedRoles.length !== 1
    ) {
        throw new Error(
            "Unexpected database privilege configuration"
        );
    }

    const assignedRole = authenticatedRoles[0];

    if (
        assignedRole?.role !== "readWrite" ||
        assignedRole?.db !== expectedDatabase
    ) {
        throw new Error(
            "Database user does not satisfy least privilege requirements"
        );
    }

    return true;
}


module.exports = {
    validateDatabasePrivileges,
};