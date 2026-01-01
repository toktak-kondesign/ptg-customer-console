'use client';
import * as React from "react";

interface Props {
    show: boolean;
    onClose: () => void;
    reason: string;
    setReason: (value: string) => void;
    onConfirm: () => void;
}

const PMPlanDeleteChecksheetModal: React.FC<Props> = ({
    show,
    onClose,
    reason,
    setReason,
    onConfirm,
}) => {
    if (!show) return null;

    return (
        <div className="fixed inset-0 z-[1060] flex items-center justify-center bg-black/50">
            <div className="bg-white dark:bg-gray-800 rounded-lg shadow-xl w-full max-w-md mx-4">
                {/* Header */}
                <div className="flex items-center justify-between p-6 border-b border-gray-200 dark:border-gray-700">
                    <h2 className="text-xl font-semibold text-gray-900 dark:text-white">
                        โปรดกรอกเหตุผล
                    </h2>
                    <button
                        onClick={onClose}
                        className="text-gray-400 hover:text-gray-600 dark:hover:text-gray-300"
                    >
                        <svg className="w-6 h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
                        </svg>
                    </button>
                </div>

                {/* Body */}
                <div className="p-6">
                    <textarea
                        value={reason}
                        onChange={(e) => setReason(e.target.value)}
                        onBlur={(e) => setReason(e.target.value.trim())}
                        placeholder="กรอกเหตุผล..."
                        rows={4}
                        className="w-full px-3 py-2 border border-blue-400 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-blue-500 dark:bg-gray-700 dark:border-gray-600 dark:text-white resize-none"
                    />
                </div>

                {/* Footer */}
                <div className="flex justify-center gap-3 p-6 pt-0">
                    <button
                        type="button"
                        onClick={onConfirm}
                        disabled={!reason.trim()}
                        className="px-8 py-2.5 bg-green-600 text-white rounded-lg hover:bg-green-700 font-medium disabled:bg-gray-400 disabled:cursor-not-allowed disabled:hover:bg-gray-400"
                    >
                        บันทึก
                    </button>
                    <button
                        type="button"
                        onClick={onClose}
                        className="px-8 py-2.5 bg-red-600 text-white rounded-lg hover:bg-red-700 font-medium"
                    >
                        ยกเลิก
                    </button>
                </div>
            </div>
        </div>
    );
};

export default PMPlanDeleteChecksheetModal;
