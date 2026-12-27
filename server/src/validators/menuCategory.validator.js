const { z } = require("zod");

const {
    MENU_STATUS,
} = require("../constants/menu.constants");

const {
    objectIdSchema,
    createCategoryBodySchema,
    createCategorySchema,
    menuIdSchema,
} = require("./menu.validator");

const emptyObjectSchema = z
    .strictObject({})
    .optional()
    .default({});

const versionSchema = z
    .number()
    .int()
    .min(0)
    .max(Number.MAX_SAFE_INTEGER);

function queryInteger(min, max, defaultValue) {
    return z
        .string()
        .regex(/^\d+$/)
        .transform(Number)
        .pipe(z.number().int().min(min).max(max))
        .optional()
        .transform((value) => value ?? defaultValue);
}

const listCategoriesSchema = z.strictObject({
    body: emptyObjectSchema,

    params: emptyObjectSchema,

    query: z.strictObject({
        page: queryInteger(1, 1000, 1),

        limit: queryInteger(1, 100, 20),

        search: z
            .string()
            .trim()
            .max(100)
            .optional(),

        status: z
            .enum(Object.values(MENU_STATUS))
            .optional(),

        parentCategory: z
            .union([
                objectIdSchema,
                z.literal("root"),
            ])
            .optional(),

        sortBy: z
            .enum([
                "name",
                "sortOrder",
                "createdAt",
                "updatedAt",
            ])
            .default("sortOrder"),

        sortDirection: z
            .enum(["asc", "desc"])
            .default("asc"),
    }),
});

const updateCategoryBodySchema =
    createCategoryBodySchema
        .partial()
        .extend({
            version: versionSchema,
        })
        .refine(
            (body) =>
                Object.keys(body).some(
                    (key) => key !== "version"
                ),
            {
                message:
                    "At least one update field is required",
            }
        );

const updateCategorySchema = z.strictObject({
    body: updateCategoryBodySchema,

    query: emptyObjectSchema,

    params: z.strictObject({
        id: objectIdSchema,
    }),
});

const categoryActionSchema = z.strictObject({
    body: z.strictObject({
        version: versionSchema,
    }),

    query: emptyObjectSchema,

    params: z.strictObject({
        id: objectIdSchema,
    }),
});

module.exports = {
    createCategorySchema,
    listCategoriesSchema,
    updateCategorySchema,
    categoryActionSchema,
    menuIdSchema,
};