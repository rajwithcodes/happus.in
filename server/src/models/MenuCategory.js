const mongoose = require("mongoose");

const {
    MENU_STATUS,
    MENU_LIMITS,
} = require("../constants/menu.constants");

const menuCategorySchema = new mongoose.Schema(
    {
        name: {
            type: String,
            required: true,
            trim: true,
            maxlength: MENU_LIMITS.MAX_NAME_LENGTH,
        },

        slug: {
            type: String,
            required: true,
            trim: true,
            lowercase: true,
            maxlength: 160,
            match: /^[a-z0-9]+(?:-[a-z0-9]+)*$/,
        },

        description: {
            type: String,
            trim: true,
            maxlength: MENU_LIMITS.MAX_DESCRIPTION_LENGTH,
            default: "",
        },

        parentCategory: {
            type: mongoose.Schema.Types.ObjectId,
            ref: "MenuCategory",
            default: null,
        },

        imageUrl: {
            type: String,
            trim: true,
            maxlength: 2048,
            default: null,
            validate: {
                validator(value) {
                    if (value === null) return true;

                    try {
                        return new URL(value).protocol === "https:";
                    } catch {
                        return false;
                    }
                },
                message: "Image URL must use HTTPS",
            },
        },

        status: {
            type: String,
            enum: Object.values(MENU_STATUS),
            required: true,
            default: MENU_STATUS.DRAFT,
        },

        sortOrder: {
            type: Number,
            required: true,
            default: 0,
            min: 0,
            max: MENU_LIMITS.MAX_SORT_ORDER,
            validate: Number.isSafeInteger,
        },

        createdBy: {
            type: mongoose.Schema.Types.ObjectId,
            ref: "User",
            required: true,
            immutable: true,
        },

        updatedBy: {
            type: mongoose.Schema.Types.ObjectId,
            ref: "User",
            required: true,
        },

        archivedAt: {
            type: Date,
            default: null,
        },
    },
    {
        timestamps: true,
        optimisticConcurrency: true,
        strict: "throw",
    }
);

menuCategorySchema.index(
    { slug: 1 },
    { unique: true }
);

menuCategorySchema.index({
    status: 1,
    parentCategory: 1,
    sortOrder: 1,
    _id: 1,
});

menuCategorySchema.index({
    parentCategory: 1,
    status: 1,
});

module.exports = mongoose.model(
    "MenuCategory",
    menuCategorySchema
);