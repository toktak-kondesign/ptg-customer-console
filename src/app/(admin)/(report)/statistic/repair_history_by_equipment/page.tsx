'use client';
import { useState, useCallback, useEffect } from 'react';
import PageBreadCrumb from '@/components/common/PageBreadCrumb';
import SearchForm from './searchForm';
import callApi, { API_BASE_URL } from '@/services/api';
import DataTable, { RowData } from "@/components/ui/table/DataTableApi";

export default function RepairHistoryByEquipment() {
    const [filters, setFilters] = useState<any>({});
    const [loading, setLoading] = useState(false);
    const [data, setData] = useState<any>([]);
    const [totalCount, setTotalCount] = useState<number>(0);
    const [refetchTrigger, setRefetchTrigger] = useState<number>(0);

    const handleSearch = (f: any) => setFilters(f);
    useEffect(() => {
        setRefetchTrigger((prev) => prev + 1);
    }, [filters]);

    const handleResetForm = () => {
        setRefetchTrigger((prev) => prev + 1);
    };

    return (
        <div className="p-4">
            <PageBreadCrumb
                pageTitle="ประวัติการซ่อและบำรุงรักษา(แยกตาม Equipment)"
                pageName={['รายงาน', 'ประวัติการซ่อและบำรุงรักษา(แยกตาม Equipment)']}
                paths={['', '']}
            />
            <div className="bg-white dark:bg-gray-800 rounded-lg shadow p-6">
                <SearchForm onSearch={handleSearch} onReset={handleResetForm} />
                <div className="overflow-x-auto mt-4">
                    <div className="flex justify-end mt-2 mb-4">
                        {/* <button
              onClick={exportToExcel}
              disabled={loading || data.length === 0}
              className={`rounded px-4 py-2 text-sm font-medium text-white transition
            ${loading || data.length === 0
                  ? "bg-gray-400 cursor-not-allowed"
                  : "bg-green-600 hover:bg-green-700"
                }`}
            >
              Download Excel
            </button> */}
                    </div>
                    <DataTable
                        id="external-expenses"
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
                        // onFetchData={fetchData}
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