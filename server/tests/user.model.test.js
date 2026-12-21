const { test } = require("node:test");
const assert = require("node:assert/strict");
const mongoose = require("mongoose");

const User = require("../src/models/User");

const {
    ACCOUNT_TYPES,
} = require("../src/constants/accountTypes");

const {
    ACCOUNT_STATUSES,
} = require("../src/constants/accountStatuses");

const createObjectId = () =>
    new mongoose.Types.ObjectId();

// Dummy hash for schema validation only
const TEST_PASSWORD_HASH =
    "$2b$12$" + "a".repeat(53);

const createStaff = (overrides = {}) => {
    return new User({
        name: "Test Employee",
        accountType: ACCOUNT_TYPES.STAFF,
        username: "test.cashier",
        passwordHash: TEST_PASSWORD_HASH,
        roles: [createObjectId()],
        ...overrides,
    });
};

const createCustomer = (overrides = {}) => {
    return new User({
        name: "Test Customer",
        accountType: ACCOUNT_TYPES.CUSTOMER,
        phone: "+919876543210",
        roles: [createObjectId()],
        ...overrides,
    });
};

const assertValidationError = async (user, field) => {
    await assert.rejects(
        () => user.validate(),
        (error) => {
            assert.equal(
                error.name,
                "ValidationError"
            );

            assert.ok(
                error.errors[field],
                `Expected validation error for ${field}`
            );

            return true;
        }
    );
};

test("User accepts valid staff account", async () => {
    const user = createStaff();

    await user.validate();
});

test("User accepts valid customer account", async () => {
    const user = createCustomer();

    await user.validate();
});

test("User defaults to pending status", () => {
    const user = createStaff();

    assert.equal(
        user.status,
        ACCOUNT_STATUSES.PENDING
    );
});

test("User defaults verification flags to false", () => {
    const user = createCustomer();

    assert.equal(user.isPhoneVerified, false);
    assert.equal(user.isEmailVerified, false);
});

test("User rejects missing name", async () => {
    const user = createStaff({
        name: undefined,
    });

    await assertValidationError(user, "name");
});

test("User rejects invalid account type", async () => {
    const user = createStaff({
        accountType: "UNKNOWN",
    });

    await assertValidationError(
        user,
        "accountType"
    );
});

test("User rejects invalid account status", async () => {
    const user = createStaff({
        status: "UNKNOWN",
    });

    await assertValidationError(user, "status");
});

test("Staff requires username", async () => {
    const user = createStaff({
        username: undefined,
    });

    await assertValidationError(
        user,
        "username"
    );
});

test("Staff requires password hash", async () => {
    const user = createStaff({
        passwordHash: undefined,
    });

    await assertValidationError(
        user,
        "passwordHash"
    );
});

test("Staff rejects plaintext password", async () => {
    const user = createStaff({
        passwordHash: "PlaintextPassword123",
    });

    await assertValidationError(
        user,
        "passwordHash"
    );
});

test("Staff rejects invalid username", async () => {
    const user = createStaff({
        username: "invalid username!",
    });

    await assertValidationError(
        user,
        "username"
    );
});

test("User normalizes username and email", async () => {
    const user = createStaff({
        username: "  TEST.CASHIER  ",
        email: "  TEST@EXAMPLE.COM  ",
    });

    await user.validate();

    assert.equal(
        user.username,
        "test.cashier"
    );

    assert.equal(
        user.email,
        "test@example.com"
    );
});

test("User rejects invalid email", async () => {
    const user = createStaff({
        email: "invalid-email",
    });

    await assertValidationError(user, "email");
});

test("Customer requires phone number", async () => {
    const user = createCustomer({
        phone: undefined,
    });

    await assertValidationError(user, "phone");
});

test("Customer rejects invalid phone number", async () => {
    const user = createCustomer({
        phone: "12345",
    });

    await assertValidationError(user, "phone");
});

test("Customer cannot have staff username", async () => {
    const user = createCustomer({
        username: "test.customer",
    });

    await assertValidationError(
        user,
        "username"
    );
});

test("Customer cannot have password hash", async () => {
    const user = createCustomer({
        passwordHash: TEST_PASSWORD_HASH,
    });

    await assertValidationError(
        user,
        "passwordHash"
    );
});

test("User requires at least one role", async () => {
    const user = createStaff({
        roles: [],
    });

    await assertValidationError(user, "roles");
});

test("User rejects duplicate roles", async () => {
    const roleId = createObjectId();

    const user = createStaff({
        roles: [roleId, roleId],
    });

    await assertValidationError(user, "roles");
});

test("User rejects more than ten roles", async () => {
    const user = createStaff({
        roles: Array.from(
            { length: 11 },
            createObjectId
        ),
    });

    await assertValidationError(user, "roles");
});

test("User excludes password hash from JSON", () => {
    const user = createStaff();

    const serialized = user.toJSON();

    assert.equal(
        Object.hasOwn(serialized, "passwordHash"),
        false
    );
});

test("User password hash is excluded by default", () => {
    const passwordPath =
        User.schema.path("passwordHash");

    assert.equal(
        passwordPath.options.select,
        false
    );
});

test("User account type is immutable in schema", () => {
    const accountTypePath =
        User.schema.path("accountType");

    assert.equal(
        accountTypePath.options.immutable,
        true
    );
});

test("User defines unique partial staff username index", () => {
    const index = User.schema.indexes().find(
        ([fields]) => fields.username === 1
    );

    assert.ok(index);
    assert.equal(index[1].unique, true);

    assert.deepEqual(
        index[1].partialFilterExpression,
        {
            accountType: ACCOUNT_TYPES.STAFF,
            username: { $type: "string" },
        }
    );
});

test("User defines unique partial customer phone index", () => {
    const index = User.schema.indexes().find(
        ([fields]) => fields.phone === 1
    );

    assert.ok(index);
    assert.equal(index[1].unique, true);

    assert.deepEqual(
        index[1].partialFilterExpression,
        {
            accountType: ACCOUNT_TYPES.CUSTOMER,
            phone: { $type: "string" },
        }
    );
});