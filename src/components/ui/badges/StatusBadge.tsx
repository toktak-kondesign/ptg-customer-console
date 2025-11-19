'use client';
import * as React from 'react';

type StatusType = 'active' | 'inactive' | 'pending' | 'banned';

interface StatusBadgeProps {
  status: StatusType | string;
  className?: string;
}

const StatusBadge: React.FC<StatusBadgeProps> = ({ status, className = '' }) => {
  // Map status to styling
  const getStatusStyles = (status: string) => {
    const statusLower = status.toLowerCase();
    switch (statusLower) {
      case 'active':
      case 'ใช้งาน':
      case 'ปกติ':
      case 'สถานะปกติ':
      case '0':
        return 'bg-green-100 w-32 text-green-800 dark:bg-green-900 dark:text-green-300';
      case 'inactive':
      case 'ปิด':
      case 'ปิดแผนงาน':
      case '1':
      case 'ปิด':
        return 'bg-red-100 w-32 text-red-800 dark:bg-red-900 dark:text-red-300';
      case 'pending':
      case 'รอดำเนินการ':
      case 'อยู่ระหว่างซ่อมแซม':
        return 'bg-yellow-100 text-yellow-800 dark:bg-yellow-900 dark:text-yellow-300';
      case 'banned':
      case 'ระงับ':
        return 'bg-red-100 text-red-800 dark:bg-red-900 dark:text-red-300';
      default:
        return 'bg-gray-100 text-gray-800 dark:bg-gray-700 dark:text-gray-300';
    }
  };

  const getStatusText = (status: string) => {
    const statusLower = status.toLowerCase();
    switch (statusLower) {
      case '0':
        return 'ใช้งาน';
      case '1':
        return 'ปิด';
      default:
        return null;
    }
  };

  const statusStyles = getStatusStyles(status);
  const statusText = getStatusText(status);

  return (
    <span
      className={`px-2.5 py-1 rounded-full text-xs font-medium  inline-block ${statusStyles} ${className}`}
    >
      {statusText ?? status}
    </span>
  );
};

export default StatusBadge;
