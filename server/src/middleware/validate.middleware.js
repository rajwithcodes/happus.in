const ApiError = require("../utils/ApiError");

const validate = (schema) => {
    return async (req, res, next) => {
        const result = await schema.safeParseAsync({
            body: req.body,
            query: req.query,
            params: req.params,
        });

        if (!result.success) {
            const errors = result.error.issues.map((issue) => ({
                field: issue.path.join("."),
                message: issue.message,
            }));

            return next(
                new ApiError(
                    400,
                    "Request validation failed",
                    errors,
                    "VALIDATION_ERROR"
                )
            );
        }

        req.validated = result.data;

        return next();
    };
};

module.exports = validate;