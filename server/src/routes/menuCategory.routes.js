const express = require("express");

const {
    authenticate,
} = require("../middleware/auth.middleware");

const {
    requirePermission,
    requireAccountType,
} = require("../middleware/authorization.middleware");

const validate = require(
    "../middleware/validate.middleware"
);

const {
    ACCOUNT_TYPES,
} = require("../constants/accountTypes");

const {
    PERMISSIONS: P,
} = require("../constants/permissions");

const {
    createCategorySchema,
    listCategoriesSchema,
    updateCategorySchema,
    categoryActionSchema,
    menuIdSchema,
} = require("../validators/menuCategory.validator");

const {
    createCategory,
    listCategories,
    getCategory,
    updateCategory,
    publishCategory,
    unpublishCategory,
    archiveCategory,
    restoreCategory,
} = require("../controllers/menuCategory.controller");

const router = express.Router();

router.use((req, res, next) => {
    res.setHeader("Cache-Control", "no-store");
    next();
});

router.use(
    authenticate,
    requireAccountType(ACCOUNT_TYPES.STAFF)
);

router.get(
    "/",
    requirePermission(P.CATEGORIES_VIEW),
    validate(listCategoriesSchema),
    listCategories
);

router.get(
    "/:id",
    requirePermission(P.CATEGORIES_VIEW),
    validate(menuIdSchema),
    getCategory
);

router.post(
    "/",
    requirePermission(P.CATEGORIES_CREATE),
    validate(createCategorySchema),
    createCategory
);

router.patch(
    "/:id",
    requirePermission(P.CATEGORIES_UPDATE),
    validate(updateCategorySchema),
    updateCategory
);

router.patch(
    "/:id/publish",
    requirePermission(P.CATEGORIES_UPDATE),
    validate(categoryActionSchema),
    publishCategory
);

router.patch(
    "/:id/unpublish",
    requirePermission(P.CATEGORIES_UPDATE),
    validate(categoryActionSchema),
    unpublishCategory
);

router.patch(
    "/:id/archive",
    requirePermission(P.CATEGORIES_DELETE),
    validate(categoryActionSchema),
    archiveCategory
);

router.patch(
    "/:id/restore",
    requirePermission(P.CATEGORIES_DELETE),
    validate(categoryActionSchema),
    restoreCategory
);

module.exports = router;