const ApiError = require("../utils/ApiError");

const {
    PERMISSION_VALUES,
} = require("../constants/permissions");

const {
    ROLES,
    ROLE_VALUES,
} = require("../constants/roles");

const {
    ACCOUNT_TYPES,
    ACCOUNT_TYPE_VALUES,
} = require("../constants/accountTypes");


// ==================================================
// Authorization lookup sets
// ==================================================

const VALID_PERMISSIONS = new Set(
    PERMISSION_VALUES
);

const VALID_ROLES = new Set(
    ROLE_VALUES
);

const VALID_ACCOUNT_TYPES = new Set(
    ACCOUNT_TYPE_VALUES
);

// ==================================================
// Authentication context validation
// ==================================================

const OBJECT_ID_PATTERN = /^[a-f0-9]{24}$/i;
function isValidUniqueArray(values, validValues, maxLength) {
    if (
        !Array.isArray(values) ||
        values.length === 0 ||
        values.length > maxLength
    ) {
        return false;
    }

    const seen = new Set();

    for (let index = 0; index < values.length; index++) {
        if (!Object.hasOwn(values, index)) {
            return false;
        }

        const value = values[index];

        if (
            !validValues.has(value) ||
            seen.has(value)
        ) {
            return false;
        }

        seen.add(value);
    }

    return true;
}

function validateAuthContext(req) {
    const auth = req.auth;

    if (auth === undefined || auth === null) {
        throw new ApiError(
            401,
            "Authentication required",
            [],
            "AUTH_REQUIRED"
        );
    }

    const isValidContext =
        typeof auth === "object" &&
        !Array.isArray(auth) &&

        typeof auth.userId === "string" &&
        OBJECT_ID_PATTERN.test(auth.userId) &&

        typeof auth.sessionId === "string" &&
        OBJECT_ID_PATTERN.test(auth.sessionId) &&

        VALID_ACCOUNT_TYPES.has(auth.accountType) &&

        isValidUniqueArray(
            auth.roles,
            VALID_ROLES,
            10
        ) &&

        isValidUniqueArray(
            auth.permissions,
            VALID_PERMISSIONS,
            VALID_PERMISSIONS.size
        );

    if (!isValidContext) {
        throw new ApiError(
            403,
            "Invalid authentication context",
            [],
            "INVALID_AUTH_CONTEXT"
        );
    }

    const hasValidRoleAssignment =
        auth.accountType === ACCOUNT_TYPES.CUSTOMER
            ? auth.roles.length === 1 &&
              auth.roles[0] === ROLES.CUSTOMER
            : !auth.roles.includes(ROLES.CUSTOMER);

    if (!hasValidRoleAssignment) {
        throw new ApiError(
            403,
            "Invalid authentication context",
            [],
            "INVALID_AUTH_CONTEXT"
        );
    }

    return auth;
}
// ==================================================
// Authorization configuration validation
// ==================================================

function validateAuthorizationConfig(
    values,
    validValues,
    label
) {
    if (!Array.isArray(values) || values.length === 0) {
        throw new TypeError(
            `At least one ${label} is required`
        );
    }

    for (const value of values) {
        if (
            typeof value !== "string" ||
            !validValues.has(value)
        ) {
            throw new TypeError(
                `Invalid ${label} in authorization configuration`
            );
        }
    }

    const uniqueValues = new Set(values);

    if (uniqueValues.size !== values.length) {
        throw new TypeError(
            `Duplicate ${label} in authorization configuration`
        );
    }

    return Object.freeze([...uniqueValues]);
}
// ==================================================
// Single permission authorization
// ==================================================

function requirePermission(permission) {
    const [requiredPermission] =
        validateAuthorizationConfig(
            [permission],
            VALID_PERMISSIONS,
            "permission"
        );

    return function permissionMiddleware(req, res, next) {
        try {
            const auth = validateAuthContext(req);

            if (!auth.permissions.includes(requiredPermission)) {
                throw new ApiError(
                    403,
                    "Insufficient permissions",
                    [],
                    "INSUFFICIENT_PERMISSIONS"
                );
            }
        } catch (error) {
            return next(error);
        }

        return next();
    };
}
// ==================================================
// All permissions authorization
// ==================================================

function requireAllPermissions(...permissions) {
    const requiredPermissions =
        validateAuthorizationConfig(
            permissions,
            VALID_PERMISSIONS,
            "permission"
        );

    return function allPermissionsMiddleware(req, res, next) {
        try {
            const auth = validateAuthContext(req);

            const grantedPermissions = new Set(
                auth.permissions
            );

            const hasAllPermissions =
                requiredPermissions.every(
                    (permission) =>
                        grantedPermissions.has(permission)
                );

            if (!hasAllPermissions) {
                throw new ApiError(
                    403,
                    "Insufficient permissions",
                    [],
                    "INSUFFICIENT_PERMISSIONS"
                );
            }
        } catch (error) {
            return next(error);
        }

        return next();
    };
}
// ==================================================
// Any permission authorization
// ==================================================

function requireAnyPermission(...permissions) {
    const requiredPermissions =
        validateAuthorizationConfig(
            permissions,
            VALID_PERMISSIONS,
            "permission"
        );

    return function anyPermissionMiddleware(req, res, next) {
        try {
            const auth = validateAuthContext(req);

            const grantedPermissions = new Set(
                auth.permissions
            );

            const hasAnyPermission =
                requiredPermissions.some(
                    (permission) =>
                        grantedPermissions.has(permission)
                );

            if (!hasAnyPermission) {
                throw new ApiError(
                    403,
                    "Insufficient permissions",
                    [],
                    "INSUFFICIENT_PERMISSIONS"
                );
            }
        } catch (error) {
            return next(error);
        }

        return next();
    };
}
// ==================================================
// Role-based authorization
// ==================================================

function requireRole(...roles)  {
    const allowedRoles = validateAuthorizationConfig(
        roles,
        VALID_ROLES,
        "role"
    );

    return function roleMiddleware(req, res, next) {
        try {
            const auth = validateAuthContext(req);

            const hasAllowedRole = allowedRoles.some(
                (role) => auth.roles.includes(role)
            );

            if (!hasAllowedRole) {
                throw new ApiError(
                    403,
                    "Insufficient role privileges",
                    [],
                    "INSUFFICIENT_ROLE"
                );
            }

        } catch (error) {
            return next(error);
        }

        return next();
    };
};
// ==================================================
// Account type authorization
// ==================================================

function requireAccountType(...accountTypes) {
    const allowedAccountTypes =
        validateAuthorizationConfig(
            accountTypes,
            VALID_ACCOUNT_TYPES,
            "account type"
        );

    return function accountTypeMiddleware(req, res, next) {
        try {
            const auth = validateAuthContext(req);

            if (!allowedAccountTypes.includes(auth.accountType)) {
                throw new ApiError(
                    403,
                    "Account type is not authorized",
                    [],
                    "INSUFFICIENT_ACCOUNT_TYPE"
                );
            }
        } catch (error) {
            return next(error);
        }

        return next();
    };
}
// ==================================================
// Module exports
// ==================================================

module.exports = {
    requirePermission,
    requireAllPermissions,
    requireAnyPermission,
    requireRole,
    requireAccountType,
};