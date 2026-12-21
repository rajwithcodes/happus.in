const mongoose = require("mongoose");

const {
    ROLES,
    ROLE_VALUES,
} = require("../constants/roles");

const {
    PERMISSION_VALUES,
} = require("../constants/permissions");

const {
    ACCOUNT_TYPES,
    ACCOUNT_TYPE_VALUES,
} = require("../constants/accountTypes");

const roleSchema = new mongoose.Schema(
    {
        name: {
            type: String,
            required: true,
            enum: ROLE_VALUES,
            immutable: true,
        },

        displayName: {
            type: String,
            required: true,
            trim: true,
            minlength: 2,
            maxlength: 100,
        },

        description: {
            type: String,
            trim: true,
            maxlength: 500,
            default: "",
        },

        accountType: {
            type: String,
            enum: ACCOUNT_TYPE_VALUES,
            required: true,
            immutable: true,
        },

        permissions: {
            type: [
                {
                    type: String,
                    enum: PERMISSION_VALUES,
                },
            ],
            required: true,
            validate: {
                validator: function (permissions) {
                    return (
                        Array.isArray(permissions) &&
                        permissions.length > 0 &&
                        permissions.every(
                            (permission) =>
                                PERMISSION_VALUES.includes(permission)
                        ) &&
                        new Set(permissions).size === permissions.length
                    );
                },
                message: "Role must contain valid and unique permissions",
            },
        },

        isSystemRole: {
            type: Boolean,
            default: true,
            immutable: true,
        },

        isActive: {
            type: Boolean,
            default: true,
        },

        createdBy: {
            type: mongoose.Schema.Types.ObjectId,
            ref: "User",
            default: null,
        },

        updatedBy: {
            type: mongoose.Schema.Types.ObjectId,
            ref: "User",
            default: null,
        },
    },
    {
        timestamps: true,

        toJSON: {
            transform: function (doc, ret) {
                delete ret.__v;
                return ret;
            },
        },
    }
);

// Validate role and account type compatibility
roleSchema.pre("validate", function () {
    const expectedAccountType =
        this.name === ROLES.CUSTOMER
            ? ACCOUNT_TYPES.CUSTOMER
            : ACCOUNT_TYPES.STAFF;

    if (this.accountType !== expectedAccountType) {
        this.invalidate(
            "accountType",
            "Role is incompatible with the account type"
        );
    }
});

// Unique role identifier
roleSchema.index(
    { name: 1 },
    { unique: true }
);

const Role = mongoose.model("Role", roleSchema);

module.exports = Role;