'use client';
import * as React from 'react';
import { usePathname } from 'next/navigation';

// Define column types
export interface Column {
  id: string;         // Unique ID for the column
  label: string;      // Display label for the column
  align?: 'left' | 'center' | 'right'; // Text alignment
  nowrap?: boolean;   // Whether text should wrap
  width?: string;     // Optional width (e.g., '100px')
  sortable?: boolean; // Whether column is sortable
  renderCell?: (value: string | number, row: RowData) => React.ReactNode; // Custom cell renderer
}

// Define row data type
export interface RowData {
  id: string | number; // Support both string (encrypted) and number IDs
  [key: string]: string | number | boolean | React.ReactNode; // Allow any properties on rows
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
  stateDuration?: number; // -1 for persistent (localStorage), 0 for session only (sessionStorage), positive number for days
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
}) => {
  // Generate unique column IDs for the colgroup
  const colIds = columns.map((col) => ({ id: col.id, width: col.width || 'auto' }));

  // Get current path using Next.js hook for better SSR support
  const pathname = usePathname();
  
  // State key for storage (include current path for route-specific state)
  const stateKey = `datatable_${id}_${(pathname || '').replace(/\//g, '_')}_state`;

  // Get storage based on stateDuration
  const getStorage = React.useCallback(() => {
    return stateDuration === 0 ? sessionStorage : localStorage;
  }, [stateDuration]);

  // Load saved state from storage
  const loadSavedState = React.useCallback(() => {
    if (!stateSave) return null;
    
    try {
      const storage = getStorage();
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
    sortDirection: 'asc' | 'desc';
  }) => {
    if (!stateSave) return;
    
    try {
      const storage = getStorage();
      const stateToSave = {
        ...state,
        timestamp: Date.now()
      };
      storage.setItem(stateKey, JSON.stringify(stateToSave));
    } catch (error) {
      console.warn('Failed to save DataTable state:', error);
    }
  }, [stateSave, stateKey, getStorage]);

  // Initialize state with saved values or defaults
  const savedState = loadSavedState();
  
  // State for sorting
  const [sortColumn, setSortColumn] = React.useState<string | null>(
    savedState?.sortColumn ?? null
  );
  const [sortDirection, setSortDirection] = React.useState<'asc' | 'desc'>(
    savedState?.sortDirection ?? 'asc'
  );

  // State for pagination
  const [currentPage, setCurrentPage] = React.useState<number>(
    savedState?.currentPage ?? 1
  );
  const [pageSize, setPageSize] = React.useState<number>(
    savedState?.pageSize ?? initialPageSize
  );

  // Function to handle column header click for sorting
  const handleSort = (columnId: string) => {
    if (sortColumn === columnId) {
      // Toggle direction if same column
      setSortDirection(sortDirection === 'asc' ? 'desc' : 'asc');
    } else {
      // Set new column and reset direction
      setSortColumn(columnId);
      setSortDirection('asc');
    }
  };

  // Calculate total pages
  const totalPages = Math.max(1, Math.ceil(data.length / pageSize));

  // Save state whenever it changes
  React.useEffect(() => {
    saveState({
      currentPage,
      pageSize,
      sortColumn,
      sortDirection
    });
  }, [currentPage, pageSize, sortColumn, sortDirection, saveState]);

  // Reset to first page if current page exceeds total pages
  React.useEffect(() => {
    if (currentPage > totalPages) {
      setCurrentPage(1);
    }
  }, [data, totalPages, currentPage]);

  // Apply sorting to data
  const sortedData = React.useMemo(() => {
    if (!sortColumn) return data;

    return [...data].sort((a, b) => {
      const aValue = a[sortColumn];
      const bValue = b[sortColumn];

      // Handle different data types
      if (typeof aValue === 'number' && typeof bValue === 'number') {
        return sortDirection === 'asc' ? aValue - bValue : bValue - aValue;
      }

      const aString = String(aValue).toLowerCase();
      const bString = String(bValue).toLowerCase();

      if (sortDirection === 'asc') {
        return aString.localeCompare(bString);
      } else {
        return bString.localeCompare(aString);
      }
    });
  }, [data, sortColumn, sortDirection]);

  return (
    <div className="overflow-x-auto">
      <table
        className={`table-hover dataTable table-striped w-full ${className}`}
        id={id}
        aria-describedby={`${id}_info`}
        style={{ width: '100%' }}
      >
        <colgroup>
          {colIds.map((col) => (
            <col key={col.id} data-dt-column={col.id} style={{ width: col.width }} />
          ))}
        </colgroup>

        <thead>
          <tr>
            {columns.map((column) => (
              <th
                key={column.id}
                className={`text-${column.align || 'center'} ${column.sortable ? 'dt-orderable-asc dt-orderable-desc' : ''} ${sortColumn === column.id ? `dt-ordering-${sortDirection}` : ''
                  }`}
                data-dt-column={column.id}
                {...(column.nowrap ? { nowrap: '' } : {})}
                {...(column.sortable ? {
                  'aria-sort': sortColumn === column.id
                    ? (sortDirection === 'asc' ? 'ascending' : 'descending')
                    : undefined,
                  'aria-label': `${column.label}: Activate to ${sortColumn === column.id && sortDirection === 'asc' ? 'invert sorting' : 'sort'}`,
                  tabIndex: 0,
                  onClick: () => column.sortable && handleSort(column.id)
                } : {})}
              >
                <span className="dt-column-title" role="button">{column.label}</span>
                {column.sortable && (
                  <span className="dt-column-order"></span>
                )}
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
            // Apply pagination to sorted data
            sortedData
              .slice((currentPage - 1) * pageSize, currentPage * pageSize)
              .map((row, rowIndex) => (
                <tr
                  key={String(row.uniqueId || row.id || rowIndex)}
                  className={onRowClick ? 'cursor-pointer hover:bg-gray-50 dark:hover:bg-gray-700' : ''}
                  onClick={onRowClick ? () => onRowClick(row) : undefined}
                >
                  {columns.map((column, colIndex) => (
                    <td
                      key={`${String(row.uniqueId || row.id || rowIndex)}-${column.id}-${colIndex}`}
                      className={`text-${column.align || 'center'} ${column.id === 'id' ? 'dt-type-numeric sorting_1' : ''}`}
                      {...(column.nowrap ? { nowrap: '' } : {})}
                    >
                      {column.renderCell
                        ? column.renderCell(row[column.id] as string | number, row)
                        : row[column.id]}
                    </td>
                  ))}
                </tr>
              ))
          )}
        </tbody>

        <tfoot></tfoot>
      </table>

      {hasPagination && (
        <div className="flex flex-col md:flex-row justify-between items-center mt-4 gap-4">
          <div className="flex items-center space-x-2">
            <label htmlFor={`${id}-page-size`} className="text-sm text-gray-600">
              แสดง
            </label>
            <select
              id={`${id}-page-size`}
              className="border rounded px-2 py-1 text-sm"
              value={pageSize}
              onChange={(e) => {
                const newPageSize = Number(e.target.value);
                setPageSize(newPageSize);
                setCurrentPage(1); // Reset to first page when changing page size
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
            Showing {sortedData.length > 0 ? (currentPage - 1) * pageSize + 1 : 0} to {
              Math.min(currentPage * pageSize, sortedData.length)
            } of {sortedData.length} entries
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
              onClick={() => setCurrentPage(prev => Math.max(1, prev - 1))}
            >
              ‹
            </button>

            <div className="flex space-x-1">
              {Array.from({ length: Math.min(5, totalPages) }, (_, i) => {
                // Show pages around current page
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
                      ? 'bg-blue-500 text-white border-blue-500'
                      : 'border-gray-300 text-gray-500 hover:bg-gray-50'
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
              onClick={() => setCurrentPage(prev => Math.min(totalPages, prev + 1))}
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
