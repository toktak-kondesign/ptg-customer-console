"use client";

import * as React from "react";
import { usePathname } from "next/navigation";

export interface Column {
  id: string;
  // label: string;
  label: React.ReactNode;
  align?: "left" | "center" | "right";
  nowrap?: boolean;
  width?: string;
  sortable?: boolean;
  renderCell?: (value: string | number, row: RowData, rowNumber?: number) => React.ReactNode;
  sortField?: string; // เพิ่ม sortField ที่เป็น optional
  children?: Column[];
  /** optional inline style for body <td> cells */
  tdStyle?: React.CSSProperties;
}

export interface RowData {
  id: string | number;
  [key: string]: any;
}

interface DataTableProps {
  columns: Column[];
  data: RowData[];
  totalCount?: number;
  id?: string;
  className?: string;
  hasPagination?: boolean;
  onRowClick?: (row: RowData) => void;
  isLoading?: boolean;
  emptyMessage?: string;
  initialPageSize?: number;
  pageSizeOptions?: number[];
  onFetchData?: (params: {
    page: number;
    pageSize: number;
    sortColumn: string | null;
    sortDirection: "asc" | "desc";
  }) => void;
  defaultSortColumn?: string;
  defaultSortDirection?: "asc" | "desc";
  withBorders?: boolean;
  disableLastColumnSticky?: boolean;
  disableStickyForChildren?: boolean;
  disableStickyColumnIds?: string[];
  stateSave?: boolean;
  stateDuration?: number; // -1 for persistent (localStorage), 0 for session only (sessionStorage), positive number for days

  /** field name ใน row ที่ใช้แบ่ง group เช่น type_name */
  groupBy?: string;
  /** custom label สำหรับหัว group */
  groupLabel?: (groupValue: any, firstRow?: RowData) => React.ReactNode;
  /** className สำหรับ <tr> ของหัว group */
  groupRowClassName?: string;
  /** className สำหรับ <td> ของหัว group */
  groupCellClassName?: string;
}

const DataTable: React.FC<DataTableProps> = ({
  columns,
  data,
  totalCount,
  id = "dataTable",
  className = "",
  hasPagination = false,
  onRowClick,
  isLoading = false,
  emptyMessage = "ไม่พบข้อมูล",
  initialPageSize = 10,
  pageSizeOptions = [10, 25, 50, 100],
  onFetchData,
  defaultSortColumn,
  defaultSortDirection = "asc",
  withBorders = false,
  disableLastColumnSticky = false,
  disableStickyForChildren = false,
  disableStickyColumnIds = [],
  stateSave = false,
  stateDuration = 0,
  groupBy,
  groupLabel,
  groupRowClassName = "!bg-orange-100 dark:bg-orange-900/30",
  groupCellClassName = "px-4 py-3 text-left font-bold text-slate-800 !bg-orange-100",
}) => {
  const hasGroups = React.useMemo(
    () => columns.some((c) => (c.children?.length ?? 0) > 0),
    [columns]
  );

  const getLeafColumns = React.useCallback((cols: Column[]): Column[] => {
    const out: Column[] = [];
    cols.forEach((c) => {
      if (c.children?.length) out.push(...c.children);
      else out.push(c);
    });
    return out;
  }, []);

  const leafColumns = React.useMemo(() => getLeafColumns(columns), [columns, getLeafColumns]);

  const targetLeafIndices = React.useMemo(() => {
    const indices = new Set<number>();

    if (disableStickyForChildren) {
      columns.forEach((c) => {
        if (c.children?.length) {
          c.children.forEach((child) => {
            const idx = leafColumns.findIndex((l) => l.id === child.id);
            if (idx >= 0) indices.add(idx + 1); // nth-child เป็น 1-based
          });
        }
      });
    }

    if (disableStickyColumnIds?.length) {
      disableStickyColumnIds.forEach((cid) => {
        const idx = leafColumns.findIndex((l) => l.id === cid);
        if (idx >= 0) indices.add(idx + 1);
      });
    }

    return Array.from(indices).sort((a, b) => a - b);
  }, [columns, leafColumns, disableStickyForChildren, disableStickyColumnIds]);

  const countLeafs = (c: Column): number =>
    c.children?.length ? c.children.length : 1;

  // Get current path using Next.js hook for better SSR support
  const pathname = usePathname();

  // State key for storage (include current path for route-specific state)
  const stateKey = `datatable_${id}_${(pathname || '').replace(/\//g, '_')}_state`;

  // Get storage based on stateDuration
  const getStorage = React.useCallback(() => {
    // Check if running in browser
    if (typeof window === 'undefined') return null;
    return stateDuration === 0 ? sessionStorage : localStorage;
  }, [stateDuration]);

  // Load saved state from storage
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

      // Check if state has expired (if stateDuration > 0)
      if (stateDuration > 0 && parsed.timestamp) {
        const now = Date.now();
        const expiryTime = parsed.timestamp + (stateDuration * 24 * 60 * 60 * 1000); // Convert days to milliseconds
        if (now > expiryTime) {
          storage.removeItem(stateKey);
          return null;
        }
      }

      return parsed;
    } catch (error) {
      console.warn('Failed to load DataTable state:', error);
      return null;
    }
  }, [stateSave, stateKey, stateDuration, getStorage]);

  // Save state to storage
  const saveState = React.useCallback((state: {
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
      const stateToSave = {
        ...state,
        timestamp: Date.now()
      };
      storage.setItem(stateKey, JSON.stringify(stateToSave));
    } catch (error) {
      console.warn('Failed to save DataTable state:', error);
    }
  }, [stateSave, stateKey, getStorage]);

  const initialSortColumn = React.useMemo(() => {
    if (defaultSortColumn) {
      const top = columns.find((col) => col.id === defaultSortColumn);
      const leaf = leafColumns.find((col) => col.id === defaultSortColumn);
      const found = leaf || top;
      if (found) return found.sortField || found.id;
    }
    return null;
  }, [columns, leafColumns, defaultSortColumn]);

  const [sortColumn, setSortColumn] = React.useState<string | null>(initialSortColumn);
  const [sortDirection, setSortDirection] = React.useState<"asc" | "desc">(
    initialSortColumn ? defaultSortDirection : "asc"
  );
  const [currentPage, setCurrentPage] = React.useState<number>(1);
  const [pageSize, setPageSize] = React.useState<number>(initialPageSize);
  const [isStateRestored, setIsStateRestored] = React.useState<boolean>(!stateSave);

  // Restore saved state on client after hydration
  React.useEffect(() => {
    if (!stateSave) {
      return;
    }

    const savedState = loadSavedState();
    if (savedState) {
      if (typeof savedState.sortColumn !== "undefined") {
        setSortColumn(savedState.sortColumn);
      }
      if (typeof savedState.sortDirection === "string") {
        setSortDirection(savedState.sortDirection === "desc" ? "desc" : "asc");
      }
      if (typeof savedState.currentPage === "number") {
        setCurrentPage(savedState.currentPage);
      }
      if (typeof savedState.pageSize === "number") {
        setPageSize(savedState.pageSize);
      }
    }

    setIsStateRestored(true);
  }, [stateSave, loadSavedState]);

  const totalPages = Math.max(1, Math.ceil((totalCount || data.length) / pageSize));

  const handleSort = React.useCallback(
    (columnId: string) => {
      if (sortColumn === columnId) {
        setSortDirection((prev) => (prev === "asc" ? "desc" : "asc"));
      } else {
        setSortColumn(columnId);
        setSortDirection("asc");
      }
    },
    [sortColumn]
  );

  // Save state whenever it changes
  React.useEffect(() => {
    if (!isStateRestored) {
      return;
    }

    saveState({
      currentPage,
      pageSize,
      sortColumn,
      sortDirection
    });
  }, [currentPage, pageSize, sortColumn, sortDirection, saveState, isStateRestored]);

  React.useEffect(() => {
    if (!onFetchData || !isStateRestored) return;
    onFetchData({ page: currentPage, pageSize, sortColumn, sortDirection });
  }, [onFetchData, currentPage, pageSize, sortColumn, sortDirection, isStateRestored]);

  // When groupBy is set, consolidate rows of the same group together
  // preserving the first-appearance order of groups and relative order within each group
  const groupedData = React.useMemo(() => {
    if (!groupBy) return data;
    const groups = new Map<string, RowData[]>();
    data.forEach((row) => {
      const key = String(row[groupBy] ?? '');
      if (!groups.has(key)) groups.set(key, []);
      groups.get(key)!.push(row);
    });
    const result: RowData[] = [];
    groups.forEach((rows) => rows.forEach((r) => result.push(r)));
    return result;
  }, [data, groupBy]);

  return (
    <div style={{ paddingBottom: "20px" }} className="overflow-x-auto">
      {(disableLastColumnSticky || disableStickyForChildren) && (
        <style jsx global>{`
          /* ป้องกันการ sticky ทั้งหมด */
          #${id} th {
            background-color: var(--color-gray-200) !important;
          },
          #${id} td {
            position: static !important;
            left: auto !important;
            right: auto !important;
            inset: auto !important;
            transform: none !important;
            box-shadow: none !important;
            z-index: auto !important;
            background: transparent !important;
          }

          /* ป้องกันการ sticky ใน thead */
          #${id} thead th {
            position: static !important;
            top: auto !important;
            z-index: auto !important;
          }

          /* ป้องกันการ sticky ในคอลัมน์สุดท้าย */
          #${id} th:last-child,
          #${id} td:last-child {
            position: static !important;
            right: auto !important;
            box-shadow: none !important;
          }

          /* ป้องกันการ sticky ในกลุ่ม children */
          #${id} thead tr:last-child th,
          #${id} tbody tr td {
            position: static !important;
            left: auto !important;
            right: auto !important;
            box-shadow: none !important;
          }

          /* ป้องกัน sticky ที่อาจเกิดจาก transform หรือ z-index */
          #${id} * {
            transform: none !important;
            z-index: auto !important;
          }
        `}</style>
      )}

      <table
        className={`table-hover dataTable table-striped w-full ${className} ${withBorders ? "border border-gray-300 border-collapse" : ""
          }`}
        id={id}
        aria-describedby={`${id}_info`}
      >
        {/* ใช้ความกว้างจาก leaf columns */}
        <colgroup>
          {leafColumns.map((col) => (
            <col key={col.id} style={{ width: col.width || "auto" }} />
          ))}
        </colgroup>

        <thead>
          <tr>
            {columns.map((column, columnIndex) => {
              const isGroup = (column.children?.length ?? 0) > 0;
              const align = column.align || "center";
              const isSorted =
                !isGroup &&
                sortColumn === (column.sortField || column.id);

              const thClass = `text-${align} ${!isGroup && column.sortable ? "cursor-pointer" : ""} ${isSorted ? `dt-ordering-${sortDirection}` : ""
                } ${column.nowrap ? "whitespace-nowrap" : ""} ${withBorders ? "border border-gray-300 bg-gray-100" : ""
                }`;
              const colKey = column.id ?? `col-${columnIndex}`;
              return (
                <th key={colKey}
                  colSpan={isGroup ? countLeafs(column) : 1}
                  rowSpan={isGroup ? 1 : hasGroups ? 2 : 1}
                  className={thClass}
                  onClick={
                    !isGroup && column.sortable
                      ? () => handleSort(column.sortField || column.id)
                      : undefined
                  }
                  onKeyDown={(e) => {
                    if (!isGroup && column.sortable && (e.key === "Enter" || e.key === " ")) {
                      handleSort(column.sortField || column.id);
                    }
                  }}
                  tabIndex={!isGroup && column.sortable ? 0 : -1}
                  aria-sort={
                    isSorted ? (sortDirection === "asc" ? "ascending" : "descending") : undefined
                  }
                >
                  <span className="dt-column-title">{column.label}</span>
                </th>
              );
            })}
          </tr>

          {hasGroups && (
            <tr>
              {columns.flatMap((col) =>
                col.children?.length ? col.children : []
              ).map((child) => {
                const align = child.align || "center";
                const isSorted = sortColumn === (child.sortField || child.id);
                return (
                  <th
                    key={child.id}
                    className={`text-${align} ${child.sortable ? "cursor-pointer" : ""} ${isSorted ? `dt-ordering-${sortDirection}` : ""
                      } ${child.nowrap ? "whitespace-nowrap" : ""} ${withBorders ? "border border-gray-300 bg-gray-100" : ""
                      }`}
                    onClick={
                      child.sortable ? () => handleSort(child.sortField || child.id) : undefined
                    }
                    onKeyDown={(e) => {
                      if (child.sortable && (e.key === "Enter" || e.key === " ")) {
                        handleSort(child.sortField || child.id);
                      }
                    }}
                    tabIndex={child.sortable ? 0 : -1}
                    aria-sort={
                      isSorted ? (sortDirection === "asc" ? "ascending" : "descending") : undefined
                    }
                  >
                    <span className="dt-column-title">{child.label}</span>
                  </th>
                );
              })}
            </tr>
          )}
        </thead>

        <tbody>
          {isLoading ? (
            <tr key="loading-row">
              <td colSpan={leafColumns.length} className="text-center py-4">
                <div className="flex justify-center items-center">
                  <div className="animate-spin rounded-full h-6 w-6 border-b-2 border-gray-800 dark:border-white" />
                </div>
              </td>
            </tr>
          ) : data.length === 0 ? (
            <tr key="empty-row">
              <td colSpan={leafColumns.length} style={{ zIndex: 0 }} className="text-center py-4">
                {emptyMessage}
              </td>
            </tr>
          ) : (
            groupedData.map((row, rowIndex) => {
              const rowKey = row.id ?? `row-${rowIndex}`;
              const rowNumber = (currentPage - 1) * pageSize + rowIndex + 1;

              const currentGroup = groupBy ? row[groupBy] : null;
              const prevGroup =
                groupBy && rowIndex > 0 ? groupedData[rowIndex - 1][groupBy] : null;
              const isNewGroup = Boolean(groupBy && currentGroup !== prevGroup);

              return (
                <React.Fragment key={rowKey}>
                  {isNewGroup && (
                    <tr className={groupRowClassName}>
                      <td
                        colSpan={leafColumns.length}
                        className={groupCellClassName}
                        style={{ zIndex: 0 }}
                      >
                        {groupLabel
                          ? groupLabel(currentGroup, row)
                          : currentGroup || "ไม่ระบุกลุ่ม"}
                      </td>
                    </tr>
                  )}

                  <tr
                    className={onRowClick ? "cursor-pointer hover:bg-gray-50 dark:hover:bg-gray-700" : ""}
                    onClick={onRowClick ? () => onRowClick(row) : undefined}
                  >
                    {leafColumns.map((column, colIndex) => {
                      const columnKey = column.id ?? `col-${colIndex}`;
                      return (
                        <td key={`${rowKey}-${columnKey}`}
                          className={`text-${column.align || "center"} ${column.nowrap ? "whitespace-nowrap" : ""
                            } ${withBorders ? "border border-gray-200" : ""}`}
                          style={{ verticalAlign: "top", ...(column as any).tdStyle }}
                        >
                          {column.renderCell
                            ? column.renderCell(row[column.id], row, rowNumber)
                            : row[column.id]}
                        </td>
                      );
                    })}
                  </tr>
                </React.Fragment>
              );
            })
          )}
        </tbody>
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
                setPageSize(Number(e.target.value));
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
            แสดง {data.length > 0 ? (currentPage - 1) * pageSize + 1 : 0} ถึง{" "}
            {Math.min(currentPage * pageSize, totalCount || data.length)}{" "}
            จากทั้งหมด {totalCount || data.length} รายการ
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
