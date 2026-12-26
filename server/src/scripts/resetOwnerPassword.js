const path = require("node:path");
const dotenv = require("dotenv");

const {
    promptText,
    promptConfirmedPassword,
} = require("../utils/securePrompt");

const {
    validateDatabasePrivileges,
} = require("../utils/validateDatabasePrivileges");

const EXPECTED_ENVIRONMENT = "development";
const EXPECTED_DATABASE = "happus_erp_dev";


// ==================================================
// CLI argument validation
// ==================================================

function validateArguments(args) {
    if (
        args.length !== 2 ||
        args[0] !== "--env=development" ||
        args[1] !== "--confirm-db=happus_erp_dev"
    ) {
        throw new Error(
            "Invalid environment or database confirmation"
        );
    }
}


// ==================================================
// Environment loading
// ==================================================

function loadEnvironment() {
    const result = dotenv.config({
        path: path.resolve(__dirname, "../../.env"),
        quiet: true,
        override: true,
    });

    if (result.error || !result.parsed) {
        throw new Error(
            "Unable to load development environment"
        );
    }

    if (
        result.parsed.NODE_ENV !== EXPECTED_ENVIRONMENT ||
        result.parsed.MONGODB_DB_NAME !== EXPECTED_DATABASE ||
        !result.parsed.MONGODB_URI?.trim()
    ) {
        throw new Error(
            "Development environment verification failed"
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
        validateArguments(process.argv.slice(2));


        // 1. Verify interactive terminal.

        stage = "Terminal validation";

        if (
            !process.stdin.isTTY ||
            !process.stdout.isTTY
        ) {
            throw new Error(
                "An interactive terminal is required"
            );
        }


        // 2. Load and validate environment.

        stage = "Environment loading";

        loadEnvironment();

        const env = require("../config/env");

        mongoose = require("mongoose");

        const {
            validatePassword,
        } = require("../services/password.service");

        const {
            resetOwnerPassword,
        } = require(
            "../services/ownerPasswordReset.service"
        );

        if (
            env.NODE_ENV !== EXPECTED_ENVIRONMENT ||
            env.MONGODB_DB_NAME !== EXPECTED_DATABASE
        ) {
            throw new Error(
                "Application environment verification failed"
            );
        }


        // 3. Connect to confirmed development database.

        stage = "Database connection";

        console.log(
            "\n========================================"
        );

        console.log("HAPPUS Owner Password Reset");

        console.log(
            "========================================"
        );

        console.log("Environment:", env.NODE_ENV);
        console.log("Database:", EXPECTED_DATABASE);

        await mongoose.connect(env.MONGODB_URI, {
            dbName: EXPECTED_DATABASE,
            serverSelectionTimeoutMS: 10000,
            autoIndex: false,
            autoCreate: false,
        });

        if (
            mongoose.connection.readyState !== 1 ||
            mongoose.connection.name !== EXPECTED_DATABASE
        ) {
            throw new Error(
                "Connected database verification failed"
            );
        }


        // 4. Verify database privileges.

        stage = "Database privilege verification";

        await validateDatabasePrivileges(
            mongoose.connection,
            EXPECTED_DATABASE
        );

        console.log(
            "Database privilege verification passed"
        );


        // 5. Verify transaction support.

        stage = "Transaction support verification";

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
                "Password reset requires transaction support"
            );
        }

        console.log(
            "Transaction support verified"
        );


        // 6. Collect owner credentials securely.

        stage = "Credential input";

        const username = (
            await promptText("\nOwner username: ")
        ).toLowerCase();

        if (
            username.length < 3 ||
            username.length > 50 ||
            !/^[a-z0-9._-]+$/.test(username)
        ) {
            throw new Error("Invalid username");
        }

        console.log(
            "\nPassword must contain at least 12 characters"
        );

        console.log(
            "Maximum password size: 72 UTF-8 bytes\n"
        );

        password = await promptConfirmedPassword();


        // 7. Validate new password.

        stage = "Password validation";

        validatePassword(password);


        // 8. Require explicit confirmation.

        stage = "Reset confirmation";

        console.log("\nReset details:");
        console.log("Username:", username);
        console.log("Database:", EXPECTED_DATABASE);

        console.log(
            "All existing owner sessions will be revoked."
        );

        const confirmation = await promptText(
            '\nType RESET OWNER PASSWORD to continue: '
        );

        if (confirmation !== "RESET OWNER PASSWORD") {
            console.log("Password reset cancelled");
            return;
        }


        // 9. Execute transactional password reset.

        stage = "Owner password reset";

        const result = await resetOwnerPassword({
            username,
            newPassword: password,
        });

        password = undefined;


        // 10. Display safe operation summary.

        console.log(
            "\n========================================"
        );

        console.log(
            "Owner password reset successfully"
        );

        console.log(
            "========================================"
        );

        console.log(
            JSON.stringify(result, null, 2)
        );

    } catch (error) {
        console.error("\nOwner password reset failed");

        console.error("Stage:", stage);

        console.error("Error type:", error.name);

        if (typeof error.code === "number") {
            console.error("Error code:", error.code);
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