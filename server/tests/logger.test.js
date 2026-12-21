const { test } = require("node:test");
const assert = require("node:assert/strict");

const logger = require("../src/utils/logger");

test("Logger generates valid structured JSON", (t) => {
    const mock = t.mock.method(console, "log", () => {});

    logger.info("TEST_EVENT", {
        requestId: "test-request-id",
        durationMs: 25,
    });

    assert.equal(mock.mock.callCount(), 1);

    const entry = JSON.parse(
        mock.mock.calls[0].arguments[0]
    );

    assert.equal(entry.level, "info");
    assert.equal(entry.message, "TEST_EVENT");
    assert.equal(entry.service, "happus-erp-api");
    assert.equal(entry.requestId, "test-request-id");
    assert.equal(entry.durationMs, 25);
});

test("Logger generates a valid ISO timestamp", (t) => {
    const mock = t.mock.method(console, "log", () => {});

    logger.info("TIMESTAMP_TEST");

    const entry = JSON.parse(
        mock.mock.calls[0].arguments[0]
    );

    assert.equal(
        new Date(entry.timestamp).toISOString(),
        entry.timestamp
    );
});

test("Warning logs use console.warn", (t) => {
    const mock = t.mock.method(console, "warn", () => {});

    logger.warn("WARNING_TEST");

    assert.equal(mock.mock.callCount(), 1);

    const entry = JSON.parse(
        mock.mock.calls[0].arguments[0]
    );

    assert.equal(entry.level, "warn");
    assert.equal(entry.message, "WARNING_TEST");
});

test("Error logs use console.error", (t) => {
    const mock = t.mock.method(console, "error", () => {});

    logger.error("ERROR_TEST");

    assert.equal(mock.mock.callCount(), 1);

    const entry = JSON.parse(
        mock.mock.calls[0].arguments[0]
    );

    assert.equal(entry.level, "error");
    assert.equal(entry.message, "ERROR_TEST");
});

test("Metadata cannot override reserved log fields", (t) => {
    const mock = t.mock.method(console, "log", () => {});

    logger.info("ORIGINAL_EVENT", {
        level: "fake-level",
        message: "fake-message",
        timestamp: "fake-timestamp",
        service: "fake-service",
    });

    const entry = JSON.parse(
        mock.mock.calls[0].arguments[0]
    );

    assert.equal(entry.level, "info");
    assert.equal(entry.message, "ORIGINAL_EVENT");
    assert.equal(entry.service, "happus-erp-api");
    assert.notEqual(entry.timestamp, "fake-timestamp");
});