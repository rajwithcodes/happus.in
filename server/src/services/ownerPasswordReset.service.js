const mongoose = require("mongoose");

const env = require("../config/env");

const User = require("../models/User");
const Role = require("../models/Role");
const BootstrapLock = require("../models/BootstrapLock");

const {
    ACCOUNT_TYPES,
} = require("../constants/accountTypes");

const {
    ACCOUNT_STATUSES,
} = require("../constants/accountStatuses");

const {
    ROLES,
} = require("../constants/roles");

const {
    hashPassword,
} = require("./password.service");

const {
    revokeAllUserSessions,
} = require("./session.service");

const {
    resolveAccountAccess,
} = require("./roleResolution.service");

const {
    validateDatabasePrivileges,
} = require("../utils/validateDatabasePrivileges");


// ==================================================
// Database safety verification
// ==================================================

async function validateResetEnvironment() {
    if (
        env.NODE_ENV !== "development" ||
        env.MONGODB_DB_NAME !== "happus_erp_dev" ||
        mongoose.connection.readyState !== 1 ||
        mongoose.connection.name !== "happus_erp_dev"
    ) {
        throw new Error(
            "Owner password reset is restricted to the development database"
        );
    }

    await validateDatabasePrivileges(
        mongoose.connection,
        "happus_erp_dev"
    );
}


// ==================================================
// Owner password reset
// ==================================================

async function resetOwnerPassword({
    username,
    newPassword,
}) {
    await validateResetEnvironment();


    // 1. Validate username.

    if (typeof username !== "string") {
        throw new Error("Invalid username");
    }

    const normalizedUsername =
        username.trim().toLowerCase();

    if (
        normalizedUsername.length < 3 ||
        normalizedUsername.length > 50 ||
        !/^[a-z0-9._-]+$/.test(normalizedUsername)
    ) {
        throw new Error("Invalid username");
    }


    // 2. Validate and hash password outside transaction.

    const passwordHash =
        await hashPassword(newPassword);


    // 3. Execute atomic password reset.

    return mongoose.connection.transaction(
        async (dbSession) => {

            // Verify original owner bootstrap record.

            const bootstrapLock =
                await BootstrapLock.findOne({
                    key: "INITIAL_OWNER_BOOTSTRAP",
                })
                    .select("_id user")
                    .session(dbSession)
                    .lean();

            if (!bootstrapLock) {
                throw new Error(
                    "Owner bootstrap record is missing"
                );
            }


            // Verify active OWNER role.

            const ownerRole = await Role.findOne({
                name: ROLES.OWNER,
                accountType: ACCOUNT_TYPES.STAFF,
                isSystemRole: true,
                isActive: true,
            })
                .select("_id")
                .session(dbSession)
                .lean();

            if (!ownerRole) {
                throw new Error(
                    "Active OWNER role is missing"
                );
            }


            // Verify original owner account.

            const owner = await User.findOne({
                _id: bootstrapLock.user,
                username: normalizedUsername,
                accountType: ACCOUNT_TYPES.STAFF,
                status: ACCOUNT_STATUSES.ACTIVE,
                roles: ownerRole._id,
            })
                .select("_id name username accountType roles")
                .session(dbSession)
                .lean();

            if (!owner) {
                throw new Error(
                    "Matching active owner account was not found"
                );
            }


            // Verify current effective account access.

            const access = await resolveAccountAccess({
                accountType: owner.accountType,
                assignedRoles: owner.roles,
            });

            if (!access.roles.includes(ROLES.OWNER)) {
                throw new Error(
                    "Owner account access verification failed"
                );
            }


            // Update password and password change timestamp.

            const passwordChangedAt = new Date();

            const updateResult = await User.updateOne(
                {
                    _id: owner._id,
                    username: normalizedUsername,
                    accountType: ACCOUNT_TYPES.STAFF,
                    status: ACCOUNT_STATUSES.ACTIVE,
                    roles: owner.roles,
                },
                {
                    $set: {
                        passwordHash,
                        passwordChangedAt,
                    },
                },
                {
                    session: dbSession,
                    runValidators: true,
                }
            );

            if (updateResult.matchedCount !== 1) {
                throw new Error(
                    "Owner password update failed"
                );
            }


            // Revoke all existing owner sessions.

            const revokedSessions =
                await revokeAllUserSessions({
                    userId: owner._id,
                    reason: "PASSWORD_CHANGED",
                    dbSession,
                });


            // Return safe operation summary.

            return {
                userId: String(owner._id),
                name: owner.name,
                username: owner.username,
                passwordChangedAt,
                revokedSessions,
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
    resetOwnerPassword,
};