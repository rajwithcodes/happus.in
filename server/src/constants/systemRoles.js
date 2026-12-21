const { ROLES } = require("./roles");
const { ACCOUNT_TYPES } = require("./accountTypes");

const SYSTEM_ROLES = Object.freeze([
    {
        name: ROLES.OWNER,
        displayName: "Owner",
        description: "Restaurant ownership and highest approved administrative privileges.",
        accountType: ACCOUNT_TYPES.STAFF,
    },
    {
        name: ROLES.ADMIN,
        displayName: "Administrator",
        description: "Restaurant administration and operational management.",
        accountType: ACCOUNT_TYPES.STAFF,
    },
    {
        name: ROLES.MANAGER,
        displayName: "Manager",
        description: "Daily restaurant operations and staff supervision.",
        accountType: ACCOUNT_TYPES.STAFF,
    },
    {
        name: ROLES.CASHIER,
        displayName: "Cashier",
        description: "Billing, payments and cash register operations.",
        accountType: ACCOUNT_TYPES.STAFF,
    },
    {
        name: ROLES.WAITER,
        displayName: "Waiter",
        description: "Customer service, table management and order handling.",
        accountType: ACCOUNT_TYPES.STAFF,
    },
    {
        name: ROLES.KITCHEN_STAFF,
        displayName: "Kitchen Staff",
        description: "Kitchen order processing and food preparation management.",
        accountType: ACCOUNT_TYPES.STAFF,
    },
    {
        name: ROLES.INVENTORY_MANAGER,
        displayName: "Inventory Manager",
        description: "Inventory, stock movements, suppliers and purchase management.",
        accountType: ACCOUNT_TYPES.STAFF,
    },
    {
        name: ROLES.ACCOUNTANT,
        displayName: "Accountant",
        description: "Financial records, expenses and accounting operations.",
        accountType: ACCOUNT_TYPES.STAFF,
    },
    {
        name: ROLES.HR_MANAGER,
        displayName: "HR Manager",
        description: "Employee records, attendance, leave and payroll generation.",
        accountType: ACCOUNT_TYPES.STAFF,
    },
    {
        name: ROLES.CUSTOMER,
        displayName: "Customer",
        description: "Customer ordering, reservations and approved self-service operations.",
        accountType: ACCOUNT_TYPES.CUSTOMER,
    },
].map((role) => Object.freeze(role)));

module.exports = {
    SYSTEM_ROLES,
};