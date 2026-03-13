'use client';
interface BtnSearchProps {
    onSearch: () => void;
    onReset: () => void;
    loading?: boolean;
}
export default function BtnSearch({ onSearch, onReset, loading = false }: BtnSearchProps) {
    return (
        <div className="flex items-end justify-end gap-2">
            <button
                type="button"
                id="search"
                onClick={onSearch}
                disabled={loading}
                className="primary-root text-white px-4 py-2 rounded-md hover:bg-blue-600 transition disabled:opacity-50 disabled:cursor-not-allowed"
            >
                ค้นหา
            </button>

            <button
                type="button"
                onClick={onReset}
                disabled={loading}
                className="bg-orange-500 hover:bg-orange-600 text-white px-4 py-2 rounded-md transition disabled:opacity-50 disabled:cursor-not-allowed"
            >
                ล้างค่า
            </button>
        </div>
    )
}
