'use client';
import React, { useState } from 'react';
import { Modal } from '@/components/ui/modal';

interface ProblemDetailCellProps {
    value: string | number;
    title: string;
}

const MAX_LENGTH = 80;

export default function ProblemDetailCell({ value, title }: ProblemDetailCellProps) {
    const [isOpen, setIsOpen] = useState(false);
    const text = String(value || '-');

    if (text.length <= MAX_LENGTH) {
        return <span className="whitespace-pre-wrap break-words leading-relaxed w-[200px]">{text}</span>;
    }

    return (
        <>
            <div className="whitespace-pre-wrap break-words leading-relaxed w-[200px]">
                {text.slice(0, MAX_LENGTH)}...
                <button
                    type="button"
                    onClick={() => setIsOpen(true)}
                    className="ml-1 text-blue-600 hover:text-blue-800 hover:underline text-xs font-medium cursor-pointer"
                >
                    ดูเพิ่มเติม
                </button>
            </div>
            <Modal
                isOpen={isOpen}
                onClose={() => setIsOpen(false)}
                className="max-w-[600px] m-4 p-6 lg:p-8"
            >
                <div>
                    <h4 className="text-base font-semibold text-gray-800 dark:text-white mb-4">
                        {title}
                    </h4>
                    <div className="text-sm text-gray-700 dark:text-gray-300 whitespace-pre-wrap break-words leading-relaxed max-h-[60vh] overflow-y-auto">
                        {text}
                    </div>
                    <div className="flex justify-end mt-6">
                        <button
                            type="button"
                            onClick={() => setIsOpen(false)}
                            className="px-4 py-2 text-sm font-medium text-gray-700 bg-gray-100 rounded-lg hover:bg-gray-200 transition-colors dark:bg-gray-700 dark:text-gray-300 dark:hover:bg-gray-600"
                        >
                            ปิด
                        </button>
                    </div>
                </div>
            </Modal>
        </>
    );
}
