const ROLES = Object.freeze({
    OWNER: "OWNER",
    ADMIN: "ADMIN",
    MANAGER: "MANAGER",
    CASHIER: "CASHIER",
    WAITER: "WAITER",
    KITCHEN_STAFF: "KITCHEN_STAFF",
    INVENTORY_MANAGER: "INVENTORY_MANAGER",
    ACCOUNTANT: "ACCOUNTANT",
    HR_MANAGER: "HR_MANAGER",
    CUSTOMER: "CUSTOMER",
});

const ROLE_VALUES = Object.freeze(
    Object.values(ROLES)
);

const STAFF_ROLES = Object.freeze(
    ROLE_VALUES.filter(
        (role) => role !== ROLES.CUSTOMER
    )
);

module.exports = {
    ROLES,
    ROLE_VALUES,
    STAFF_ROLES,
};