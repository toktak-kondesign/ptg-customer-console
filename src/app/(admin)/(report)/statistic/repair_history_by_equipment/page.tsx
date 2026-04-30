'use client';
import { useState, useCallback, useEffect, useRef } from 'react';
import PageBreadCrumb from '@/components/common/PageBreadCrumb';
import SearchForm from './searchForm';
import callApi, { API_BASE_URL } from '@/services/api';
import DataTable from "@/components/ui/table/DataTableApi";
import { downloadExcel } from './downloadReport';
import { formatNumThousand } from '@/utils/numberUtils';
import { formatMinutesToThaiTime } from '@/utils/timeFormatUtils';

export default function RepairHistoryByEquipment() {
    const [filters, setFilters] = useState<any>({});
    const [loading, setLoading] = useState(false);
    const [data, setData] = useState<any[]>([]);
    const [totalCount, setTotalCount] = useState<number>(0);
    const [refetchTrigger, setRefetchTrigger] = useState(0);
    const [equipmentDetailValue, setEquipmentDetailValue] = useState<any>(null);

    const fetchData = useCallback(async ({
        page = 1,
        pageSize = 10,
        sortColumn = 'assign_create_date',
        sortDirection = 'desc',
        ...extraFilters
    }: {
        page?: number;
        perPage?: number;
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
                ...(merged.equipmentDetail && { equip_id: merged.equipmentDetail }),
                ...(merged.startDate && { start_date: merged.startDate }),
                ...(merged.endDate && { end_date: merged.endDate }),
                ...(merged.repairType && { repair_type_id: merged.repairType }),
            });

            const response = await callApi<
                {
                    data: any[];
                    total: number;
                }>(`/v1/report/repair-history-by-equipment?${params}`, "GET");

            const enrichedData = (response.data || []).map((data, index) => ({
                ...data,
                id: (page - 1) * pageSize + index + 1,
                // Format date to DD/MM/YYYY HH:mm น. format
                assign_create_date: data.assign_create_date
                    ? (() => {
                        const date = new Date(data.assign_create_date);
                        const day = date.getDate().toString().padStart(2, '0');
                        const month = (date.getMonth() + 1).toString().padStart(2, '0');
                        const year = date.getFullYear();
                        const hours = date.getHours().toString().padStart(2, '0');
                        const minutes = date.getMinutes().toString().padStart(2, '0');
                        return `${day}/${month}/${year} ${hours}:${minutes} น.`;
                    })()
                    : data.assign_create_date,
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
                departmentName: newFilters.equipmentDetailValue.option.xDepartment_c || '-',
                registerId: newFilters.equipmentDetailValue.option.xVehicleID_c || '-',
                model: newFilters.equipmentDetailValue.option.Model || '-',
                location: newFilters.equipmentDetailValue.option.locid || '-'
            });
        }
        setRefetchTrigger((prev) => prev + 1);
    };

    const exportToExcel = async () => {
        if (data.length === 0) {
            alert('ไม่มีข้อมูลให้ดาวน์โหลด');
            return;
        }

        try {
            const testData = data.length > 0 ? data : [
                {
                    assign_create_date: '27/8/2568 14:37',
                    assign_ticket_no_assign: 'JR6808270062',
                    list_problem_detail: 'เปลี่ยนน้ำมันเครื่อง, เปลี่ยนน้ำมันเครื่องตามกำหนด',
                    assign_solution_detail: 'เปลี่ยนน้ำมันเครื่องตามกำหนด, เปลี่ยนน้ำมันเครื่องตามกำหนด',
                    time_r: 0,
                    time_p: 100,
                    time_w: 0,
                    staff_id: 'นายสมหวัง สมใจ',
                },
            ];

            // ดึงข้อมูล user จาก localStorage
            const userData = localStorage.getItem('user');
            let userName = 'ผู้ใช้';
            if (userData) {
                try {
                    const user = JSON.parse(userData);
                    userName = user.name || user.user_name || 'ผู้ใช้';
                } catch (error) {
                    console.error('Error parsing user data:', error);
                }
            }

            await downloadExcel(testData, {
                equipment: equipmentDetailValue?.equipmentName || '-',
                department: equipmentDetailValue?.departmentName || '-',
                register_id: equipmentDetailValue?.registerId || '-',
                model: equipmentDetailValue?.model || '-',
                location: equipmentDetailValue?.location || '-',
            }, (m) => console.log(m), {
                name: userName // ข้อมูล user จาก localStorage
            });
        } catch (error) {
            console.error('Error exporting to Excel:', error);
            alert('เกิดข้อผิดพลาดในการดาวน์โหลด Excel');
        }
    };

    return (
        <div className="p-4">
            <PageBreadCrumb
                pageTitle="ประวัติการซ่อมและบำรุงรักษา (แยกตาม Equipment) (FM-MT-06)"
                pageName={['รายงาน', 'ประวัติการซ่อมและบำรุงรักษา (แยกตาม Equipment)']}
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
                        disableLastColumnSticky={true}
                        disableStickyForChildren={true}
                        columns={[
                            { id: "assign_create_date", label: "วันที่", align: "center", nowrap: true, sortable: true, width: "140px" },
                            {
                                id: "assign_ticket_no_assign",
                                label: "เลขที่ใบแจ้งซ่อม",
                                align: "center",
                                nowrap: true,
                                sortable: true,
                                width: "160px",
                                renderCell: (value, record) => (
                                    <a
                                        href={`/external-repair-list/form/${record.serviceReq_id}?mode=view&type=internal&no=${value}`}
                                        target="_blank"
                                        rel="noopener noreferrer"
                                        className="text-blue-600 hover:text-blue-800 underline cursor-pointer"
                                    >
                                        {value}
                                    </a>
                                )
                            },
                            {
                                id: "equipment_info",
                                label: "เลขที่/ชื่ออุปกรณ์",
                                align: "center",
                                nowrap: true,
                                sortable: true,
                                width: "200px",
                                renderCell: (value, record) => (
                                    <div style={{ minWidth: 150, maxWidth: 200, width: 200, textAlign: 'left' }}
                                        className="whitespace-normal"
                                    >
                                        {record.xVehicleID_c && record.EquipDescription
                                            ? `${record.xVehicleID_c} | ${record.EquipDescription}`
                                            : record.xVehicleID_c || record.EquipDescription || '-'
                                        }
                                    </div>
                                )
                            },
                            {
                                id: "list_problem_detail", label: "สาเหตุ", align: "center", width: "200px", renderCell: (value, record) => {
                                    return (
                                        <>
                                            <ul style={{ textAlign: 'left' }}>
                                                {record?.repair_list && record.repair_list.map((r: any, i: number) => (
                                                    <li key={i}>{r.repair_list_name}</li>
                                                ))}
                                            </ul>
                                            <div style={{ minWidth: 200, maxWidth: 360, width: 360, textAlign: 'left' }} className="whitespace-normal"
                                                dangerouslySetInnerHTML={{ __html: String(value).replace(/\n/g, '<br />') }}
                                            />

                                        </>
                                    )
                                }
                            },
                            {
                                id: "assignTask", label: "การแก้ไข", align: "center", width: "250px", renderCell: (value) => (
                                    <div style={{ minWidth: 200, maxWidth: 360, width: 360, textAlign: 'left' }} className="whitespace-normal"
                                        dangerouslySetInnerHTML={{ __html: String(value).replace(/\n/g, '<br />') }}
                                    />
                                )
                            },
                            {
                                id: "time_group",
                                label: "เวลาในการปฏิบัติงาน",
                                children: [
                                    {
                                        id: "time_r",
                                        label: (
                                            <div className="block -m-2 px-2 py-2 bg-green-600 text-white font-bold">
                                                เวลาซ่อม
                                            </div>
                                        ),
                                        align: "center",
                                        sortable: true,
                                        width: "120px",
                                        nowrap: true,
                                        tdStyle: { backgroundColor: "#e2efda" },
                                        renderCell: (_, row) => {
                                            let value = '-';
                                            if (row.serviceType_id === 2) {
                                                const timeValue = row.assign_estimate_work_time_new;
                                                if (timeValue && timeValue !== '-') {
                                                    const numValue = parseFloat(String(timeValue).replace(',', ''));
                                                    if (!isNaN(numValue) && numValue > 0) {
                                                        value = formatMinutesToThaiTime(numValue);
                                                    } else {
                                                        value = timeValue;
                                                    }
                                                } else {
                                                    value = timeValue || '-';
                                                }
                                            }
                                            return (
                                                <div style={{ minWidth: 100, maxWidth: 120, width: 120, textAlign: 'center' }}
                                                    className="whitespace-normal"
                                                    dangerouslySetInnerHTML={{ __html: String(value).replace(/\n/g, '<br />') }}
                                                />
                                            );
                                        }
                                    },
                                    {
                                        id: "time_p",
                                        label: (
                                            <div className="block -m-2 px-2 py-2 bg-[#808080] text-white font-bold">
                                                บำรุงรักษา
                                            </div>
                                        ),
                                        align: "center",
                                        sortable: true,
                                        width: "120px",
                                        nowrap: true,
                                        tdStyle: { backgroundColor: "#f2f2f2" },
                                        renderCell: (_, row) => {
                                            let value = '-';
                                            if (row.serviceType_id === 5) {
                                                const timeValue = row.assign_estimate_work_time_new;
                                                if (timeValue && timeValue !== '-') {
                                                    const numValue = parseFloat(String(timeValue).replace(',', ''));
                                                    if (!isNaN(numValue) && numValue > 0) {
                                                        value = formatMinutesToThaiTime(numValue);
                                                    } else {
                                                        value = timeValue;
                                                    }
                                                } else {
                                                    value = timeValue || '-';
                                                }
                                            }
                                            return (
                                                <div style={{ minWidth: 100, maxWidth: 120, width: 120, textAlign: 'center' }}
                                                    className="whitespace-normal"
                                                    dangerouslySetInnerHTML={{ __html: String(value).replace(/\n/g, '<br />') }}
                                                />
                                            );
                                        }
                                    },
                                    {
                                        id: "time_w",
                                        label: (
                                            <div className="block -m-2 px-2 py-2 bg-[#fdff00] text-black font-bold">
                                                รออะไหล่
                                            </div>
                                        ),
                                        align: "center",
                                        sortable: true,
                                        width: "120px",
                                        nowrap: true,
                                        tdStyle: { backgroundColor: "#fff2cc" },
                                        renderCell: (_, row) => {
                                            let value = '-';
                                            const suspendMinutes = parseFloat(String(row.total_suspend_minutes).replace(',', ''));
                                            if (!isNaN(suspendMinutes) && suspendMinutes > 0) {
                                                value = formatMinutesToThaiTime(suspendMinutes);
                                            }
                                            return (
                                                <div style={{ minWidth: 100, maxWidth: 120, width: 120, textAlign: 'center' }}
                                                    className="whitespace-normal"
                                                    dangerouslySetInnerHTML={{ __html: String(value).replace(/\n/g, '<br />') }}
                                                />
                                            );
                                        }
                                    },
                                ],
                            },
                            {
                                id: "staff_id",
                                label: "ผู้ดำเนินการ",
                                align: "center",
                                width: "150px",
                                renderCell: (value) => (
                                    <div style={{ minWidth: 100, maxWidth: 120, width: 120, textAlign: 'left' }}
                                        className="whitespace-normal"
                                        dangerouslySetInnerHTML={{ __html: String(value ?? '').replace(/\n/g, '<br />') }}
                                    />
                                )
                            },
                        ]}
                        data={data}
                        hasPagination={true}
                        onFetchData={fetchData}
                        totalCount={totalCount}
                        isLoading={loading}
                        pageSizeOptions={[10, 25, 50, 100]}
                        defaultSortColumn="assign_create_date"
                        defaultSortDirection="desc"
                        stateSave={true}
                        stateDuration={0}
                    />
                </div>
            </div>
        </div>
    );
}