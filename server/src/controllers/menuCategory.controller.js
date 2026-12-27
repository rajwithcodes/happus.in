const ApiResponse = require(
    "../utils/ApiResponse"
);

const categoryService = require(
    "../services/menuCategory.service"
);

async function createCategory(req, res) {
    const category =
        await categoryService.createCategory(
            req.validated.body,
            req.auth.userId
        );

    return res.status(201).json(
        new ApiResponse(
            201,
            category,
            "Category created successfully"
        )
    );
}

async function listCategories(req, res) {
    const result =
        await categoryService.listCategories(
            req.validated.query
        );

    return res.status(200).json(
        new ApiResponse(
            200,
            result,
            "Categories retrieved successfully"
        )
    );
}

async function getCategory(req, res) {
    const category =
        await categoryService.getCategory(
            req.validated.params.id
        );

    return res.status(200).json(
        new ApiResponse(
            200,
            category,
            "Category retrieved successfully"
        )
    );
}

async function updateCategory(req, res) {
    const category =
        await categoryService.updateCategory(
            req.validated.params.id,
            req.validated.body,
            req.auth.userId
        );

    return res.status(200).json(
        new ApiResponse(
            200,
            category,
            "Category updated successfully"
        )
    );
}

function createStatusHandler(action, message) {
    return async function statusHandler(req, res) {
        const category =
            await categoryService.changeCategoryStatus({
                id: req.validated.params.id,
                version: req.validated.body.version,
                actorId: req.auth.userId,
                action,
            });

        return res.status(200).json(
            new ApiResponse(
                200,
                category,
                message
            )
        );
    };
}

const publishCategory = createStatusHandler(
    "publish",
    "Category published successfully"
);

const unpublishCategory = createStatusHandler(
    "unpublish",
    "Category unpublished successfully"
);

const archiveCategory = createStatusHandler(
    "archive",
    "Category archived successfully"
);

const restoreCategory = createStatusHandler(
    "restore",
    "Category restored successfully"
);

module.exports = {
    createCategory,
    listCategories,
    getCategory,
    updateCategory,
    publishCategory,
    unpublishCategory,
    archiveCategory,
    restoreCategory,
};