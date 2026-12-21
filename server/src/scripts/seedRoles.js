const path = require("node:path");
const dotenv = require("dotenv");
const {
    validateDatabasePrivileges,
} = require("../utils/validateDatabasePrivileges");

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
            "Usage: seedRoles.js --env=development|test --confirm-db=<database>"
        );
    }

    const environment = args[0].slice("--env=".length);

    const database = args[1].slice("--confirm-db=".length);

    const allowedDatabases = {
        development: "happus_erp_dev",
        test: "happus_erp_test",
    };

    if (!Object.hasOwn(allowedDatabases, environment)) {
        throw new Error(
            "Role seeding is allowed only in development and test environments"
        );
    }

    if (database !== allowedDatabases[environment]) {
        throw new Error(
            "Database confirmation does not match the selected environment"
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
            "Unable to load the selected environment file"
        );
    }

    if (
        result.parsed.NODE_ENV !== environment ||
        result.parsed.MONGODB_DB_NAME !== database
    ) {
        throw new Error(
            "Environment file does not match the confirmed database"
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

    try {
        const {
            environment,
            database,
        } = parseArguments(
            process.argv.slice(2)
        );

        loadEnvironment(
            environment,
            database
        );

        // Load application modules only after environment validation

        const env = require("../config/env");

        mongoose = require("mongoose");

        const Role = require("../models/Role");

        const {
            validateSystemRoles,
        } = require("../validators/systemRoles.validator");

        const {
            seedSystemRoles,
        } = require("../services/roleSeeder.service");

        validateSystemRoles();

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

        console.log("HAPPUS System Role Seeder");

        console.log(
            "========================================"
        );

        console.log("Environment:", environment);
        console.log("Database:", database);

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

        // Verify database identity and least privilege access

        await validateDatabasePrivileges(
            mongoose.connection,
            database
        );

        console.log(
            "Database privilege verification passed"
        );

        // Verify transaction support

        const topology = await mongoose.connection.db
            .admin()
            .command({
                hello: 1,
            });

        if (
            !topology.setName ||
            !topology.logicalSessionTimeoutMinutes
        ) {
            throw new Error(
                "Role seeding requires replica set transaction support"
            );
        }

        // Explicitly create required role indexes

        await Role.createIndexes();

        const result = await seedSystemRoles();

        console.log(
            JSON.stringify(result, null, 2)
        );

        console.log(
            "System role seeding completed successfully"
        );

    } catch (error) {
        console.error("System role seeding failed");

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