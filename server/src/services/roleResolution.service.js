const mongoose = require("mongoose");

const Role = require("../models/Role");
const ApiError = require("../utils/ApiError");

const {
    ACCOUNT_TYPES,
    ACCOUNT_TYPE_VALUES,
} = require("../constants/accountTypes");

const {
    ROLES,
    ROLE_VALUES,
} = require("../constants/roles");

const {
    PERMISSION_VALUES,
} = require("../constants/permissions");

const {
    ROLE_PERMISSIONS,
} = require("../constants/rolePermissions");


// ==================================================
// Precomputed validation sets
// ==================================================

const VALID_ACCOUNT_TYPES = new Set(
    ACCOUNT_TYPE_VALUES
);

const VALID_ROLE_NAMES = new Set(
    ROLE_VALUES
);

const VALID_PERMISSIONS = new Set(
    PERMISSION_VALUES
);

const ROLE_PERMISSION_SETS = new Map(
    Object.entries(ROLE_PERMISSIONS).map(
        ([role, permissions]) => [
            role,
            new Set(permissions),
        ]
    )
);


// ==================================================
// Consistent role resolution errors
// ==================================================

function createAccessError(code) {
    return new ApiError(
        403,
        "Account access is not configured correctly",
        [],
        code
    );
}


// ==================================================
// Account type validation
// ==================================================

function validateAccountType(accountType) {
    if (!VALID_ACCOUNT_TYPES.has(accountType)) {
        throw createAccessError(
            "INVALID_ACCOUNT_TYPE"
        );
    }
}


// ==================================================
// Assigned role validation
// ==================================================

function validateAssignedRoles(assignedRoles) {
    if (
        !Array.isArray(assignedRoles) ||
        assignedRoles.length === 0 ||
        assignedRoles.length > 10
    ) {
        throw createAccessError(
            "INVALID_ROLE_ASSIGNMENT"
        );
    }

    for (const roleId of assignedRoles) {
        if (
            !mongoose.isObjectIdOrHexString(roleId)
        ) {
            throw createAccessError(
                "INVALID_ROLE_ASSIGNMENT"
            );
        }
    }

    const normalizedRoleIds = assignedRoles.map(
        (roleId) => String(roleId).toLowerCase()
    );

    if (
        new Set(normalizedRoleIds).size !==
        normalizedRoleIds.length
    ) {
        throw createAccessError(
            "INVALID_ROLE_ASSIGNMENT"
        );
    }

    return normalizedRoleIds;
}


// ==================================================
// Effective role and permission resolution
// ==================================================

async function resolveAccountAccess({
    accountType,
    assignedRoles,
}) {
    validateAccountType(accountType);

    const assignedRoleIds =
        validateAssignedRoles(assignedRoles);

    const roles = await Role.find({
        _id: {
            $in: assignedRoleIds,
        },
        accountType,
        isActive: true,
    })
        .select("_id name accountType permissions")
        .lean();

    // Every assigned role must exist and be active.

    if (roles.length !== assignedRoleIds.length) {
        throw createAccessError(
            "INVALID_ROLE_ASSIGNMENT"
        );
    }

    const resolvedRoleNames = new Set();

    const resolvedPermissions = new Set();

    for (const role of roles) {

        // Validate registered role name.

        if (
            !VALID_ROLE_NAMES.has(role.name) ||
            resolvedRoleNames.has(role.name)
        ) {
            throw createAccessError(
                "INVALID_ROLE_ASSIGNMENT"
            );
        }

        // Verify role and account type compatibility.

        const expectedAccountType =
            role.name === ROLES.CUSTOMER
                ? ACCOUNT_TYPES.CUSTOMER
                : ACCOUNT_TYPES.STAFF;

        if (
            role.accountType !== expectedAccountType ||
            accountType !== expectedAccountType
        ) {
            throw createAccessError(
                "INVALID_ROLE_ASSIGNMENT"
            );
        }

        // Retrieve approved permissions.

        const approvedPermissions =
            ROLE_PERMISSION_SETS.get(role.name);

        if (
            !approvedPermissions ||
            !Array.isArray(role.permissions) ||
            role.permissions.length === 0 ||
            role.permissions.length >
                approvedPermissions.size
        ) {
            throw createAccessError(
                "INVALID_ROLE_PERMISSIONS"
            );
        }

        const currentRolePermissions = new Set();

        for (const permission of role.permissions) {

            // Reject unknown, unauthorized or duplicate
            // permissions within the current role.

            if (
                !VALID_PERMISSIONS.has(permission) ||
                !approvedPermissions.has(permission) ||
                currentRolePermissions.has(permission)
            ) {
                throw createAccessError(
                    "INVALID_ROLE_PERMISSIONS"
                );
            }

            currentRolePermissions.add(permission);

            // Deduplicate permissions across roles.

            resolvedPermissions.add(permission);
        }

        resolvedRoleNames.add(role.name);
    }

    return Object.freeze({
        roles: Object.freeze(
            Array.from(resolvedRoleNames).sort()
        ),

        permissions: Object.freeze(
            Array.from(resolvedPermissions).sort()
        ),
    });
}


// ==================================================
// Exports
// ==================================================

module.exports = {
    resolveAccountAccess,
};