// ==================================================
// ERP permission identifiers
// Must match the backend permission registry.
// ==================================================

export const ERP_PERMISSIONS = Object.freeze({

    // Overview
    DASHBOARD_VIEW: "dashboard.view",

    // Restaurant operations
    ORDERS_VIEW: "orders.view",
    KOT_VIEW: "kot.view",
    TABLES_VIEW: "tables.view",
    RESERVATIONS_VIEW: "reservations.view",

    // Billing and payments
    BILLS_VIEW: "bills.view",
    PAYMENTS_VIEW: "payments.view",
    REGISTER_VIEW: "register.view",

    // Menu management
    CATEGORIES_VIEW: "categories.view",
    MENU_VIEW: "menu.view",

    // Inventory and procurement
    INVENTORY_VIEW: "inventory.view",
    RECIPES_VIEW: "recipes.view",
    SUPPLIERS_VIEW: "suppliers.view",
    PURCHASES_VIEW: "purchases.view",

    // Customer management
    CUSTOMERS_VIEW: "customers.view",
    LOYALTY_VIEW: "loyalty.view",
    SUBSCRIPTIONS_VIEW: "subscriptions.view",

    // Human resources
    EMPLOYEES_VIEW: "employees.view",
    ATTENDANCE_VIEW: "attendance.view",
    LEAVES_VIEW: "leaves.view",
    PAYROLL_VIEW: "payroll.view",

    // Finance
    EXPENSES_VIEW: "expenses.view",
    FINANCE_VIEW: "finance.view",

    // Reports
    REPORTS_SALES_VIEW: "reports.sales.view",
    REPORTS_INVENTORY_VIEW: "reports.inventory.view",
    REPORTS_FINANCE_VIEW: "reports.finance.view",
    REPORTS_STAFF_VIEW: "reports.staff.view",

    // Administration
    USERS_VIEW: "users.view",
    ROLES_VIEW: "roles.view",
    SETTINGS_VIEW: "settings.view",
    AUDIT_LOGS_VIEW: "audit.logs.view",

    // Artificial intelligence
    AI_ASSISTANT_VIEW: "ai.assistant.view",

});