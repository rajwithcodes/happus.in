const mongoose = require("mongoose");

const {
    ACCOUNT_TYPES,
    ACCOUNT_TYPE_VALUES,
} = require("../constants/accountTypes");

const {
    ACCOUNT_STATUSES,
    ACCOUNT_STATUS_VALUES,
} = require("../constants/accountStatuses");

const userSchema = new mongoose.Schema(
    {
        name: {
            type: String,
            required: true,
            trim: true,
            minlength: 2,
            maxlength: 100,
        },

        accountType: {
            type: String,
            enum: ACCOUNT_TYPE_VALUES,
            required: true,
            immutable: true,
        },

        email: {
            type: String,
            trim: true,
            lowercase: true,
            maxlength: 254,
            match: /^[^\s@]+@[^\s@]+\.[^\s@]+$/,
            default: undefined,
        },

        phone: {
            type: String,
            trim: true,
            match: /^\+91[6-9]\d{9}$/,
            required: function () {
                return this.accountType === ACCOUNT_TYPES.CUSTOMER;
            },
            default: undefined,
        },

        username: {
            type: String,
            trim: true,
            lowercase: true,
            minlength: 3,
            maxlength: 50,
            match: /^[a-z0-9._-]+$/,
            required: function () {
                return this.accountType === ACCOUNT_TYPES.STAFF;
            },
            default: undefined,
        },

        passwordHash: {
            type: String,
            select: false,
            required: function () {
                return this.accountType === ACCOUNT_TYPES.STAFF;
            },
            match: /^\$2[aby]\$\d{2}\$[./A-Za-z0-9]{53}$/,
            default: undefined,
        },

        roles: {
            type: [
                {
                    type: mongoose.Schema.Types.ObjectId,
                    ref: "Role",
                },
            ],
            required: true,
            validate: {
                validator: function (roles) {
                    return (
                        Array.isArray(roles) &&
                        roles.length > 0 &&
                        roles.length <= 10 &&
                        roles.every((role) => role != null) &&
                        new Set(roles.map(String)).size === roles.length
                    );
                },
                message: "User must have 1–10 unique roles",
            },
        },

        status: {
            type: String,
            enum: ACCOUNT_STATUS_VALUES,
            default: ACCOUNT_STATUSES.PENDING,
            required: true,
        },

        isPhoneVerified: {
            type: Boolean,
            default: false,
        },

        isEmailVerified: {
            type: Boolean,
            default: false,
        },

        lastLoginAt: {
            type: Date,
            default: null,
        },

        passwordChangedAt: {
            type: Date,
            default: null,
        },

        createdBy: {
            type: mongoose.Schema.Types.ObjectId,
            ref: "User",
            default: null,
        },
    },
    {
        timestamps: true,

        toJSON: {
            transform: function (doc, ret) {
                delete ret.passwordHash;
                delete ret.__v;
                return ret;
            },
        },
    }
);

// Prevent customer accounts from having staff credentials
userSchema.pre("validate", function () {
    if (this.accountType === ACCOUNT_TYPES.CUSTOMER) {
        if (this.username != null) {
            this.invalidate(
                "username",
                "Customer accounts cannot have staff usernames"
            );
        }

        if (this.passwordHash != null) {
            this.invalidate(
                "passwordHash",
                "Customer accounts cannot have staff passwords"
            );
        }
    }
});

// Unique staff usernames
userSchema.index(
    { username: 1 },
    {
        unique: true,
        partialFilterExpression: {
            accountType: ACCOUNT_TYPES.STAFF,
            username: { $type: "string" },
        },
    }
);

// Unique customer phone numbers
userSchema.index(
    { phone: 1 },
    {
        unique: true,
        partialFilterExpression: {
            accountType: ACCOUNT_TYPES.CUSTOMER,
            phone: { $type: "string" },
        },
    }
);

const User = mongoose.model("User", userSchema);

module.exports = User;