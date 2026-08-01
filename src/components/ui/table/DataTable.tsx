"use client";
import * as React from "react";
import { usePathname } from "next/navigation";

// Define column types
export interface Column {
  id: string;
  label: string;
  align?: "left" | "center" | "right";
  verticalAlign?: "top" | "middle" | "bottom";
  nowrap?: boolean;
  width?: string;
  minWidth?: string;
  sortable?: boolean;
  // ทำให้คอลัมน์ sticky ชิดขวา (ใช้กับคอลัมน์ 'ดำเนินการ')
  stickyRight?: boolean;
  renderCell?: (
    value: string | number,
    row: RowData,
    rowNumber?: number
  ) => React.ReactNode;
  renderSummary?: (value: number) => React.ReactNode;
}

// Define row data type
export interface RowData {
  id: string | number;
  [key: string]: string | number | boolean | React.ReactNode;
}

// Define the props for the DataTable component
interface DataTableProps {
  columns: Column[];
  data: RowData[];
  id?: string;
  className?: string;
  hasPagination?: boolean;
  onRowClick?: (row: RowData) => void;
  isLoading?: boolean;
  emptyMessage?: string;
  initialPageSize?: number;
  pageSizeOptions?: number[];
  stateSave?: boolean;
  stateDuration?: number;

  // ✅ New props for summary rows
  showSummary?: boolean;
  summaryFields?: string | string[]; // e.g. "request_count" หรือ ["request_count","other"]
  summaryLabelPage?: string; // default: "รวมหน้านี้"
  summaryLabelAll?: string; // default: "รวมทั้งหมด"
  // ถ้าระบุ id คอลัมน์นี้ ป้ายข้อความ (เช่น "รวม") จะไปอยู่ใน "คอลัมน์นั้นคอลัมน์เดียว"
  // แทนที่จะ colSpan คร่อมทุกคอลัมน์ที่ไม่ใช่ summaryFields เหมือนพฤติกรรมเดิม
  // (ไม่ระบุ = พฤติกรรมเดิมทุกประการ ไม่กระทบตารางอื่นที่ใช้ showSummary อยู่)
  summaryLabelColumnId?: string;
  // เพิ่มเส้นขั้น (border) และพื้นหลังให้แถวสรุปเห็นชัดขึ้น (ค่าเริ่มต้น: false = ไม่กระทบตารางเดิม)
  emphasizeSummaryDivider?: boolean;

  // ถ้า true ให้เลื่อน scroll แนวนอนของตารางไปด้านขวาสุดตอน mount
  scrollToRightOnMount?: boolean;
}

const DataTable: React.FC<DataTableProps> = ({
  columns,
  data,
  id = "dataTable",
  className = "",
  hasPagination = false,
  onRowClick,
  isLoading = false,
  emptyMessage = "ไม่พบข้อมูล",
  initialPageSize = 10,
  pageSizeOptions = [10, 25, 50, 100],
  stateSave = false,
  stateDuration = 0,

  scrollToRightOnMount = false,

  // ✅ defaults
  showSummary = false,
  summaryFields = "request_count",
  summaryLabelPage = "รวมหน้านี้",
  summaryLabelAll = "รวมทั้งหมด",
  summaryLabelColumnId,
  emphasizeSummaryDivider = false,
}) => {
  // Normalize summaryFields to array & set for quick lookup
  const summaryFieldList = React.useMemo<string[]>(
    () => (Array.isArray(summaryFields) ? summaryFields : [summaryFields]),
    [summaryFields]
  );
  const summaryFieldSet = React.useMemo(
    () => new Set(summaryFieldList),
    [summaryFieldList]
  );

  const colIds = columns.map((col) => ({
    id: col.id,
    width: col.width || "auto",
    minWidth: col.minWidth,
  }));
  const pathname = usePathname();
  const stateKey = `datatable_${id}_${(pathname || "").replace(
    /\//g,
    "_"
  )}_state`;

  const getStorage = React.useCallback(() => {
    // Check if running in browser
    if (typeof window === 'undefined') return null;
    return stateDuration === 0 ? sessionStorage : localStorage;
  }, [stateDuration]);

  const loadSavedState = React.useCallback(() => {
    if (!stateSave) return null;
    // Check if running in browser
    if (typeof window === 'undefined') return null;
    try {
      const storage = getStorage();
      if (!storage) return null;
      const savedState = storage.getItem(stateKey);
      if (!savedState) return null;
      const parsed = JSON.parse(savedState);
      if (stateDuration > 0 && parsed.timestamp) {
        const now = Date.now();
        const expiryTime =
          parsed.timestamp + stateDuration * 24 * 60 * 60 * 1000;
        if (now > expiryTime) {
          storage.removeItem(stateKey);
          return null;
        }
      }
      return parsed;
    } catch (error) {
      console.warn("Failed to load DataTable state:", error);
      return null;
    }
  }, [stateSave, stateKey, stateDuration, getStorage]);

  const saveState = React.useCallback(
    (state: {
      currentPage: number;
      pageSize: number;
      sortColumn: string | null;
      sortDirection: "asc" | "desc";
    }) => {
      if (!stateSave) return;
      if (typeof window === 'undefined') return;
      try {
        const storage = getStorage();
        if (!storage) return;
        const stateToSave = { ...state, timestamp: Date.now() };
        storage.setItem(stateKey, JSON.stringify(stateToSave));
      } catch (error) {
        console.warn("Failed to save DataTable state:", error);
      }
    },
    [stateSave, stateKey, getStorage]
  );

  const [sortColumn, setSortColumn] = React.useState<string | null>(null);
  const [sortDirection, setSortDirection] = React.useState<"asc" | "desc">(
    "asc"
  );

  const [currentPage, setCurrentPage] = React.useState<number>(1);
  const [pageSize, setPageSize] = React.useState<number>(initialPageSize);

  const hasHydratedStateRef = React.useRef(!stateSave);

  React.useEffect(() => {
    if (!stateSave) {
      return;
    }

    const restoredState = loadSavedState();

    if (restoredState) {
      setSortColumn(restoredState.sortColumn ?? null);
      setSortDirection(restoredState.sortDirection ?? "asc");
      setCurrentPage(restoredState.currentPage ?? 1);
      setPageSize(restoredState.pageSize ?? initialPageSize);
    }

    hasHydratedStateRef.current = true;
  }, [stateSave, loadSavedState, initialPageSize]);

  const handleSort = (columnId: string) => {
    if (sortColumn === columnId) {
      setSortDirection(sortDirection === "asc" ? "desc" : "asc");
    } else {
      setSortColumn(columnId);
      setSortDirection("asc");
    }
  };

  const totalPages = Math.max(1, Math.ceil(data.length / pageSize));

  React.useEffect(() => {
    if (!stateSave || !hasHydratedStateRef.current) {
      return;
    }

    saveState({ currentPage, pageSize, sortColumn, sortDirection });
  }, [currentPage, pageSize, sortColumn, sortDirection, saveState, stateSave]);

  React.useEffect(() => {
    if (currentPage > totalPages) {
      setCurrentPage(1);
    }
  }, [data, totalPages, currentPage]);

  // Sorting
  const sortedData = React.useMemo(() => {
    if (!sortColumn) return data;
    return [...data].sort((a, b) => {
      const aValue = a[sortColumn];
      const bValue = b[sortColumn];

      if (typeof aValue === "number" && typeof bValue === "number") {
        return sortDirection === "asc" ? aValue - bValue : bValue - aValue;
      }

      const aString = String(aValue ?? "").toLowerCase();
      const bString = String(bValue ?? "").toLowerCase();
      return sortDirection === "asc"
        ? aString.localeCompare(bString)
        : bString.localeCompare(aString);
    });
  }, [data, sortColumn, sortDirection]);

  // Current page data (for page summary)
  const pageData = React.useMemo(() => {
    const start = (currentPage - 1) * pageSize;
    return sortedData.slice(start, start + pageSize);
  }, [sortedData, currentPage, pageSize]);

  // Helpers for numeric conversion & sum
  const toNumeric = (v: unknown) => {
    if (typeof v === "number") return v;
    if (v == null) return 0;
    // strip HTML & commas
    const s = String(v)
      .replace(/<[^>]*>/g, "")
      .replace(/,/g, "")
      .trim();
    const n = Number(s);
    return isNaN(n) ? 0 : n;
  };

  const sumByField = (rows: RowData[], field: string) =>
    rows.reduce((acc, r) => acc + toNumeric(r[field]), 0);

  // Non-summary columns count (used for label colSpan)
  const nonSummaryCount = React.useMemo(
    () => columns.filter((c) => !summaryFieldSet.has(c.id)).length,
    [columns, summaryFieldSet]
  );

  // Summary columns in visual order
  const summaryColumns = React.useMemo(
    () => columns.filter((c) => summaryFieldSet.has(c.id)),
    [columns, summaryFieldSet]
  );

  // ref สำหรับ container ที่มี scroll แนวนอน
  const containerRef = React.useRef<HTMLDivElement | null>(null);

  // ถ้า scrollToRightOnMount ให้เลื่อนไปด้านขวาสุดตอน mount / เปลี่ยนข้อมูล
  React.useEffect(() => {
    if (!scrollToRightOnMount) return;
    if (!containerRef.current) return;
    const el = containerRef.current;
    // delay เล็กน้อยให้ layout เสร็จก่อน
    const timer = setTimeout(() => {
      el.scrollLeft = el.scrollWidth;
    }, 0);
    return () => clearTimeout(timer);
  }, [scrollToRightOnMount, data.length]);

  return (
    <div className="overflow-x-auto" ref={containerRef}>
      <table
        className={`table-hover dataTable table-striped w-full ${className}`}
        id={id}
        aria-describedby={`${id}_info`}
        style={{ width: "100%" }}
      >
        <colgroup>
          {colIds.map((col) => (
            <col
              key={col.id}
              data-dt-column={col.id}
              style={{
                width: col.width,
                ...(col.minWidth && { minWidth: col.minWidth })
              }}
            />
          ))}
        </colgroup>

        <thead>
          <tr>
            {columns.map((column) => (
              <th
                key={column.id}
                className={`text-${column.align || "center"
                  } ${column.sortable ? "dt-orderable-asc dt-orderable-desc" : ""
                  } ${sortColumn === column.id ? `dt-ordering-${sortDirection}` : ""
                  } ${column.stickyRight ? "sticky-column-right" : ""}`}
                data-dt-column={column.id}
                {...(column.nowrap ? { nowrap: "" } : {})}
                {...(column.sortable
                  ? {
                    "aria-sort":
                      sortColumn === column.id
                        ? sortDirection === "asc"
                          ? "ascending"
                          : "descending"
                        : undefined,
                    "aria-label": `${column.label}: Activate to ${sortColumn === column.id && sortDirection === "asc"
                        ? "invert sorting"
                        : "sort"
                      }`,
                    tabIndex: 0,
                    onClick: () => column.sortable && handleSort(column.id),
                  }
                  : {})}
              >
                <span className="dt-column-title" role="button">
                  {column.label}
                </span>
                {column.sortable && <span className="dt-column-order"></span>}
              </th>
            ))}
          </tr>
        </thead>

        <tbody>
          {isLoading ? (
            <tr>
              <td colSpan={columns.length} className="text-center py-4">
                <div className="flex justify-center items-center">
                  <div className="animate-spin rounded-full h-6 w-6 border-b-2 border-gray-800 dark:border-white"></div>
                </div>
              </td>
            </tr>
          ) : sortedData.length === 0 ? (
            <tr>
              <td colSpan={columns.length} className="text-center py-4">
                {emptyMessage}
              </td>
            </tr>
          ) : (
            sortedData
              .slice((currentPage - 1) * pageSize, currentPage * pageSize)
              .map((row, rowIndex) => {
                const rowNumber = (currentPage - 1) * pageSize + rowIndex + 1;
                return (
                  <tr
                    key={String(row.uniqueId || row.id || rowIndex)}
                    className={
                      onRowClick
                        ? "cursor-pointer hover:bg-gray-50 dark:hover:bg-gray-700"
                        : ""
                    }
                    onClick={onRowClick ? () => onRowClick(row) : undefined}
                  >
                    {columns.map((column, colIndex) => (
                      <td
                        key={`${String(row.uniqueId || row.id || rowIndex)}-${column.id
                          }-${colIndex}`}
                    className={`text-${column.align || "center"
                      } ${column.id === "id" ? "dt-type-numeric sorting_1" : ""
                      } ${column.stickyRight ? "sticky-column-right" : ""}`}
                        style={{
                          verticalAlign: column.verticalAlign || "middle",
                        }}
                        {...(column.nowrap ? { nowrap: "" } : {})}
                      >
                        {column.renderCell
                          ? column.renderCell(
                            row[column.id] as string | number,
                            row,
                            rowNumber
                          )
                          : row[column.id]}
                      </td>
                    ))}
                  </tr>
                );
              })
          )}
        </tbody>

        <tfoot>
          {showSummary && (
            <>
              {/* แสดง "รวมหน้านี้" เฉพาะเมื่อเปิด pagination เท่านั้น */}
              {hasPagination && (
                <tr
                  className={`font-semibold bg-gray-100 dark:bg-gray-800${
                    emphasizeSummaryDivider
                      ? " border-t-2 border-gray-300 dark:border-gray-600"
                      : ""
                  }`}
                >
                  {summaryLabelColumnId ? (
                    columns.map((column) =>
                      summaryFieldSet.has(column.id) ? (
                        <td
                          key={`page-${column.id}`}
                          className={`text-${column.align || "center"} p-2`}
                        >
                          {column.renderSummary ? column.renderSummary(sumByField(pageData, column.id)) : sumByField(pageData, column.id)}
                        </td>
                      ) : (
                        <td
                          key={`page-label-${column.id}`}
                          className={`text-${column.align || "center"} p-2`}
                        >
                          {column.id === summaryLabelColumnId
                            ? summaryLabelPage
                            : ""}
                        </td>
                      )
                    )
                  ) : (
                    <>
                      {nonSummaryCount > 0 && (
                        <td
                          className="text-center p-2"
                          colSpan={nonSummaryCount}
                        >
                          {summaryLabelPage}
                        </td>
                      )}
                      {summaryColumns.map((col) => (
                        <td
                          key={`page-${col.id}`}
                          className="text-center p-2"
                        >
                          {col.renderSummary ? col.renderSummary(sumByField(pageData, col.id)) : sumByField(pageData, col.id)}
                        </td>
                      ))}
                    </>
                  )}
                </tr>
              )}

              {/* รวมทั้งหมด */}
              <tr
                className={`font-semibold${
                  emphasizeSummaryDivider
                    ? " bg-gray-50 dark:bg-gray-800 border-t-2 border-gray-300 dark:border-gray-600"
                    : ""
                }`}
              >
                {summaryLabelColumnId ? (
                  columns.map((column) =>
                    summaryFieldSet.has(column.id) ? (
                      <td
                        key={`all-${column.id}`}
                        className={`text-${column.align || "center"} p-2`}
                      >
                        {column.renderSummary ? column.renderSummary(sumByField(sortedData, column.id)) : sumByField(sortedData, column.id)}
                      </td>
                    ) : (
                      <td
                        key={`all-label-${column.id}`}
                        className={`text-${column.align || "center"} p-2`}
                      >
                        {column.id === summaryLabelColumnId
                          ? summaryLabelAll
                          : ""}
                      </td>
                    )
                  )
                ) : (
                  <>
                    {nonSummaryCount > 0 && (
                      <td
                        className="text-center p-2"
                        colSpan={nonSummaryCount}
                      >
                        {summaryLabelAll}
                      </td>
                    )}
                    {summaryColumns.map((col) => (
                      <td key={`all-${col.id}`} className="text-center p-2">
                        {col.renderSummary ? col.renderSummary(sumByField(sortedData, col.id)) : sumByField(sortedData, col.id)}
                      </td>
                    ))}
                  </>
                )}
              </tr>
            </>
          )}
        </tfoot>
      </table>

      {hasPagination && (
        <div className="flex flex-col md:flex-row justify-between items-center mt-4 gap-4">
          <div className="flex items-center space-x-2">
            <label
              htmlFor={`${id}-page-size`}
              className="text-sm text-gray-600"
            >
              แสดง
            </label>
            <select
              id={`${id}-page-size`}
              className="border rounded px-2 py-1 text-sm"
              value={pageSize}
              onChange={(e) => {
                const newPageSize = Number(e.target.value);
                setPageSize(newPageSize);
                setCurrentPage(1);
              }}
            >
              {pageSizeOptions.map((size) => (
                <option key={size} value={size}>
                  {size}
                </option>
              ))}
            </select>
            <span className="text-sm text-gray-600">รายการต่อหน้า</span>
          </div>

          <div className="text-sm text-gray-500">
            Showing{" "}
            {sortedData.length > 0 ? (currentPage - 1) * pageSize + 1 : 0} to{" "}
            {Math.min(currentPage * pageSize, sortedData.length)} of{" "}
            {sortedData.length} entries
          </div>

          <div className="flex items-center space-x-1">
            <button
              className="px-3 py-1 rounded border border-gray-300 text-gray-500 disabled:opacity-50 hover:bg-gray-50"
              disabled={currentPage === 1}
              onClick={() => setCurrentPage(1)}
            >
              «
            </button>
            <button
              className="px-3 py-1 rounded border border-gray-300 text-gray-500 disabled:opacity-50 hover:bg-gray-50"
              disabled={currentPage === 1}
              onClick={() => setCurrentPage((prev) => Math.max(1, prev - 1))}
            >
              ‹
            </button>

            <div className="flex space-x-1">
              {Array.from({ length: Math.min(5, totalPages) }, (_, i) => {
                let pageNum;
                if (totalPages <= 5) {
                  pageNum = i + 1;
                } else if (currentPage <= 3) {
                  pageNum = i + 1;
                } else if (currentPage >= totalPages - 2) {
                  pageNum = totalPages - 4 + i;
                } else {
                  pageNum = currentPage - 2 + i;
                }

                return (
                  <button
                    key={pageNum}
                    className={`px-3 py-1 rounded border ${currentPage === pageNum
                        ? "bg-blue-500 text-white border-blue-500"
                        : "border-gray-300 text-gray-500 hover:bg-gray-50"
                      }`}
                    onClick={() => setCurrentPage(pageNum)}
                  >
                    {pageNum}
                  </button>
                );
              })}
            </div>

            <button
              className="px-3 py-1 rounded border border-gray-300 text-gray-500 disabled:opacity-50 hover:bg-gray-50"
              disabled={currentPage === totalPages}
              onClick={() =>
                setCurrentPage((prev) => Math.min(totalPages, prev + 1))
              }
            >
              ›
            </button>
            <button
              className="px-3 py-1 rounded border border-gray-300 text-gray-500 disabled:opacity-50 hover:bg-gray-50"
              disabled={currentPage === totalPages}
              onClick={() => setCurrentPage(totalPages)}
            >
              »
            </button>
          </div>
        </div>
      )}
    </div>
  );
};

export default DataTable;
