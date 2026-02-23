'use client';

import React from 'react';
import { LineStatusFilter } from './types';
import { FiSearch, FiDownload } from 'react-icons/fi';

interface CustomerToolbarProps {
    search: string;
    onSearchChange: (value: string) => void;
    statusFilter: LineStatusFilter;
    onStatusFilterChange: (value: LineStatusFilter) => void;
    onSearch: () => void;
    onReset: () => void;
    onExportCSV: () => void;
}

const CustomerToolbar: React.FC<CustomerToolbarProps> = ({
    search,
    onSearchChange,
    statusFilter,
    onStatusFilterChange,
    onSearch,
    onReset,
    onExportCSV,
}) => {
    const handleKeyDown = (e: React.KeyboardEvent<HTMLInputElement>) => {
        if (e.key === 'Enter') {
            onSearch();
        }
    };

    return (
        <div className="mb-4">
            <div className="bg-green-50 dark:bg-green-900/10 border border-green-200 dark:border-green-800 p-4 rounded-lg">
                <div className="grid grid-cols-1 md:grid-cols-12 gap-4">
                    {/* คำค้น */}
                    <div className="md:col-span-3">
                        <label className="block text-sm font-medium mb-2 text-gray-700 dark:text-gray-300">คำค้น</label>
                        <div className="relative">
                            <input
                                type="text"
                                placeholder="ค้นหาชื่อ / เบอร์โทร..."
                                value={search}
                                onChange={(e) => onSearchChange(e.target.value)}
                                onKeyDown={handleKeyDown}
                                className="placeholder:italic placeholder:text-slate-400 block bg-white dark:bg-gray-700 w-full rounded-md border border-gray-300 dark:border-gray-600 py-3 pl-2 pr-2 text-sm text-gray-800 dark:text-gray-200 focus:outline-none focus:ring-2 focus:ring-brand-500/20 focus:border-brand-500"
                            />
                        </div>
                    </div>

                    {/* สถานะ */}
                    <div className="md:col-span-3">
                        <label className="block text-sm font-medium mb-2 text-gray-700 dark:text-gray-300">สถานะ</label>
                        <div className="relative">
                            <select
                                value={statusFilter}
                                onChange={(e) => onStatusFilterChange(e.target.value as LineStatusFilter)}
                                className="placeholder:italic placeholder:text-slate-400 block bg-white dark:bg-gray-700 w-full rounded-md border border-gray-300 dark:border-gray-600 py-3 pl-2 pr-2 text-sm text-gray-800 dark:text-gray-200 focus:outline-none focus:ring-2 focus:ring-brand-500/20 focus:border-brand-500"
                            >
                                <option value="all">ทั้งหมด</option>
                                <option value="linked">Linked</option>
                                <option value="not_linked">Not Linked</option>
                            </select>
                        </div>
                    </div>

                    {/* ปุ่มค้นหา */}
                    <div className="md:col-span-1 flex items-end pb-1">
                        <button
                            onClick={onSearch}
                            className="primary-root text-white w-full h-[40px] inline-flex items-center justify-center gap-1 rounded-lg text-sm font-medium bg-brand-500 hover:bg-brand-600 transition-colors"
                        >
                            <FiSearch className="w-4 h-4" />
                            ค้นหา
                        </button>
                    </div>

                    {/* ปุ่มล้างค่า */}
                    <div className="md:col-span-1 flex items-end pb-1">
                        <button
                            onClick={onReset}
                            className="bg-orange-500 text-white hover:bg-orange-600 w-full h-[40px] inline-flex items-center justify-center gap-1 rounded-lg text-sm font-medium transition-colors"
                        >
                            <svg
                                xmlns="http://www.w3.org/2000/svg"
                                className="w-5 h-5"
                                fill="none"
                                viewBox="0 0 24 24"
                                stroke="currentColor"
                            >
                                <path
                                    strokeLinecap="round"
                                    strokeLinejoin="round"
                                    strokeWidth={2}
                                    d="M6 18L18 6M6 6l12 12"
                                />
                            </svg>
                            <span className="text-sm whitespace-nowrap">ล้างค่า</span>
                        </button>
                    </div>

                    {/* Export CSV */}
                    <div className="md:col-span-4 flex items-end pb-1 justify-end">
                        <button
                            onClick={onExportCSV}
                            className="inline-flex items-center gap-2 px-4 h-[40px] text-sm font-medium rounded-lg bg-white dark:bg-gray-700 text-gray-700 dark:text-gray-200 ring-1 ring-inset ring-gray-300 dark:ring-gray-600 hover:bg-gray-50 dark:hover:bg-gray-600 transition-colors"
                        >
                            <FiDownload className="w-4 h-4" />
                            Export CSV
                        </button>
                    </div>
                </div>
            </div>
        </div>
    );
};

export default CustomerToolbar;
