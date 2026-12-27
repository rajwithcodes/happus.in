const MenuCategory = require(
    "../models/MenuCategory"
);

const MenuItem = require(
    "../models/MenuItem"
);

const ApiError = require(
    "../utils/ApiError"
);

const { createSlug } = require(
    "../utils/slug"
);

const {
    MENU_STATUS,
} = require("../constants/menu.constants");

const {
    withMenuTransaction,
} = require("./menuTransaction.service");

const CATEGORY_FIELDS = [
    "_id",
    "name",
    "slug",
    "description",
    "parentCategory",
    "imageUrl",
    "status",
    "sortOrder",
    "createdAt",
    "updatedAt",
    "archivedAt",
    "__v",
].join(" ");

function serializeCategory(category) {
    return {
        id: String(category._id),
        name: category.name,
        slug: category.slug,
        description: category.description,
        parentCategory: category.parentCategory
            ? String(category.parentCategory)
            : null,
        imageUrl: category.imageUrl,
        status: category.status,
        sortOrder: category.sortOrder,
        createdAt: category.createdAt,
        updatedAt: category.updatedAt,
        archivedAt: category.archivedAt,
        version: category.__v,
    };
}

function escapeRegex(value) {
    return value.replace(
        /[.*+?^${}()|[\]\\]/g,
        "\\$&"
    );
}

function conflict(message, code) {
    return new ApiError(
        409,
        message,
        [],
        code
    );
}

async function findCategory(id, session) {
    const query = MenuCategory.findById(id);

    if (session) {
        query.session(session);
    }

    const category = await query;

    if (!category) {
        throw new ApiError(
            404,
            "Category not found",
            [],
            "CATEGORY_NOT_FOUND"
        );
    }

    return category;
}

function assertVersion(category, version) {
    if (category.__v !== version) {
        throw conflict(
            "Category has changed. Refresh and try again.",
            "CATEGORY_VERSION_CONFLICT"
        );
    }
}

function assertEditable(category) {
    if (category.status === MENU_STATUS.ARCHIVED) {
        throw conflict(
            "Restore the archived category before editing",
            "CATEGORY_ARCHIVED"
        );
    }
}

async function validateParent({
    parentId,
    categoryId,
    requireActive = false,
    session,
}) {
    if (!parentId) {
        return;
    }

    if (
        categoryId &&
        String(parentId) === String(categoryId)
    ) {
        throw conflict(
            "Category cannot be its own parent",
            "INVALID_CATEGORY_PARENT"
        );
    }

    const parent = await MenuCategory.findById(
        parentId
    ).session(session);

    if (!parent) {
        throw new ApiError(
            404,
            "Parent category not found",
            [],
            "PARENT_CATEGORY_NOT_FOUND"
        );
    }

    if (parent.status === MENU_STATUS.ARCHIVED) {
        throw conflict(
            "Parent category is archived",
            "PARENT_CATEGORY_ARCHIVED"
        );
    }

    if (parent.parentCategory) {
        throw conflict(
            "Only two category levels are supported",
            "CATEGORY_DEPTH_EXCEEDED"
        );
    }

    if (
        requireActive &&
        parent.status !== MENU_STATUS.ACTIVE
    ) {
        throw conflict(
            "Parent category must be active",
            "PARENT_CATEGORY_INACTIVE"
        );
    }

    if (categoryId) {
        const hasChildren = await MenuCategory.exists({
            parentCategory: categoryId,
        }).session(session);

        if (hasChildren) {
            throw conflict(
                "A category with subcategories cannot become a subcategory",
                "CATEGORY_HAS_CHILDREN"
            );
        }
    }
}

async function assertNoDependencies({
    categoryId,
    archive = false,
    session,
}) {
    const statusFilter = archive
        ? { $ne: MENU_STATUS.ARCHIVED }
        : MENU_STATUS.ACTIVE;

    const child = await MenuCategory.exists({
        parentCategory: categoryId,
        status: statusFilter,
    }).session(session);

    if (child) {
        throw conflict(
            "Resolve dependent subcategories first",
            "CATEGORY_HAS_CHILDREN"
        );
    }

    const item = await MenuItem.exists({
        category: categoryId,
        status: statusFilter,
    }).session(session);

    if (item) {
        throw conflict(
            "Resolve dependent menu items first",
            "CATEGORY_HAS_MENU_ITEMS"
        );
    }
}

// ==================================================
// Create category
// ==================================================

async function createCategory(data, actorId) {
    return withMenuTransaction(async (session) => {
        await validateParent({
            parentId: data.parentCategory,
            session,
        });

        const category = new MenuCategory({
            ...data,
            slug: createSlug(data.name),
            status: MENU_STATUS.DRAFT,
            createdBy: actorId,
            updatedBy: actorId,
        });

        await category.save({ session });

        return serializeCategory(category);
    });
}

// ==================================================
// List categories
// ==================================================

async function listCategories(query) {
    const {
        page,
        limit,
        search,
        status,
        parentCategory,
        sortBy,
        sortDirection,
    } = query;

    const filter = {};

    if (status) {
        filter.status = status;
    } else {
        filter.status = {
            $in: [
                MENU_STATUS.DRAFT,
                MENU_STATUS.ACTIVE,
            ],
        };
    }

    if (parentCategory === "root") {
        filter.parentCategory = null;
    } else if (parentCategory) {
        filter.parentCategory = parentCategory;
    }

    if (search) {
        filter.name = {
            $regex: escapeRegex(search),
            $options: "i",
        };
    }

    const direction =
        sortDirection === "desc" ? -1 : 1;

    const sort = {
        [sortBy]: direction,
        _id: direction,
    };

    const [categories, total] = await Promise.all([
        MenuCategory.find(filter)
            .select(CATEGORY_FIELDS)
            .sort(sort)
            .skip((page - 1) * limit)
            .limit(limit)
            .lean(),

        MenuCategory.countDocuments(filter),
    ]);

    return {
        items: categories.map(serializeCategory),

        pagination: {
            page,
            limit,
            total,
            totalPages: Math.ceil(total / limit),
            hasNextPage: page * limit < total,
            hasPreviousPage: page > 1,
        },
    };
}

// ==================================================
// Get category
// ==================================================

async function getCategory(id) {
    const category = await MenuCategory.findById(id)
        .select(CATEGORY_FIELDS)
        .lean();

    if (!category) {
        throw new ApiError(
            404,
            "Category not found",
            [],
            "CATEGORY_NOT_FOUND"
        );
    }

    return serializeCategory(category);
}

// ==================================================
// Update category
// ==================================================

async function updateCategory(id, data, actorId) {
    return withMenuTransaction(async (session) => {
        const category = await findCategory(
            id,
            session
        );

        assertVersion(category, data.version);
        assertEditable(category);

        if (
            Object.hasOwn(data, "parentCategory") &&
            String(data.parentCategory) !==
            String(category.parentCategory)
        ) {
            await validateParent({
                parentId: data.parentCategory,
                categoryId: category._id,
                requireActive:
                    category.status === MENU_STATUS.ACTIVE,
                session,
            });
        }

        const { version, ...updates } = data;

        category.set(updates);

        category.updatedBy = actorId;

        // Force a versioned write, including no-op updates.
        category.increment();

        await category.save({ session });

        return serializeCategory(category);
    });
}

// ==================================================
// Change category status
// ==================================================

async function changeCategoryStatus({
    id,
    action,
    version,
    actorId,
}) {
    return withMenuTransaction(async (session) => {
        const category = await findCategory(
            id,
            session
        );

        assertVersion(category, version);

        switch (action) {
            case "publish": {
                if (category.status !== MENU_STATUS.DRAFT) {
                    throw conflict(
                        "Only draft categories can be published",
                        "INVALID_CATEGORY_STATUS"
                    );
                }

                await validateParent({
                    parentId: category.parentCategory,
                    categoryId: category._id,
                    requireActive: true,
                    session,
                });

                category.status = MENU_STATUS.ACTIVE;
                break;
            }

            case "unpublish": {
                if (category.status !== MENU_STATUS.ACTIVE) {
                    throw conflict(
                        "Only active categories can be unpublished",
                        "INVALID_CATEGORY_STATUS"
                    );
                }

                await assertNoDependencies({
                    categoryId: category._id,
                    session,
                });

                category.status = MENU_STATUS.DRAFT;
                break;
            }

            case "archive": {
                assertEditable(category);

                await assertNoDependencies({
                    categoryId: category._id,
                    archive: true,
                    session,
                });

                category.status = MENU_STATUS.ARCHIVED;
                category.archivedAt = new Date();

                break;
            }

            case "restore": {
                if (
                    category.status !== MENU_STATUS.ARCHIVED
                ) {
                    throw conflict(
                        "Only archived categories can be restored",
                        "INVALID_CATEGORY_STATUS"
                    );
                }

                await validateParent({
                    parentId: category.parentCategory,
                    categoryId: category._id,
                    session,
                });

                category.status = MENU_STATUS.DRAFT;
                category.archivedAt = null;

                break;
            }

            default:
                throw new TypeError(
                    "Unsupported category action"
                );
        }

        category.updatedBy = actorId;

        await category.save({ session });

        return serializeCategory(category);
    });
}

module.exports = {
    createCategory,
    listCategories,
    getCategory,
    updateCategory,
    changeCategoryStatus,
};