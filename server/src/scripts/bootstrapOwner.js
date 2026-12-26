const path = require("node:path");
const dotenv = require("dotenv");

const {
    validateDatabasePrivileges,
} = require("../utils/validateDatabasePrivileges");

const {
    promptText,
    promptConfirmedPassword,
} = require("../utils/securePrompt");


// ==================================================
// CLI argument validation
// ==================================================

function parseArguments(args) {
    if (
        args.length !== 2 ||
        !args[0].startsWith("--env=") ||
        !args[1].startsWith("--confirm-db=")
    ) {
        throw new Error(
            "Usage: bootstrapOwner.js --env=development|test --confirm-db=<database>"
        );
    }

    const environment =
        args[0].slice("--env=".length);

    const database =
        args[1].slice("--confirm-db=".length);

    const allowedDatabases = {
        development: "happus_erp_dev",
        test: "happus_erp_test",
    };

    if (
        !Object.hasOwn(
            allowedDatabases,
            environment
        )
    ) {
        throw new Error(
            "Owner bootstrap is allowed only in development and test environments"
        );
    }

    if (
        database !== allowedDatabases[environment]
    ) {
        throw new Error(
            "Database confirmation does not match selected environment"
        );
    }

    return {
        environment,
        database,
    };
}


// ==================================================
// Environment loading
// ==================================================

function loadEnvironment(environment, database) {
    const fileName =
        environment === "test"
            ? ".env.test"
            : ".env";

    const envPath = path.resolve(
        __dirname,
        "../../",
        fileName
    );

    const result = dotenv.config({
        path: envPath,
        quiet: true,
        override: true,
    });

    if (result.error || !result.parsed) {
        throw new Error(
            "Unable to load selected environment file"
        );
    }

    if (
        result.parsed.NODE_ENV !== environment ||
        result.parsed.MONGODB_DB_NAME !== database
    ) {
        throw new Error(
            "Environment file does not match confirmed database"
        );
    }

    if (!result.parsed.MONGODB_URI?.trim()) {
        throw new Error(
            "Database connection URI is missing"
        );
    }
}


// ==================================================
// CLI execution
// ==================================================

async function main() {
    let mongoose;
    let password;
    let stage = "CLI argument validation";

    try {
        const {
            environment,
            database,
        } = parseArguments(
            process.argv.slice(2)
        );

        stage = "Terminal validation";

        if (
            !process.stdin.isTTY ||
            !process.stdout.isTTY
        ) {
            throw new Error(
                "An interactive terminal is required"
            );
        }

        stage = "Environment loading";

        loadEnvironment(
            environment,
            database
        );

        const env = require("../config/env");

        mongoose = require("mongoose");

        const User = require("../models/User");
        const Role = require("../models/Role");

        const BootstrapLock =
            require("../models/BootstrapLock");

        const {
            ROLES,
        } = require("../constants/roles");

        const {
            bootstrapOwner,
        } = require("../services/ownerBootstrap.service");

        const {
            validatePassword,
        } = require("../services/password.service");

        if (
            env.NODE_ENV !== environment ||
            env.MONGODB_DB_NAME !== database
        ) {
            throw new Error(
                "Application environment validation failed"
            );
        }

        console.log(
            "========================================"
        );

        console.log("HAPPUS Owner Account Bootstrap");

        console.log(
            "========================================"
        );

        console.log("Environment:", environment);
        console.log("Database:", database);

        // Connect to explicitly confirmed database

        stage = "Database connection";

        await mongoose.connect(
            env.MONGODB_URI,
            {
                dbName: database,
                serverSelectionTimeoutMS: 10000,
                autoIndex: false,
                autoCreate: false,
            }
        );

        if (
            mongoose.connection.readyState !== 1 ||
            mongoose.connection.name !== database
        ) {
            throw new Error(
                "Connected database verification failed"
            );
        }

        // Verify dedicated database identity

        stage = "Database privilege verification";

        await validateDatabasePrivileges(
            mongoose.connection,
            database
        );

        console.log(
            "Database privilege verification passed"
        );

        // Verify transaction support

        stage = "Transaction support verification";

        const topology =
            await mongoose.connection.db
                .admin()
                .command({
                    hello: 1,
                });

        if (
            !topology.setName ||
            !topology.logicalSessionTimeoutMinutes
        ) {
            throw new Error(
                "Owner bootstrap requires replica set transaction support"
            );
        }

        // Create required indexes explicitly

        stage = "Database index creation";

        await Role.createIndexes();

        await User.createIndexes();

        await BootstrapLock.createIndexes();

        console.log(
            "Required database indexes created or verified"
        );

        // Preliminary bootstrap availability check

        stage = "Bootstrap availability verification";

        const existingLock =
            await BootstrapLock.exists({
                key: "INITIAL_OWNER_BOOTSTRAP",
            });

        if (existingLock) {
            console.log(
                "Initial owner bootstrap has already been completed"
            );

            return;
        }

        const ownerRole = await Role.findOne({
            name: ROLES.OWNER,
        })
            .select("_id")
            .lean();

        if (!ownerRole) {
            throw new Error(
                "OWNER role is missing. Run system role seeding first"
            );
        }

        const existingOwner = await User.exists({
            roles: ownerRole._id,
        });

        if (existingOwner) {
            throw new Error(
                "An OWNER account already exists"
            );
        }

        // Collect owner credentials interactively

        stage = "Owner credential input";

        console.log(
            "\nEnter initial owner account details"
        );

        console.log(
            "Password must contain at least 12 characters and must not exceed 72 UTF-8 bytes.\n"
        );

        const name = await promptText(
            "Owner name: "
        );

        const username = await promptText(
            "Owner username: "
        );

        password =
            await promptConfirmedPassword();

        stage = "Password validation";

        validatePassword(password);

        // Require explicit final confirmation

        stage = "Owner creation confirmation";

        console.log("\nAccount details:");

        console.log("Name:", name);

        console.log(
            "Username:",
            username.toLowerCase()
        );

        console.log("Role:", ROLES.OWNER);

        console.log("Database:", database);

        const confirmation = await promptText(
            '\nType CREATE OWNER to continue: '
        );

        if (confirmation !== "CREATE OWNER") {
            console.log(
                "Owner account creation cancelled"
            );

            return;
        }

        // Transactional owner account creation

        stage = "Owner account creation";

        const result = await bootstrapOwner({
            name,
            username,
            password,
        });

        password = undefined;

        console.log(
            "\n========================================"
        );

        console.log(
            "Owner account created successfully"
        );

        console.log(
            "========================================"
        );

        console.log(
            JSON.stringify(result, null, 2)
        );

    } catch (error) {
        console.error(
            "Owner account bootstrap failed"
        );

        console.error("Stage:", stage);

        console.error(
            "Error type:",
            error.name
        );

        if (typeof error.code === "number") {
            console.error(
                "Error code:",
                error.code
            );
        }

        process.exitCode = 1;

    } finally {
        password = undefined;

        if (mongoose) {
            try {
                await mongoose.disconnect();

                console.log(
                    "Database connection closed"
                );

            } catch {
                console.error(
                    "Database connection cleanup failed"
                );

                process.exitCode = 1;
            }
        }
    }
}


main();