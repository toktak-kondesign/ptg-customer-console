'use client';

import React from 'react';
import { Customer } from './types';
import Badge from '@/components/ui/badge/Badge';
import { FiCopy, FiSend, FiEye } from 'react-icons/fi';

interface CustomerRowProps {
    customer: Customer;
    rowNumber: number;
    onCopyLiffLink: (customer: Customer) => void;
    onResendLink: (customer: Customer) => void;
    onView: (customer: Customer) => void;
    liffBaseUrl: string;
}

const CustomerRow: React.FC<CustomerRowProps> = ({
    customer,
    rowNumber,
    onCopyLiffLink,
    onResendLink,
    onView,
}) => {
    const isLinked = customer.line_user_id !== null;

    return (
        <tr className="border-b border-gray-100 dark:border-gray-700 hover:bg-gray-50 dark:hover:bg-gray-700/50 transition-colors">
            <td className="px-4 py-3 text-center text-sm text-gray-500 dark:text-gray-400">
                {rowNumber}
            </td>
            <td className="px-4 py-3">
                <p className="text-sm font-medium text-gray-800 dark:text-white">{customer.name}</p>
            </td>
            <td className="px-4 py-3">
                <p className="text-sm text-gray-600 dark:text-gray-300 font-mono">{customer.phone}</p>
            </td>
            <td className="px-4 py-3">
                <p className="text-sm text-gray-600 dark:text-gray-300">{customer.plate || '-'}</p>
            </td>
            <td className="px-4 py-3 text-center">
                <Badge variant="light" color={isLinked ? 'success' : 'error'} size="sm">
                    {isLinked ? 'Linked' : 'Not Linked'}
                </Badge>
            </td>
            <td className="px-4 py-3 text-center">
                <p className="text-sm text-gray-500 dark:text-gray-400">
                    {customer.verified_at ? formatDateTime(customer.verified_at) : '-'}
                </p>
            </td>
            <td className="px-4 py-3">
                <div className="flex items-center justify-center gap-1">
                    {!isLinked && (
                        <>
                            <button
                                onClick={() => onCopyLiffLink(customer)}
                                className="p-2 text-gray-500 hover:text-brand-500 hover:bg-brand-50 dark:hover:bg-brand-500/10 rounded-lg transition-colors"
                                title="Copy LIFF Link"
                            >
                                <FiCopy className="w-4 h-4" />
                            </button>
                            <button
                                onClick={() => onResendLink(customer)}
                                className="p-2 text-gray-500 hover:text-blue-500 hover:bg-blue-50 dark:hover:bg-blue-500/10 rounded-lg transition-colors"
                                title="Resend Link"
                            >
                                <FiSend className="w-4 h-4" />
                            </button>
                        </>
                    )}
                    <button
                        onClick={() => onView(customer)}
                        className="p-2 text-gray-500 hover:text-green-500 hover:bg-green-50 dark:hover:bg-green-500/10 rounded-lg transition-colors"
                        title="View"
                    >
                        <FiEye className="w-4 h-4" />
                    </button>
                </div>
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
