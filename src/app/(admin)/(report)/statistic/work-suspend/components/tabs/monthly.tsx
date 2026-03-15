'use client';
import { useState, useEffect, useCallback } from 'react';
import DataTable from '@/components/ui/table/DataTableApi';
import { columnsMonthlyData } from '../../types/columnsDatatable';
import { WorkSuspendService } from '../../services/workSuspendService';
import { MonthlyDataApiProps } from '../../types/workSuspend';
import { exportExcel } from '../../services/downloadReport';
import ExportButtons from '../ExportButtons';

export default function MonthlyTab() {
    const [loading, setLoading] = useState(false);
    const [monthlyData, setMonthlyData] = useState<MonthlyDataApiProps>({
        total: 0,
        perPage: '999',
        page: '1',
        data: [],
    });

    const fetchData = useCallback(async () => {
        try {
            setLoading(true);
            const res = await WorkSuspendService.getMonthly();
            // เพิ่ม rowNum และแปลงปี ค.ศ. → พ.ศ.
            const dataWithRowNum = res.data.map((item, index) => ({
                ...item,
                id: String(index + 1),
                rowNum: index + 1,
                year: item.year + 543,
            }));
            setMonthlyData({ ...res, data: dataWithRowNum });
        } catch (error) {
            console.error('Error fetching monthly data:', error);
        } finally {
            setLoading(false);
        }
    }, []);

    useEffect(() => {
        fetchData();
    }, [fetchData]);

    const handleExportExcel = () => {
        exportExcel({
            title: `สรุปการพักใบงานรายเดือน`,
            columns: columnsMonthlyData,
            data: monthlyData.data as unknown as Record<string, string | number | boolean | null | undefined>[],
            fileName: `work-suspend-monthly`,
        });
    };

    return (
        <div>
            <div className="mt-3 bg-white p-8 rounded-md shadow-md text-sm dark:bg-gray-800 dark:text-white/90">
                <div className="flex items-center gap-4 flex-wrap">
                    <div>
                        <h3 className="text-lg font-semibold text-gray-700 dark:text-white">สรุปการพักใบงานรายเดือน</h3>
                        <p className="text-gray-500 dark:text-gray-400 mt-1">แสดงสถิติการพักใบงานแยกตามรายเดือน</p>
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
                    data={monthlyData.data}
                    hasPagination={false}
                    totalCount={monthlyData.total}
                    isLoading={loading}
                    defaultSortColumn="month"
                    defaultSortDirection="asc"
                />
            </div>
        </div>
    )
}
