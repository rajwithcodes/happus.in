const mongoose = require("mongoose");

const {
    ACCOUNT_TYPES,
    ACCOUNT_TYPE_VALUES
} = require("../constants/accountTypes");

const {
    ROLES,
    ROLE_VALUES
} = require("../constants/roles");

const {
    PERMISSION_VALUES
} = require("../constants/permissions");

const {
    ROLE_PERMISSIONS
} = require("../constants/rolePermissions");
const User = require("../models/User");
const Role = require("../models/Role");

const ApiError = require("../utils/ApiError");

const {
    ACCOUNT_STATUSES
} = require("../constants/accountStatuses");

const {
    getAccessTokenFromCookie
} = require("../services/cookie.service");

const {
    verifyAccessToken
} = require("../services/token.service");

const {
    getActiveSession
} = require("../services/session.service");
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
            new Set(permissions)
        ]
    )
);

async function authenticate(req, res, next) {
    try {
        // 1. Extract access token from HttpOnly cookie.
        const accessToken = getAccessTokenFromCookie(req);

        if (!accessToken) {
            throw new ApiError(
                401,
                "Authentication required",
                [],
                "AUTH_REQUIRED"
            );
        }

        // 2. Verify JWT signature and claims.
        const tokenPayload = verifyAccessToken(accessToken);

        // 3. Verify session ownership and active status.
        const session = await getActiveSession({
            userId: tokenPayload.userId,
            sessionId: tokenPayload.sessionId
        });

        // 4. Verify current account status.
        const user = await User.findOne({
            _id: tokenPayload.userId,
            status: ACCOUNT_STATUSES.ACTIVE
        })
            .select("_id accountType roles")
            .lean();

        if (!user) {
            throw new ApiError(
                401,
                "Authentication required",
                [],
                "ACCOUNT_INACTIVE"
            );
        }

        // 5. Validate assigned role references.
        const assignedRoles = user.roles;
        // Validate the persisted account type.
        if (!VALID_ACCOUNT_TYPES.has(user.accountType)) {
            throw new ApiError(
                403,
                "Account access is not configured correctly",
                [],
                "INVALID_ACCOUNT_TYPE"
            );
        }

        if (
            !Array.isArray(assignedRoles) ||
            assignedRoles.length === 0 ||
            assignedRoles.length > 10
        ) {
            throw new ApiError(
                403,
                "Account access is not configured correctly",
                [],
                "INVALID_ROLE_ASSIGNMENT"
            );
        }


        // Reject malformed role identifiers before querying.
        if (
            assignedRoles.some(
                (roleId) =>
                    !mongoose.isObjectIdOrHexString(roleId)
            )
        ) {
            throw new ApiError(
                403,
                "Account access is not configured correctly",
                [],
                "INVALID_ROLE_ASSIGNMENT"
            );
        }
        const assignedRoleIds = assignedRoles.map(
            (roleId) => String(roleId).toLowerCase()
        );

        // Reject duplicate role references.
        if (
            new Set(assignedRoleIds).size !==
            assignedRoleIds.length
        ) {
            throw new ApiError(
                403,
                "Account access is not configured correctly",
                [],
                "INVALID_ROLE_ASSIGNMENT"
            );
        }

        // 6. Resolve active roles matching account type.
        const roles = await Role.find({
            _id: { $in: assignedRoles },
            accountType: user.accountType,
            isActive: true
        })
            .select("_id name accountType permissions")
            .lean();

        // Every assigned role must exist and be active.
        if (roles.length !== assignedRoleIds.length) {
            throw new ApiError(
                403,
                "Account access is not configured correctly",
                [],
                "INVALID_ROLE_ASSIGNMENT"
            );
        }
        // 7. Resolve and validate effective permissions.
        const resolvedRoleNames = new Set();
        const resolvedPermissions = new Set();

        for (const role of roles) {

            // Validate registered role name.
            if (!VALID_ROLE_NAMES.has(role.name)) {
                throw new ApiError(
                    403,
                    "Account access is not configured correctly",
                    [],
                    "INVALID_ROLE_ASSIGNMENT"
                );
            }

            // Prevent duplicate role names.
            if (resolvedRoleNames.has(role.name)) {
                throw new ApiError(
                    403,
                    "Account access is not configured correctly",
                    [],
                    "INVALID_ROLE_ASSIGNMENT"
                );
            }

            // Independently verify role account type.
            const expectedAccountType =
                role.name === ROLES.CUSTOMER
                    ? ACCOUNT_TYPES.CUSTOMER
                    : ACCOUNT_TYPES.STAFF;

            if (
                role.accountType !== expectedAccountType ||
                user.accountType !== expectedAccountType
            ) {
                throw new ApiError(
                    403,
                    "Account access is not configured correctly",
                    [],
                    "INVALID_ROLE_ASSIGNMENT"
                );
            }

            // Retrieve the approved server-side permission set.
            const approvedPermissions =
                ROLE_PERMISSION_SETS.get(role.name);

            if (
                !approvedPermissions ||
                !Array.isArray(role.permissions) ||
                role.permissions.length === 0 ||
                role.permissions.length > approvedPermissions.size
            ) {
                throw new ApiError(
                    403,
                    "Account access is not configured correctly",
                    [],
                    "INVALID_ROLE_PERMISSIONS"
                );
            }

            // Detect duplicate permissions within this role.
            const currentRolePermissions = new Set();

            for (const permission of role.permissions) {

                // Reject unregistered permissions.
                if (!VALID_PERMISSIONS.has(permission)) {
                    throw new ApiError(
                        403,
                        "Account access is not configured correctly",
                        [],
                        "INVALID_ROLE_PERMISSIONS"
                    );
                }

                // Prevent privilege escalation.
                if (!approvedPermissions.has(permission)) {
                    throw new ApiError(
                        403,
                        "Account access is not configured correctly",
                        [],
                        "INVALID_ROLE_PERMISSIONS"
                    );
                }

                // Reject duplicate permissions within a role.
                if (currentRolePermissions.has(permission)) {
                    throw new ApiError(
                        403,
                        "Account access is not configured correctly",
                        [],
                        "INVALID_ROLE_PERMISSIONS"
                    );
                }

                currentRolePermissions.add(permission);

                // Deduplicate permissions across multiple roles.
                resolvedPermissions.add(permission);
            }

            resolvedRoleNames.add(role.name);
        }

        // 8. Attach verified authentication context.
        req.auth = Object.freeze({
            userId: String(user._id),
            sessionId: String(session._id),
            accountType: user.accountType,

            roles: Object.freeze(
                Array.from(resolvedRoleNames).sort()
            ),

            permissions: Object.freeze(
                Array.from(resolvedPermissions).sort()
            )
        });

    } catch (error) {
        return next(error);
    }

    return next();
}

module.exports = {
    authenticate
};