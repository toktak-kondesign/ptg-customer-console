'use client';

import React from 'react';
import { LineStats } from './types';
import { FiUsers, FiLink, FiLink2, FiRefreshCw } from 'react-icons/fi';

interface LineStatsSectionProps {
    stats: LineStats | null;
    loading: boolean;
}

const LineStatsSection: React.FC<LineStatsSectionProps> = ({ stats, loading }) => {
    if (loading) {
        return (
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
                {[...Array(4)].map((_, i) => (
                    <div key={i} className="bg-white dark:bg-gray-800 rounded-2xl shadow-md p-5 animate-pulse">
                        <div className="h-4 bg-gray-200 dark:bg-gray-700 rounded w-1/2 mb-3"></div>
                        <div className="h-8 bg-gray-200 dark:bg-gray-700 rounded w-1/3"></div>
                    </div>
                ))}
            </div>
        );
    }

    const linkedPercent =
        stats && stats.total_customers > 0
            ? Math.round((stats.linked / stats.total_customers) * 100)
            : 0;

    const cards = [
        {
            label: 'Total Customers',
            value: stats?.total_customers ?? 0,
            icon: <FiUsers className="w-5 h-5" />,
            color: 'bg-blue-100 dark:bg-blue-900/30 text-blue-600 dark:text-blue-400',
            subtitle: 'ลูกค้าทั้งหมด',
        },
        {
            label: 'Linked',
            value: stats?.linked ?? 0,
            icon: <FiLink className="w-5 h-5" />,
            color: 'bg-green-100 dark:bg-green-900/30 text-green-600 dark:text-green-400',
            subtitle: `${linkedPercent}% เชื่อมต่อแล้ว`,
        },
        {
            label: 'Not Linked',
            value: stats?.not_linked ?? 0,
            icon: <FiLink2 className="w-5 h-5" />,
            color: 'bg-red-100 dark:bg-red-900/30 text-red-600 dark:text-red-400',
            subtitle: 'ยังไม่เชื่อมต่อ',
        },
        {
            label: 'Last Sync',
            value: stats?.last_sync ? formatDate(stats.last_sync) : '-',
            icon: <FiRefreshCw className="w-5 h-5" />,
            color: 'bg-purple-100 dark:bg-purple-900/30 text-purple-600 dark:text-purple-400',
            subtitle: 'ซิงค์ล่าสุด',
            isDate: true,
        },
    ];

    return (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
            {cards.map((card) => (
                <div
                    key={card.label}
                    className="bg-white dark:bg-gray-800 rounded-2xl shadow-md p-5 hover:shadow-lg transition-shadow"
                >
                    <div className="flex items-center justify-between mb-3">
                        <span className="text-sm font-medium text-gray-500 dark:text-gray-400">
                            {card.label}
                        </span>
                        <div className={`w-9 h-9 rounded-lg flex items-center justify-center ${card.color}`}>
                            {card.icon}
                        </div>
                    </div>
                    <p
                        className={`font-bold text-gray-800 dark:text-white ${card.isDate ? 'text-base' : 'text-2xl'
                            }`}
                    >
                        {typeof card.value === 'number' ? card.value.toLocaleString() : card.value}
                    </p>
                    <p className="text-xs text-gray-400 dark:text-gray-500 mt-1">{card.subtitle}</p>

                    {/* Linked progress bar */}
                    {card.label === 'Linked' && stats && stats.total_customers > 0 && (
                        <div className="mt-3">
                            <div className="w-full bg-gray-200 dark:bg-gray-700 rounded-full h-1.5">
                                <div
                                    className="bg-green-500 h-1.5 rounded-full transition-all duration-500"
                                    style={{ width: `${linkedPercent}%` }}
                                ></div>
                            </div>
                        </div>
                    )}
                </div>
            ))}
        </div>
    );
};

function formatDate(dateStr: string): string {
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

export default LineStatsSection;
