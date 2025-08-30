// "use client";

// import * as React from "react";

// export interface Column {
//   id: string;
//   label: string;
//   align?: "left" | "center" | "right";
//   nowrap?: boolean;
//   width?: string;
//   sortable?: boolean;
//   renderCell?: (value: string | number, row: RowData) => React.ReactNode;
// }

// export interface RowData {
//   id: string | number;
//   [key: string]: any;
// }

// interface DataTableProps {
//   columns: Column[];
//   data: RowData[];
//   totalCount?: number;
//   id?: string;
//   className?: string;
//   hasPagination?: boolean;
//   onRowClick?: (row: RowData) => void;
//   isLoading?: boolean;
//   emptyMessage?: string;
//   initialPageSize?: number;
//   pageSizeOptions?: number[];
//   onFetchData?: (params: {
//     page: number;
//     pageSize: number;
//     sortColumn: string | null;
//     sortDirection: "asc" | "desc";
//   }) => void;
// }

// const DataTable: React.FC<DataTableProps> = ({
//   columns,
//   data,
//   totalCount,
//   id = "dataTable",
//   className = "",
//   hasPagination = false,
//   onRowClick,
//   isLoading = false,
//   emptyMessage = "ไม่พบข้อมูล",
//   initialPageSize = 10,
//   pageSizeOptions = [10, 25, 50, 100],
//   onFetchData,
// }) => {
//   const [sortColumn, setSortColumn] = React.useState<string | null>(null);
//   const [sortDirection, setSortDirection] = React.useState<"asc" | "desc">(
//     "asc"
//   );
//   const [currentPage, setCurrentPage] = React.useState<number>(1);
//   const [pageSize, setPageSize] = React.useState<number>(initialPageSize);

//   const totalPages = Math.max(
//     1,
//     Math.ceil((totalCount || data.length) / pageSize)
//   );

//   const handleSort = React.useCallback(
//     (columnId: string) => {
//       if (sortColumn === columnId) {
//         setSortDirection((prev) => (prev === "asc" ? "desc" : "asc"));
//       } else {
//         setSortColumn(columnId);
//         setSortDirection("asc");
//       }
//     },
//     [sortColumn]
//   );

//   React.useEffect(() => {
//     if (!onFetchData) return;
//     onFetchData({ page: currentPage, pageSize, sortColumn, sortDirection });
//   }, [onFetchData, currentPage, pageSize, sortColumn, sortDirection]);

//   return (
//     <div className="overflow-x-auto">
//       <table
//         className={`table-hover dataTable table-striped w-full ${className}`}
//         id={id}
//         aria-describedby={`${id}_info`}
//       >
//         <colgroup>
//           {columns.map((col) => (
//             <col key={col.id} style={{ width: col.width || "auto" }} />
//           ))}
//         </colgroup>

//         <thead>
//           <tr>
//             {columns.map((column) => (
//               <th
//                 key={column.id}
//                 className={`text-${column.align || "center"} ${
//                   column.sortable ? "cursor-pointer" : ""
//                 } ${
//                   sortColumn === column.id ? `dt-ordering-${sortDirection}` : ""
//                 }`}
//                 onClick={
//                   column.sortable ? () => handleSort(column.id) : undefined
//                 }
//                 onKeyDown={(e) => {
//                   if (e.key === "Enter" || e.key === " ") {
//                     column.sortable && handleSort(column.id);
//                   }
//                 }}
//                 aria-sort={
//                   sortColumn === column.id
//                     ? sortDirection === "asc"
//                       ? "ascending"
//                       : "descending"
//                     : undefined
//                 }
//                 tabIndex={column.sortable ? 0 : -1}
//               >
//                 <span className="dt-column-title">{column.label}</span>
//               </th>
//             ))}
//           </tr>
//         </thead>

//         <tbody>
//           {isLoading ? (
//             <tr>
//               <td colSpan={columns.length} className="text-center py-4">
//                 <div className="flex justify-center items-center">
//                   <div className="animate-spin rounded-full h-6 w-6 border-b-2 border-gray-800 dark:border-white"></div>
//                 </div>
//               </td>
//             </tr>
//           ) : data.length === 0 ? (
//             <tr>
//               <td colSpan={columns.length} className="text-center py-4">
//                 {emptyMessage}
//               </td>
//             </tr>
//           ) : (
//             data.map((row) => (
//               <tr
//                 key={row.id}
//                 className={
//                   onRowClick
//                     ? "cursor-pointer hover:bg-gray-50 dark:hover:bg-gray-700"
//                     : ""
//                 }
//                 onClick={onRowClick ? () => onRowClick(row) : undefined}
//               >
//                 {columns.map((column) => (
//                   <td
//                     key={`${row.id}-${column.id}`}
//                     className={`text-${column.align || "center"}`}
//                     {...(column.nowrap ? { nowrap: "" } : {})}
//                   >
//                     {column.renderCell
//                       ? column.renderCell(row[column.id], row)
//                       : row[column.id]}
//                   </td>
//                 ))}
//               </tr>
//             ))
//           )}
//         </tbody>
//       </table>

//       {hasPagination && (
//         <div className="flex flex-col md:flex-row justify-between items-center mt-4 gap-4">
//           <div className="flex items-center space-x-2">
//             <label
//               htmlFor={`${id}-page-size`}
//               className="text-sm text-gray-600"
//             >
//               แสดง
//             </label>
//             <select
//               id={`${id}-page-size`}
//               className="border rounded px-2 py-1 text-sm"
//               value={pageSize}
//               onChange={(e) => {
//                 setPageSize(Number(e.target.value));
//                 setCurrentPage(1);
//               }}
//             >
//               {pageSizeOptions.map((size) => (
//                 <option key={size} value={size}>
//                   {size}
//                 </option>
//               ))}
//             </select>
//             <span className="text-sm text-gray-600">รายการต่อหน้า</span>
//           </div>

//           <div className="text-sm text-gray-500">
//             Showing {data.length > 0 ? (currentPage - 1) * pageSize + 1 : 0} to{" "}
//             {Math.min(currentPage * pageSize, totalCount || data.length)} of{" "}
//             {totalCount || data.length} entries
//           </div>

//           <div className="flex items-center space-x-1">
//             <button
//               className="px-3 py-1 rounded border border-gray-300 text-gray-500 disabled:opacity-50 hover:bg-gray-50"
//               disabled={currentPage === 1}
//               onClick={() => setCurrentPage(1)}
//             >
//               «
//             </button>
//             <button
//               className="px-3 py-1 rounded border border-gray-300 text-gray-500 disabled:opacity-50 hover:bg-gray-50"
//               disabled={currentPage === 1}
//               onClick={() => setCurrentPage((prev) => Math.max(1, prev - 1))}
//             >
//               ‹
//             </button>

//             {Array.from({ length: Math.min(5, totalPages) }, (_, i) => {
//               let pageNum;
//               if (totalPages <= 5) {
//                 pageNum = i + 1;
//               } else if (currentPage <= 3) {
//                 pageNum = i + 1;
//               } else if (currentPage >= totalPages - 2) {
//                 pageNum = totalPages - 4 + i;
//               } else {
//                 pageNum = currentPage - 2 + i;
//               }

//               return (
//                 <button
//                   key={pageNum}
//                   className={`px-3 py-1 rounded border ${
//                     currentPage === pageNum
//                       ? "bg-blue-500 text-white border-blue-500"
//                       : "border-gray-300 text-gray-500 hover:bg-gray-50"
//                   }`}
//                   onClick={() => setCurrentPage(pageNum)}
//                 >
//                   {pageNum}
//                 </button>
//               );
//             })}

//             <button
//               className="px-3 py-1 rounded border border-gray-300 text-gray-500 disabled:opacity-50 hover:bg-gray-50"
//               disabled={currentPage === totalPages}
//               onClick={() =>
//                 setCurrentPage((prev) => Math.min(totalPages, prev + 1))
//               }
//             >
//               ›
//             </button>
//             <button
//               className="px-3 py-1 rounded border border-gray-300 text-gray-500 disabled:opacity-50 hover:bg-gray-50"
//               disabled={currentPage === totalPages}
//               onClick={() => setCurrentPage(totalPages)}
//             >
//               »
//             </button>
//           </div>
//         </div>
//       )}
//     </div>
//   );
// };

// export default DataTable;

"use client";

import * as React from "react";

export interface Column {
  id: string;
  // label: string;
  label: React.ReactNode;
  align?: "left" | "center" | "right";
  nowrap?: boolean;
  width?: string;
  sortable?: boolean;
  renderCell?: (value: string | number, row: RowData) => React.ReactNode;
  sortField?: string; // เพิ่ม sortField ที่เป็น optional
  children?: Column[];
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

  const countLeafs = (c: Column): number =>
    c.children?.length ? c.children.length : 1;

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

  React.useEffect(() => {
    if (!onFetchData) return;
    onFetchData({ page: currentPage, pageSize, sortColumn, sortDirection });
  }, [onFetchData, currentPage, pageSize, sortColumn, sortDirection]);

  return (
    <div className="overflow-x-auto">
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
            {columns.map((column) => {
              const isGroup = (column.children?.length ?? 0) > 0;
              const align = column.align || "center";
              const isSorted =
                !isGroup &&
                sortColumn === (column.sortField || column.id);

              const thClass = `text-${align} ${!isGroup && column.sortable ? "cursor-pointer" : ""} ${isSorted ? `dt-ordering-${sortDirection}` : ""
                } ${column.nowrap ? "whitespace-nowrap" : ""} ${withBorders ? "border border-gray-300 bg-gray-100" : ""
                }`;

              return (
                <th
                  key={column.id}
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
              <td colSpan={leafColumns.length} className="text-center py-4">
                {emptyMessage}
              </td>
            </tr>
          ) : (
            data.map((row) => (
              <tr
                key={row.id}
                className={onRowClick ? "cursor-pointer hover:bg-gray-50 dark:hover:bg-gray-700" : ""}
                onClick={onRowClick ? () => onRowClick(row) : undefined}
              >
                {leafColumns.map((column) => (
                  <td
                    key={`${row.id}-${column.id}`}
                    className={`text-${column.align || "center"} ${column.nowrap ? "whitespace-nowrap" : ""
                      } ${withBorders ? "border border-gray-200" : ""}`}
                    style={{ verticalAlign: "top", ...(column as any).tdStyle }}
                    {...(column.nowrap ? { nowrap: "" } : {})}
                  >
                    {column.renderCell
                      ? column.renderCell(row[column.id], row)
                      : row[column.id]}
                  </td>
                ))}
              </tr>
            ))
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
