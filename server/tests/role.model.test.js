const { test } = require("node:test");
const assert = require("node:assert/strict");

const Role = require("../src/models/Role");

const {
    ROLES,
} = require("../src/constants/roles");

const {
    PERMISSIONS,
} = require("../src/constants/permissions");

const {
    ACCOUNT_TYPES,
} = require("../src/constants/accountTypes");

const createStaffRole = (overrides = {}) => {
    return new Role({
        name: ROLES.CASHIER,
        displayName: "Cashier",
        description: "Handles billing and payments",
        accountType: ACCOUNT_TYPES.STAFF,
        permissions: [
            PERMISSIONS.BILLS_VIEW,
            PERMISSIONS.BILLS_CREATE,
            PERMISSIONS.PAYMENTS_CREATE,
        ],
        ...overrides,
    });
};

const createCustomerRole = (overrides = {}) => {
    return new Role({
        name: ROLES.CUSTOMER,
        displayName: "Customer",
        accountType: ACCOUNT_TYPES.CUSTOMER,
        permissions: [
            PERMISSIONS.MENU_VIEW,
            PERMISSIONS.ORDERS_SELF_VIEW,
        ],
        ...overrides,
    });
};

const assertValidationError = async (role, field) => {
    await assert.rejects(
        () => role.validate(),
        (error) => {
            assert.equal(
                error.name,
                "ValidationError"
            );

            const matchingField = Object.keys(
                error.errors
            ).some(
                (path) =>
                    path === field ||
                    path.startsWith(`${field}.`)
            );

            assert.ok(
                matchingField,
                `Expected validation error for ${field}`
            );

            return true;
        }
    );
};

test("Role accepts valid staff role", async () => {
    const role = createStaffRole();

    await role.validate();
});

test("Role accepts valid customer role", async () => {
    const role = createCustomerRole();

    await role.validate();
});

test("Role defaults to system role", () => {
    const role = createStaffRole();

    assert.equal(role.isSystemRole, true);
});

test("Role defaults to active status", () => {
    const role = createStaffRole();

    assert.equal(role.isActive, true);
});

test("Role defaults description to empty string", () => {
    const role = createCustomerRole();

    assert.equal(role.description, "");
});

test("Role rejects missing name", async () => {
    const role = createStaffRole({
        name: undefined,
    });

    await assertValidationError(role, "name");
});

test("Role rejects unknown role name", async () => {
    const role = createStaffRole({
        name: "UNKNOWN_ROLE",
    });

    await assertValidationError(role, "name");
});

test("Role rejects missing display name", async () => {
    const role = createStaffRole({
        displayName: undefined,
    });

    await assertValidationError(
        role,
        "displayName"
    );
});

test("Role rejects excessively long display name", async () => {
    const role = createStaffRole({
        displayName: "a".repeat(101),
    });

    await assertValidationError(
        role,
        "displayName"
    );
});

test("Role trims display name and description", async () => {
    const role = createStaffRole({
        displayName: "  Cashier  ",
        description: "  Handles payments  ",
    });

    await role.validate();

    assert.equal(role.displayName, "Cashier");

    assert.equal(
        role.description,
        "Handles payments"
    );
});

test("Role rejects excessively long description", async () => {
    const role = createStaffRole({
        description: "a".repeat(501),
    });

    await assertValidationError(
        role,
        "description"
    );
});

test("Role rejects invalid account type", async () => {
    const role = createStaffRole({
        accountType: "UNKNOWN",
    });

    await assertValidationError(
        role,
        "accountType"
    );
});

test("Staff role cannot use customer account type", async () => {
    const role = createStaffRole({
        accountType: ACCOUNT_TYPES.CUSTOMER,
    });

    await assertValidationError(
        role,
        "accountType"
    );
});

test("Customer role cannot use staff account type", async () => {
    const role = createCustomerRole({
        accountType: ACCOUNT_TYPES.STAFF,
    });

    await assertValidationError(
        role,
        "accountType"
    );
});

test("Role rejects empty permissions", async () => {
    const role = createStaffRole({
        permissions: [],
    });

    await assertValidationError(
        role,
        "permissions"
    );
});

test("Role rejects unknown permissions", async () => {
    const role = createStaffRole({
        permissions: ["unknown.permission"],
    });

    await assertValidationError(
        role,
        "permissions"
    );
});

test("Role rejects duplicate permissions", async () => {
    const role = createStaffRole({
        permissions: [
            PERMISSIONS.BILLS_VIEW,
            PERMISSIONS.BILLS_VIEW,
        ],
    });

    await assertValidationError(
        role,
        "permissions"
    );
});

test("Role name is immutable in schema", () => {
    assert.equal(
        Role.schema.path("name").options.immutable,
        true
    );
});

test("Role account type is immutable in schema", () => {
    assert.equal(
        Role.schema.path("accountType")
            .options.immutable,
        true
    );
});

test("System role flag is immutable in schema", () => {
    assert.equal(
        Role.schema.path("isSystemRole")
            .options.immutable,
        true
    );
});

test("Role defines unique name index", () => {
    const index = Role.schema.indexes().find(
        ([fields]) => fields.name === 1
    );

    assert.ok(index);
    assert.equal(index[1].unique, true);
});

test("Role excludes version key from JSON", () => {
    const role = createStaffRole({
        __v: 0,
    });

    const serialized = role.toJSON();

    assert.equal(
        Object.hasOwn(serialized, "__v"),
        false
    );
});