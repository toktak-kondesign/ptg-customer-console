'use client';
import { useState, useMemo } from 'react';
import DataTable from '@/components/ui/table/DataTableApi';
import { columnsMonthlyData } from '../../types/columnsDatatable';
import { WorkSuspendService } from '../../services/workSuspendService';
import { exportExcel } from '../../services/downloadReport';
import ExportButtons from '../ExportButtons';

export default function MonthlyTab() {
    const mockData = useMemo(() => WorkSuspendService.getMonthlyMockData(), []);
    const [loading] = useState(false);

    const handleExportExcel = () => {
        exportExcel({
            title: 'สรุปการพักใบงานรายเดือน',
            columns: columnsMonthlyData,
            data: mockData.data,
            fileName: 'work-suspend-monthly',
        });
    };

    return (
        <div>
            <div className="mt-3 bg-white p-8 rounded-md shadow-md text-sm dark:bg-gray-800 dark:text-white/90">
                <h3 className="text-lg font-semibold mb-2 text-gray-700 dark:text-white">สรุปการพักใบงานรายเดือน (ข้อมูลจำลอง)</h3>
                <p className="text-gray-500 dark:text-gray-400 mb-4">แสดงสถิติการพักใบงานแยกตามรายเดือน ปี 2569</p>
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
                    hasPagination={true}
                    totalCount={mockData.total}
                    isLoading={loading}
                    pageSizeOptions={[10, 25, 50]}
                    defaultSortColumn="month"
                    defaultSortDirection="asc"
                />
            </div>
        </div>
    )
}
