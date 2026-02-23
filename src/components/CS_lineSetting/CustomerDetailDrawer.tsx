'use client';

import React from 'react';
import { Customer } from './types';
import Badge from '@/components/ui/badge/Badge';
import { FiX, FiPhone, FiUser, FiTruck, FiLink, FiClock } from 'react-icons/fi';

interface CustomerDetailDrawerProps {
    customer: Customer | null;
    isOpen: boolean;
    onClose: () => void;
}

const CustomerDetailDrawer: React.FC<CustomerDetailDrawerProps> = ({
    customer,
    isOpen,
    onClose,
}) => {
    if (!isOpen || !customer) return null;

    const isLinked = customer.line_user_id !== null;

    return (
        <>
            {/* Backdrop */}
            <div
                className="fixed inset-0 bg-gray-800/50 backdrop-blur-[3px] z-[9998]"
                onClick={onClose}
            />

            {/* Drawer */}
            <div className="fixed right-0 top-0 h-full w-full sm:w-[400px] bg-white dark:bg-gray-800 shadow-2xl z-[9999] overflow-y-auto transition-transform">
                {/* Header */}
                <div className="sticky top-0 bg-white dark:bg-gray-800 border-b border-gray-200 dark:border-gray-700 p-6 flex items-center justify-between">
                    <h3 className="text-lg font-semibold text-gray-800 dark:text-white">
                        รายละเอียดลูกค้า
                    </h3>
                    <button
                        onClick={onClose}
                        className="w-9 h-9 flex items-center justify-center rounded-full bg-gray-100 dark:bg-gray-700 text-gray-500 hover:text-gray-700 dark:hover:text-white transition-colors"
                    >
                        <FiX className="w-5 h-5" />
                    </button>
                </div>

                {/* Content */}
                <div className="p-6 space-y-6">
                    {/* Customer Avatar & Name */}
                    <div className="text-center">
                        <div className="w-16 h-16 bg-brand-100 dark:bg-brand-500/20 rounded-full flex items-center justify-center mx-auto mb-3">
                            <FiUser className="w-8 h-8 text-brand-600 dark:text-brand-400" />
                        </div>
                        <h4 className="text-lg font-semibold text-gray-800 dark:text-white">
                            {customer.name}
                        </h4>
                        <Badge variant="light" color={isLinked ? 'success' : 'error'} size="sm">
                            {isLinked ? 'LINE Linked' : 'Not Linked'}
                        </Badge>
                    </div>

                    {/* Detail Items */}
                    <div className="space-y-4">
                        <DetailItem icon={<FiPhone />} label="เบอร์โทร" value={customer.phone} />
                        <DetailItem icon={<FiTruck />} label="ทะเบียนรถ" value={customer.plate || '-'} />
                        <DetailItem
                            icon={<FiLink />}
                            label="LINE User ID"
                            value={customer.line_user_id || 'ยังไม่เชื่อมต่อ'}
                            mono={!!customer.line_user_id}
                        />
                        <DetailItem
                            icon={<FiClock />}
                            label="Verified At"
                            value={customer.verified_at ? formatDateTime(customer.verified_at) : 'ยังไม่ยืนยัน'}
                        />
                    </div>
                </div>
            </div>
        </>
    );
};

interface DetailItemProps {
    icon: React.ReactNode;
    label: string;
    value: string;
    mono?: boolean;
}

const DetailItem: React.FC<DetailItemProps> = ({ icon, label, value, mono }) => (
    <div className="flex items-start gap-3">
        <div className="w-9 h-9 bg-gray-100 dark:bg-gray-700 rounded-lg flex items-center justify-center text-gray-500 dark:text-gray-400 shrink-0 mt-0.5">
            {icon}
        </div>
        <div>
            <p className="text-xs text-gray-500 dark:text-gray-400">{label}</p>
            <p className={`text-sm text-gray-800 dark:text-gray-200 ${mono ? 'font-mono' : ''}`}>
                {value}
            </p>
        </div>
    </div>
);

function formatDateTime(dateStr: string): string {
    try {
        const date = new Date(dateStr);
        return date.toLocaleDateString('th-TH', {
            year: 'numeric',
            month: 'long',
            day: 'numeric',
            hour: '2-digit',
            minute: '2-digit',
        });
    } catch {
        return dateStr;
    }
}

export default CustomerDetailDrawer;
