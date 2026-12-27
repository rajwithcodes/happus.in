const { z } = require("zod");

const {
    FOOD_TYPES,
    SALES_CHANNELS,
    MENU_LIMITS,
} = require("../constants/menu.constants");

const objectIdSchema = z
    .string()
    .regex(/^[a-fA-F0-9]{24}$/, "Invalid ObjectId");

const emptyObjectSchema = z
    .strictObject({})
    .optional()
    .default({});

const nameSchema = z
    .string()
    .trim()
    .min(1, "Name is required")
    .max(MENU_LIMITS.MAX_NAME_LENGTH);

const descriptionSchema = z
    .string()
    .trim()
    .max(MENU_LIMITS.MAX_DESCRIPTION_LENGTH);

const sortOrderSchema = z
    .number()
    .int()
    .min(0)
    .max(MENU_LIMITS.MAX_SORT_ORDER);

const httpsUrlSchema = z
    .string()
    .trim()
    .max(2048)
    .url()
    .refine(
        (value) => {
            try {
                return new URL(value).protocol === "https:";
            } catch {
                return false;
            }
        },
        {
            message: "Image URL must use HTTPS",
        }
    );

const menuVariantSchema = z.strictObject({
    name: z.string().trim().min(1).max(80),

    pricePaise: z
        .number()
        .int()
        .min(0)
        .max(MENU_LIMITS.MAX_PRICE_PAISE),

    isAvailable: z.boolean().optional(),

    isDefault: z.boolean().default(false),

    sortOrder: sortOrderSchema.optional(),
});

const variantsSchema = z
    .array(menuVariantSchema)
    .min(1)
    .max(MENU_LIMITS.MAX_VARIANTS)
    .superRefine((variants, ctx) => {
        const names = new Set();

        let defaultCount = 0;

        variants.forEach((variant, index) => {
            const normalizedName =
                variant.name.toLowerCase();

            if (names.has(normalizedName)) {
                ctx.addIssue({
                    code: "custom",
                    path: [index, "name"],
                    message: "Duplicate variant name",
                });
            }

            names.add(normalizedName);

            if (variant.isDefault) {
                defaultCount += 1;
            }
        });

        if (defaultCount !== 1) {
            ctx.addIssue({
                code: "custom",
                message:
                    "Exactly one default variant is required",
            });
        }
    });

const menuImageSchema = z.strictObject({
    url: httpsUrlSchema,

    alt: z
        .string()
        .trim()
        .max(200)
        .optional(),

    sortOrder: sortOrderSchema.optional(),
});

const salesChannelsSchema = z
    .array(z.enum(Object.values(SALES_CHANNELS)))
    .min(1)
    .max(Object.keys(SALES_CHANNELS).length)
    .refine(
        (channels) =>
            new Set(channels).size === channels.length,
        {
            message: "Duplicate sales channels",
        }
    );

const createCategoryBodySchema = z.strictObject({
    name: nameSchema,

    description: descriptionSchema.optional(),

    parentCategory: objectIdSchema
        .nullable()
        .optional(),

    imageUrl: httpsUrlSchema
        .nullable()
        .optional(),

    sortOrder: sortOrderSchema.optional(),
});

const createMenuItemBodySchema = z.strictObject({
    name: nameSchema,

    category: objectIdSchema,

    description: descriptionSchema.optional(),

    foodType: z.enum(Object.values(FOOD_TYPES)),

    variants: variantsSchema,

    images: z
        .array(menuImageSchema)
        .max(MENU_LIMITS.MAX_IMAGES)
        .optional(),

    salesChannels: salesChannelsSchema.optional(),

    isAvailable: z.boolean().optional(),

    onOrder: z.boolean().optional(),

    isFeatured: z.boolean().optional(),

    preparationTimeMinutes: z
        .number()
        .int()
        .min(0)
        .max(MENU_LIMITS.MAX_PREPARATION_MINUTES)
        .nullable()
        .optional(),

    sortOrder: sortOrderSchema.optional(),
});

const createCategorySchema = z.strictObject({
    body: createCategoryBodySchema,
    query: emptyObjectSchema,
    params: emptyObjectSchema,
});

const createMenuItemSchema = z.strictObject({
    body: createMenuItemBodySchema,
    query: emptyObjectSchema,
    params: emptyObjectSchema,
});

const menuIdSchema = z.strictObject({
    body: emptyObjectSchema,
    query: emptyObjectSchema,

    params: z.strictObject({
        id: objectIdSchema,
    }),
});

module.exports = {
    objectIdSchema,
    menuVariantSchema,
    variantsSchema,
    menuImageSchema,
    salesChannelsSchema,
    createCategoryBodySchema,
    createMenuItemBodySchema,
    createCategorySchema,
    createMenuItemSchema,
    menuIdSchema,
};