const PERMISSIONS = Object.freeze({
    // Dashboard
    DASHBOARD_VIEW: "dashboard.view",

    // Users
    USERS_VIEW: "users.view",
    USERS_CREATE: "users.create",
    USERS_UPDATE: "users.update",
    USERS_DEACTIVATE: "users.deactivate",

    // Roles and Permissions
    ROLES_VIEW: "roles.view",
    ROLES_MANAGE: "roles.manage",
    ROLES_ASSIGN: "roles.assign",

    // Menu Categories
    CATEGORIES_VIEW: "categories.view",
    CATEGORIES_CREATE: "categories.create",
    CATEGORIES_UPDATE: "categories.update",
    CATEGORIES_DELETE: "categories.delete",

    // Menu Items
    MENU_VIEW: "menu.view",
    MENU_CREATE: "menu.create",
    MENU_UPDATE: "menu.update",
    MENU_DELETE: "menu.delete",
    MENU_AVAILABILITY_UPDATE: "menu.availability.update",
    MENU_PRICE_UPDATE: "menu.price.update",

    // Orders
    ORDERS_VIEW: "orders.view",
    ORDERS_CREATE: "orders.create",
    ORDERS_UPDATE: "orders.update",
    ORDERS_CANCEL: "orders.cancel",
    ORDERS_STATUS_UPDATE: "orders.status.update",

    // Kitchen and KOT
    KOT_VIEW: "kot.view",
    KOT_CREATE: "kot.create",
    KOT_STATUS_UPDATE: "kot.status.update",
    KOT_CANCEL: "kot.cancel",

    // Tables
    TABLES_VIEW: "tables.view",
    TABLES_CREATE: "tables.create",
    TABLES_UPDATE: "tables.update",
    TABLES_DELETE: "tables.delete",
    TABLES_ASSIGN: "tables.assign",
    TABLES_TRANSFER: "tables.transfer",
    TABLES_MERGE: "tables.merge",

    // Reservations
    RESERVATIONS_VIEW: "reservations.view",
    RESERVATIONS_CREATE: "reservations.create",
    RESERVATIONS_UPDATE: "reservations.update",
    RESERVATIONS_CANCEL: "reservations.cancel",

    // Billing
    BILLS_VIEW: "bills.view",
    BILLS_CREATE: "bills.create",
    BILLS_UPDATE: "bills.update",
    BILLS_CANCEL: "bills.cancel",
    BILLS_PRINT: "bills.print",
    BILLS_DISCOUNT_APPLY: "bills.discount.apply",
    BILLS_PAID_CORRECT: "bills.paid.correct",
    BILLS_EDIT_HISTORY_VIEW: "bills.edit.history.view",

    // Payments
    PAYMENTS_VIEW: "payments.view",
    PAYMENTS_CREATE: "payments.create",
    PAYMENTS_REFUND: "payments.refund",

    // Cash Register
    REGISTER_VIEW: "register.view",
    REGISTER_OPEN: "register.open",
    REGISTER_CLOSE: "register.close",

    // Inventory
    INVENTORY_VIEW: "inventory.view",
    INVENTORY_CREATE: "inventory.create",
    INVENTORY_UPDATE: "inventory.update",
    INVENTORY_ADJUST: "inventory.adjust",
    INVENTORY_WASTAGE_RECORD: "inventory.wastage.record",

    // Recipes
    RECIPES_VIEW: "recipes.view",
    RECIPES_MANAGE: "recipes.manage",

    // Suppliers
    SUPPLIERS_VIEW: "suppliers.view",
    SUPPLIERS_CREATE: "suppliers.create",
    SUPPLIERS_UPDATE: "suppliers.update",

    // Purchases
    PURCHASES_VIEW: "purchases.view",
    PURCHASES_CREATE: "purchases.create",
    PURCHASES_UPDATE: "purchases.update",
    PURCHASES_APPROVE: "purchases.approve",
    PURCHASES_CANCEL: "purchases.cancel",

    // Customers
    CUSTOMERS_VIEW: "customers.view",
    CUSTOMERS_CREATE: "customers.create",
    CUSTOMERS_UPDATE: "customers.update",
    CUSTOMERS_EXPORT: "customers.export",

    // Loyalty
    LOYALTY_VIEW: "loyalty.view",
    LOYALTY_MANAGE: "loyalty.manage",
    LOYALTY_ADJUST: "loyalty.adjust",

    // Employees
    EMPLOYEES_VIEW: "employees.view",
    EMPLOYEES_CREATE: "employees.create",
    EMPLOYEES_UPDATE: "employees.update",
    EMPLOYEES_DEACTIVATE: "employees.deactivate",

    // Attendance
    ATTENDANCE_VIEW: "attendance.view",
    ATTENDANCE_MARK: "attendance.mark",
    ATTENDANCE_CORRECT: "attendance.correct",
    ATTENDANCE_APPROVE: "attendance.approve",

    // Leave Management
    LEAVES_VIEW: "leaves.view",
    LEAVES_MANAGE: "leaves.manage",
    LEAVES_APPROVE: "leaves.approve",

    // Payroll
    PAYROLL_VIEW: "payroll.view",
    PAYROLL_GENERATE: "payroll.generate",
    PAYROLL_APPROVE: "payroll.approve",
    PAYROLL_PROCESS: "payroll.process",

    // Expenses
    EXPENSES_VIEW: "expenses.view",
    EXPENSES_CREATE: "expenses.create",
    EXPENSES_UPDATE: "expenses.update",
    EXPENSES_APPROVE: "expenses.approve",
    EXPENSES_CANCEL: "expenses.cancel",

    // Finance
    FINANCE_VIEW: "finance.view",
    FINANCE_MANAGE: "finance.manage",

    // Reports
    REPORTS_SALES_VIEW: "reports.sales.view",
    REPORTS_INVENTORY_VIEW: "reports.inventory.view",
    REPORTS_FINANCE_VIEW: "reports.finance.view",
    REPORTS_STAFF_VIEW: "reports.staff.view",
    REPORTS_EXPORT: "reports.export",

    // Diet Subscriptions
    SUBSCRIPTIONS_VIEW: "subscriptions.view",
    SUBSCRIPTIONS_MANAGE: "subscriptions.manage",

    // Settings
    SETTINGS_VIEW: "settings.view",
    SETTINGS_UPDATE: "settings.update",

    // Audit Logs
    AUDIT_LOGS_VIEW: "audit.logs.view",

    // AI Assistant
    AI_ASSISTANT_VIEW: "ai.assistant.view",
    AI_ASSISTANT_MANAGE: "ai.assistant.manage",

    // Customer Self-Service
    PROFILE_SELF_VIEW: "profile.self.view",
    PROFILE_SELF_UPDATE: "profile.self.update",

    ORDERS_SELF_VIEW: "orders.self.view",
    ORDERS_SELF_CREATE: "orders.self.create",
    ORDERS_SELF_CANCEL: "orders.self.cancel",

    RESERVATIONS_SELF_VIEW: "reservations.self.view",
    RESERVATIONS_SELF_CREATE: "reservations.self.create",
    RESERVATIONS_SELF_CANCEL: "reservations.self.cancel",

    LOYALTY_SELF_VIEW: "loyalty.self.view",

    SUBSCRIPTIONS_SELF_VIEW: "subscriptions.self.view",
    SUBSCRIPTIONS_SELF_CREATE: "subscriptions.self.create",
    SUBSCRIPTIONS_SELF_CANCEL: "subscriptions.self.cancel",
});

const PERMISSION_VALUES = Object.freeze(
    Object.values(PERMISSIONS)
);

module.exports = {
    PERMISSIONS,
    PERMISSION_VALUES,
};