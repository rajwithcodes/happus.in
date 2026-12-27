import {
    LayoutDashboard,
    ShoppingBag,
    CookingPot,
    Armchair,
    CalendarDays,
    Receipt,
    CreditCard,
    Wallet,
    UtensilsCrossed,
    Layers,
    Package,
    BookOpen,
    Truck,
    ShoppingCart,
    Users,
    Gift,
    CalendarCheck,
    Contact,
    Fingerprint,
    CalendarOff,
    Banknote,
    ReceiptText,
    Landmark,
    ChartNoAxesCombined,
    UserCog,
    ShieldCheck,
    ClipboardList,
    Settings,
    Bot,
} from "lucide-react";

import { ERP_PERMISSIONS as P } from "../constants/permissions.js";


// ==================================================
// Navigation item factory
// ==================================================

function createItem({
    id,
    label,
    path,
    icon,
    permissions,
    enabled = false,
    permissionMode = "all",
}) {

    return Object.freeze({

        id,
        label,
        path,
        icon,

        permissions: Object.freeze([...permissions]),

        permissionMode,
        enabled,

    });

}


// ==================================================
// Navigation group factory
// ==================================================

function createGroup(id, label, items) {

    return Object.freeze({

        id,
        label,

        items: Object.freeze(items),

    });

}


// ==================================================
// Centralized ERP navigation configuration
// ==================================================

export const ERP_NAVIGATION = Object.freeze([

    // ==============================================
    // Overview
    // ==============================================

    createGroup("overview", "Overview", [

        createItem({

            id: "dashboard",
            label: "Dashboard",
            path: "/erp/dashboard",
            icon: LayoutDashboard,
            permissions: [P.DASHBOARD_VIEW],
            enabled: true,

        }),

    ]),


    // ==============================================
    // Restaurant operations
    // ==============================================

    createGroup("operations", "Restaurant Operations", [

        createItem({
            id: "orders",
            label: "Orders",
            path: "/erp/orders",
            icon: ShoppingBag,
            permissions: [P.ORDERS_VIEW],
        }),

        createItem({
            id: "kitchen",
            label: "Kitchen & KOT",
            path: "/erp/kitchen",
            icon: CookingPot,
            permissions: [P.KOT_VIEW],
        }),

        createItem({
            id: "tables",
            label: "Tables",
            path: "/erp/tables",
            icon: Armchair,
            permissions: [P.TABLES_VIEW],
        }),

        createItem({
            id: "reservations",
            label: "Reservations",
            path: "/erp/reservations",
            icon: CalendarDays,
            permissions: [P.RESERVATIONS_VIEW],
        }),

    ]),


    // ==============================================
    // Billing and payments
    // ==============================================

    createGroup("billing", "Billing & Payments", [

        createItem({
            id: "billing",
            label: "POS & Billing",
            path: "/erp/billing",
            icon: Receipt,
            permissions: [P.BILLS_VIEW],
        }),

        createItem({
            id: "payments",
            label: "Payments",
            path: "/erp/payments",
            icon: CreditCard,
            permissions: [P.PAYMENTS_VIEW],
        }),

        createItem({
            id: "cash-register",
            label: "Cash Register",
            path: "/erp/cash-register",
            icon: Wallet,
            permissions: [P.REGISTER_VIEW],
        }),

    ]),


    // ==============================================
    // Menu management
    // ==============================================

    createGroup("menu", "Menu Management", [

        createItem({
            id: "menu-items",
            label: "Menu Items",
            path: "/erp/menu",
            icon: UtensilsCrossed,
            permissions: [P.MENU_VIEW],
        }),

        createItem({
            id: "categories",
            label: "Categories",
            path: "/erp/categories",
            icon: Layers,
            permissions: [P.CATEGORIES_VIEW],
        }),

    ]),


    // ==============================================
    // Inventory and procurement
    // ==============================================

    createGroup("inventory", "Inventory & Procurement", [

        createItem({
            id: "inventory",
            label: "Inventory",
            path: "/erp/inventory",
            icon: Package,
            permissions: [P.INVENTORY_VIEW],
        }),

        createItem({
            id: "recipes",
            label: "Recipes",
            path: "/erp/recipes",
            icon: BookOpen,
            permissions: [P.RECIPES_VIEW],
        }),

        createItem({
            id: "suppliers",
            label: "Suppliers",
            path: "/erp/suppliers",
            icon: Truck,
            permissions: [P.SUPPLIERS_VIEW],
        }),

        createItem({
            id: "purchases",
            label: "Purchases",
            path: "/erp/purchases",
            icon: ShoppingCart,
            permissions: [P.PURCHASES_VIEW],
        }),

    ]),


    // ==============================================
    // Customer management
    // ==============================================

    createGroup("customers", "Customer Management", [

        createItem({
            id: "customers",
            label: "Customers",
            path: "/erp/customers",
            icon: Users,
            permissions: [P.CUSTOMERS_VIEW],
        }),

        createItem({
            id: "loyalty",
            label: "Loyalty & Rewards",
            path: "/erp/loyalty",
            icon: Gift,
            permissions: [P.LOYALTY_VIEW],
        }),

        createItem({
            id: "subscriptions",
            label: "Diet Subscriptions",
            path: "/erp/subscriptions",
            icon: CalendarCheck,
            permissions: [P.SUBSCRIPTIONS_VIEW],
        }),

    ]),


    // ==============================================
    // Human resources
    // ==============================================

    createGroup("human-resources", "Human Resources", [

        createItem({
            id: "employees",
            label: "Employees",
            path: "/erp/employees",
            icon: Contact,
            permissions: [P.EMPLOYEES_VIEW],
        }),

        createItem({
            id: "attendance",
            label: "Attendance",
            path: "/erp/attendance",
            icon: Fingerprint,
            permissions: [P.ATTENDANCE_VIEW],
        }),

        createItem({
            id: "leaves",
            label: "Leaves",
            path: "/erp/leaves",
            icon: CalendarOff,
            permissions: [P.LEAVES_VIEW],
        }),

        createItem({
            id: "payroll",
            label: "Payroll",
            path: "/erp/payroll",
            icon: Banknote,
            permissions: [P.PAYROLL_VIEW],
        }),

    ]),


    // ==============================================
    // Finance and analytics
    // ==============================================

    createGroup("finance", "Finance & Analytics", [

        createItem({
            id: "expenses",
            label: "Expenses",
            path: "/erp/expenses",
            icon: ReceiptText,
            permissions: [P.EXPENSES_VIEW],
        }),

        createItem({
            id: "finance",
            label: "Finance",
            path: "/erp/finance",
            icon: Landmark,
            permissions: [P.FINANCE_VIEW],
        }),

        createItem({

            id: "reports",
            label: "Reports",
            path: "/erp/reports",
            icon: ChartNoAxesCombined,

            permissions: [
                P.REPORTS_SALES_VIEW,
                P.REPORTS_INVENTORY_VIEW,
                P.REPORTS_FINANCE_VIEW,
                P.REPORTS_STAFF_VIEW,
            ],

            permissionMode: "any",

        }),

    ]),


    // ==============================================
    // Administration
    // ==============================================

    createGroup("administration", "Administration", [

        createItem({
            id: "users",
            label: "User Management",
            path: "/erp/users",
            icon: UserCog,
            permissions: [P.USERS_VIEW],
        }),

        createItem({
            id: "roles",
            label: "Roles & Permissions",
            path: "/erp/roles",
            icon: ShieldCheck,
            permissions: [P.ROLES_VIEW],
        }),

        createItem({
            id: "audit-logs",
            label: "Audit Logs",
            path: "/erp/audit-logs",
            icon: ClipboardList,
            permissions: [P.AUDIT_LOGS_VIEW],
        }),

        createItem({
            id: "settings",
            label: "Settings",
            path: "/erp/settings",
            icon: Settings,
            permissions: [P.SETTINGS_VIEW],
        }),

    ]),


    // ==============================================
    // Artificial intelligence
    // ==============================================

    createGroup("intelligence", "Intelligence", [

        createItem({
            id: "ai-assistant",
            label: "AI Assistant",
            path: "/erp/ai-assistant",
            icon: Bot,
            permissions: [P.AI_ASSISTANT_VIEW],
        }),

    ]),

]);