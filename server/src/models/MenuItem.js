const mongoose = require("mongoose");

const {
    FOOD_TYPES,
    MENU_STATUS,
    SALES_CHANNELS,
    MENU_LIMITS,
} = require("../constants/menu.constants");

const menuVariantSchema = new mongoose.Schema(
    {
        name: {
            type: String,
            required: true,
            trim: true,
            maxlength: 80,
        },

        pricePaise: {
            type: Number,
            required: true,
            min: 0,
            max: MENU_LIMITS.MAX_PRICE_PAISE,
            validate: Number.isSafeInteger,
        },

        isAvailable: {
            type: Boolean,
            required: true,
            default: true,
        },

        isDefault: {
            type: Boolean,
            required: true,
            default: false,
        },

        sortOrder: {
            type: Number,
            required: true,
            default: 0,
            min: 0,
            max: MENU_LIMITS.MAX_SORT_ORDER,
            validate: Number.isSafeInteger,
        },
    },
    {
        strict: "throw",
    }
);

const menuImageSchema = new mongoose.Schema(
    {
        url: {
            type: String,
            required: true,
            trim: true,
            maxlength: 2048,
            validate: {
                validator(value) {
                    try {
                        return new URL(value).protocol === "https:";
                    } catch {
                        return false;
                    }
                },
                message: "Image URL must use HTTPS",
            },
        },

        alt: {
            type: String,
            trim: true,
            maxlength: 200,
            default: "",
        },

        sortOrder: {
            type: Number,
            required: true,
            default: 0,
            min: 0,
            max: MENU_LIMITS.MAX_SORT_ORDER,
            validate: Number.isSafeInteger,
        },
    },
    {
        strict: "throw",
    }
);

const legacyMenuSchema = new mongoose.Schema(
    {
        sourceFoodId: {
            type: mongoose.Schema.Types.ObjectId,
            required: true,
            immutable: true,
        },

        originalCategory: {
            type: String,
            default: "",
        },

        originalImage: {
            type: String,
            default: "",
        },

        originalPrice: {
            type: Number,
            required: true,
            min: 0,
            validate: Number.isFinite,
        },

        importedAt: {
            type: Date,
            required: true,
        },
    },
    {
        _id: false,
        strict: "throw",
    }
);

const menuItemSchema = new mongoose.Schema(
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

        sku: {
            type: String,
            required: true,
            trim: true,
            uppercase: true,
            immutable: true,
            maxlength: 50,
            match: /^[A-Z0-9-]+$/,
        },

        category: {
            type: mongoose.Schema.Types.ObjectId,
            ref: "MenuCategory",
            required: true,
        },

        description: {
            type: String,
            trim: true,
            maxlength: MENU_LIMITS.MAX_DESCRIPTION_LENGTH,
            default: "",
        },

        foodType: {
            type: String,
            enum: Object.values(FOOD_TYPES),
            required: true,
        },

        variants: {
            type: [menuVariantSchema],
            required: true,
            default: undefined,
            validate: {
                validator(variants) {
                    if (
                        !Array.isArray(variants) ||
                        variants.length === 0 ||
                        variants.length > MENU_LIMITS.MAX_VARIANTS
                    ) {
                        return false;
                    }

                    const names = variants.map((variant) =>
                        variant.name?.trim().toLowerCase()
                    );

                    const defaultCount = variants.filter(
                        (variant) => variant.isDefault
                    ).length;

                    return (
                        names.every(Boolean) &&
                        new Set(names).size === names.length &&
                        defaultCount === 1
                    );
                },
                message:
                    "Variants must have unique names and exactly one default variant",
            },
        },

        images: {
            type: [menuImageSchema],
            required: true,
            default: [],
            validate: {
                validator(images) {
                    return (
                        Array.isArray(images) &&
                        images.length <= MENU_LIMITS.MAX_IMAGES
                    );
                },
                message: "Too many menu images",
            },
        },

        salesChannels: {
            type: [
                {
                    type: String,
                    enum: Object.values(SALES_CHANNELS),
                },
            ],
            required: true,
            default: () => Object.values(SALES_CHANNELS),
            validate: {
                validator(channels) {
                    return (
                        Array.isArray(channels) &&
                        channels.length > 0 &&
                        new Set(channels).size === channels.length
                    );
                },
                message: "Sales channels must be non-empty and unique",
            },
        },

        status: {
            type: String,
            enum: Object.values(MENU_STATUS),
            required: true,
            default: MENU_STATUS.DRAFT,
        },

        isAvailable: {
            type: Boolean,
            required: true,
            default: true,
        },

        // Preserved for compatibility with old HAPPUS ERP.
        onOrder: {
            type: Boolean,
            required: true,
            default: false,
        },

        isFeatured: {
            type: Boolean,
            required: true,
            default: false,
        },

        preparationTimeMinutes: {
            type: Number,
            min: 0,
            max: MENU_LIMITS.MAX_PREPARATION_MINUTES,
            default: null,
            validate: {
                validator(value) {
                    return (
                        value === null ||
                        Number.isSafeInteger(value)
                    );
                },
                message: "Invalid preparation time",
            },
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

        legacy: {
            type: legacyMenuSchema,
            default: undefined,
            immutable: true,
            select: false,
        },
    },
    {
        timestamps: true,
        optimisticConcurrency: true,
        strict: "throw",
    }
);

menuItemSchema.index(
    { sku: 1 },
    { unique: true }
);

menuItemSchema.index(
    { slug: 1 },
    { unique: true }
);

menuItemSchema.index(
    { "legacy.sourceFoodId": 1 },
    {
        unique: true,
        partialFilterExpression: {
            "legacy.sourceFoodId": {
                $type: "objectId",
            },
        },
    }
);

menuItemSchema.index({
    category: 1,
    status: 1,
    sortOrder: 1,
    _id: 1,
});

menuItemSchema.index({
    status: 1,
    isAvailable: 1,
    sortOrder: 1,
    _id: 1,
});

menuItemSchema.index({
    status: 1,
    isFeatured: 1,
    sortOrder: 1,
    _id: 1,
});

module.exports = mongoose.model(
    "MenuItem",
    menuItemSchema
);