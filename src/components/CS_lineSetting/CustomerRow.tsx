'use client';

import React from 'react';
import { Customer } from './types';
import Badge from '@/components/ui/badge/Badge';
interface CustomerRowProps {
    customer: Customer;
    rowNumber: number;
    liffBaseUrl: string;
}

const CustomerRow: React.FC<CustomerRowProps> = ({
    customer,
    rowNumber,
}) => {
    const isLinked = customer.LineStatus === null || customer.LineStatus === '0';

    return (
        <tr className="border-b border-gray-100 dark:border-gray-700 hover:bg-gray-50 dark:hover:bg-gray-700/50 transition-colors">
            <td className="px-4 py-3 text-center text-sm text-gray-500 dark:text-gray-400">
                {rowNumber}
            </td>
            <td className="px-4 py-3">
                <p className="text-sm font-medium text-gray-800 dark:text-white">{customer.firstname} {customer.lastname}</p>
            </td>
            <td className="px-4 py-3">
                <p className="text-sm text-gray-600 dark:text-gray-300 font-mono">{customer.phonenumber}</p>
            </td>
            <td className="px-4 py-3 text-center">
                <Badge variant="light" color={!isLinked ? 'success' : 'error'} size="sm">
                    {!isLinked ? 'Linked' : 'Not Linked'}
                </Badge>
            </td>
            <td className="px-4 py-3 text-center">
                <p className="text-sm text-gray-500 dark:text-gray-400">
                    {customer.Verified_At ? formatDateTime(customer.Verified_At) : '-'}
                </p>
            </td>

        </tr>
    );
};

function formatDateTime(dateStr: string): string {
    try {
        const date = new Date(dateStr);
        return date.toLocaleDateString('th-TH', {
            year: 'numeric',
            month: 'short',
            day: 'numeric',
            hour: '2-digit',
            minute: '2-digit',
        });
    } catch {
        return dateStr;
    }
}

export default CustomerRow;
