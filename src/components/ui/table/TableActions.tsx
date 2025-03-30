'use client';
import * as React from 'react';
import { Tooltip } from '@/components/ui/tooltip/Tooltip';
import Link from 'next/link';

interface TableActionProps {
  id: string | number; // Support both string (encrypted) or number IDs
  onEdit?: (id: string | number) => void;
  onDelete?: (id: string | number) => void;
  onPermissions?: (id: string | number) => void;
  onList?: (id: string | number) => void;
  editHref?: string;
  permissionsHref?: string;
  listHref?: string;
  className?: string;
}

const TableActions: React.FC<TableActionProps> = ({
  id,
  onEdit,
  onDelete,
  onPermissions,
  onList,
  editHref,
  permissionsHref,
  listHref,
  className = '',
}) => {
  // Handle edit click if no href provided
  const handleEditClick = (e: React.MouseEvent) => {
    if (!editHref && onEdit) {
      e.preventDefault();
      onEdit(id);
    }
  };

  // Handle permissions click if no href provided
  const handlePermissionsClick = (e: React.MouseEvent) => {
    if (!permissionsHref && onPermissions) {
      e.preventDefault();
      onPermissions(id);
    }
  };

    // Handle permissions click if no href provided
    const handleListClick = (e: React.MouseEvent) => {
      if (!listHref && onList) {
        e.preventDefault();
        onList(id);
      }
    };

  // Handle delete button click
  const handleDeleteClick = (e: React.MouseEvent) => {
    e.preventDefault();
    if (onDelete) {
      onDelete(id);
    }
  };

  return (
    <div className={`flex gap-2 justify-center ${className}`}>
      {/* Permissions Button */}
      {(onPermissions || permissionsHref) && (
        permissionsHref ? (
          <Tooltip content="กำหนดสิทธิ์การใช้งาน">
            <Link
              href={`${permissionsHref}/${id}`}
              className="inline-flex items-center justify-center font-medium rounded-sm transition mb-2 p-1 bg-white text-gray-700 ring-1 ring-inset ring-gray-300 hover:bg-gray-50 dark:bg-gray-800 dark:text-gray-400 dark:ring-gray-700 dark:hover:bg-white/[0.03] dark:hover:text-gray-300"
              onClick={handlePermissionsClick}
            >
              <svg xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" strokeWidth={1.5} stroke="currentColor" className="w-4 h-4">
                <path strokeLinecap="round" strokeLinejoin="round" d="M16.5 10.5V6.75a4.5 4.5 0 1 0-9 0v3.75m-.75 11.25h10.5a2.25 2.25 0 0 0 2.25-2.25v-6.75a2.25 2.25 0 0 0-2.25-2.25H6.75a2.25 2.25 0 0 0-2.25 2.25v6.75a2.25 2.25 0 0 0 2.25 2.25Z" />
              </svg>
            </Link>
          </Tooltip>
        ) : (
          <Tooltip content="กำหนดสิทธิ์การใช้งาน">
            <button
              onClick={handlePermissionsClick}
              className="inline-flex items-center justify-center font-medium rounded-sm transition mb-2 p-2 bg-white text-gray-700 ring-1 ring-inset ring-gray-300 hover:bg-gray-50 dark:bg-gray-800 dark:text-gray-400 dark:ring-gray-700 dark:hover:bg-white/[0.03] dark:hover:text-gray-300"
            >
              <svg xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" strokeWidth={1.5} stroke="currentColor" className="w-4 h-4">
                <path strokeLinecap="round" strokeLinejoin="round" d="M16.5 10.5V6.75a4.5 4.5 0 1 0-9 0v3.75m-.75 11.25h10.5a2.25 2.25 0 0 0 2.25-2.25v-6.75a2.25 2.25 0 0 0-2.25-2.25H6.75a2.25 2.25 0 0 0-2.25 2.25v6.75a2.25 2.25 0 0 0 2.25 2.25Z" />
              </svg>
            </button>
          </Tooltip>
        )
      )}

           {/* List Button */}
           {(onList || listHref) && (
        listHref ? (
          <Tooltip content="รายการ">
            <Link
              href={`${listHref}/${id}`}
              className="inline-flex items-center justify-center font-medium rounded-sm transition mb-2 p-1 bg-white text-gray-700 ring-1 ring-inset ring-gray-300 hover:bg-gray-50 dark:bg-gray-800 dark:text-gray-400 dark:ring-gray-700 dark:hover:bg-white/[0.03] dark:hover:text-gray-300"
              onClick={handleListClick}
            >
            <svg xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" strokeWidth={1.5} stroke="currentColor" className="w-4 h-4">
              <path strokeLinecap="round" strokeLinejoin="round" d="M12 4.5v15m7.5-7.5h-15" />
            </svg>
            </Link>
          </Tooltip>
        ) : (
          <Tooltip content="รายการ">
            <button
              onClick={handleListClick}
              className="inline-flex items-center justify-center font-medium rounded-sm transition mb-2 p-2 bg-white text-gray-700 ring-1 ring-inset ring-gray-300 hover:bg-gray-50 dark:bg-gray-800 dark:text-gray-400 dark:ring-gray-700 dark:hover:bg-white/[0.03] dark:hover:text-gray-300"
            >
             <svg xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" strokeWidth={1.5} stroke="currentColor" className="w-4 h-4">
              <path strokeLinecap="round" strokeLinejoin="round" d="M12 4.5v15m7.5-7.5h-15" />
            </svg>
            </button>
          </Tooltip>
        )
      )}

      {/* Edit Button */}
      {(onEdit || editHref) && (
        editHref ? (
          <Tooltip content="แก้ไข">
            <Link
              href={`${editHref}/${id}`}
              className="inline-flex items-center justify-center font-medium rounded-lg transition mb-2 p-1 hover:bg-blue-600 dark:bg-blue-600 dark:hover:bg-blue-700 hover:text-white"
              onClick={handleEditClick}
            >
              <svg xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" strokeWidth={1.5} stroke="currentColor" className="w-5 h-5">
                <path strokeLinecap="round" strokeLinejoin="round" d="m16.862 4.487 1.687-1.688a1.875 1.875 0 1 1 2.652 2.652L10.582 16.07a4.5 4.5 0 0 1-1.897 1.13L6 18l.8-2.685a4.5 4.5 0 0 1 1.13-1.897l8.932-8.931Zm0 0L19.5 7.125M18 14v4.75A2.25 2.25 0 0 1 15.75 21H5.25A2.25 2.25 0 0 1 3 18.75V8.25A2.25 2.25 0 0 1 5.25 6H10" />
              </svg>
            </Link>
          </Tooltip>
        ) : (
          <Tooltip content="แก้ไข">
            <button
              onClick={handleEditClick}
              className="inline-flex items-center justify-center font-medium rounded-lg transition mb-2 p-1 hover:bg-blue-600 dark:bg-blue-600 dark:hover:bg-blue-700 hover:text-white"
            >
              <svg xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" strokeWidth={1.5} stroke="currentColor" className="w-5 h-5">
                <path strokeLinecap="round" strokeLinejoin="round" d="m16.862 4.487 1.687-1.688a1.875 1.875 0 1 1 2.652 2.652L10.582 16.07a4.5 4.5 0 0 1-1.897 1.13L6 18l.8-2.685a4.5 4.5 0 0 1 1.13-1.897l8.932-8.931Zm0 0L19.5 7.125M18 14v4.75A2.25 2.25 0 0 1 15.75 21H5.25A2.25 2.25 0 0 1 3 18.75V8.25A2.25 2.25 0 0 1 5.25 6H10" />
              </svg>
              <svg xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" strokeWidth={1.5} stroke="currentColor" className="size-6">
                <path strokeLinecap="round" strokeLinejoin="round" d="m16.862 4.487 1.687-1.688a1.875 1.875 0 1 1 2.652 2.652L10.582 16.07a4.5 4.5 0 0 1-1.897 1.13L6 18l.8-2.685a4.5 4.5 0 0 1 1.13-1.897l8.932-8.931Zm0 0L19.5 7.125M18 14v4.75A2.25 2.25 0 0 1 15.75 21H5.25A2.25 2.25 0 0 1 3 18.75V8.25A2.25 2.25 0 0 1 5.25 6H10" />
              </svg>

            </button>
          </Tooltip>
        )
      )}

      {/* Delete Button */}
      {onDelete && (
        <Tooltip content="ลบ">
          <button
            onClick={handleDeleteClick}
            className="inline-flex items-center justify-center font-medium rounded-lg transition mb-2 p-1 hover:text-white hover:bg-red-600 dark:bg-red-600 dark:hover:bg-red-700"
          >
            <svg xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" strokeWidth={1.5} stroke="currentColor" className="w-5 h-5">
              <path strokeLinecap="round" strokeLinejoin="round" d="m14.74 9-.346 9m-4.788 0L9.26 9m9.968-3.21c.342.052.682.107 1.022.166m-1.022-.165L18.16 19.673a2.25 2.25 0 0 1-2.244 2.077H8.084a2.25 2.25 0 0 1-2.244-2.077L4.772 5.79m14.456 0a48.108 48.108 0 0 0-3.478-.397m-12 .562c.34-.059.68-.114 1.022-.165m0 0a48.11 48.11 0 0 1 3.478-.397m7.5 0v-.916c0-1.18-.91-2.164-2.09-2.201a51.964 51.964 0 0 0-3.32 0c-1.18.037-2.09 1.022-2.09 2.201v.916m7.5 0a48.667 48.667 0 0 0-7.5 0" />
            </svg>
          </button>
        </Tooltip>
      )}
    </div>
  );
};

export default TableActions;
