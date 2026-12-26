const { test } = require("node:test");
const assert = require("node:assert/strict");

const {
    SYSTEM_ROLES,
} = require("../src/constants/systemRoles");

const {
    ROLES,
    ROLE_VALUES,
} = require("../src/constants/roles");

const {
    ACCOUNT_TYPES,
} = require("../src/constants/accountTypes");


// ==================================================
// System role coverage
// ==================================================

test("Defines exactly ten system roles", () => {
    assert.equal(SYSTEM_ROLES.length, 10);
});


test("Includes every predefined role", () => {
    const actualRoles = SYSTEM_ROLES
        .map((role) => role.name)
        .sort();

    const expectedRoles = [...ROLE_VALUES].sort();

    assert.deepEqual(actualRoles, expectedRoles);
});


test("Does not contain duplicate role names", () => {
    const names = SYSTEM_ROLES.map(
        (role) => role.name
    );

    assert.equal(
        new Set(names).size,
        names.length
    );
});


// ==================================================
// Account type isolation
// ==================================================

test("Defines exactly nine staff roles", () => {
    const staffRoles = SYSTEM_ROLES.filter(
        (role) =>
            role.accountType === ACCOUNT_TYPES.STAFF
    );

    assert.equal(staffRoles.length, 9);
});


test("Defines exactly one customer role", () => {
    const customerRoles = SYSTEM_ROLES.filter(
        (role) =>
            role.accountType === ACCOUNT_TYPES.CUSTOMER
    );

    assert.equal(customerRoles.length, 1);

    assert.equal(
        customerRoles[0].name,
        ROLES.CUSTOMER
    );
});


test("Assigns every role to its expected account type", () => {
    for (const role of SYSTEM_ROLES) {
        const expectedAccountType =
            role.name === ROLES.CUSTOMER
                ? ACCOUNT_TYPES.CUSTOMER
                : ACCOUNT_TYPES.STAFF;

        assert.equal(
            role.accountType,
            expectedAccountType
        );
    }
});


// ==================================================
// Metadata validation
// ==================================================

test("Every role has a valid display name", () => {
    for (const role of SYSTEM_ROLES) {
        assert.equal(
            typeof role.displayName,
            "string"
        );

        assert.equal(
            role.displayName,
            role.displayName.trim()
        );

        assert.ok(role.displayName.length >= 2);
        assert.ok(role.displayName.length <= 100);
    }
});


test("Every role has a valid description", () => {
    for (const role of SYSTEM_ROLES) {
        assert.equal(
            typeof role.description,
            "string"
        );

        assert.equal(
            role.description,
            role.description.trim()
        );

        assert.ok(role.description.length > 0);
        assert.ok(role.description.length <= 500);
    }
});


test("Role metadata contains only approved fields", () => {
    const expectedFields = [
        "name",
        "displayName",
        "description",
        "accountType",
    ].sort();

    for (const role of SYSTEM_ROLES) {
        assert.deepEqual(
            Object.keys(role).sort(),
            expectedFields
        );
    }
});


test("Does not duplicate role permission definitions", () => {
    for (const role of SYSTEM_ROLES) {
        assert.equal(
            Object.hasOwn(role, "permissions"),
            false
        );
    }
});


// ==================================================
// Immutability
// ==================================================

test("System role metadata array is frozen", () => {
    assert.equal(
        Object.isFrozen(SYSTEM_ROLES),
        true
    );
});


test("Every system role definition is frozen", () => {
    for (const role of SYSTEM_ROLES) {
        assert.equal(
            Object.isFrozen(role),
            true
        );
    }
});


test("Cannot append unauthorized role definitions", () => {
    assert.throws(
        () => {
            SYSTEM_ROLES.push({
                name: "UNAUTHORIZED_ROLE",
            });
        },
        TypeError
    );
});


test("Cannot remove existing system roles", () => {
    assert.throws(
        () => {
            SYSTEM_ROLES.pop();
        },
        TypeError
    );
});


test("Cannot modify existing role metadata", () => {
    const owner = SYSTEM_ROLES.find(
        (role) => role.name === ROLES.OWNER
    );

    const originalDisplayName = owner.displayName;

    assert.equal(
        Reflect.set(
            owner,
            "displayName",
            "Modified Owner"
        ),
        false
    );

    assert.equal(
        owner.displayName,
        originalDisplayName
    );
});


test("Cannot delete existing role metadata fields", () => {
    const owner = SYSTEM_ROLES.find(
        (role) => role.name === ROLES.OWNER
    );

    assert.equal(
        Reflect.deleteProperty(owner, "name"),
        false
    );

    assert.equal(owner.name, ROLES.OWNER);
});