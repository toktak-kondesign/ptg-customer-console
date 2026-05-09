'use client';
import { useState, useCallback, useRef, useEffect } from 'react'
import { DayDataApiProps, SearchDayParams } from '../../types/workSuspend'
import SearchDay, { SearchDayLabels } from "../search/searchDay";
import DayDatatable from '../datatable/day';
import { WorkSuspendService } from '../../services/workSuspendService';
import { exportExcel } from '../../services/downloadReport';
import { columnsDayData } from '../../types/columnsDatatable';
import ExportButtons from '../ExportButtons';
import dayjs from 'dayjs';
import DayBoxCards from '../search/dayBoxCards';

const suspendRemarkMap: Record<string, string> = {
    '1': 'รออะไหล่',
    '2': 'อื่นๆ',
};

export default function DayTab() {
    const [loading, setLoading] = useState(false);
    const [exporting, setExporting] = useState(false);
    const [tableKey, setTableKey] = useState(0);
    const [dayData, setDayData] = useState<DayDataApiProps>({
        total: 0,
        perPage: "10",
        page: "1",
        data: [],
        summary: {
            SuspendedOrders: 0,
            TotalDowntime: "0",
            TotalOrders: 0
        }
    });
    const [searchParams, setSearchParams] = useState<SearchDayParams>({
        startDate: dayjs().startOf('month').format('YYYY-MM-DD'),
        endDate: dayjs().endOf('month').format('YYYY-MM-DD'),
        repair_type: '',
        equipment_id: '',
        suspend_remark_id: '',
        staff_id: '',
        is_suspend_EndDate: false,
    });
    const committedSearchParams = useRef<SearchDayParams>({
        startDate: dayjs().startOf('month').format('YYYY-MM-DD'),
        endDate: dayjs().endOf('month').format('YYYY-MM-DD'),
        repair_type: '',
        equipment_id: '',
        suspend_remark_id: '',
        staff_id: '',
        is_suspend_EndDate: false,
    });
    const committedSearchLabels = useRef<SearchDayLabels>({ repair_type: '', equipment_id: '', suspend_remark_id: '', staff_id: '' });
    const pendingLabels = useRef<SearchDayLabels>({ repair_type: '', equipment_id: '', suspend_remark_id: '', staff_id: '' });
    const isInitialLoad = useRef(true);

    const fetchData = useCallback(async (params: {
        page: number;
        pageSize: number;
        sortColumn: string | null;
        sortDirection: "asc" | "desc";
    }) => {
        try {
            setLoading(true);
            const res = await WorkSuspendService.fetchDayData({
                page: params.page,
                perPage: params.pageSize,
                order: params.sortColumn || 'ticket_no_assign',
                sort: params.sortDirection,
                ...committedSearchParams.current
            });
            setDayData(res);
        } catch (error) {
            console.error('Error fetching day data:', error);
        } finally {
            setLoading(false);
        }
    }, []);

    useEffect(() => {
        if (isInitialLoad.current) {
            isInitialLoad.current = false;
            setTableKey(prev => prev + 1);
        }
    }, []);

    const handleSearch = () => {
        committedSearchParams.current = { ...searchParams };
        committedSearchLabels.current = { ...pendingLabels.current };
        setTableKey(prev => prev + 1);
    };

    const handleReset = () => {
        const reset: SearchDayParams = {
            startDate: dayjs().startOf('month').format('YYYY-MM-DD'),
            endDate: dayjs().endOf('month').format('YYYY-MM-DD'),
            repair_type: '',
            equipment_id: '',
            suspend_remark_id: '',
            staff_id: '',
            is_suspend_EndDate: false,
        };
        setSearchParams(reset);
        committedSearchParams.current = reset;
        committedSearchLabels.current = { repair_type: '', equipment_id: '', suspend_remark_id: '', staff_id: '' };
        pendingLabels.current = { repair_type: '', equipment_id: '', suspend_remark_id: '', staff_id: '' };
        setTableKey(prev => prev + 1);
    };

    const handleExportExcel = async () => {
        try {
            setExporting(true);
            const p = committedSearchParams.current;
            const lbl = committedSearchLabels.current;

            const filterInfo = [
                {
                    label: 'ช่วงเวลา :',
                    value: `${dayjs(p.startDate).format('DD/MM/YYYY')} ถึง ${dayjs(p.endDate).format('DD/MM/YYYY')}`
                },
                {
                    label: 'ประเภทงานซ่อม :',
                    value: lbl.repair_type || 'ทั้งหมด'
                },
                {
                    label: 'อุปกรณ์ :',
                    value: lbl.equipment_id || 'ทั้งหมด'
                },
                {
                    label: 'สาเหตุที่พักใบงาน :',
                    value: lbl.suspend_remark_id || 'ทั้งหมด'
                },
                {
                    label: 'ผู้รับผิดชอบ :',
                    value: lbl.staff_id || 'ทั้งหมด'
                },
                {
                    label: 'ยังอยู่ระหว่างพักใบงาน :',
                    value: p.is_suspend_EndDate ? 'ใช่' : 'ไม่ใช่'
                },
            ];

            const allData = await WorkSuspendService.fetchAllDayData(p);
            const exportData = allData.map((row) => ({
                ...row,
                suspend_remark_id: suspendRemarkMap[row.suspend_remark_id] || row.suspend_remark_id || '-',
            }));
            await exportExcel({
                title: 'รายงานการพักใบงาน',
                columns: columnsDayData,
                data: exportData,
                fileName: `work-suspend-day-${dayjs().format('YYYYMMDD-HHmmss')}`,
                filterInfo,
                groupByField: 'type_name',
            });
        } catch (error) {
            console.error('Error exporting Excel:', error);
        } finally {
            setExporting(false);
        }
    };
    return (
        <div>
            <SearchDay
                searchParams={searchParams}
                setSearchParams={setSearchParams}
                onSearch={handleSearch}
                onReset={handleReset}
                onLabelsChange={(labels) => { pendingLabels.current = labels; }}
            />
            <div className="flex flex-col lg:flex-row lg:items-end lg:justify-between gap-6 mt-4">
                <DayBoxCards summaryTotal={dayData.summary} />
                <ExportButtons
                    onExportExcel={handleExportExcel}
                    loading={loading}
                    exporting={exporting}
                />
            </div>
            <DayDatatable
                key={tableKey}
                DayData={dayData}
                loading={loading}
                onFetchData={fetchData}
            />
        </div>
    )
}
