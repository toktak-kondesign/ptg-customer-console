import React from 'react'
import Label from '@/components/form/Label';
import Button from '@/components/ui/button/Button';

interface SearchProps {
    search: string;
    status: string;
    onSearchChange: (value: string) => void;
    onPmStatusChange: (value: string) => void;
    onSearch: () => void;
    onReset: () => void;
    onGoBack: () => void;
}

export default function Search({
    search,
    status,
    onSearchChange,
    onPmStatusChange,
    onSearch,
    onReset,
    onGoBack,
}: SearchProps) {
    return (
        <div>
            <h1 className="flex items-center text-lg dark:text-white/90 border-b pb-4">
                <div className="flex-1 flex items-center gap-4">
                    <span className="font-medium">รายการ ::</span>
                    <div className="min-w-[300px]">
                        แจ้งเตือนครบกำหนด
                    </div>
                </div>
                <Button
                    className="ml-2 -mt-4 mb-2"
                    variant="outline"
                    size="sm"
                    onClick={onGoBack}
                >
                    <svg
                        xmlns="http://www.w3.org/2000/svg"
                        fill="none"
                        viewBox="0 0 24 24"
                        strokeWidth={1.5}
                        stroke="currentColor"
                        className="size-6"
                    >
                        <path
                            strokeLinecap="round"
                            strokeLinejoin="round"
                            d="M10.5 19.5 3 12m0 0 7.5-7.5M3 12h18"
                        />
                    </svg>
                    ย้อนกลับ
                </Button>
            </h1>
            <div className="mt-6">
                <div className="bg-green-50 border border-green-200 p-4 rounded-lg">
                    <div className="grid grid-cols-1 md:grid-cols-12 gap-4">
                        {/* คำค้น */}
                        <div className="md:col-span-3">
                            <Label className="block text-sm font-medium mb-2">คำค้น</Label>
                            <div className="relative">
                                <input
                                    type="text"
                                    value={search}
                                    placeholder="ค้นหาจากชื่อเจ้าของรถ..."
                                    onChange={(e) => onSearchChange(e.target.value)}
                                    className="placeholder:italic placeholder:text-slate-400 block bg-white w-full rounded-md border border-gray-300 py-3 pl-2 pr-2 text-sm"
                                />
                            </div>
                        </div>
                        {/* สถานะ */}
                        <div className="md:col-span-3">
                            <Label className="block text-sm font-medium mb-2">สถานะ</Label>
                            <div className="relative">
                                <select
                                    value={status}
                                    onChange={(e) => onPmStatusChange(e.target.value)}
                                    className="placeholder:italic placeholder:text-slate-400 block bg-white w-full rounded-md border border-gray-300 py-3 pl-2 pr-2 text-sm"
                                >
                                    <option value="">ทั้งหมด</option>
                                    <option value="1">ยังไม่มีรายการเปลี่ยน</option>
                                    <option value="2">ใกล้ถึงกำหนดเปลี่ยน</option>
                                    <option value="3">ถึงกำหนดเปลี่ยน</option>
                                </select>
                            </div>
                        </div>
                        {/* ปุ่มค้นหา */}
                        <div className="md:col-span-1 flex items-end pb-1">
                            <Button
                                variant="outline"
                                size="sm"
                                className="primary-root text-white w-full h-[40px]"
                                onClick={onSearch}
                            >
                                ค้นหา
                            </Button>
                        </div>
                        {/* ปุ่มล้างค่า */}
                        <div className="md:col-span-1 flex items-end pb-1">
                            <Button
                                size="sm"
                                className="bg-orange-500 text-white hover:bg-orange-600 flex items-center gap-1 w-full h-[40px]"
                                onClick={onReset}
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
                            </Button>
                        </div>
                    </div>
                </div>
            </div>
        </div>
    )
}
