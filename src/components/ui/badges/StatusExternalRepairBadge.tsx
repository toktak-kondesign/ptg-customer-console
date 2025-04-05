'use client';
import * as React from 'react';
import { FontAwesomeIcon } from '@fortawesome/react-fontawesome';
import { faCheck, faHourglassHalf, faTimes } from '@fortawesome/free-solid-svg-icons';

type StatusType = 'active' | 'inactive' | 'pending' | 'banned';

interface StatusBadgeProps {
  status: StatusType | string;
  className?: string;
}

const StatusExternalRepairBadge: React.FC<StatusBadgeProps> = ({ status, className = '' }) => {
  // Map status to styling
  const getStatusStyles = (status: string) => {
    const statusLower = status.toLowerCase();
    switch (statusLower) {
      case 'ส่งซ่อมภายนอก':
        return 'bg-green-100 text-green-800 dark:bg-green-900 dark:text-green-300';
      case 'ผู้จัดการฝ่ายอนุมัติแล้ว':
        return 'bg-green-100 text-green-800 dark:bg-green-900 dark:text-green-300';
      case 'อยู่ระหว่างดำเนินการ':
        return 'bg-sky-100 text-sky-800 dark:bg-sky-900 dark:text-sky-300';
      case 'รอผู้จัดการฝ่ายอนุมัติ':
        return 'bg-yellow-100 text-yellow-800 dark:bg-yellow-900 dark:text-yellow-300';
      case 'รอมอบหมายงานช่าง':
        return 'bg-yellow-100 text-yellow-800 dark:bg-yellow-900 dark:text-yellow-300';
      case 'ยกเลิก':
        return 'bg-red-100 text-red-800 dark:bg-red-900 dark:text-red-300';
      case 'ผู้จัดการฝ่ายไม่อนุมัติ':
        return 'bg-red-100 text-red-800 dark:bg-red-900 dark:text-red-300';
      default:
        return 'bg-gray-100 text-gray-800 dark:bg-gray-700 dark:text-gray-300';
    }
  };

  const getIconStyles = (status: string) => {
    const statusLower = status.toLowerCase();
    switch (statusLower) {
      case 'ผู้จัดการฝ่ายอนุมัติแล้ว':
        return faCheck;
      case 'ดำเนินการเสร็จแล้ว':
        return faCheck;
      case 'อยู่ระหว่างดำเนินการ':
        return faCheck;
      case 'รอผู้จัดการฝ่ายอนุมัติ':
        return faHourglassHalf;
      case 'รอมอบหมายงานช่าง':
        return faHourglassHalf;
      case 'ยกเลิก':
        return faTimes;
      case 'ผู้จัดการฝ่ายไม่อนุมัติ':
        return faTimes;
      default:
        return faCheck;
    }
  };

  const statusStyles = getStatusStyles(status);

  return (
    <span
      className={`inline-block w-full rounded-full px-2.5 py-1 text-xs font-medium ${statusStyles} ${className}`}
    >
      <FontAwesomeIcon icon={getIconStyles(status)} className={`px-2.5`} />
      {status}
    </span>
  );
};

export default StatusExternalRepairBadge;
