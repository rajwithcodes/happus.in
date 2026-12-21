class ApiError extends Error {
    constructor(
        statusCode,
        message = "Something went wrong",
        errors = [],
        code = "API_ERROR"
    ) {
        super(message);

        this.name = "ApiError";
        this.statusCode = statusCode;
        this.success = false;
        this.errors = errors;
        this.code = code;
        this.isOperational = true;

        Error.captureStackTrace(this, this.constructor);
    }
}

module.exports = ApiError;