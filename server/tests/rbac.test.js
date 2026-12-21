const { test } = require("node:test");
const assert = require("node:assert/strict");

const {
    ROLES,
    ROLE_VALUES,
    STAFF_ROLES,
} = require("../src/constants/roles");

const {
    PERMISSIONS: P,
    PERMISSION_VALUES,
} = require("../src/constants/permissions");

const {
    ROLE_PERMISSIONS,
} = require("../src/constants/rolePermissions");

const OWNER_ONLY_PERMISSIONS = [
    P.ROLES_MANAGE,
    P.ROLES_ASSIGN,
    P.PAYROLL_APPROVE,
    P.PAYROLL_PROCESS,
];

const CUSTOMER_ALLOWED_PERMISSIONS = [
    P.CATEGORIES_VIEW,
    P.MENU_VIEW,

    P.PROFILE_SELF_VIEW,
    P.PROFILE_SELF_UPDATE,

    P.ORDERS_SELF_VIEW,
    P.ORDERS_SELF_CREATE,
    P.ORDERS_SELF_CANCEL,

    P.RESERVATIONS_SELF_VIEW,
    P.RESERVATIONS_SELF_CREATE,
    P.RESERVATIONS_SELF_CANCEL,

    P.LOYALTY_SELF_VIEW,

    P.SUBSCRIPTIONS_SELF_VIEW,
    P.SUBSCRIPTIONS_SELF_CREATE,
    P.SUBSCRIPTIONS_SELF_CANCEL,
];

const hasPermission = (role, permission) =>
    ROLE_PERMISSIONS[role].includes(permission);

// Role constants

test("RBAC defines ten predefined roles", () => {
    assert.equal(ROLE_VALUES.length, 10);
});

test("Role constants contain no duplicates", () => {
    assert.equal(
        new Set(ROLE_VALUES).size,
        ROLE_VALUES.length
    );
});

test("Role constants are immutable", () => {
    assert.ok(Object.isFrozen(ROLES));
    assert.ok(Object.isFrozen(ROLE_VALUES));
    assert.ok(Object.isFrozen(STAFF_ROLES));
});

test("RBAC defines nine staff roles", () => {
    assert.equal(STAFF_ROLES.length, 9);
});

test("Customer is not a staff role", () => {
    assert.equal(
        STAFF_ROLES.includes(ROLES.CUSTOMER),
        false
    );
});

// Permission constants

test("Permission constants contain no duplicates", () => {
    assert.equal(
        new Set(PERMISSION_VALUES).size,
        PERMISSION_VALUES.length
    );
});

test("Permission constants are immutable", () => {
    assert.ok(Object.isFrozen(P));
    assert.ok(Object.isFrozen(PERMISSION_VALUES));
});

test("Permission values follow valid naming format", () => {
    for (const permission of PERMISSION_VALUES) {
        assert.match(
            permission,
            /^[a-z]+(?:\.[a-z]+)+$/
        );
    }
});

// Permission mapping

test("Every predefined role has a permission mapping", () => {
    assert.deepEqual(
        Object.keys(ROLE_PERMISSIONS).sort(),
        [...ROLE_VALUES].sort()
    );
});

test("Role permission mapping is immutable", () => {
    assert.ok(Object.isFrozen(ROLE_PERMISSIONS));
});

test("Every role permission array is immutable", () => {
    for (const permissions of Object.values(
        ROLE_PERMISSIONS
    )) {
        assert.ok(Object.isFrozen(permissions));
    }
});

test("Every role has at least one permission", () => {
    for (const [role, permissions] of Object.entries(
        ROLE_PERMISSIONS
    )) {
        assert.ok(permissions.length > 0, role);
    }
});

test("Every assigned permission is registered", () => {
    for (const [role, permissions] of Object.entries(
        ROLE_PERMISSIONS
    )) {
        for (const permission of permissions) {
            assert.ok(
                PERMISSION_VALUES.includes(permission),
                `${role}: Invalid permission ${permission}`
            );
        }
    }
});

test("Role mappings contain no duplicate permissions", () => {
    for (const [role, permissions] of Object.entries(
        ROLE_PERMISSIONS
    )) {
        assert.equal(
            new Set(permissions).size,
            permissions.length,
            role
        );
    }
});

// Owner and Admin restrictions

test("Owner has 108 approved permissions", () => {
    assert.equal(
        ROLE_PERMISSIONS[ROLES.OWNER].length,
        108
    );
});

test("Admin has 104 approved permissions", () => {
    assert.equal(
        ROLE_PERMISSIONS[ROLES.ADMIN].length,
        104
    );
});

test("Owner and Admin use separate permission arrays", () => {
    assert.notEqual(
        ROLE_PERMISSIONS[ROLES.OWNER],
        ROLE_PERMISSIONS[ROLES.ADMIN]
    );
});

test("Owner has all owner-only permissions", () => {
    for (const permission of OWNER_ONLY_PERMISSIONS) {
        assert.ok(
            hasPermission(ROLES.OWNER, permission)
        );
    }
});

test("Admin cannot access owner-only permissions", () => {
    for (const permission of OWNER_ONLY_PERMISSIONS) {
        assert.equal(
            hasPermission(ROLES.ADMIN, permission),
            false
        );
    }
});

test("Non-owner roles cannot access owner-only permissions", () => {
    for (const role of ROLE_VALUES) {
        if (role === ROLES.OWNER) continue;

        for (const permission of OWNER_ONLY_PERMISSIONS) {
            assert.equal(
                hasPermission(role, permission),
                false,
                `${role}: Unauthorized ${permission}`
            );
        }
    }
});

// Customer isolation

test("Customer has only explicitly approved permissions", () => {
    assert.deepEqual(
        [...ROLE_PERMISSIONS[ROLES.CUSTOMER]].sort(),
        [...CUSTOMER_ALLOWED_PERMISSIONS].sort()
    );
});

test("Staff roles do not receive customer self-service permissions", () => {
    for (const role of STAFF_ROLES) {
        for (const permission of ROLE_PERMISSIONS[role]) {
            assert.equal(
                permission.includes(".self."),
                false,
                `${role}: Unexpected ${permission}`
            );
        }
    }
});

test("Customer cannot access internal financial operations", () => {
    const restricted = [
        P.BILLS_VIEW,
        P.BILLS_CREATE,
        P.PAYMENTS_VIEW,
        P.PAYMENTS_REFUND,
        P.FINANCE_VIEW,
        P.FINANCE_MANAGE,
        P.PAYROLL_VIEW,
        P.REPORTS_FINANCE_VIEW,
    ];

    for (const permission of restricted) {
        assert.equal(
            hasPermission(ROLES.CUSTOMER, permission),
            false
        );
    }
});

// Billing security

test("Only Owner and Admin can correct paid bills", () => {
    for (const role of ROLE_VALUES) {
        assert.equal(
            hasPermission(role, P.BILLS_PAID_CORRECT),
            [ROLES.OWNER, ROLES.ADMIN].includes(role)
        );
    }
});

test("Only Owner and Admin can cancel bills", () => {
    for (const role of ROLE_VALUES) {
        assert.equal(
            hasPermission(role, P.BILLS_CANCEL),
            [ROLES.OWNER, ROLES.ADMIN].includes(role)
        );
    }
});

test("Only Owner and Admin can issue refunds", () => {
    for (const role of ROLE_VALUES) {
        assert.equal(
            hasPermission(role, P.PAYMENTS_REFUND),
            [ROLES.OWNER, ROLES.ADMIN].includes(role)
        );
    }
});

test("Only Owner and Admin can view bill edit history", () => {
    for (const role of ROLE_VALUES) {
        assert.equal(
            hasPermission(role, P.BILLS_EDIT_HISTORY_VIEW),
            [ROLES.OWNER, ROLES.ADMIN].includes(role)
        );
    }
});

test("Approved billing roles can update unpaid bills", () => {
    const allowedRoles = [
        ROLES.OWNER,
        ROLES.ADMIN,
        ROLES.MANAGER,
        ROLES.CASHIER,
    ];

    for (const role of ROLE_VALUES) {
        assert.equal(
            hasPermission(role, P.BILLS_UPDATE),
            allowedRoles.includes(role)
        );
    }
});

// Operational permissions

test("Cashier has billing and payment permissions", () => {
    const required = [
        P.BILLS_VIEW,
        P.BILLS_CREATE,
        P.BILLS_PRINT,
        P.PAYMENTS_CREATE,
        P.REGISTER_OPEN,
        P.REGISTER_CLOSE,
    ];

    for (const permission of required) {
        assert.ok(
            hasPermission(ROLES.CASHIER, permission)
        );
    }
});

test("Waiter has order and table permissions", () => {
    const required = [
        P.ORDERS_CREATE,
        P.ORDERS_UPDATE,
        P.KOT_CREATE,
        P.TABLES_ASSIGN,
        P.TABLES_TRANSFER,
    ];

    for (const permission of required) {
        assert.ok(
            hasPermission(ROLES.WAITER, permission)
        );
    }
});

test("Kitchen staff has kitchen operation permissions", () => {
    const required = [
        P.KOT_VIEW,
        P.KOT_STATUS_UPDATE,
        P.MENU_AVAILABILITY_UPDATE,
        P.RECIPES_VIEW,
    ];

    for (const permission of required) {
        assert.ok(
            hasPermission(ROLES.KITCHEN_STAFF, permission)
        );
    }
});

test("Inventory manager has inventory permissions", () => {
    const required = [
        P.INVENTORY_VIEW,
        P.INVENTORY_CREATE,
        P.INVENTORY_UPDATE,
        P.INVENTORY_ADJUST,
        P.PURCHASES_CREATE,
    ];

    for (const permission of required) {
        assert.ok(
            hasPermission(
                ROLES.INVENTORY_MANAGER,
                permission
            )
        );
    }
});

test("Accountant has finance permissions", () => {
    const required = [
        P.FINANCE_VIEW,
        P.FINANCE_MANAGE,
        P.REPORTS_FINANCE_VIEW,
        P.REPORTS_EXPORT,
    ];

    for (const permission of required) {
        assert.ok(
            hasPermission(ROLES.ACCOUNTANT, permission)
        );
    }
});

test("HR manager has employee and payroll generation permissions", () => {
    const required = [
        P.EMPLOYEES_VIEW,
        P.EMPLOYEES_CREATE,
        P.ATTENDANCE_VIEW,
        P.ATTENDANCE_CORRECT,
        P.LEAVES_MANAGE,
        P.PAYROLL_GENERATE,
    ];

    for (const permission of required) {
        assert.ok(
            hasPermission(ROLES.HR_MANAGER, permission)
        );
    }
});