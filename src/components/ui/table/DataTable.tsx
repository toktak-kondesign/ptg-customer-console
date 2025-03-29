'use client';
import * as React from 'react';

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
  id: string | number;
  [key: string]: string | number; // Allow any properties on rows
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
}) => {
  // Generate unique column IDs for the colgroup
  const colIds = columns.map((col) => ({ id: col.id, width: col.width || 'auto' }));

  // State for sorting
  const [sortColumn, setSortColumn] = React.useState<string | null>(null);
  const [sortDirection, setSortDirection] = React.useState<'asc' | 'desc'>('asc');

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
            sortedData.map((row) => (
              <tr
                key={row.id}
                className={onRowClick ? 'cursor-pointer hover:bg-gray-50 dark:hover:bg-gray-700' : ''}
                onClick={onRowClick ? () => onRowClick(row) : undefined}
              >
                {columns.map((column) => (
                  <td
                    key={`${row.id}-${column.id}`}
                    className={`text-${column.align || 'center'} ${column.id === 'id' ? 'dt-type-numeric sorting_1' : ''}`}
                    {...(column.nowrap ? { nowrap: '' } : {})}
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

        <tfoot></tfoot>
      </table>

      {hasPagination && (
        <div className="flex justify-between items-center mt-4">
          <div className="text-sm text-gray-500">
            Showing {sortedData.length > 0 ? 1 : 0} to {sortedData.length} of {sortedData.length} entries
          </div>
          {/* Simple pagination could go here */}
          <div className="flex space-x-2">
            <button className="px-3 py-1 rounded border border-gray-300 text-gray-500 disabled:opacity-50" disabled>
              Previous
            </button>
            <button className="px-3 py-1 rounded border border-gray-300 text-gray-500 disabled:opacity-50" disabled>
              Next
            </button>
          </div>
        </div>
      )}
    </div>
  );
};

export default DataTable;
