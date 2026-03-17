'use client';
import { useState, useEffect, useCallback } from 'react';
import { SearchYearParams, YearDataApiProps } from '../../types/workSuspend';
import { columnsYearlyData } from '../../types/columnsDatatable';
import { WorkSuspendService } from '../../services/workSuspendService';
import { exportExcel } from '../../services/downloadReport';
import YearTable from '../datatable/year';
import ExportButtons from '../ExportButtons';
import SearchYear from '../search/searchYear';

const currentYear = new Date().getFullYear();

const defaultSearchParams: SearchYearParams = {
    startYear: currentYear - 2,
    endYear: currentYear,
    repair_type: '',
    equipment_id: '',
};

export default function YearlyTab() {
    const [loading, setLoading] = useState(false);
    const [exporting, setExporting] = useState(false);
    const [yearlyData, setYearlyData] = useState<YearDataApiProps>({
        total: 0,
        perPage: '999',
        page: '1',
        data: [],
    });
    const [searchParams, setSearchParams] = useState<SearchYearParams>(defaultSearchParams);

    const fetchData = useCallback(async (params: SearchYearParams) => {
        try {
            setLoading(true);
            const res = await WorkSuspendService.getYear(params);
            setYearlyData(res);
        } catch (error) {
            console.error('Error fetching yearly data:', error);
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
            const startYearTh = searchParams.startYear + 543;
            const endYearTh = searchParams.endYear + 543;
            await exportExcel({
                title: `สรุปการพักใบงานรายปี พ.ศ. ${startYearTh} - ${endYearTh}`,
                columns: columnsYearlyData,
                data: yearlyData.data as unknown as Record<string, string | number | boolean | null | undefined>[],
                fileName: `work-suspend-yearly-${startYearTh}-${endYearTh}`,
            });
        } finally {
            setExporting(false);
        }
    };

    return (
        <div>
            <div className="mt-3 bg-white p-8 rounded-md shadow-md text-sm dark:bg-gray-800 dark:text-white/90">
                <SearchYear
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
                <YearTable yearData={yearlyData} />
            </div>
        </div>
    );
}
