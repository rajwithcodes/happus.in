const { test } = require("node:test");
const assert = require("node:assert/strict");

const ApiResponse = require("../src/utils/ApiResponse");
const ApiError = require("../src/utils/ApiError");

// ========================================
// ApiResponse Tests
// ========================================

test("ApiResponse creates a valid success response", () => {
    const data = { id: 1, name: "Test" };

    const response = new ApiResponse(
        200,
        data,
        "Resource fetched successfully"
    );

    assert.equal(response.statusCode, 200);
    assert.equal(response.success, true);
    assert.equal(
        response.message,
        "Resource fetched successfully"
    );
    assert.deepEqual(response.data, data);
});

test("ApiResponse supports resource creation", () => {
    const response = new ApiResponse(
        201,
        { id: 1 },
        "Resource created successfully"
    );

    assert.equal(response.statusCode, 201);
    assert.equal(response.success, true);
});

test("ApiResponse provides default values", () => {
    const response = new ApiResponse(200);

    assert.equal(response.success, true);
    assert.equal(response.message, "Success");
    assert.equal(response.data, null);
});

test("ApiResponse correctly identifies successful status codes", () => {
    for (const statusCode of [200, 201, 202, 204, 299]) {
        const response = new ApiResponse(statusCode);

        assert.equal(response.success, true);
    }
});

test("ApiResponse identifies non-success status codes", () => {
    for (const statusCode of [199, 300, 400, 404, 500]) {
        const response = new ApiResponse(statusCode);

        assert.equal(response.success, false);
    }
});

// ========================================
// ApiError Tests
// ========================================

test("ApiError extends native Error", () => {
    const error = new ApiError(400);

    assert.ok(error instanceof Error);
    assert.ok(error instanceof ApiError);
    assert.equal(error.name, "ApiError");
});

test("ApiError creates a standardized error", () => {
    const errors = [
        {
            field: "email",
            message: "Invalid email",
        },
    ];

    const error = new ApiError(
        400,
        "Validation failed",
        errors,
        "VALIDATION_ERROR"
    );

    assert.equal(error.statusCode, 400);
    assert.equal(error.success, false);
    assert.equal(error.message, "Validation failed");
    assert.equal(error.code, "VALIDATION_ERROR");
    assert.deepEqual(error.errors, errors);
    assert.equal(error.isOperational, true);
});

test("ApiError provides default values", () => {
    const error = new ApiError(500);

    assert.equal(error.statusCode, 500);
    assert.equal(error.message, "Something went wrong");
    assert.equal(error.code, "API_ERROR");
    assert.deepEqual(error.errors, []);
    assert.equal(error.success, false);
});

test("ApiError captures stack trace", () => {
    const error = new ApiError(500);

    assert.equal(typeof error.stack, "string");
    assert.match(error.stack, /ApiError/);
});