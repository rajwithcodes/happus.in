const readline = require("node:readline");

const {
    Writable,
} = require("node:stream");


// ==================================================
// Interactive terminal validation
// ==================================================

function validateTerminal() {
    if (
        !process.stdin.isTTY ||
        !process.stdout.isTTY
    ) {
        throw new Error(
            "An interactive terminal is required"
        );
    }
}


// ==================================================
// Secure prompt
// ==================================================

function promptInput(
    question,
    { hidden = false } = {}
) {
    validateTerminal();

    return new Promise((resolve, reject) => {
        let settled = false;

        const output = new Writable({
            write(chunk, encoding, callback) {
                if (hidden) {
                    callback();
                    return;
                }

                process.stdout.write(
                    chunk,
                    encoding,
                    callback
                );
            },
        });

        const terminal = readline.createInterface({
            input: process.stdin,
            output,
            terminal: true,
            historySize: 0,
        });

        function cleanup() {
            terminal.close();

            if (hidden) {
                process.stdout.write("\n");
            }
        }

        function complete(value) {
            if (settled) {
                return;
            }

            settled = true;

            cleanup();

            resolve(value);
        }

        function cancel(error) {
            if (settled) {
                return;
            }

            settled = true;

            cleanup();

            reject(error);
        }

        terminal.once("SIGINT", () => {
            cancel(
                new Error("Input cancelled")
            );
        });

        terminal.once("error", cancel);

        terminal.once("close", () => {
            if (!settled) {
                settled = true;

                if (hidden) {
                    process.stdout.write("\n");
                }

                reject(
                    new Error("Terminal input closed")
                );
            }
        });

        try {
            if (hidden) {
                process.stdout.write(question);

                terminal.question(
                    "",
                    complete
                );

                return;
            }

            terminal.question(
                question,
                complete
            );

        } catch (error) {
            cancel(error);
        }
    });
}


// ==================================================
// Public prompt helpers
// ==================================================

async function promptText(question) {
    const value = await promptInput(question);

    return value.trim();
}


async function promptPassword(question) {
    return promptInput(
        question,
        {
            hidden: true,
        }
    );
}


async function promptConfirmedPassword() {
    const password = await promptPassword(
        "Enter password: "
    );

    const confirmation = await promptPassword(
        "Confirm password: "
    );

    if (password !== confirmation) {
        throw new Error(
            "Passwords do not match"
        );
    }

    return password;
}


// ==================================================
// Exports
// ==================================================

module.exports = {
    promptText,
    promptPassword,
    promptConfirmedPassword,
};