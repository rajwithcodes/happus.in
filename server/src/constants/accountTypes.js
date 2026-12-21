const ACCOUNT_TYPES = Object.freeze({
    STAFF: "STAFF",
    CUSTOMER: "CUSTOMER",
});

const ACCOUNT_TYPE_VALUES = Object.freeze(
    Object.values(ACCOUNT_TYPES)
);

module.exports = {
    ACCOUNT_TYPES,
    ACCOUNT_TYPE_VALUES,
};