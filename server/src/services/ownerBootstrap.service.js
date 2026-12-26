const mongoose = require("mongoose");

const env = require("../config/env");

const User = require("../models/User");
const Role = require("../models/Role");
const BootstrapLock = require("../models/BootstrapLock");

const {
    ROLES,
} = require("../constants/roles");

const {
    ACCOUNT_TYPES,
} = require("../constants/accountTypes");

const {
    ACCOUNT_STATUSES,
} = require("../constants/accountStatuses");

const {
    ROLE_PERMISSIONS,
} = require("../constants/rolePermissions");

const {
    validatePassword,
    hashPassword,
} = require("./password.service");

const {
    validateDatabasePrivileges,
} = require("../utils/validateDatabasePrivileges");

const BOOTSTRAP_KEY = "INITIAL_OWNER_BOOTSTRAP";


// ==================================================
// Input validation
// ==================================================

function validateOwnerInput(input) {
    if (
        !input ||
        typeof input !== "object" ||
        Array.isArray(input)
    ) {
        throw new Error("Invalid owner input");
    }

    const { name, username, password } = input;

    if (typeof name !== "string") {
        throw new Error("Owner name is required");
    }

    const normalizedName = name.trim();

    if (
        normalizedName.length < 2 ||
        normalizedName.length > 100
    ) {
        throw new Error(
            "Owner name must contain 2–100 characters"
        );
    }

    if (typeof username !== "string") {
        throw new Error("Owner username is required");
    }

    const normalizedUsername =
        username.trim().toLowerCase();

    if (
        normalizedUsername.length < 3 ||
        normalizedUsername.length > 50 ||
        !/^[a-z0-9._-]+$/.test(normalizedUsername)
    ) {
        throw new Error("Invalid owner username");
    }

    validatePassword(password);

    return {
        name: normalizedName,
        username: normalizedUsername,
        password,
    };
}


// ==================================================
// Database safety validation
// ==================================================

async function validateDatabaseConnection() {
    const allowedDatabases = {
        development: "happus_erp_dev",
        test: "happus_erp_test",
    };

    if (
        !Object.hasOwn(
            allowedDatabases,
            env.NODE_ENV
        ) ||
        allowedDatabases[env.NODE_ENV] !==
        env.MONGODB_DB_NAME
    ) {
        throw new Error(
            "Owner bootstrap is not allowed in this environment"
        );
    }

    if (
        mongoose.connection.readyState !== 1 ||
        mongoose.connection.name !==
        env.MONGODB_DB_NAME
    ) {
        throw new Error(
            "Invalid owner bootstrap database connection"
        );
    }

    await validateDatabasePrivileges(
        mongoose.connection,
        env.MONGODB_DB_NAME
    );
}


// ==================================================
// Required index validation
// ==================================================

async function validateRequiredIndexes() {
    const lockIndexes =
        await BootstrapLock.collection.indexes();

    const hasUniqueLockIndex = lockIndexes.some(
        (index) =>
            index.unique === true &&
            Object.keys(index.key).length === 1 &&
            index.key.key === 1 &&
            !index.partialFilterExpression &&
            index.sparse !== true
    );

    if (!hasUniqueLockIndex) {
        throw new Error(
            "Required unique bootstrap lock index is missing"
        );
    }

    const userIndexes =
        await User.collection.indexes();

    const hasUniqueUsernameIndex = userIndexes.some(
        (index) => {
            const filter =
                index.partialFilterExpression;

            return (
                index.unique === true &&
                Object.keys(index.key).length === 1 &&
                index.key.username === 1 &&
                index.sparse !== true &&
                filter?.accountType ===
                ACCOUNT_TYPES.STAFF &&
                filter?.username?.$type === "string" &&
                Object.keys(filter).length === 2 &&
                Object.keys(filter.username).length === 1
            );
        }
    );

    if (!hasUniqueUsernameIndex) {
        throw new Error(
            "Required unique staff username index is missing"
        );
    }
}


// ==================================================
// Owner role validation
// ==================================================

function validateOwnerRole(role) {
    if (
        !role ||
        role.name !== ROLES.OWNER ||
        role.accountType !== ACCOUNT_TYPES.STAFF ||
        role.isSystemRole !== true ||
        role.isActive !== true
    ) {
        throw new Error(
            "A valid active system OWNER role is required"
        );
    }

    const approvedPermissions = new Set(
        ROLE_PERMISSIONS[ROLES.OWNER]
    );

    if (
        !Array.isArray(role.permissions) ||
        role.permissions.length !==
        approvedPermissions.size ||
        new Set(role.permissions).size !==
        role.permissions.length
    ) {
        throw new Error(
            "OWNER role permission configuration is invalid"
        );
    }

    for (const permission of role.permissions) {
        if (!approvedPermissions.has(permission)) {
            throw new Error(
                "OWNER role contains unauthorized permissions"
            );
        }
    }
}


// ==================================================
// Bootstrap availability validation
// ==================================================

async function ensureBootstrapAvailable(
    ownerRoleId,
    username,
    dbSession = null
) {
    const lockQuery = BootstrapLock.exists({
        key: BOOTSTRAP_KEY,
    });

    if (dbSession) {
        lockQuery.session(dbSession);
    }

    const existingLock = await lockQuery;

    if (existingLock) {
        throw new Error(
            "Initial owner bootstrap has already been completed"
        );
    }

    const ownerQuery = User.exists({
        roles: ownerRoleId,
    });

    if (dbSession) {
        ownerQuery.session(dbSession);
    }

    const existingOwner = await ownerQuery;

    if (existingOwner) {
        throw new Error(
            "An OWNER account already exists"
        );
    }

    const usernameQuery = User.exists({
        accountType: ACCOUNT_TYPES.STAFF,
        username,
    });

    if (dbSession) {
        usernameQuery.session(dbSession);
    }

    const existingUsername = await usernameQuery;

    if (existingUsername) {
        throw new Error(
            "Staff username is already in use"
        );
    }
}


// ==================================================
// Secure owner bootstrap
// ==================================================

async function bootstrapOwner(input) {
    const {
        name,
        username,
        password,
    } = validateOwnerInput(input);

    await validateDatabaseConnection();

    await validateRequiredIndexes();

    const ownerRole = await Role.findOne({
        name: ROLES.OWNER,
    })
        .select(
            "_id name accountType permissions isSystemRole isActive"
        )
        .lean();

    validateOwnerRole(ownerRole);

    // Reject completed bootstrap before expensive hashing

    await ensureBootstrapAvailable(
        ownerRole._id,
        username
    );

    // Hash outside transaction to minimize transaction duration

    const passwordHash =
        await hashPassword(password);

    return mongoose.connection.transaction(
        async (dbSession) => {
            // Revalidate role inside transaction

            const currentOwnerRole =
                await Role.findOne({
                    name: ROLES.OWNER,
                })
                    .select(
                        "_id name accountType permissions isSystemRole isActive"
                    )
                    .session(dbSession)
                    .lean();

            validateOwnerRole(currentOwnerRole);

            // Repeat availability checks inside transaction

            await ensureBootstrapAvailable(
                currentOwnerRole._id,
                username,
                dbSession
            );

            const [owner] = await User.create(
                [
                    {
                        name,
                        username,
                        passwordHash,

                        accountType:
                            ACCOUNT_TYPES.STAFF,

                        roles: [
                            currentOwnerRole._id,
                        ],

                        status:
                            ACCOUNT_STATUSES.ACTIVE,

                        passwordChangedAt: new Date(),

                        createdBy: null,

                        isPhoneVerified: false,

                        isEmailVerified: false,
                    },
                ],
                {
                    session: dbSession,
                }
            );

            await BootstrapLock.create(
                [
                    {
                        key: BOOTSTRAP_KEY,
                        user: owner._id,
                        completedAt: new Date(),
                    },
                ],
                {
                    session: dbSession,
                }
            );

            // Return only explicitly approved fields

            return {
                userId: String(owner._id),

                name: owner.name,

                username: owner.username,

                accountType: owner.accountType,

                role: ROLES.OWNER,

                status: owner.status,

                createdAt: owner.createdAt,
            };
        },
        {
            readPreference: "primary",

            readConcern: {
                level: "snapshot",
            },

            writeConcern: {
                w: "majority",
            },
        }
    );
}


// ==================================================
// Exports
// ==================================================

module.exports = {
    bootstrapOwner,
};