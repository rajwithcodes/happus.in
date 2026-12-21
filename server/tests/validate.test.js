const { test } = require("node:test");
const assert = require("node:assert/strict");
const { z } = require("zod");

const validate = require(
    "../src/middleware/validate.middleware"
);

const ApiError = require("../src/utils/ApiError");

// Test validation schema

const schema = z.object({
    body: z.object({
        name: z.string().trim().min(2),
        email: z.email(),
        age: z.number().int().min(18),
    }),

    query: z.object({
        page: z.coerce.number().int().min(1).default(1),
        limit: z.coerce.number().int().min(1).max(100).default(10),
    }),

    params: z.object({
        id: z.string().min(1),
    }),
});

const createRequest = () => ({
    body: {
        name: "Test User",
        email: "test@example.com",
        age: 25,
    },
    query: {
        page: "2",
        limit: "20",
    },
    params: {
        id: "123",
    },
});

const executeValidation = async (
    req,
    validationSchema = schema
) => {
    let receivedError;
    let nextCalls = 0;

    await validate(validationSchema)(
        req,
        {},
        (error) => {
            receivedError = error;
            nextCalls++;
        }
    );

    return {
        req,
        error: receivedError,
        nextCalls,
    };
};

const verifyValidationError = (error, field) => {
    assert.ok(error instanceof ApiError);
    assert.equal(error.statusCode, 400);
    assert.equal(error.code, "VALIDATION_ERROR");

    assert.ok(
        error.errors.some(
            (item) => item.field === field
        )
    );
};

test("Accepts valid request data", async () => {
    const { req, error, nextCalls } =
        await executeValidation(createRequest());

    assert.equal(error, undefined);
    assert.equal(nextCalls, 1);
    assert.equal(req.validated.body.name, "Test User");
    assert.equal(req.validated.body.age, 25);
});

test("Rejects missing required fields", async () => {
    const req = createRequest();

    delete req.body.name;

    const { error } = await executeValidation(req);

    verifyValidationError(error, "body.name");
    assert.equal(req.validated, undefined);
});

test("Rejects invalid email addresses", async () => {
    const req = createRequest();

    req.body.email = "invalid-email";

    const { error } = await executeValidation(req);

    verifyValidationError(error, "body.email");
});

test("Rejects incorrect data types", async () => {
    const req = createRequest();

    req.body.age = "25";

    const { error } = await executeValidation(req);

    verifyValidationError(error, "body.age");
});

test("Returns multiple field validation errors", async () => {
    const req = createRequest();

    req.body.name = "";
    req.body.email = "invalid";
    req.body.age = 10;

    const { error } = await executeValidation(req);

    verifyValidationError(error, "body.name");
    verifyValidationError(error, "body.email");
    verifyValidationError(error, "body.age");
});

test("Removes unknown fields from validated data", async () => {
    const req = createRequest();

    req.body.role = "ADMIN";
    req.body.isAdmin = true;

    const { error } = await executeValidation(req);

    assert.equal(error, undefined);

    assert.equal(
        req.validated.body.role,
        undefined
    );

    assert.equal(
        req.validated.body.isAdmin,
        undefined
    );
});

test("Coerces query parameters into numbers", async () => {
    const req = createRequest();

    const { error } = await executeValidation(req);

    assert.equal(error, undefined);
    assert.equal(req.validated.query.page, 2);
    assert.equal(req.validated.query.limit, 20);

    // Original request remains unchanged
    assert.equal(req.query.page, "2");
});

test("Rejects invalid route parameters", async () => {
    const req = createRequest();

    req.params.id = "";

    const { error } = await executeValidation(req);

    verifyValidationError(error, "params.id");
});

test("Applies default pagination values", async () => {
    const req = createRequest();

    req.query = {};

    const { error } = await executeValidation(req);

    assert.equal(error, undefined);
    assert.equal(req.validated.query.page, 1);
    assert.equal(req.validated.query.limit, 10);
});

test("Supports asynchronous schema validation", async () => {
    const asyncSchema = z.object({
        body: z.object({
            username: z.string().refine(
                async (value) => value !== "reserved",
                {
                    message: "Username is unavailable",
                }
            ),
        }),
    });

    const req = {
        body: {
            username: "reserved",
        },
        query: {},
        params: {},
    };

    const { error } = await executeValidation(
        req,
        asyncSchema
    );

    verifyValidationError(error, "body.username");
});