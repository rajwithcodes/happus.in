import { useId } from "react";

import {
    ChevronLeft,
    ChevronRight,
    ChevronsLeft,
    ChevronsRight,
} from "lucide-react";

import "./Pagination.css";


const DEFAULT_PAGE_SIZES = [10, 25, 50, 100];

const numberFormatter = new Intl.NumberFormat("en-IN");


/* ==============================================
   Pagination Range Generator
============================================== */

function getPageItems(currentPage, totalPages) {

    if (totalPages <= 7) {
        return Array.from(
            { length: totalPages },
            (_, index) => index + 1
        );
    }

    if (currentPage <= 4) {
        return [
            1, 2, 3, 4, 5,
            "end-ellipsis",
            totalPages,
        ];
    }

    if (currentPage >= totalPages - 3) {
        return [
            1,
            "start-ellipsis",
            totalPages - 4,
            totalPages - 3,
            totalPages - 2,
            totalPages - 1,
            totalPages,
        ];
    }

    return [
        1,
        "start-ellipsis",
        currentPage - 1,
        currentPage,
        currentPage + 1,
        "end-ellipsis",
        totalPages,
    ];
}


/* ==============================================
   Pagination Component
============================================== */

const Pagination = ({
    page = 1,
    pageSize = 25,
    totalRecords = 0,

    onPageChange,
    onPageSizeChange,

    pageSizeOptions = DEFAULT_PAGE_SIZES,

    loading = false,
    disabled = false,

    showPageSize = true,
    showRecordCount = true,
    showFirstLast = true,

    ariaLabel = "Pagination",
    className = "",
}) => {

    const selectId = useId();

    const safeTotal = Number.isSafeInteger(totalRecords)
        ? Math.max(totalRecords, 0)
        : 0;

    const safePageSize =
        Number.isSafeInteger(pageSize) &&
            pageSize > 0
            ? pageSize
            : 25;

    const totalPages = Math.max(
        Math.ceil(safeTotal / safePageSize),
        1
    );

    const currentPage = Number.isSafeInteger(page)
        ? Math.min(
            Math.max(page, 1),
            totalPages
        )
        : 1;

    const firstRecord = safeTotal === 0
        ? 0
        : (currentPage - 1) * safePageSize + 1;

    const lastRecord = Math.min(
        currentPage * safePageSize,
        safeTotal
    );

    const isDisabled = disabled || loading;

    const navigationDisabled =
        isDisabled ||
        typeof onPageChange !== "function";

    const pageSizeDisabled =
        isDisabled ||
        typeof onPageSizeChange !== "function";

    const isFirstPage = currentPage === 1;

    const isLastPage =
        currentPage === totalPages;

    const pageItems = getPageItems(
        currentPage,
        totalPages
    );

    const safePageSizeOptions = Array.from(
        new Set([
            ...(
                Array.isArray(pageSizeOptions)
                    ? pageSizeOptions.filter(
                        (size) =>
                            Number.isSafeInteger(size) &&
                            size > 0
                    )
                    : DEFAULT_PAGE_SIZES
            ),
            safePageSize,
        ])
    ).sort((a, b) => a - b);


    /* ==========================================
       Navigation Handler
    ========================================== */

    function handlePageChange(nextPage) {

        if (
            navigationDisabled ||
            !Number.isSafeInteger(nextPage) ||
            nextPage < 1 ||
            nextPage > totalPages ||
            nextPage === currentPage
        ) {
            return;
        }

        onPageChange(nextPage);
    }


    /* ==========================================
       Page Size Handler
    ========================================== */

    function handlePageSizeChange(event) {

        const nextPageSize = Number(
            event.target.value
        );

        if (
            pageSizeDisabled ||
            !safePageSizeOptions.includes(nextPageSize) ||
            nextPageSize === safePageSize
        ) {
            return;
        }

        onPageSizeChange(nextPageSize);
    }


    return (
        <div
            className={[
                "erp-pagination",
                className,
            ]
                .filter(Boolean)
                .join(" ")}
            aria-busy={loading || undefined}
        >

            <div className="erp-pagination__information">

                {showRecordCount && (

                    <div
                        className="erp-pagination__record-count"
                        role="status"
                    >

                        Showing{" "}

                        <strong>
                            {numberFormatter.format(firstRecord)}
                            {"–"}
                            {numberFormatter.format(lastRecord)}
                        </strong>

                        {" of "}

                        <strong>
                            {numberFormatter.format(safeTotal)}
                        </strong>

                        {" records"}

                    </div>

                )}

                {showPageSize && (

                    <div className="erp-pagination__page-size">

                        <label htmlFor={selectId}>
                            Rows per page
                        </label>

                        <select
                            id={selectId}
                            value={safePageSize}
                            disabled={pageSizeDisabled}
                            onChange={handlePageSizeChange}
                        >

                            {safePageSizeOptions.map((size) => (

                                <option
                                    key={size}
                                    value={size}
                                >
                                    {size}
                                </option>

                            ))}

                        </select>

                    </div>

                )}

            </div>


            <nav
                className="erp-pagination__navigation"
                aria-label={ariaLabel}
            >

                {showFirstLast && (

                    <button
                        type="button"
                        className="erp-pagination__button erp-pagination__boundary"
                        aria-label="First page"
                        disabled={
                            navigationDisabled ||
                            isFirstPage
                        }
                        onClick={() =>
                            handlePageChange(1)
                        }
                    >
                        <ChevronsLeft aria-hidden="true" />
                    </button>

                )}

                <button
                    type="button"
                    className="erp-pagination__button"
                    aria-label="Previous page"
                    disabled={
                        navigationDisabled ||
                        isFirstPage
                    }
                    onClick={() =>
                        handlePageChange(currentPage - 1)
                    }
                >
                    <ChevronLeft aria-hidden="true" />
                </button>


                <div className="erp-pagination__pages">

                    {pageItems.map((item) => {

                        if (typeof item === "string") {

                            return (
                                <span
                                    key={item}
                                    className="erp-pagination__ellipsis"
                                    aria-hidden="true"
                                >
                                    …
                                </span>
                            );
                        }

                        const isActive =
                            item === currentPage;

                        return (
                            <button
                                key={item}
                                type="button"
                                className={[
                                    "erp-pagination__button",

                                    isActive &&
                                    "erp-pagination__button--active",
                                ]
                                    .filter(Boolean)
                                    .join(" ")}
                                aria-label={`Page ${item}`}
                                aria-current={
                                    isActive
                                        ? "page"
                                        : undefined
                                }
                                disabled={navigationDisabled}
                                onClick={() =>
                                    handlePageChange(item)
                                }
                            >
                                {numberFormatter.format(item)}
                            </button>
                        );
                    })}

                </div>


                <span className="erp-pagination__mobile-summary">

                    Page{" "}

                    <strong>
                        {numberFormatter.format(currentPage)}
                    </strong>

                    {" of "}

                    {numberFormatter.format(totalPages)}

                </span>


                <button
                    type="button"
                    className="erp-pagination__button"
                    aria-label="Next page"
                    disabled={
                        navigationDisabled ||
                        isLastPage
                    }
                    onClick={() =>
                        handlePageChange(currentPage + 1)
                    }
                >
                    <ChevronRight aria-hidden="true" />
                </button>


                {showFirstLast && (

                    <button
                        type="button"
                        className="erp-pagination__button erp-pagination__boundary"
                        aria-label="Last page"
                        disabled={
                            navigationDisabled ||
                            isLastPage
                        }
                        onClick={() =>
                            handlePageChange(totalPages)
                        }
                    >
                        <ChevronsRight aria-hidden="true" />
                    </button>

                )}

            </nav>

        </div>
    );
};

export default Pagination;