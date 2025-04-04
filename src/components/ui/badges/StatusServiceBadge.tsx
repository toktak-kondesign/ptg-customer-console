'use client';
import * as React from 'react';
import { FontAwesomeIcon } from '@fortawesome/react-fontawesome';
import { faCheck, faHourglassHalf, faTimes } from '@fortawesome/free-solid-svg-icons';

type StatusType = 'active' | 'inactive' | 'pending' | 'banned';

interface StatusBadgeProps {
  status: StatusType | string;
  className?: string;
}

const StatusServiceBadge: React.FC<StatusBadgeProps> = ({ status, className = '' }) => {
  // Map status to styling
  const getStatusStyles = (status: string) => {
    const statusLower = status.toLowerCase();
    switch (statusLower) {
      case 'ดำเนินการเสร็จแล้ว':
        return 'bg-green-100 text-green-800 dark:bg-green-900 dark:text-green-300 ';
      case 'ส่งซ่อมภายนอก':
        return 'bg-yellow-100 text-yellow-800 dark:bg-yellow-900 dark:text-yellow-300';
    }
  };

  const getIconStyles = (status: string) => {
    const statusLower = status.toLowerCase();
    switch (statusLower) {
      case 'ดำเนินการเสร็จแล้ว':
        return faCheck;
      case 'ส่งซ่อมภายนอก':
        return faHourglassHalf;
      default:
        return faCheck;
    }
  };

  const statusStyles = getStatusStyles(status);

  return (
    <span
      className={`px-5 py-1 rounded-full text-xs font-medium mb-1  inline-block whitespace-nowrap ${statusStyles} ${className}`}
    >
      <FontAwesomeIcon icon={getIconStyles(status)} className={`pr-2.5`} />
      {status}
    </span>
  );
};

export default StatusServiceBadge;
