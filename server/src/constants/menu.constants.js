const FOOD_TYPES = Object.freeze({
    VEG: "VEG",
    NON_VEG: "NON_VEG",
    EGG: "EGG",
});

const MENU_STATUS = Object.freeze({
    DRAFT: "DRAFT",
    ACTIVE: "ACTIVE",
    ARCHIVED: "ARCHIVED",
});

const SALES_CHANNELS = Object.freeze({
    DINE_IN: "DINE_IN",
    TAKEAWAY: "TAKEAWAY",
    DELIVERY: "DELIVERY",
});

const MENU_LIMITS = Object.freeze({
    MAX_NAME_LENGTH: 120,
    MAX_DESCRIPTION_LENGTH: 2000,
    MAX_VARIANTS: 20,
    MAX_IMAGES: 8,
    MAX_PRICE_PAISE: 10000000,
    MAX_SORT_ORDER: 100000,
    MAX_PREPARATION_MINUTES: 1440,
});

module.exports = {
    FOOD_TYPES,
    MENU_STATUS,
    SALES_CHANNELS,
    MENU_LIMITS,
};