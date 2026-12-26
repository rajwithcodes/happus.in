import axios from "axios";

import { env } from "../config/env";


// ==================================================
// HTTP methods that do not require CSRF header
// ==================================================

const SAFE_METHODS = new Set([
    "GET",
    "HEAD",
    "OPTIONS",
]);


// ==================================================
// Centralized Axios instance
// ==================================================

const apiClient = axios.create({

    baseURL: env.API_BASE_URL,

    timeout: env.API_TIMEOUT,

    withCredentials: true,

    allowAbsoluteUrls: false,

    headers: {
        Accept: "application/json",
    },

});


// ==================================================
// Request interceptor
// ==================================================

apiClient.interceptors.request.use(

    (config) => {

        const method = (
            config.method || "GET"
        ).toUpperCase();


        // Prevent requests from overriding the API destination.

        config.baseURL = env.API_BASE_URL;

        config.allowAbsoluteUrls = false;

        config.withCredentials = true;


        // Attach CSRF protection to unsafe requests.

        if (!SAFE_METHODS.has(method)) {

            config.headers.set(
                "X-CSRF-Protection",
                "1"
            );
        }


        return config;
    },

    (error) => Promise.reject(error)

);


// ==================================================
// Export API client
// ==================================================

export default apiClient;