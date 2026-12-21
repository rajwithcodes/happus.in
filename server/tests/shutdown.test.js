const { test } = require("node:test");
const assert = require("node:assert/strict");

const mongoose = require("mongoose");
const logger = require("../src/utils/logger");

const registerShutdownHandlers = require(
    "../src/utils/shutdown"
);

const setup = (t) => {
    const handlers = {};
    const events = [];

    const app = {
        locals: {
            isShuttingDown: false,
        },
    };

    const server = {
        close(callback) {
            events.push("HTTP_CLOSE");
            callback();
        },
    };

    t.mock.method(process, "on", (signal, handler) => {
        handlers[signal] = handler;
        return process;
    });

    const exit = t.mock.method(process, "exit", () => {});

    const disconnect = t.mock.method(
        mongoose,
        "disconnect",
        async () => {
            events.push("DB_DISCONNECT");
        }
    );

    t.mock.method(logger, "info", () => {});
    t.mock.method(logger, "warn", () => {});
    t.mock.method(logger, "error", () => {});

    registerShutdownHandlers(server, app);

    return {
        app,
        server,
        handlers,
        events,
        exit,
        disconnect,
    };
};

const flushAsync = () =>
    new Promise((resolve) => setImmediate(resolve));

test("Registers SIGINT and SIGTERM handlers", (t) => {
    const { handlers } = setup(t);

    assert.equal(typeof handlers.SIGINT, "function");
    assert.equal(typeof handlers.SIGTERM, "function");
});

test("Marks application as shutting down", async (t) => {
    const { app, handlers } = setup(t);

    handlers.SIGINT();

    assert.equal(app.locals.isShuttingDown, true);

    await flushAsync();
});

test("Closes HTTP server before database", async (t) => {
    const { handlers, events } = setup(t);

    handlers.SIGTERM();

    await flushAsync();

    assert.deepEqual(events, [
        "HTTP_CLOSE",
        "DB_DISCONNECT",
    ]);
});

test("Successful shutdown exits with code zero", async (t) => {
    const { handlers, exit } = setup(t);

    handlers.SIGINT();

    await flushAsync();

    assert.equal(exit.mock.callCount(), 1);
    assert.equal(exit.mock.calls[0].arguments[0], 0);
});

test("Prevents duplicate shutdown execution", async (t) => {
    const { handlers, disconnect, exit } = setup(t);

    handlers.SIGINT();
    handlers.SIGTERM();
    handlers.SIGINT();

    await flushAsync();

    assert.equal(disconnect.mock.callCount(), 1);
    assert.equal(exit.mock.callCount(), 1);
});

test("Waits for HTTP closure before disconnecting database", async (t) => {
    const { server, handlers, disconnect, exit } = setup(t);

    let completeClose;

    server.close = (callback) => {
        completeClose = callback;
    };

    handlers.SIGINT();

    assert.equal(disconnect.mock.callCount(), 0);
    assert.equal(exit.mock.callCount(), 0);

    completeClose();

    await flushAsync();

    assert.equal(disconnect.mock.callCount(), 1);
    assert.equal(exit.mock.calls[0].arguments[0], 0);
});

test("HTTP closure failure exits with code one", async (t) => {
    const { server, handlers, exit, disconnect } = setup(t);

    server.close = (callback) => {
        callback(new Error("Simulated HTTP closure failure"));
    };

    handlers.SIGINT();

    await flushAsync();

    assert.equal(disconnect.mock.callCount(), 0);
    assert.equal(exit.mock.callCount(), 1);
    assert.equal(exit.mock.calls[0].arguments[0], 1);
});

test("Database disconnection failure exits with code one", async (t) => {
    const { handlers, disconnect, exit } = setup(t);

    disconnect.mock.mockImplementation(async () => {
        throw new Error("Simulated database failure");
    });

    handlers.SIGINT();

    await flushAsync();

    assert.equal(exit.mock.callCount(), 1);
    assert.equal(exit.mock.calls[0].arguments[0], 1);
});