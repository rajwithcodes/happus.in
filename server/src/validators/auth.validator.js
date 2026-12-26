const { z } = require("zod");


// ==================================================
// Staff login body schema
// ==================================================

const staffLoginBodySchema = z.strictObject({
    username: z
        .string()
        .trim()
        .toLowerCase()
        .min(3, "Invalid username")
        .max(50, "Invalid username")
        .regex(
            /^[a-z0-9._-]+$/,
            "Invalid username"
        ),

    password: z
        .string()
        .min(1, "Password is required")
        .max(72, "Invalid password")
        .refine(
            (password) =>
                Buffer.byteLength(
                    password,
                    "utf8"
                ) <= 72,
            {
                message: "Invalid password",
            }
        ),
});


// ==================================================
// Complete staff login request schema
// ==================================================

const staffLoginSchema = z.strictObject({
    body: staffLoginBodySchema,

    query: z.strictObject({}),

    params: z.strictObject({}),
});
// ==================================================
// Refresh token request schema
// ==================================================

const refreshTokenSchema = z.strictObject({
    body: z.strictObject({}).optional(),

    query: z.strictObject({}),

    params: z.strictObject({}),
});

// ==================================================
// Logout request validation
// ==================================================

const logoutSchema = z.strictObject({

    body: z.strictObject({}).optional(),

    query: z.strictObject({}),

    params: z.strictObject({}),

});
// ==================================================
// Logout all devices validation
// ==================================================

const logoutAllSchema = z.strictObject({

    body: z.strictObject({}).optional(),

    query: z.strictObject({}),

    params: z.strictObject({}),

});
// ==================================================
// Current user request validation
// ==================================================

const currentUserSchema = z.strictObject({

    body: z.strictObject({}).optional(),

    query: z.strictObject({}),

    params: z.strictObject({}),

});


// ==================================================
// Exports
// ==================================================

module.exports = {
    staffLoginSchema,
    refreshTokenSchema,
    logoutSchema,
    logoutAllSchema,
    currentUserSchema,
};