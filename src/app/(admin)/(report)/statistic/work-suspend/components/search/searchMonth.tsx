'use client';
import { useCallback } from 'react';
import { RepairType, SearchMonthParams, select2Option } from '../../types/workSuspend';
import BtnSearch from '@/components/button/btnSearch';
import Label from '@/components/form/Label';
import Select2Persistent from './Select2Persistent';
import { WorkSuspendService } from '../../services/workSuspendService';

interface SearchMonthProps {
    searchParams: SearchMonthParams;
    setSearchParams: React.Dispatch<React.SetStateAction<SearchMonthParams>>;
    onSearch: () => void;
    onReset: () => void;
}

export default function SearchMonth({ searchParams, setSearchParams, onSearch, onReset }: SearchMonthProps) {
    const currentYear = new Date().getFullYear();
    const years = Array.from({ length: 4 }, (_, i) => currentYear - i);

    const fetchOption = useCallback(async (inputValue: string) => {
        try {
            const data: RepairType[] = await WorkSuspendService.getrepair_type(inputValue);
            return data
                .filter((item) =>
                    item.text.toLowerCase().includes(inputValue.toLowerCase())
                )
                .map((item) => ({
                    value: item.id,
                    label: item.text,
                    is_flagtype: item.is_flagtype
                }));
        } catch {
            return [];
        }
    }, []);
    const fetchOptionEquipments = useCallback(async (inputValue: string) => {
        try {
            const data: select2Option[] = await WorkSuspendService.getEquipments(inputValue);
            const keyword = inputValue.toLowerCase();
            return data
                .filter((item) =>
                    `${item.text} ${item.option?.xVehicleID_c} ${item.option?.Description}`
                        .toLowerCase()
                        .includes(keyword)
                )
                .map((item) => ({
                    value: item.id,
                    label: item.option?.xVehicleID_c + ' || ' + item.option?.Description
                }));
        } catch {
            return [];
        }
    }, []);
    const handleSearch = () => {
        onSearch();
    };

    const handleReset = () => {
        onReset();
    };

    return (
        <div>
            <div className="grid grid-cols-1 lg:grid-cols-3 gap-6 items-start">
                {/* Title */}
                <div className="lg:col-span-1">
                    <h3 className="text-xl font-semibold text-gray-800 dark:text-white">
                        สรุปการพักใบงานรายเดือน
                    </h3>
                    <p className="text-sm text-gray-500 mt-1">
                        แสดงสถิติการพักใบงานแยกตามรายเดือน ประจำปี พ.ศ. {searchParams.year + 543}
                    </p>
                </div>

                {/* Filter */}
                <div className="lg:col-span-2">
                    <div className="bg-white dark:bg-gray-800 p-5 rounded-xl shadow-sm border border-gray-200 dark:border-gray-700">
                        <div className="grid grid-cols-1 md:grid-cols-4 gap-4 mb-4">
                            <div>
                                <Label>เลือกปี</Label>
                                <select
                                    value={searchParams.year}
                                    onChange={(e) => setSearchParams(prev => ({ ...prev, year: Number(e.target.value) }))}
                                    className="w-full rounded-md border border-gray-300 bg-white py-2 px-3 shadow-sm focus:border-indigo-500 focus:outline-none focus:ring-indigo-500 sm:text-sm dark:bg-gray-700 dark:border-gray-600 dark:text-white"
                                >
                                    {years.map((y) => (
                                        <option key={y} value={y}>
                                            {y + 543}
                                        </option>
                                    ))}
                                </select>
                            </div>
                            <div>
                                <Label>ประเภทงานซ่อม</Label>
                                <Select2Persistent
                                    value={searchParams.repair_type}
                                    onChange={(value) => setSearchParams(prev => ({ ...prev, repair_type: value }))}
                                    fetchOptions={fetchOption}
                                    isSearchable={true}
                                    placeholder="ทั้งหมด"
                                    required={false}
                                />
                            </div>
                            <div>
                                <Label>อุปกรณ์</Label>
                                <Select2Persistent
                                    value={searchParams.equipment_id}
                                    onChange={(value) => setSearchParams(prev => ({ ...prev, equipment_id: value }))}
                                    fetchOptions={fetchOptionEquipments}
                                    isSearchable={true}
                                    placeholder="ทั้งหมด"
                                    required={false}
                                />
                            </div>
                        </div>
                        <BtnSearch onSearch={handleSearch} onReset={handleReset} />
                    </div>
                </div>
            </div>
        </div>
    )
}
