'use client';

import PageBreadCrumb from "@/components/common/PageBreadCrumb";
import SearchForm from "./searchForm";
import { useCallback, useState } from "react";
import callApi from "@/services/api";
import DataTable from "@/components/ui/table/DataTableApi";

export default function MaintenanceHours() {

    const [filters, setFilters] = useState<any>({});
    const [loading, setLoading] = useState(false);
    const [data, setData] = useState<any[]>([]);
    const [totalCount, setTotalCount] = useState<number>(0);
    const [refetchTrigger, setRefetchTrigger] = useState(0);
    const [equipmentDetailValue, setEquipmentDetailValue] = useState<any>(null);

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
                perPage: pageSize.toString(),
                order: sortColumn || '',
                sort: sortDirection,
                ...(merged.month && { month: merged.month }),
                ...(merged.equipmentDetail && { equip_id: merged.equipmentDetail }),
            });
            const response = await callApi<{
                data: any[];
                total: number;
            }>(`/v1/report/maintenance-hours?${params}`, "GET");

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
        if (newFilters.equipmentDetailValue) {
            setEquipmentDetailValue({
                equipmentName: newFilters.equipmentDetailValue.option.Description || '-',
                departmentName: '-',
                registerId: newFilters.equipmentDetailValue.option.xVehicleID_c || '-',
                model: newFilters.equipmentDetailValue.option.Model || '-',
                location: '-'
            });
        }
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
                    month: '2025-01',
                    equipmentDetail: 'Equipment 1',
                    totalHours: 100,
                },
            ];
        } catch (error) {
            console.error('Error exporting to Excel:', error);
            alert('เกิดข้อผิดพลาดในการดาวน์โหลด Excel');
        }
    };

    return (
        <div className="p-4">
            <PageBreadCrumb
                pageTitle="รายงานสรุปชั่วโมงการซ่อม/บำรุงรักษา"
                pageName={['รายงาน', 'รายงานสรุปชั่วโมงการซ่อม/บำรุงรักษา']}
                paths={['', '']}
            />
            <div className="bg-white dark:bg-gray-800 rounded-lg shadow p-6">
                <SearchForm onSearch={handleSearch} />
                <div className="overflow-x-auto mt-4">
                    <div className="flex justify-between mt-2 mb-4">
                        <div>
                            <span className="text-green-500">Green: </span>ดำเนินการซ่อม &nbsp; <span className="text-yellow-500">Yellow: </span>รออะไหล่
                        </div>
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
                        id="maintenance-hours"
                        className="w-full text-sm"
                        withBorders
                        disableLastColumnSticky={true}
                        disableStickyForChildren={true}
                        columns={[
                            { id: "id", label: "ลำดับ", align: "center", nowrap: true },
                            { id: "month", label: "เดือน/ปี", align: "left", nowrap: true },
                            { id: "equipmentDetail", label: "Equipment", align: "left", nowrap: true },
                            { id: "totalHours", label: "ชั่วโมงการซ่อม/บำรุงรักษา", align: "right", nowrap: true },
                        ]}
                        data={data}
                        hasPagination={true}
                        onFetchData={fetchData}
                        totalCount={totalCount}
                        isLoading={loading}
                        pageSizeOptions={[10, 25, 50, 100]}
                        defaultSortColumn="id"
                        defaultSortDirection="desc"
                    />
                </div>
            </div>
        </div>
    );
}