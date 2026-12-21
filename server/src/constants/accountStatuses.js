const ACCOUNT_STATUSES = Object.freeze({
    PENDING: "PENDING",
    ACTIVE: "ACTIVE",
    SUSPENDED: "SUSPENDED",
    DEACTIVATED: "DEACTIVATED",
});

const ACCOUNT_STATUS_VALUES = Object.freeze(
    Object.values(ACCOUNT_STATUSES)
);

module.exports = {
    ACCOUNT_STATUSES,
    ACCOUNT_STATUS_VALUES,
};