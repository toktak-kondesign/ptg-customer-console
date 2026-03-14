'use client';
import { useState, useMemo } from 'react';
import DataTable from '@/components/ui/table/DataTableApi';
import { columnsYearlyData } from '../../types/columnsDatatable';
import { WorkSuspendService } from '../../services/workSuspendService';
import { exportExcel } from '../../services/downloadReport';
import ExportButtons from '../ExportButtons';

const currentBuddhistYear = new Date().getFullYear() + 543;
const yearOptions = Array.from({ length: 15 }, (_, i) => String(currentBuddhistYear - i));

export default function YearlyTab() {
    const [startYear, setStartYear] = useState(String(currentBuddhistYear - 4));
    const [endYear, setEndYear] = useState(String(currentBuddhistYear));
    const mockData = useMemo(() => WorkSuspendService.getYearlyMockData(startYear, endYear), [startYear, endYear]);
    const [loading] = useState(false);

    const handleExportExcel = () => {
        exportExcel({
            title: `สรุปการพักใบงานรายปี ${startYear}-${endYear}`,
            columns: columnsYearlyData,
            data: mockData.data,
            fileName: `work-suspend-yearly-${startYear}-${endYear}`,
        });
    };

    return (
        <div>
            <div className="mt-3 bg-white p-8 rounded-md shadow-md text-sm dark:bg-gray-800 dark:text-white/90">
                <div className="flex items-center gap-4 flex-wrap">
                    <div>
                        <h3 className="text-lg font-semibold text-gray-700 dark:text-white">สรุปการพักใบงานรายปี</h3>
                        <p className="text-gray-500 dark:text-gray-400 mt-1">แสดงสถิติการพักใบงานแยกตามรายปี</p>
                    </div>
                    <div className="flex items-center gap-2 ml-auto">
                        <label className="text-sm font-medium text-gray-700 dark:text-gray-300">ปีเริ่มต้น</label>
                        <select
                            value={startYear}
                            onChange={(e) => {
                                const val = e.target.value;
                                setStartYear(val);
                                if (parseInt(val) > parseInt(endYear)) setEndYear(val);
                            }}
                            className="border border-gray-300 rounded-md px-3 py-2 text-sm bg-white dark:bg-gray-700 dark:border-gray-600 dark:text-white focus:ring-2 focus:ring-blue-500 focus:border-blue-500"
                        >
                            {yearOptions.map((y) => (
                                <option key={y} value={y}>{y}</option>
                            ))}
                        </select>
                        <label className="text-sm font-medium text-gray-700 dark:text-gray-300">สิ้นสุด</label>
                        <select
                            value={endYear}
                            onChange={(e) => {
                                const val = e.target.value;
                                setEndYear(val);
                                if (parseInt(val) < parseInt(startYear)) setStartYear(val);
                            }}
                            className="border border-gray-300 rounded-md px-3 py-2 text-sm bg-white dark:bg-gray-700 dark:border-gray-600 dark:text-white focus:ring-2 focus:ring-blue-500 focus:border-blue-500"
                        >
                            {yearOptions.map((y) => (
                                <option key={y} value={y}>{y}</option>
                            ))}
                        </select>
                    </div>
                </div>
            </div>
            <div className="flex justify-end mt-4">
                <ExportButtons
                    onExportExcel={handleExportExcel}
                    loading={loading}
                />
            </div>
            <div className="mt-6">
                <DataTable
                    className="text-sm"
                    id="work-suspend-yearly-table"
                    columns={columnsYearlyData}
                    data={mockData.data}
                    hasPagination={false}
                    totalCount={mockData.total}
                    isLoading={loading}
                    defaultSortColumn="year"
                    defaultSortDirection="desc"
                />
            </div>
        </div>
    )
}
