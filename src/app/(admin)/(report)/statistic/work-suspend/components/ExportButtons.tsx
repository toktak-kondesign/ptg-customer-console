'use client';

interface ExportButtonsProps {
    onExportExcel: () => void;
    loading?: boolean;
    exporting?: boolean;
}

export default function ExportButtons({ onExportExcel, loading, exporting }: ExportButtonsProps) {
    return (
        <div className="flex gap-2 items-center">
            <button
                type="button"
                onClick={onExportExcel}
                disabled={loading || exporting}
                className="inline-flex items-center gap-1.5 px-4 py-2 text-sm font-medium text-white bg-green-600 rounded-lg hover:bg-green-700 focus:ring-2 focus:ring-green-300 disabled:opacity-50 disabled:cursor-not-allowed transition-colors shadow-sm"
            >
                <svg className="w-4 h-4" viewBox="0 0 24 24" fill="currentColor">
                    <path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8l-6-6zM6 20V4h7v5h5v11H6z" />
                    <path d="M8 12h2l1.5 2.5L13 12h2l-2.5 3.5L15 19h-2l-1.5-2.5L10 19H8l2.5-3.5L8 12z" />
                </svg>
                {exporting ? 'กำลังส่งออก...' : 'ส่งออก Excel'}
            </button>
        </div>
    );
}
