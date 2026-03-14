'use client';
import { useState, useMemo } from 'react';
import DataTable from '@/components/ui/table/DataTableApi';
import { columnsMonthlyData } from '../../types/columnsDatatable';
import { WorkSuspendService } from '../../services/workSuspendService';
import { exportExcel } from '../../services/downloadReport';
import ExportButtons from '../ExportButtons';

const currentBuddhistYear = new Date().getFullYear() + 543;
const yearOptions = Array.from({ length: 10 }, (_, i) => String(currentBuddhistYear - i));

export default function MonthlyTab() {
    const [selectedYear, setSelectedYear] = useState(String(currentBuddhistYear));
    const mockData = useMemo(() => WorkSuspendService.getMonthlyMockData(selectedYear), [selectedYear]);
    const [loading] = useState(false);

    const handleExportExcel = () => {
        exportExcel({
            title: `สรุปการพักใบงานรายเดือน ปี ${selectedYear}`,
            columns: columnsMonthlyData,
            data: mockData.data,
            fileName: `work-suspend-monthly-${selectedYear}`,
        });
    };

    return (
        <div>
            <div className="mt-3 bg-white p-8 rounded-md shadow-md text-sm dark:bg-gray-800 dark:text-white/90">
                <div className="flex items-center gap-4 flex-wrap">
                    <div>
                        <h3 className="text-lg font-semibold text-gray-700 dark:text-white">สรุปการพักใบงานรายเดือน</h3>
                        <p className="text-gray-500 dark:text-gray-400 mt-1">แสดงสถิติการพักใบงานแยกตามรายเดือน ปี {selectedYear}</p>
                    </div>
                    <div className="flex items-center gap-2 ml-auto">
                        <label className="text-sm font-medium text-gray-700 dark:text-gray-300">เลือกปี</label>
                        <select
                            value={selectedYear}
                            onChange={(e) => setSelectedYear(e.target.value)}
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
                    id="work-suspend-monthly-table"
                    columns={columnsMonthlyData}
                    data={mockData.data}
                    hasPagination={false}
                    totalCount={mockData.total}
                    isLoading={loading}
                    defaultSortColumn="month"
                    defaultSortDirection="asc"
                />
            </div>
        </div>
    )
}
