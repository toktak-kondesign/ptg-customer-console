'use client';
import React, { useState, useRef, useEffect } from 'react';
import Link from 'next/link';
import { FontAwesomeIcon } from '@fortawesome/react-fontawesome';
import {
  faEdit,
  faTrash,
  faEye,
  faLock,
  faList,
  faCheck,
  faTools,
  faEllipsisVertical
} from '@fortawesome/free-solid-svg-icons';
import { encryptId } from '@/utils/idEncryption';

type CloseType = {
  type?: string;
};

interface TableActionsDropdownProps {
  id: string | number;
  onEdit?: (id: string | number) => void;
  onDelete?: (id: string | number) => void;
  onView?: (id: string | number) => void;
  onPermissions?: (id: string | number) => void;
  onList?: (id: string | number) => void;
  onRepairOutside?: (id: string | number) => void;
  onClose?: (id: string | number) => void;
  onApprove?: (id: string | number) => void;
  editHref?: string;
  viewHref?: string;
  permissionsHref?: string;
  listHref?: string;
  repairOutsideHref?: string;
  closeHref?: string;
  approveHref?: string;
  className?: string;
  style?: React.CSSProperties;
  viewType?: Record<string, string | undefined>;
  viewNo?: string;
  closeType?: CloseType;
  closeNo?: string;
  approveNo?: string;
  buttonPosition?: 'left' | 'right';
}

const TableActionsDropdown: React.FC<TableActionsDropdownProps> = ({
  id,
  onEdit,
  onDelete,
  onView,
  onPermissions,
  onList,
  onRepairOutside,
  onClose,
  onApprove,
  editHref,
  viewHref,
  permissionsHref,
  listHref,
  repairOutsideHref,
  closeHref,
  approveHref,
  className = '',
  style,
  viewType = {},
  viewNo = '',
  closeType = {},
  closeNo = '',
  approveNo = '',
  buttonPosition = 'right',
}) => {
  const [isOpen, setIsOpen] = useState(false);
  const dropdownRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    function handleClickOutside(event: MouseEvent) {
      if (dropdownRef.current && !dropdownRef.current.contains(event.target as Node)) {
        setIsOpen(false);
      }
    }

    document.addEventListener('mousedown', handleClickOutside);
    return () => {
      document.removeEventListener('mousedown', handleClickOutside);
    };
  }, []);

  const toggleDropdown = () => {
    setIsOpen(!isOpen);
  };

  const handleEditClick = (e: React.MouseEvent) => {
    if (!editHref && onEdit) {
      e.preventDefault();
      onEdit(id);
    }
    setIsOpen(false);
  };

  const handleDeleteClick = (e: React.MouseEvent) => {
    if (onDelete) {
      e.preventDefault();
      onDelete(id);
    }
    setIsOpen(false);
  };

  const handleViewClick = (e: React.MouseEvent) => {
    if (!viewHref && onView) {
      e.preventDefault();
      onView(id);
    }
    setIsOpen(false);
  };

  const handlePermissionsClick = (e: React.MouseEvent) => {
    if (!permissionsHref && onPermissions) {
      e.preventDefault();
      onPermissions(id);
    }
    setIsOpen(false);
  };

  const handleListClick = (e: React.MouseEvent) => {
    if (!listHref && onList) {
      e.preventDefault();
      onList(id);
    }
    setIsOpen(false);
  };

  const handleRepairOutsideClick = (e: React.MouseEvent) => {
    if (!repairOutsideHref && onRepairOutside) {
      e.preventDefault();
      onRepairOutside(id);
    }
    setIsOpen(false);
  };

  const handleCloseClick = (e: React.MouseEvent) => {
    if (!closeHref && onClose) {
      e.preventDefault();
      onClose(id);
    }
    setIsOpen(false);
  };

  const handleApproveClick = (e: React.MouseEvent) => {
    if (!approveHref && onApprove) {
      e.preventDefault();
      onApprove(id);
    }
    setIsOpen(false);
  };

  // Calculate position class based on buttonPosition prop
  const positionClass = buttonPosition === 'left' ? 'left-0' : 'right-0';

  return (
    <div className={`relative inline-block text-left ${className}`} ref={dropdownRef} style={style}>
      <button
        onClick={toggleDropdown}
        className="inline-flex items-center justify-center rounded-sm bg-white p-1 font-medium text-gray-700 ring-1 ring-gray-300 transition ring-inset hover:bg-gray-50 dark:bg-gray-800 dark:text-gray-400 dark:ring-gray-700 dark:hover:bg-white/[0.03] dark:hover:text-gray-300"
      >
        <FontAwesomeIcon icon={faEllipsisVertical} className="h-4 w-4" />
      </button>

      {isOpen && (
        <div className={`absolute z-50 ${positionClass} mt-2 w-48 rounded-md bg-white shadow-lg ring-1 ring-black ring-opacity-5 focus:outline-none dark:bg-gray-800 dark:ring-gray-700`}>
          <div className="py-1">
            {/* View Button */}
            {(onView || viewHref) && (
              viewHref ? (
                <Link
                  href={viewType ? `${viewHref}/${encryptId(id)}?mode=view&type=${viewType?.type}&no=${viewNo}` : `${viewHref}/${encryptId(id)}?mode=view&no=${viewNo}`}
                  className="flex items-center px-4 py-2 text-sm text-gray-700 hover:bg-gray-100 hover:text-gray-900 dark:text-gray-300 dark:hover:bg-gray-700"
                  onClick={handleViewClick}
                >
                  <FontAwesomeIcon icon={faEye} className="mr-3 h-4 w-4" />
                  <span>ดู</span>
                </Link>
              ) : (
                <button
                  onClick={handleViewClick}
                  className="flex w-full items-center px-4 py-2 text-sm text-gray-700 hover:bg-gray-100 hover:text-gray-900 dark:text-gray-300 dark:hover:bg-gray-700"
                >
                  <FontAwesomeIcon icon={faEye} className="mr-3 h-4 w-4" />
                  <span>ดู</span>
                </button>
              )
            )}

            {/* Edit Button */}
            {(onEdit || editHref) && (
              editHref ? (
                <Link
                  href={`${editHref}/${encryptId(id)}`}
                  className="flex items-center px-4 py-2 text-sm text-gray-700 hover:bg-gray-100 hover:text-gray-900 dark:text-gray-300 dark:hover:bg-gray-700"
                  onClick={handleEditClick}
                >
                  <FontAwesomeIcon icon={faEdit} className="mr-3 h-4 w-4" />
                  <span>แก้ไข</span>
                </Link>
              ) : (
                <button
                  onClick={handleEditClick}
                  className="flex w-full items-center px-4 py-2 text-sm text-gray-700 hover:bg-gray-100 hover:text-gray-900 dark:text-gray-300 dark:hover:bg-gray-700"
                >
                  <FontAwesomeIcon icon={faEdit} className="mr-3 h-4 w-4" />
                  <span>แก้ไข</span>
                </button>
              )
            )}

            {/* Permissions Button */}
            {(onPermissions || permissionsHref) && (
              permissionsHref ? (
                <Link
                  href={`${permissionsHref}/${encryptId(id)}`}
                  className="flex items-center px-4 py-2 text-sm text-gray-700 hover:bg-gray-100 hover:text-gray-900 dark:text-gray-300 dark:hover:bg-gray-700"
                  onClick={handlePermissionsClick}
                >
                  <FontAwesomeIcon icon={faLock} className="mr-3 h-4 w-4" />
                  <span>กำหนดสิทธิ์การใช้งาน</span>
                </Link>
              ) : (
                <button
                  onClick={handlePermissionsClick}
                  className="flex w-full items-center px-4 py-2 text-sm text-gray-700 hover:bg-gray-100 hover:text-gray-900 dark:text-gray-300 dark:hover:bg-gray-700"
                >
                  <FontAwesomeIcon icon={faLock} className="mr-3 h-4 w-4" />
                  <span>กำหนดสิทธิ์การใช้งาน</span>
                </button>
              )
            )}

            {/* List Button */}
            {(onList || listHref) && (
              listHref ? (
                <Link
                  href={`${listHref}/${encryptId(id)}`}
                  className="flex items-center px-4 py-2 text-sm text-gray-700 hover:bg-gray-100 hover:text-gray-900 dark:text-gray-300 dark:hover:bg-gray-700"
                  onClick={handleListClick}
                >
                  <FontAwesomeIcon icon={faList} className="mr-3 h-4 w-4" />
                  <span>รายการ</span>
                </Link>
              ) : (
                <button
                  onClick={handleListClick}
                  className="flex w-full items-center px-4 py-2 text-sm text-gray-700 hover:bg-gray-100 hover:text-gray-900 dark:text-gray-300 dark:hover:bg-gray-700"
                >
                  <FontAwesomeIcon icon={faList} className="mr-3 h-4 w-4" />
                  <span>รายการ</span>
                </button>
              )
            )}

            {/* Repair Outside Button */}
            {(onRepairOutside || repairOutsideHref) && (
              repairOutsideHref ? (
                <Link
                  href={`${repairOutsideHref}/${encryptId(id)}`}
                  className="flex items-center px-4 py-2 text-sm text-gray-700 hover:bg-gray-100 hover:text-gray-900 dark:text-gray-300 dark:hover:bg-gray-700"
                  onClick={handleRepairOutsideClick}
                >
                  <FontAwesomeIcon icon={faTools} className="mr-3 h-4 w-4" />
                  <span>ซ่อมนอก</span>
                </Link>
              ) : (
                <button
                  onClick={handleRepairOutsideClick}
                  className="flex w-full items-center px-4 py-2 text-sm text-gray-700 hover:bg-gray-100 hover:text-gray-900 dark:text-gray-300 dark:hover:bg-gray-700"
                >
                  <FontAwesomeIcon icon={faTools} className="mr-3 h-4 w-4" />
                  <span>ซ่อมนอก</span>
                </button>
              )
            )}

            {/* Close Button */}
            {(onClose || closeHref) && (
              closeHref ? (
                <Link
                  href={closeType ? `${closeHref}/${encryptId(id)}?type=${closeType?.type}&no=${closeNo}` : `${closeHref}/${encryptId(id)}?no=${closeNo}`}
                  className="flex items-center px-4 py-2 text-sm text-gray-700 hover:bg-gray-100 hover:text-gray-900 dark:text-gray-300 dark:hover:bg-gray-700"
                  onClick={handleCloseClick}
                >
                  <FontAwesomeIcon icon={faCheck} className="mr-3 h-4 w-4" />
                  <span>ปิดงาน</span>
                </Link>
              ) : (
                <button
                  onClick={handleCloseClick}
                  className="flex w-full items-center px-4 py-2 text-sm text-gray-700 hover:bg-gray-100 hover:text-gray-900 dark:text-gray-300 dark:hover:bg-gray-700"
                >
                  <FontAwesomeIcon icon={faCheck} className="mr-3 h-4 w-4" />
                  <span>ปิดงาน</span>
                </button>
              )
            )}

            {/* Approve Button */}
            {(onApprove || approveHref) && (
              approveHref ? (
                <Link
                  href={`${approveHref}/${encryptId(id)}?no=${approveNo}`}
                  className="flex items-center px-4 py-2 text-sm text-gray-700 hover:bg-gray-100 hover:text-gray-900 dark:text-gray-300 dark:hover:bg-gray-700"
                  onClick={handleApproveClick}
                >
                  <FontAwesomeIcon icon={faCheck} className="mr-3 h-4 w-4" />
                  <span>อนุมัติ</span>
                </Link>
              ) : (
                <button
                  onClick={handleApproveClick}
                  className="flex w-full items-center px-4 py-2 text-sm text-gray-700 hover:bg-gray-100 hover:text-gray-900 dark:text-gray-300 dark:hover:bg-gray-700"
                >
                  <FontAwesomeIcon icon={faCheck} className="mr-3 h-4 w-4" />
                  <span>อนุมัติ</span>
                </button>
              )
            )}

            {/* Delete Button */}
            {onDelete && (
              <button
                onClick={handleDeleteClick}
                className="flex w-full items-center px-4 py-2 text-sm text-red-600 hover:bg-gray-100 dark:text-red-500 dark:hover:bg-gray-700"
              >
                <FontAwesomeIcon icon={faTrash} className="mr-3 h-4 w-4" />
                <span>ลบ</span>
              </button>
            )}
          </div>
        </div>
      )}
    </div>
  );
};

export default TableActionsDropdown;
