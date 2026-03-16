'use client';
import { useState, useEffect, useCallback } from 'react';
import { columnsMonthlyData } from '../../types/columnsDatatable';
import { WorkSuspendService } from '../../services/workSuspendService';
import { MonthlyDataApiProps, SearchMonthParams } from '../../types/workSuspend';
import { exportExcel } from '../../services/downloadReport';
import MonthTable from '../datatable/month';
import ExportButtons from '../ExportButtons';
import SearchMonth from '../search/searchMonth';

const defaultSearchParams: SearchMonthParams = {
    year: new Date().getFullYear(),
    repair_type: '',
    equipment_id: '',
};

export default function MonthlyTab() {
    const [loading, setLoading] = useState(false);
    const [exporting, setExporting] = useState(false);
    const [monthlyData, setMonthlyData] = useState<MonthlyDataApiProps>({
        total: 0,
        perPage: '999',
        page: '1',
        data: [],
    });
    const [searchParams, setSearchParams] = useState<SearchMonthParams>(defaultSearchParams);

    const fetchData = useCallback(async (params: SearchMonthParams) => {
        try {
            setLoading(true);
            const res = await WorkSuspendService.getMonthly(params);
            setMonthlyData(res);
        } catch (error) {
            console.error('Error fetching monthly data:', error);
        } finally {
            setLoading(false);
        }
    }, []);

    useEffect(() => {
        fetchData(searchParams);
        // eslint-disable-next-line react-hooks/exhaustive-deps
    }, []);

    const handleSearch = () => {
        fetchData(searchParams);
    };

    const handleReset = () => {
        setSearchParams(defaultSearchParams);
        fetchData(defaultSearchParams);
    };

    const handleExportExcel = async () => {
        try {
            setExporting(true);
            const yearTh = searchParams.year + 543;
            await exportExcel({
                title: `สรุปการพักใบงานรายเดือน ประจำปี พ.ศ. ${yearTh}`,
                columns: columnsMonthlyData,
                data: monthlyData.data as unknown as Record<string, string | number | boolean | null | undefined>[],
                fileName: `work-suspend-monthly-${yearTh}`,
            });
        } finally {
            setExporting(false);
        }
    };

    return (
        <div>
            <div className="mt-3 bg-white p-8 rounded-md shadow-md text-sm dark:bg-gray-800 dark:text-white/90">
                <SearchMonth
                    searchParams={searchParams}
                    setSearchParams={setSearchParams}
                    onSearch={handleSearch}
                    onReset={handleReset}
                />
            </div>
            <div className="flex justify-end mt-4">
                <ExportButtons
                    onExportExcel={handleExportExcel}
                    loading={loading}
                    exporting={exporting}
                />
            </div>
            <div className="mt-6">
                <MonthTable monthlyData={monthlyData} />
            </div>
        </div>
    )
}
