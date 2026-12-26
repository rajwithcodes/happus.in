const rawApiBaseUrl =
    import.meta.env.VITE_API_BASE_URL?.trim();

if (!rawApiBaseUrl) {
    throw new Error(
        "Missing VITE_API_BASE_URL environment variable."
    );
}

let apiUrl;

try {
    apiUrl = new URL(rawApiBaseUrl);
} catch {
    throw new Error(
        "Invalid VITE_API_BASE_URL environment variable."
    );
}

if (
    !["http:", "https:"].includes(apiUrl.protocol) ||
    apiUrl.username ||
    apiUrl.password ||
    apiUrl.search ||
    apiUrl.hash ||
    apiUrl.pathname.replace(/\/+$/, "") !== "/api"
) {
    throw new Error(
        "Invalid API base URL configuration."
    );
}

if (
    import.meta.env.PROD &&
    apiUrl.protocol !== "https:"
) {
    throw new Error(
        "Production API must use HTTPS."
    );
}

export const env = Object.freeze({

    API_BASE_URL: apiUrl.href.replace(/\/+$/, ""),

    API_TIMEOUT: 15000,

    IS_DEVELOPMENT: import.meta.env.DEV,

    IS_PRODUCTION: import.meta.env.PROD,

});