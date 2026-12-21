const {
    ROLES,
    ROLE_VALUES,
} = require("../constants/roles");

const {
    ACCOUNT_TYPES,
} = require("../constants/accountTypes");

const {
    PERMISSION_VALUES,
} = require("../constants/permissions");

const {
    ROLE_PERMISSIONS,
} = require("../constants/rolePermissions");

const {
    SYSTEM_ROLES,
} = require("../constants/systemRoles");


const VALID_ROLES = new Set(ROLE_VALUES);

const VALID_PERMISSIONS = new Set(PERMISSION_VALUES);


function validateSystemRoles(
    definitions = SYSTEM_ROLES,
    permissionMappings = ROLE_PERMISSIONS
) {
    if (!Array.isArray(definitions)) {
        throw new TypeError(
            "System role definitions must be an array"
        );
    }

    if (definitions.length !== VALID_ROLES.size) {
        throw new Error(
            "System role definitions must include every predefined role"
        );
    }

    if (
        !permissionMappings ||
        typeof permissionMappings !== "object" ||
        Array.isArray(permissionMappings)
    ) {
        throw new TypeError(
            "Role permission mappings must be an object"
        );
    }

    const mappingKeys = Object.keys(permissionMappings);

    if (
        mappingKeys.length !== VALID_ROLES.size ||
        mappingKeys.some((name) => !VALID_ROLES.has(name))
    ) {
        throw new Error(
            "Invalid role permission mapping configuration"
        );
    }

    const seenRoles = new Set();

    for (const definition of definitions) {
        if (
            !definition ||
            typeof definition !== "object" ||
            Array.isArray(definition)
        ) {
            throw new TypeError(
                "Invalid system role definition"
            );
        }

        const {
            name,
            displayName,
            description,
            accountType,
        } = definition;

        // Validate role identifier

        if (!VALID_ROLES.has(name)) {
            throw new Error(
                "Unregistered system role"
            );
        }

        // Prevent duplicate role definitions

        if (seenRoles.has(name)) {
            throw new Error(
                `Duplicate system role: ${name}`
            );
        }

        seenRoles.add(name);

        // Validate display name

        if (
            typeof displayName !== "string" ||
            displayName !== displayName.trim() ||
            displayName.length < 2 ||
            displayName.length > 100
        ) {
            throw new Error(
                `Invalid display name for role: ${name}`
            );
        }

        // Validate description

        if (
            typeof description !== "string" ||
            description !== description.trim() ||
            description.length === 0 ||
            description.length > 500
        ) {
            throw new Error(
                `Invalid description for role: ${name}`
            );
        }

        // Validate account type

        const expectedAccountType =
            name === ROLES.CUSTOMER
                ? ACCOUNT_TYPES.CUSTOMER
                : ACCOUNT_TYPES.STAFF;

        if (accountType !== expectedAccountType) {
            throw new Error(
                `Invalid account type for role: ${name}`
            );
        }

        // Validate permission mapping

        if (!Object.hasOwn(permissionMappings, name)) {
            throw new Error(
                `Missing permission mapping for role: ${name}`
            );
        }

        const permissions = permissionMappings[name];

        if (
            !Array.isArray(permissions) ||
            permissions.length === 0 ||
            permissions.length > VALID_PERMISSIONS.size
        ) {
            throw new Error(
                `Invalid permissions for role: ${name}`
            );
        }

        const approvedPermissions = new Set(
            ROLE_PERMISSIONS[name]
        );

        const seenPermissions = new Set();

        for (
            let index = 0;
            index < permissions.length;
            index++
        ) {
            if (!Object.hasOwn(permissions, index)) {
                throw new Error(
                    `Sparse permission array for role: ${name}`
                );
            }

            const permission = permissions[index];

            if (!VALID_PERMISSIONS.has(permission)) {
                throw new Error(
                    `Unregistered permission for role: ${name}`
                );
            }

            if (!approvedPermissions.has(permission)) {
                throw new Error(
                    `Unauthorized permission for role: ${name}`
                );
            }

            if (seenPermissions.has(permission)) {
                throw new Error(
                    `Duplicate permission for role: ${name}`
                );
            }

            seenPermissions.add(permission);
        }

        // New system roles must use their complete approved allowlist

        if (
            seenPermissions.size !== approvedPermissions.size
        ) {
            throw new Error(
                `Incomplete permission mapping for role: ${name}`
            );
        }
    }

    // Ensure no predefined role is missing

    for (const role of VALID_ROLES) {
        if (!seenRoles.has(role)) {
            throw new Error(
                `Missing system role: ${role}`
            );
        }
    }

    return true;
}


module.exports = {
    validateSystemRoles,
};