const crypto = require("node:crypto");

function createSlug(value) {
    const normalized = String(value)
        .normalize("NFKD")
        .replace(/[\u0300-\u036f]/g, "")
        .toLowerCase()
        .trim()
        .replace(/[^a-z0-9]+/g, "-")
        .replace(/^-+|-+$/g, "")
        .slice(0, 120)
        .replace(/-+$/g, "");

    const suffix = crypto.randomBytes(8).toString("hex");

    return `${normalized || "category"}-${suffix}`;
}

module.exports = {
    createSlug,
};