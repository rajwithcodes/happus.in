const { test } = require("node:test");
const assert = require("node:assert/strict");

const {
    validateSystemRoles,
} = require("../src/validators/systemRoles.validator");

const {
    SYSTEM_ROLES,
} = require("../src/constants/systemRoles");

const {
    ROLE_PERMISSIONS,
} = require("../src/constants/rolePermissions");

const {
    ROLES,
} = require("../src/constants/roles");

const {
    ACCOUNT_TYPES,
} = require("../src/constants/accountTypes");

const {
    PERMISSION_VALUES,
} = require("../src/constants/permissions");


// ==================================================
// Test helpers
// ==================================================

function createDefinitions() {
    return SYSTEM_ROLES.map((role) => ({
        ...role,
    }));
}


function createPermissionMappings() {
    return Object.fromEntries(
        Object.entries(ROLE_PERMISSIONS).map(
            ([role, permissions]) => [
                role,
                [...permissions],
            ]
        )
    );
}


function getDefinition(definitions, name) {
    const definition = definitions.find(
        (role) => role.name === name
    );

    assert.ok(definition);

    return definition;
}


// ==================================================
// Valid configurations
// ==================================================

test("Accepts the default system role configuration", () => {
    assert.equal(validateSystemRoles(), true);
});


test("Accepts valid cloned role definitions", () => {
    assert.equal(
        validateSystemRoles(createDefinitions()),
        true
    );
});


test("Accepts valid cloned permission mappings", () => {
    assert.equal(
        validateSystemRoles(
            createDefinitions(),
            createPermissionMappings()
        ),
        true
    );
});


test("Accepts role definitions in a different order", () => {
    const definitions = createDefinitions().reverse();

    assert.equal(
        validateSystemRoles(definitions),
        true
    );
});


test("Accepts permissions in a different order", () => {
    const mappings = createPermissionMappings();

    mappings[ROLES.OWNER].reverse();

    assert.equal(
        validateSystemRoles(
            createDefinitions(),
            mappings
        ),
        true
    );
});


// ==================================================
// Invalid definition containers
// ==================================================

for (const [label, value] of [
    ["null", null],
    ["object", {}],
    ["string", "invalid"],
    ["number", 123],
    ["boolean", true],
]) {
    test(`Rejects ${label} role definitions`, () => {
        assert.throws(
            () => validateSystemRoles(value),
            /System role definitions must be an array/
        );
    });
}


test("Rejects empty role definitions", () => {
    assert.throws(
        () => validateSystemRoles([]),
        /must include every predefined role/
    );
});


test("Rejects missing role definitions", () => {
    const definitions = createDefinitions();

    definitions.pop();

    assert.throws(
        () => validateSystemRoles(definitions),
        /must include every predefined role/
    );
});


test("Rejects additional role definitions", () => {
    const definitions = createDefinitions();

    definitions.push({
        ...definitions[0],
    });

    assert.throws(
        () => validateSystemRoles(definitions),
        /must include every predefined role/
    );
});


test("Rejects sparse role definitions", () => {
    const definitions = createDefinitions();

    delete definitions[0];

    assert.throws(
        () => validateSystemRoles(definitions),
        /Invalid system role definition/
    );
});


// ==================================================
// Invalid individual definitions
// ==================================================

for (const [label, value] of [
    ["null", null],
    ["string", "OWNER"],
    ["number", 123],
    ["boolean", false],
    ["array", []],
]) {
    test(`Rejects ${label} individual role definition`, () => {
        const definitions = createDefinitions();

        definitions[0] = value;

        assert.throws(
            () => validateSystemRoles(definitions),
            /Invalid system role definition/
        );
    });
}


test("Rejects unknown role identifiers", () => {
    const definitions = createDefinitions();

    definitions[0].name = "SUPER_ADMIN";

    assert.throws(
        () => validateSystemRoles(definitions),
        /Unregistered system role/
    );
});


test("Rejects missing role identifiers", () => {
    const definitions = createDefinitions();

    delete definitions[0].name;

    assert.throws(
        () => validateSystemRoles(definitions),
        /Unregistered system role/
    );
});


test("Rejects duplicate role identifiers", () => {
    const definitions = createDefinitions();

    definitions[1] = {
        ...definitions[0],
    };

    assert.throws(
        () => validateSystemRoles(definitions),
        /Duplicate system role/
    );
});


// ==================================================
// Display name validation
// ==================================================

for (const [label, value] of [
    ["missing", undefined],
    ["null", null],
    ["numeric", 123],
    ["empty", ""],
    ["too short", "A"],
    ["too long", "A".repeat(101)],
    ["whitespace only", "   "],
    ["leading whitespace", " Owner"],
    ["trailing whitespace", "Owner "],
]) {
    test(`Rejects ${label} display name`, () => {
        const definitions = createDefinitions();

        getDefinition(
            definitions,
            ROLES.OWNER
        ).displayName = value;

        assert.throws(
            () => validateSystemRoles(definitions),
            /Invalid display name for role/
        );
    });
}


test("Accepts minimum display name length", () => {
    const definitions = createDefinitions();

    definitions[0].displayName = "AB";

    assert.equal(
        validateSystemRoles(definitions),
        true
    );
});


test("Accepts maximum display name length", () => {
    const definitions = createDefinitions();

    definitions[0].displayName = "A".repeat(100);

    assert.equal(
        validateSystemRoles(definitions),
        true
    );
});


// ==================================================
// Description validation
// ==================================================

for (const [label, value] of [
    ["missing", undefined],
    ["null", null],
    ["numeric", 123],
    ["empty", ""],
    ["too long", "A".repeat(501)],
    ["whitespace only", "   "],
    ["leading whitespace", " Description"],
    ["trailing whitespace", "Description "],
]) {
    test(`Rejects ${label} description`, () => {
        const definitions = createDefinitions();

        definitions[0].description = value;

        assert.throws(
            () => validateSystemRoles(definitions),
            /Invalid description for role/
        );
    });
}


test("Accepts minimum description length", () => {
    const definitions = createDefinitions();

    definitions[0].description = "A";

    assert.equal(
        validateSystemRoles(definitions),
        true
    );
});


test("Accepts maximum description length", () => {
    const definitions = createDefinitions();

    definitions[0].description = "A".repeat(500);

    assert.equal(
        validateSystemRoles(definitions),
        true
    );
});


// ==================================================
// Account type isolation
// ==================================================

test("Rejects staff role assigned to customer account type", () => {
    const definitions = createDefinitions();

    getDefinition(
        definitions,
        ROLES.OWNER
    ).accountType = ACCOUNT_TYPES.CUSTOMER;

    assert.throws(
        () => validateSystemRoles(definitions),
        /Invalid account type for role/
    );
});


test("Rejects customer role assigned to staff account type", () => {
    const definitions = createDefinitions();

    getDefinition(
        definitions,
        ROLES.CUSTOMER
    ).accountType = ACCOUNT_TYPES.STAFF;

    assert.throws(
        () => validateSystemRoles(definitions),
        /Invalid account type for role/
    );
});


test("Rejects unknown account types", () => {
    const definitions = createDefinitions();

    definitions[0].accountType = "SUPER_USER";

    assert.throws(
        () => validateSystemRoles(definitions),
        /Invalid account type for role/
    );
});


test("Rejects missing account types", () => {
    const definitions = createDefinitions();

    delete definitions[0].accountType;

    assert.throws(
        () => validateSystemRoles(definitions),
        /Invalid account type for role/
    );
});


// ==================================================
// Permission mapping containers
// ==================================================

for (const [label, value] of [
    ["null", null],
    ["array", []],
    ["string", "invalid"],
    ["number", 123],
    ["boolean", false],
]) {
    test(`Rejects ${label} permission mappings`, () => {
        assert.throws(
            () => validateSystemRoles(
                createDefinitions(),
                value
            ),
            /Role permission mappings must be an object/
        );
    });
}


test("Rejects empty permission mappings", () => {
    assert.throws(
        () => validateSystemRoles(
            createDefinitions(),
            {}
        ),
        /Invalid role permission mapping configuration/
    );
});


test("Rejects missing role permission mapping", () => {
    const mappings = createPermissionMappings();

    delete mappings[ROLES.OWNER];

    assert.throws(
        () => validateSystemRoles(
            createDefinitions(),
            mappings
        ),
        /Invalid role permission mapping configuration/
    );
});


test("Rejects additional unauthorized role mappings", () => {
    const mappings = createPermissionMappings();

    mappings.SUPER_ADMIN = [
        ...mappings[ROLES.OWNER],
    ];

    assert.throws(
        () => validateSystemRoles(
            createDefinitions(),
            mappings
        ),
        /Invalid role permission mapping configuration/
    );
});


test("Rejects unknown mapping keys even with correct count", () => {
    const mappings = createPermissionMappings();

    mappings.UNKNOWN_ROLE = mappings[ROLES.OWNER];

    delete mappings[ROLES.OWNER];

    assert.throws(
        () => validateSystemRoles(
            createDefinitions(),
            mappings
        ),
        /Invalid role permission mapping configuration/
    );
});


test("Rejects inherited permission mappings", () => {
    const mappings = createPermissionMappings();

    const inheritedOwnerPermissions =
        mappings[ROLES.OWNER];

    delete mappings[ROLES.OWNER];

    Object.setPrototypeOf(mappings, {
        [ROLES.OWNER]: inheritedOwnerPermissions,
    });

    assert.throws(
        () => validateSystemRoles(
            createDefinitions(),
            mappings
        ),
        /Invalid role permission mapping configuration/
    );
});


// ==================================================
// Invalid permission arrays
// ==================================================

for (const [label, value] of [
    ["undefined", undefined],
    ["null", null],
    ["object", {}],
    ["string", "bills.view"],
    ["number", 123],
    ["empty", []],
]) {
    test(`Rejects ${label} role permission array`, () => {
        const mappings = createPermissionMappings();

        mappings[ROLES.OWNER] = value;

        assert.throws(
            () => validateSystemRoles(
                createDefinitions(),
                mappings
            ),
            /Invalid permissions for role/
        );
    });
}


test("Rejects oversized permission arrays", () => {
    const mappings = createPermissionMappings();

    mappings[ROLES.OWNER] = Array(
        PERMISSION_VALUES.length + 1
    ).fill(PERMISSION_VALUES[0]);

    assert.throws(
        () => validateSystemRoles(
            createDefinitions(),
            mappings
        ),
        /Invalid permissions for role/
    );
});


test("Rejects sparse permission arrays", () => {
    const mappings = createPermissionMappings();

    delete mappings[ROLES.OWNER][0];

    assert.throws(
        () => validateSystemRoles(
            createDefinitions(),
            mappings
        ),
        /Sparse permission array/
    );
});


test("Rejects inherited permission array elements", () => {
    const mappings = createPermissionMappings();

    const permissions = mappings[ROLES.OWNER];

    const originalPermission = permissions[0];

    delete permissions[0];

    const prototype = Object.create(Array.prototype);

    prototype[0] = originalPermission;

    Object.setPrototypeOf(
        permissions,
        prototype
    );

    assert.throws(
        () => validateSystemRoles(
            createDefinitions(),
            mappings
        ),
        /Sparse permission array/
    );
});


// ==================================================
// Invalid permission values
// ==================================================

for (const [label, value] of [
    ["unknown", "system.superadmin"],
    ["null", null],
    ["undefined", undefined],
    ["numeric", 123],
    ["object", {}],
    ["boolean", true],
]) {
    test(`Rejects ${label} permission value`, () => {
        const mappings = createPermissionMappings();

        mappings[ROLES.OWNER][0] = value;

        assert.throws(
            () => validateSystemRoles(
                createDefinitions(),
                mappings
            ),
            /Unregistered permission/
        );
    });
}


test("Rejects duplicate permissions", () => {
    const mappings = createPermissionMappings();

    mappings[ROLES.OWNER][1] =
        mappings[ROLES.OWNER][0];

    assert.throws(
        () => validateSystemRoles(
            createDefinitions(),
            mappings
        ),
        /Duplicate permission/
    );
});


test("Rejects incomplete permission mappings", () => {
    const mappings = createPermissionMappings();

    mappings[ROLES.OWNER].pop();

    assert.throws(
        () => validateSystemRoles(
            createDefinitions(),
            mappings
        ),
        /Incomplete permission mapping/
    );
});


// ==================================================
// Privilege escalation prevention
// ==================================================

for (const role of [
    ROLES.ADMIN,
    ROLES.MANAGER,
    ROLES.CASHIER,
    ROLES.WAITER,
    ROLES.KITCHEN_STAFF,
    ROLES.INVENTORY_MANAGER,
    ROLES.ACCOUNTANT,
    ROLES.HR_MANAGER,
    ROLES.CUSTOMER,
]) {
    test(`Rejects unauthorized permission escalation for ${role}`, () => {
        const mappings = createPermissionMappings();

        const approvedPermissions = new Set(
            ROLE_PERMISSIONS[role]
        );

        const unauthorizedPermission =
            PERMISSION_VALUES.find(
                (permission) =>
                    !approvedPermissions.has(permission)
            );

        assert.ok(unauthorizedPermission);

        mappings[role][0] =
            unauthorizedPermission;

        assert.throws(
            () => validateSystemRoles(
                createDefinitions(),
                mappings
            ),
            /Unauthorized permission/
        );
    });
}


test("Rejects staff permissions assigned to customer role", () => {
    const mappings = createPermissionMappings();

    mappings[ROLES.CUSTOMER][0] =
        "bills.create";

    assert.throws(
        () => validateSystemRoles(
            createDefinitions(),
            mappings
        ),
        /Unauthorized permission/
    );
});


// ==================================================
// Configuration immutability
// ==================================================

test("Does not mutate valid role definitions", () => {
    const definitions = createDefinitions();

    const original = structuredClone(definitions);

    validateSystemRoles(definitions);

    assert.deepEqual(
        definitions,
        original
    );
});


test("Does not mutate valid permission mappings", () => {
    const mappings = createPermissionMappings();

    const original = structuredClone(mappings);

    validateSystemRoles(
        createDefinitions(),
        mappings
    );

    assert.deepEqual(
        mappings,
        original
    );
});


test("Does not mutate configuration after validation failure", () => {
    const definitions = createDefinitions();

    const mappings = createPermissionMappings();

    mappings[ROLES.OWNER][0] = "invalid.permission";

    const originalDefinitions =
        structuredClone(definitions);

    const originalMappings =
        structuredClone(mappings);

    assert.throws(
        () => validateSystemRoles(
            definitions,
            mappings
        )
    );

    assert.deepEqual(
        definitions,
        originalDefinitions
    );

    assert.deepEqual(
        mappings,
        originalMappings
    );
});


test("Supports repeated validation without changing configuration", () => {
    for (let index = 0; index < 100; index++) {
        assert.equal(
            validateSystemRoles(),
            true
        );
    }
});