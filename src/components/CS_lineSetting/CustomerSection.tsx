'use client';

import React from 'react';
import { Customer, LineStatusFilter } from './types';
import CustomerRow from './CustomerRow';
import CustomerToolbar from './CustomerToolbar';

interface CustomerSectionProps {
    customers: Customer[];
    totalCount: number;
    loading: boolean;
    search: string;
    onSearchChange: (value: string) => void;
    statusFilter: LineStatusFilter;
    onStatusFilterChange: (value: LineStatusFilter) => void;
    onSearch: () => void;
    onReset: () => void;
    page: number;
    perPage: number;
    onPageChange: (page: number) => void;
    onPerPageChange: (perPage: number) => void;
    onCopyLiffLink: (customer: Customer) => void;
    onResendLink: (customer: Customer) => void;
    onView: (customer: Customer) => void;
    onExportCSV: () => void;
    liffBaseUrl: string;
}

const CustomerSection: React.FC<CustomerSectionProps> = ({
    customers,
    totalCount,
    loading,
    search,
    onSearchChange,
    statusFilter,
    onStatusFilterChange,
    onSearch,
    onReset,
    page,
    perPage,
    onPageChange,
    onPerPageChange,
    onCopyLiffLink,
    onResendLink,
    onView,
    onExportCSV,
    liffBaseUrl,
}) => {
    const totalPages = Math.ceil(totalCount / perPage);
    const startRow = (page - 1) * perPage;

    return (
        <div className="bg-white dark:bg-gray-800 rounded-2xl shadow-md p-6">
            <h3 className="text-lg font-semibold text-gray-800 dark:text-white mb-4">
                รายชื่อลูกค้า
            </h3>

            <CustomerToolbar
                search={search}
                onSearchChange={onSearchChange}
                statusFilter={statusFilter}
                onStatusFilterChange={onStatusFilterChange}
                onSearch={onSearch}
                onReset={onReset}
                onExportCSV={onExportCSV}
            />

            {/* Table */}
            <div className="overflow-x-auto rounded-lg border border-gray-200 dark:border-gray-700">
                <table className="w-full">
                    <thead>
                        <tr className="bg-gray-50 dark:bg-gray-700/50">
                            <th className="px-4 py-3 text-center text-xs font-semibold text-gray-500 dark:text-gray-400 uppercase tracking-wider w-16">
                                #
                            </th>
                            <th className="px-4 py-3 text-left text-xs font-semibold text-gray-500 dark:text-gray-400 uppercase tracking-wider">
                                ชื่อ
                            </th>
                            <th className="px-4 py-3 text-left text-xs font-semibold text-gray-500 dark:text-gray-400 uppercase tracking-wider">
                                เบอร์โทร
                            </th>
                            <th className="px-4 py-3 text-left text-xs font-semibold text-gray-500 dark:text-gray-400 uppercase tracking-wider">
                                ทะเบียนรถ
                            </th>
                            <th className="px-4 py-3 text-center text-xs font-semibold text-gray-500 dark:text-gray-400 uppercase tracking-wider">
                                LINE Status
                            </th>
                            <th className="px-4 py-3 text-center text-xs font-semibold text-gray-500 dark:text-gray-400 uppercase tracking-wider">
                                Verified At
                            </th>
                            <th className="px-4 py-3 text-center text-xs font-semibold text-gray-500 dark:text-gray-400 uppercase tracking-wider w-32">
                                Action
                            </th>
                        </tr>
                    </thead>
                    <tbody>
                        {loading ? (
                            [...Array(5)].map((_, i) => (
                                <tr key={i} className="border-b border-gray-100 dark:border-gray-700">
                                    {[...Array(7)].map((_, j) => (
                                        <td key={j} className="px-4 py-3">
                                            <div className="h-4 bg-gray-200 dark:bg-gray-700 rounded animate-pulse"></div>
                                        </td>
                                    ))}
                                </tr>
                            ))
                        ) : customers.length === 0 ? (
                            <tr>
                                <td colSpan={7} className="px-4 py-12 text-center text-gray-400 dark:text-gray-500">
                                    ไม่พบข้อมูลลูกค้า
                                </td>
                            </tr>
                        ) : (
                            customers.map((customer, index) => (
                                <CustomerRow
                                    key={customer.id}
                                    customer={customer}
                                    rowNumber={startRow + index + 1}
                                    onCopyLiffLink={onCopyLiffLink}
                                    onResendLink={onResendLink}
                                    onView={onView}
                                    liffBaseUrl={liffBaseUrl}
                                />
                            ))
                        )}
                    </tbody>
                </table>
            </div>

            {/* Pagination */}
            {totalCount > 0 && (
                <div className="flex flex-col sm:flex-row items-center justify-between mt-4 gap-3">
                    <div className="flex items-center gap-2 text-sm text-gray-500 dark:text-gray-400">
                        <span>แสดง</span>
                        <select
                            value={perPage}
                            onChange={(e) => onPerPageChange(Number(e.target.value))}
                            className="px-2 py-1 rounded border border-gray-300 dark:border-gray-600 bg-white dark:bg-gray-700 text-gray-800 dark:text-gray-200 text-sm focus:outline-none focus:ring-2 focus:ring-brand-500/20"
                        >
                            {[10, 25, 50, 100].map((size) => (
                                <option key={size} value={size}>
                                    {size}
                                </option>
                            ))}
                        </select>
                        <span>
                            จาก {totalCount.toLocaleString()} รายการ
                        </span>
                    </div>

                    <div className="flex items-center gap-1">
                        <button
                            onClick={() => onPageChange(page - 1)}
                            disabled={page <= 1}
                            className="px-3 py-1.5 text-sm rounded-lg border border-gray-300 dark:border-gray-600 text-gray-600 dark:text-gray-300 hover:bg-gray-50 dark:hover:bg-gray-700 disabled:opacity-40 disabled:cursor-not-allowed transition-colors"
                        >
                            ก่อนหน้า
                        </button>

                        {generatePageNumbers(page, totalPages).map((p, i) =>
                            p === '...' ? (
                                <span key={`ellipsis-${i}`} className="px-2 text-gray-400">
                                    ...
                                </span>
                            ) : (
                                <button
                                    key={p}
                                    onClick={() => onPageChange(p as number)}
                                    className={`px-3 py-1.5 text-sm rounded-lg transition-colors ${page === p
                                        ? 'bg-brand-500 text-white'
                                        : 'border border-gray-300 dark:border-gray-600 text-gray-600 dark:text-gray-300 hover:bg-gray-50 dark:hover:bg-gray-700'
                                        }`}
                                >
                                    {p}
                                </button>
                            )
                        )}

                        <button
                            onClick={() => onPageChange(page + 1)}
                            disabled={page >= totalPages}
                            className="px-3 py-1.5 text-sm rounded-lg border border-gray-300 dark:border-gray-600 text-gray-600 dark:text-gray-300 hover:bg-gray-50 dark:hover:bg-gray-700 disabled:opacity-40 disabled:cursor-not-allowed transition-colors"
                        >
                            ถัดไป
                        </button>
                    </div>
                </div>
            )}
        </div>
    );
};

function generatePageNumbers(current: number, total: number): (number | string)[] {
    if (total <= 7) return Array.from({ length: total }, (_, i) => i + 1);

    const pages: (number | string)[] = [1];

    if (current > 3) pages.push('...');

    const start = Math.max(2, current - 1);
    const end = Math.min(total - 1, current + 1);

    for (let i = start; i <= end; i++) {
        pages.push(i);
    }

    if (current < total - 2) pages.push('...');
    pages.push(total);

    return pages;
}

export default CustomerSection;
