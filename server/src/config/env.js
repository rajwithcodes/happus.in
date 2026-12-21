const { z } = require("zod");

const envSchema = z.object({
    NODE_ENV: z
        .enum(["development", "test", "production"])
        .default("development"),

    PORT: z.coerce
        .number()
        .int()
        .min(1)
        .max(65535)
        .default(5000),

    TRUST_PROXY_HOPS: z.coerce
        .number()
        .int()
        .min(0)
        .max(5)
        .default(0),

    MONGODB_URI: z
        .string()
        .trim()
        .min(1, "MongoDB URI is required")
        .regex(
            /^mongodb(\+srv)?:\/\/[^\s]+$/,
            "Invalid MongoDB connection URI format"
        ),
        MONGODB_DB_NAME: z.enum([
            "happus_erp_dev",
            "happus_erp_test",
            "happus_erp_prod",
        ]),

    CLIENT_URL: z
        .string()
        .refine((value) => {
            try {
                const url = new URL(value);

                return (
                    ["http:", "https:"].includes(url.protocol) &&
                    value === url.origin
                );
            } catch {
                return false;
            }
        }, "CLIENT_URL must be a valid HTTP or HTTPS origin")
        .default("http://localhost:5173"),

            // Authentication configuration
    JWT_ACCESS_SECRET: z
        .string()
        .regex(
            /^[a-fA-F0-9]{64}$/,
            "JWT_ACCESS_SECRET must contain exactly 64 hexadecimal characters"
        ),

    JWT_ACCESS_EXPIRES_IN: z
        .string()
        .regex(
            /^(?:[1-9]|1[0-5])m$/,
            "Access token expiry must be between 1m and 15m"
        )
        .default("15m"),

    REFRESH_TOKEN_EXPIRES_DAYS: z.coerce
        .number()
        .int()
        .min(1)
        .max(30)
        .default(7),

    BCRYPT_SALT_ROUNDS: z.coerce
        .number()
        .int()
        .min(10)
        .max(14)
        .default(12),

}).superRefine((config, ctx) => {

    const expectedDatabaseNames = {
        development: "happus_erp_dev",
        test: "happus_erp_test",
        production: "happus_erp_prod",
    };

    const expectedDatabase =
        expectedDatabaseNames[config.NODE_ENV];

    if (config.MONGODB_DB_NAME !== expectedDatabase) {
        ctx.addIssue({
            code: "custom",
            path: ["MONGODB_DB_NAME"],
            message: `Database must be ${expectedDatabase} for ${config.NODE_ENV} environment`,
        });
    }

    // Production-specific security validation
    if (config.NODE_ENV !== "production") {
        return;
    }

    let clientUrl;

    try {
        clientUrl = new URL(config.CLIENT_URL);
    } catch {
        // Invalid URL is already handled by field validation
        return;
    }

    // Enforce HTTPS in production
    if (clientUrl.protocol !== "https:") {
        ctx.addIssue({
            code: "custom",
            path: ["CLIENT_URL"],
            message: "CLIENT_URL must use HTTPS in production",
        });
    }

    // Prevent localhost configuration in production
    if (
        ["localhost", "127.0.0.1", "[::1]"].includes(
            clientUrl.hostname
        )
    ) {
        ctx.addIssue({
            code: "custom",
            path: ["CLIENT_URL"],
            message: "Localhost is not allowed in production",
        });
    }
});

const result = envSchema.safeParse(process.env);

if (!result.success) {
    console.error("Invalid environment configuration:");

    for (const issue of result.error.issues) {
        console.error(`- ${issue.path.join(".")}: ${issue.message}`);
    }

    throw new Error("Environment validation failed");
}

const env = Object.freeze(result.data);

module.exports = env;