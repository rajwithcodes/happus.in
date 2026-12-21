const { test } = require("node:test");
const assert = require("node:assert/strict");
const { EventEmitter } = require("node:events");

const logger = require("../src/utils/logger");

const requestLogger = require(
    "../src/middleware/requestLogger.middleware"
);

const setup = (t, statusCode = 200) => {
    const info = t.mock.method(logger, "info", () => {});
    const warn = t.mock.method(logger, "warn", () => {});
    const error = t.mock.method(logger, "error", () => {});

    const req = {
        id: "test-request-id",
        method: "GET",
        baseUrl: "/api",
        route: {
            path: "/test",
        },
    };

    const res = new EventEmitter();

    res.statusCode = statusCode;
    res.headersSent = true;
    res.writableFinished = false;

    let nextCalls = 0;

    requestLogger(req, res, () => {
        nextCalls++;
    });

    const finish = () => {
        res.writableFinished = true;
        res.emit("finish");
    };

    return {
        req,
        res,
        info,
        warn,
        error,
        finish,
        nextCalls,
    };
};

test("Successful requests generate info logs", (t) => {
    const { info, finish } = setup(t, 200);

    finish();

    assert.equal(info.mock.callCount(), 1);

    const [message, metadata] =
        info.mock.calls[0].arguments;

    assert.equal(message, "HTTP_REQUEST_COMPLETED");
    assert.equal(metadata.statusCode, 200);
    assert.equal(metadata.requestId, "test-request-id");
    assert.equal(metadata.method, "GET");
    assert.equal(metadata.route, "/api/test");
    assert.equal(metadata.aborted, false);
});

test("Client errors generate warning logs", (t) => {
    const { warn, finish } = setup(t, 404);

    finish();

    assert.equal(warn.mock.callCount(), 1);

    const [, metadata] = warn.mock.calls[0].arguments;

    assert.equal(metadata.statusCode, 404);
});

test("Server errors generate error logs", (t) => {
    const { error, finish } = setup(t, 500);

    finish();

    assert.equal(error.mock.callCount(), 1);

    const [, metadata] = error.mock.calls[0].arguments;

    assert.equal(metadata.statusCode, 500);
});

test("Request duration is recorded correctly", (t) => {
    const { info, finish } = setup(t);

    finish();

    const [, metadata] = info.mock.calls[0].arguments;

    assert.ok(Number.isFinite(metadata.durationMs));
    assert.ok(metadata.durationMs >= 0);
});

test("Aborted requests generate warning logs", (t) => {
    const { res, warn } = setup(t);

    res.headersSent = false;
    res.emit("close");

    assert.equal(warn.mock.callCount(), 1);

    const [message, metadata] =
        warn.mock.calls[0].arguments;

    assert.equal(message, "HTTP_REQUEST_ABORTED");
    assert.equal(metadata.aborted, true);
    assert.equal(metadata.statusCode, null);
});

test("Completed requests are not logged twice", (t) => {
    const { res, info, warn, error, finish } = setup(t);

    finish();
    res.emit("close");

    assert.equal(info.mock.callCount(), 1);
    assert.equal(warn.mock.callCount(), 0);
    assert.equal(error.mock.callCount(), 0);
});

test("Unmatched routes use a safe route label", (t) => {
    const { req, warn, finish } = setup(t, 404);

    delete req.route;

    finish();

    const [, metadata] = warn.mock.calls[0].arguments;

    assert.equal(metadata.route, "UNMATCHED");
});

test("Slow successful requests generate warning logs", async (t) => {
    const { warn, finish } = setup(t, 200);

    await new Promise((resolve) => {
        setTimeout(resolve, 550);
    });

    finish();

    assert.equal(warn.mock.callCount(), 1);

    const [, metadata] = warn.mock.calls[0].arguments;

    assert.ok(metadata.durationMs > 500);
});

test("Calls next middleware exactly once", (t) => {
    const { nextCalls } = setup(t);

    assert.equal(nextCalls, 1);
});