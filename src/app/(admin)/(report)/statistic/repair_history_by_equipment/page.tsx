'use client';
import { useState, useCallback, useEffect, useRef } from 'react';
import PageBreadCrumb from '@/components/common/PageBreadCrumb';
import SearchForm from './searchForm';
import callApi, { API_BASE_URL } from '@/services/api';
import DataTable from "@/components/ui/table/DataTableApi";
import { downloadExcel } from './downloadReport';

export default function RepairHistoryByEquipment() {
    const [filters, setFilters] = useState<any>({});
    const [loading, setLoading] = useState(false);
    const [data, setData] = useState<any[]>([]);
    const [totalCount, setTotalCount] = useState<number>(0);
    const [refetchTrigger, setRefetchTrigger] = useState(0);

    const fetchData = useCallback(async ({
        page = 1,
        pageSize = 10,
        sortColumn = 'date',
        sortDirection = 'desc',
        ...extraFilters
    }: {
        page?: number;
        pageSize?: number;
        sortColumn?: string | null;
        sortDirection?: 'asc' | 'desc';
        [key: string]: any;
    } = {}) => {
        setLoading(true);
        try {
            const merged = { ...filters, ...extraFilters };
            const params = new URLSearchParams({
                page: page.toString(),
                pageSize: pageSize.toString(),
                order: sortColumn || '',
                sort: sortDirection,
                ...(merged.searchTerm && { search: merged.searchTerm }),
                ...(merged.startDate && { start_date: merged.startDate }),
                ...(merged.endDate && { end_date: merged.endDate }),
            });

            const response = await callApi<
                {
                    data: any[];
                    total: number;
                }>(`/api/repair-history-by-equipment?${params}`, "GET");

            const enrichedData = response.data.map((data, index) => ({
                ...data,
                id: (page - 1) * pageSize + index + 1,
            }));

            setData(enrichedData);
            setTotalCount(response.total);
        } catch (error) {
            console.error('Error fetching data:', error);
            setData([]);
            setTotalCount(0);
        } finally {
            setLoading(false);
        }
    }, [refetchTrigger]);

    const handleSearch = (newFilters: any) => {
        setFilters(newFilters);
        setRefetchTrigger((prev) => prev + 1);
        fetchData({ page: 1, pageSize: 10, ...newFilters });
    };

    const exportToExcel = async () => {
        if (data.length === 0) {
            alert('ไม่มีข้อมูลให้ดาวน์โหลด');
            return;
        }

        try {
            const testData = data.length > 0 ? data : [
                {
                    date: '27/8/2568 14:37',
                    ticket_no: 'JR6808270062',
                    cause: 'เปลี่ยนน้ำมันเครื่อง, เปลี่ยนน้ำมันเครื่องตามกำหนด',
                    repair_detail: 'เปลี่ยนน้ำมันเครื่องตามกำหนด, เปลี่ยนน้ำมันเครื่องตามกำหนด',
                    time_r: 0,
                    time_p: 100,
                    time_w: 0,
                    responsible_person: 'นายสมหวัง สมใจ',
                },
            ];

            await downloadExcel(testData, {
                equipment: filters?.equipmentName || '-',
                department: filters?.departmentName || '-',
                register_id: filters?.registerId || '-',
                model: filters?.model || '-',
                location: filters?.location || '-',
            }, (m) => console.log(m));
        } catch (error) {
            console.error('Error exporting to Excel:', error);
            alert('เกิดข้อผิดพลาดในการดาวน์โหลด Excel');
        }
    };


    return (
        <div className="p-4">
            <PageBreadCrumb
                pageTitle="ประวัติการซ่อและบำรุงรักษา(แยกตาม Equipment)"
                pageName={['รายงาน', 'ประวัติการซ่อและบำรุงรักษา(แยกตาม Equipment)']}
                paths={['', '']}
            />
            <div className="bg-white dark:bg-gray-800 rounded-lg shadow p-6">
                <SearchForm onSearch={handleSearch} />
                <div className="overflow-x-auto mt-4">
                    <div className="flex justify-end mt-2 mb-4">
                        <button
                            onClick={exportToExcel}
                            disabled={loading || data.length === 0}
                            className={`rounded px-4 py-2 text-sm font-medium text-white transition
                                ${loading || data.length === 0
                                    ? "bg-gray-400 cursor-not-allowed"
                                    : "bg-green-600 hover:bg-green-700"
                                }`}
                        >
                            Download Excel
                        </button>
                    </div>
                    <DataTable
                        id="repair-history-equipment"
                        className="w-full text-sm"
                        withBorders
                        columns={[
                            { id: "date", label: "วันที่", align: "center", nowrap: true, sortable: true },
                            { id: "ticket_no", label: "เลขที่ใบแจ้งซ่อม", align: "center", nowrap: true, sortable: true },
                            { id: "cause", label: "สาเหตุ", align: "center" },
                            { id: "repair_detail", label: "การแก้ไข", align: "center" },
                            {
                                id: "time_group",
                                label: "เวลา (นาที)",
                                children: [
                                    { id: "time_r", label: <>R<br /><small>เวลาซ่อม</small></>, align: "center", sortable: true },
                                    { id: "time_p", label: <>P<br /><small>เวลา P.M.</small></>, align: "center", sortable: true },
                                    { id: "time_w", label: <>W<br /><small>รออะไหล่</small></>, align: "center", sortable: true },
                                ],
                            },
                            { id: "responsible_person", label: "ผู้ดำเนินการ", align: "center" },
                        ]}
                        data={data}
                        hasPagination={true}
                        onFetchData={fetchData}
                        totalCount={totalCount}
                        isLoading={loading}
                        pageSizeOptions={[10, 25, 50, 100]}
                        defaultSortColumn="date"
                        defaultSortDirection="desc"
                    />
                </div>
            </div>
        </div>
    );
}