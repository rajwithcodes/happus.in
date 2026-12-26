import {
    useLayoutEffect,
    useRef,
} from "react";

import {
    ArrowUp,
    ArrowDown,
    ArrowUpDown,
    Inbox,
    RefreshCw,
} from "lucide-react";

import Skeleton from "../Skeleton/Skeleton";
import Button from "../Button/Button";
import Alert from "../Alert/Alert";

import "./DataTable.css";


const EMPTY_ARRAY = [];

const VALID_ALIGNMENTS = [
    "left",
    "center",
    "right",
];


/* ==============================================
   Default Row Identity
============================================== */

function defaultGetRowId(row) {
    return row._id ?? row.id;
}


/* ==============================================
   Selection Checkbox
============================================== */

const SelectionCheckbox = ({
    checked = false,
    indeterminate = false,
    label,
    disabled = false,
    onChange,
}) => {

    const inputRef = useRef(null);

    useLayoutEffect(() => {

        if (inputRef.current) {
            inputRef.current.indeterminate =
                indeterminate;
        }

    }, [indeterminate]);

    return (
        <input
            ref={inputRef}
            type="checkbox"
            className="erp-data-table__checkbox"
            checked={checked}
            disabled={disabled}
            aria-label={label}
            onChange={onChange}
        />
    );
};


/* ==============================================
   Data Table Component
============================================== */

const DataTable = ({
    columns = EMPTY_ARRAY,
    rows = EMPTY_ARRAY,

    getRowId = defaultGetRowId,

    loading = false,
    refreshing = false,
    error = null,
    onRetry,

    skeletonRows = 5,

    emptyTitle = "No records found",
    emptyDescription = "There are no records to display.",
    emptyAction,

    selectable = false,
    selectedIds = EMPTY_ARRAY,
    onSelectionChange,

    sort = null,
    onSortChange,

    striped = false,
    hoverable = true,
    compact = false,
    stickyHeader = false,

    ariaLabel = "Data table",
    className = "",
}) => {

    const selectionEnabled =
        selectable &&
        typeof onSelectionChange === "function";

    const sortingEnabled =
        typeof onSortChange === "function";

    const selectedSet = new Set(selectedIds);

    const rowIds = rows.map(getRowId);

    const allSelected =
        rowIds.length > 0 &&
        rowIds.every((id) =>
            selectedSet.has(id)
        );

    const someSelected =
        rowIds.some((id) =>
            selectedSet.has(id)
        );

    const columnCount =
        columns.length +
        (selectionEnabled ? 1 : 0);

    const safeSkeletonRows =
        Number.isInteger(skeletonRows)
            ? Math.min(
                Math.max(skeletonRows, 1),
                20
            )
            : 5;

    const initialLoading =
        loading && rows.length === 0;

    const selectionDisabled =
        loading || refreshing;


    /* ==========================================
       Row Selection
    ========================================== */

    function handleSelectRow(id, checked) {

        const nextSelected =
            new Set(selectedIds);

        if (checked) {
            nextSelected.add(id);
        } else {
            nextSelected.delete(id);
        }

        onSelectionChange(
            Array.from(nextSelected)
        );
    }


    function handleSelectAll(checked) {

        const nextSelected =
            new Set(selectedIds);

        for (const id of rowIds) {

            if (checked) {
                nextSelected.add(id);
            } else {
                nextSelected.delete(id);
            }
        }

        onSelectionChange(
            Array.from(nextSelected)
        );
    }


    /* ==========================================
       Sorting
    ========================================== */

    function handleSort(column) {

        if (
            !column.sortable ||
            !sortingEnabled
        ) {
            return;
        }

        const isCurrentColumn =
            sort?.key === column.key;

        const direction =
            isCurrentColumn &&
            sort.direction === "asc"
                ? "desc"
                : "asc";

        onSortChange({
            key: column.key,
            direction,
        });
    }


    /* ==========================================
       Cell Alignment
    ========================================== */

    function getAlignment(column) {

        return VALID_ALIGNMENTS.includes(
            column.align
        )
            ? column.align
            : "left";
    }


    /* ==========================================
       Cell Rendering
    ========================================== */

    function renderCell(column, row, index) {

        if (
            typeof column.render === "function"
        ) {
            return column.render(
                row,
                index
            );
        }

        const value = row[column.key];

        if (
            value === null ||
            value === undefined ||
            value === ""
        ) {
            return "—";
        }

        if (typeof value === "boolean") {
            return value ? "Yes" : "No";
        }

        if (
            typeof value === "string" ||
            typeof value === "number"
        ) {
            return value;
        }

        return "—";
    }


    /* ==========================================
       Component Classes
    ========================================== */

    const tableClassName = [
        "erp-data-table",

        striped &&
            "erp-data-table--striped",

        hoverable &&
            "erp-data-table--hoverable",

        compact &&
            "erp-data-table--compact",

        stickyHeader &&
            "erp-data-table--sticky",

        className,
    ]
        .filter(Boolean)
        .join(" ");


    return (
        <div className={tableClassName}>

            {error && (
                <div className="erp-data-table__error">

                    <Alert
                        variant="danger"
                        title="Unable to load records"
                        action={
                            typeof onRetry === "function"
                                ? (
                                    <Button
                                        variant="outline"
                                        size="sm"
                                        leftIcon={RefreshCw}
                                        onClick={onRetry}
                                        loading={
                                            loading ||
                                            refreshing
                                        }
                                    >
                                        Try Again
                                    </Button>
                                )
                                : undefined
                        }
                    >
                        {typeof error === "string"
                            ? error
                            : "Something went wrong. Please try again."}
                    </Alert>

                </div>
            )}

            <div
                className="erp-data-table__status"
                role="status"
            >
                {loading
                    ? "Loading records..."
                    : refreshing
                        ? "Refreshing records..."
                        : `${rows.length} records displayed`}
            </div>

            {(loading || refreshing) && (
                <div
                    className="erp-data-table__refresh-track"
                    aria-hidden="true"
                >
                    <div className="erp-data-table__refresh-bar" />
                </div>
            )}

            <div
                className="erp-data-table__scroll"
                role="region"
                aria-label={`${ariaLabel} scroll area`}
                tabIndex={0}
                aria-busy={
                    loading ||
                    refreshing
                }
            >

                <table aria-label={ariaLabel}>

                    <thead>

                        <tr>

                            {selectionEnabled && (
                                <th
                                    scope="col"
                                    className="erp-data-table__selection-cell"
                                >
                                    <SelectionCheckbox
                                        checked={allSelected}
                                        indeterminate={
                                            someSelected &&
                                            !allSelected
                                        }
                                        disabled={
                                            selectionDisabled ||
                                            rows.length === 0
                                        }
                                        label="Select all rows on this page"
                                        onChange={(event) =>
                                            handleSelectAll(
                                                event.target.checked
                                            )
                                        }
                                    />
                                </th>
                            )}

                            {columns.map((column) => {

                                const canSort =
                                    column.sortable &&
                                    sortingEnabled;

                                const isSorted =
                                    canSort &&
                                    sort?.key === column.key;

                                const SortIcon =
                                    !isSorted
                                        ? ArrowUpDown
                                        : sort.direction === "asc"
                                            ? ArrowUp
                                            : ArrowDown;

                                return (
                                    <th
                                        key={column.key}
                                        scope="col"
                                        className={[
                                            "erp-data-table__header-cell",
                                            `erp-data-table__align--${getAlignment(column)}`,
                                            column.nowrap &&
                                                "erp-data-table__nowrap",
                                        ]
                                            .filter(Boolean)
                                            .join(" ")}

                                        style={{
                                            width: column.width,
                                            minWidth: column.minWidth,
                                        }}

                                        aria-sort={
                                            isSorted
                                                ? sort.direction === "asc"
                                                    ? "ascending"
                                                    : "descending"
                                                : undefined
                                        }
                                    >

                                        {canSort ? (

                                            <button
                                                type="button"
                                                className="erp-data-table__sort-button"
                                                disabled={
                                                    loading ||
                                                    refreshing
                                                }
                                                onClick={() =>
                                                    handleSort(column)
                                                }
                                            >

                                                <span>
                                                    {column.header}
                                                </span>

                                                <SortIcon
                                                    aria-hidden="true"
                                                    className={[
                                                        "erp-data-table__sort-icon",
                                                        isSorted &&
                                                            "erp-data-table__sort-icon--active",
                                                    ]
                                                        .filter(Boolean)
                                                        .join(" ")}
                                                />

                                            </button>

                                        ) : (
                                            column.header
                                        )}

                                    </th>
                                );
                            })}

                        </tr>

                    </thead>

                    <tbody>

                        {initialLoading ? (

                            Array.from(
                                {
                                    length: safeSkeletonRows,
                                },
                                (_, index) => (

                                    <tr
                                        key={`skeleton-${index}`}
                                        aria-hidden="true"
                                    >

                                        {selectionEnabled && (
                                            <td className="erp-data-table__selection-cell">

                                                <Skeleton
                                                    variant="rounded"
                                                    width={18}
                                                    height={18}
                                                    animation="none"
                                                />

                                            </td>
                                        )}

                                        {columns.map((column) => (

                                            <td key={column.key}>

                                                <Skeleton
                                                    width={
                                                        index % 2 === 0
                                                            ? "75%"
                                                            : "60%"
                                                    }
                                                    height={14}
                                                    animation="none"
                                                />

                                            </td>

                                        ))}

                                    </tr>

                                )
                            )

                        ) : rows.length === 0 ? (

                            <tr>

                                <td
                                    colSpan={
                                        Math.max(columnCount, 1)
                                    }
                                    className="erp-data-table__empty-cell"
                                >

                                    {!error && (

                                        <div className="erp-data-table__empty">

                                            <div className="erp-data-table__empty-icon">

                                                <Inbox
                                                    aria-hidden="true"
                                                />

                                            </div>

                                            <h3>
                                                {emptyTitle}
                                            </h3>

                                            <p>
                                                {emptyDescription}
                                            </p>

                                            {emptyAction && (
                                                <div className="erp-data-table__empty-action">
                                                    {emptyAction}
                                                </div>
                                            )}

                                        </div>

                                    )}

                                </td>

                            </tr>

                        ) : (

                            rows.map((row, index) => {

                                const id = getRowId(row);

                                const isSelected =
                                    selectionEnabled &&
                                    selectedSet.has(id);

                                return (
                                    <tr
                                        key={id}
                                        className={
                                            isSelected
                                                ? "erp-data-table__row--selected"
                                                : undefined
                                        }
                                    >

                                        {selectionEnabled && (

                                            <td className="erp-data-table__selection-cell">

                                                <SelectionCheckbox
                                                    checked={isSelected}
                                                    disabled={
                                                        selectionDisabled
                                                    }
                                                    label={`Select row ${index + 1}`}
                                                    onChange={(event) =>
                                                        handleSelectRow(
                                                            id,
                                                            event.target.checked
                                                        )
                                                    }
                                                />

                                            </td>

                                        )}

                                        {columns.map((column) => (

                                            <td
                                                key={column.key}
                                                className={[
                                                    `erp-data-table__align--${getAlignment(column)}`,
                                                    column.nowrap &&
                                                        "erp-data-table__nowrap",
                                                    column.numeric &&
                                                        "erp-data-table__numeric",
                                                    column.className,
                                                ]
                                                    .filter(Boolean)
                                                    .join(" ")}
                                            >

                                                {renderCell(
                                                    column,
                                                    row,
                                                    index
                                                )}

                                            </td>

                                        ))}

                                    </tr>
                                );
                            })

                        )}

                    </tbody>

                </table>

            </div>

            {selectionEnabled &&
                selectedIds.length > 0 && (

                    <div className="erp-data-table__selection-summary">

                        <span>
                            {selectedIds.length} record
                            {selectedIds.length !== 1
                                ? "s"
                                : ""} selected
                        </span>

                        <button
                            type="button"
                            disabled={selectionDisabled}
                            onClick={() =>
                                onSelectionChange([])
                            }
                        >
                            Clear selection
                        </button>

                    </div>

                )}

        </div>
    );
};

export default DataTable;