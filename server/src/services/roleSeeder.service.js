const mongoose = require("mongoose");

const Role = require("../models/Role");

const env = require("../config/env");

const {
    SYSTEM_ROLES,
} = require("../constants/systemRoles");

const {
    ROLE_PERMISSIONS,
} = require("../constants/rolePermissions");

const {
    validateSystemRoles,
} = require("../validators/systemRoles.validator");


// ==================================================
// Database safety validation
// ==================================================

function validateDatabaseConnection() {
    if (mongoose.connection.readyState !== 1) {
        throw new Error(
            "Role seeding requires an active database connection"
        );
    }

    if (
        mongoose.connection.name !== env.MONGODB_DB_NAME
    ) {
        throw new Error(
            "Role seeding database does not match configured database"
        );
    }
}


// ==================================================
// Existing role validation
// ==================================================

function validateExistingRole(role, definition) {
    if (role.accountType !== definition.accountType) {
        throw new Error(
            `Invalid persisted account type for role: ${definition.name}`
        );
    }

    if (role.isSystemRole !== true) {
        throw new Error(
            `Invalid system role flag for role: ${definition.name}`
        );
    }

    if (typeof role.isActive !== "boolean") {
        throw new Error(
            `Invalid active status for role: ${definition.name}`
        );
    }

    const approvedPermissions = new Set(
        ROLE_PERMISSIONS[definition.name]
    );

    if (
        !Array.isArray(role.permissions) ||
        role.permissions.length === 0 ||
        role.permissions.length > approvedPermissions.size
    ) {
        throw new Error(
            `Invalid persisted permissions for role: ${definition.name}`
        );
    }

    const seenPermissions = new Set();

    for (const permission of role.permissions) {
        if (!approvedPermissions.has(permission)) {
            throw new Error(
                `Unauthorized persisted permission for role: ${definition.name}`
            );
        }

        if (seenPermissions.has(permission)) {
            throw new Error(
                `Duplicate persisted permission for role: ${definition.name}`
            );
        }

        seenPermissions.add(permission);
    }
}


// ==================================================
// System role seeding
// ==================================================

async function seedSystemRoles() {
    validateSystemRoles();

    validateDatabaseConnection();

    const indexes = await Role.collection.indexes();

    const hasUniqueRoleIndex = indexes.some(
        (index) =>
            index.unique === true &&
            Object.keys(index.key).length === 1 &&
            index.key.name === 1 &&
            !index.partialFilterExpression &&
            index.sparse !== true
    );

    if (!hasUniqueRoleIndex) {
        throw new Error(
            "Required unique role name index is missing"
        );
    }

    return mongoose.connection.transaction(
        async (dbSession) => {
            const existingRoles = await Role.find({
                name: {
                    $in: SYSTEM_ROLES.map(
                        (role) => role.name
                    ),
                },
            })
                .select(
                    "_id name accountType permissions isSystemRole isActive"
                )
                .session(dbSession)
                .lean();

            const existingRoleMap = new Map();

            for (const role of existingRoles) {
                if (existingRoleMap.has(role.name)) {
                    throw new Error(
                        `Duplicate persisted role: ${role.name}`
                    );
                }

                existingRoleMap.set(
                    role.name,
                    role
                );
            }

            const missingRoles = [];

            const preservedRoles = [];

            // Validate existing roles before inserting anything

            for (const definition of SYSTEM_ROLES) {
                const existingRole = existingRoleMap.get(
                    definition.name
                );

                if (existingRole) {
                    validateExistingRole(
                        existingRole,
                        definition
                    );

                    preservedRoles.push(
                        definition.name
                    );

                    continue;
                }

                missingRoles.push({
                    name: definition.name,
                    displayName: definition.displayName,
                    description: definition.description,
                    accountType: definition.accountType,

                    permissions: [
                        ...ROLE_PERMISSIONS[definition.name],
                    ],

                    isSystemRole: true,
                    isActive: true,
                });
            }

            // Insert only missing roles

            if (missingRoles.length > 0) {
                await Role.insertMany(
                    missingRoles,
                    {
                        session: dbSession,
                        ordered: true,
                    }
                );
            }

            return {
                totalRoles: SYSTEM_ROLES.length,

                createdCount: missingRoles.length,

                preservedCount: preservedRoles.length,

                createdRoles: missingRoles.map(
                    (role) => role.name
                ),

                preservedRoles,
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


module.exports = {
    seedSystemRoles,
};