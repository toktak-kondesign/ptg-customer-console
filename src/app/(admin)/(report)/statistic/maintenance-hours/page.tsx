'use client';

import PageBreadCrumb from "@/components/common/PageBreadCrumb";
import SearchForm from "./searchForm";
import { useCallback, useState } from "react";
import React from "react";
import callApi from "@/services/api";
import DataTableMaintenanceHours from "./dataTableMaintenanceHours";
import FitToWidth from "./FitToWidth";
import HorizontalScroller from "./HorizontalScroller";
import { downloadExcel, MaintenanceSection } from "./downloadReport";
import dayjs from "dayjs";
import TicketDetailsInlineModal from "@/components/modals/TicketDetailsInlineModal";

export default function MaintenanceHours() {
    const [mode, setMode] = useState<"scroll" | "fit">("fit");
    const [filters, setFilters] = useState<any>({});
    const [loading, setLoading] = useState(false);
    const [data, setData] = useState<any[]>([{ noData: true, message: 'ไม่พบข้อมูล' }]);
    const [totalCount, setTotalCount] = useState<number>(0);
    const [refetchTrigger, setRefetchTrigger] = useState(0);
    const [equipmentDetailValue, setEquipmentDetailValue] = useState<any>(null);
    const [ticketModalOpen, setTicketModalOpen] = useState(false);
    const [ticketNo, setTicketNo] = useState<string | undefined>(undefined);

    // Event listener สำหรับเปิด ticket modal
    React.useEffect(() => {
        const handler = (e: any) => {
            const t = e?.detail?.ticket as string | undefined;
            if (t) {
                setTicketNo(t);
                setTicketModalOpen(true);
            }
        };
        window.addEventListener('open-ticket-modal', handler as any);
        return () => window.removeEventListener('open-ticket-modal', handler as any);
    }, []);

    const fetchData = useCallback(async (searchFilters: any = {}) => {
        setLoading(true);
        try {
            const params = new URLSearchParams({
                ...(searchFilters.month && { create_date: searchFilters.month }),
                ...(searchFilters.repair_type_id && { repair_type_id: searchFilters.repair_type_id }),
                ...(searchFilters.equipType_id && { equipType_id: searchFilters.equipType_id }),
            });
            const response = await callApi<{
                status: boolean;
                message: string;
                data?: {
                    status: boolean;
                    message: string;
                    result: any[];
                };
            }>(`/v1/report/maintenance-hours-new?${params}`, "GET");

            // ตรวจสอบ status จาก API
            if (!response.status) {
                setData([{ noData: true, message: 'ไม่พบข้อมูล' }]);
                setTotalCount(0);
                return;
            }

            const resultRows = response.data?.result ?? [];

            // จัดรูปแบบข้อมูลจาก API ให้เป็น set ตาม repair_type + equipType
            const formattedData = resultRows
                .map((row: any) => {
                    const equipmentsWithData = (row.equipments || []).filter((equipment: any) => {
                        const inside = equipment?.work_time?.inside;
                        const outside = equipment?.work_time?.outside;
                        return (Array.isArray(inside) && inside.length > 0) || (Array.isArray(outside) && outside.length > 0);
                    });

                    if (equipmentsWithData.length === 0) return null;

                    return {
                        title: `${row.type_name} : ${row.equipType_code} | ${row.equipType_name}`,
                        vehicles: equipmentsWithData.map((equipment: any) => {
                            const insideRows = Array.isArray(equipment?.work_time?.inside) ? equipment.work_time.inside : [];
                            const outsideRows = Array.isArray(equipment?.work_time?.outside) ? equipment.work_time.outside : [];

                            const insideAgg = insideRows.reduce(
                                (acc: any, r: any) => {
                                    acc.total_minutes += Number(r?.total_minutes ?? 0);
                                    acc.total_minutes_5 += Number(r?.total_minutes_5 ?? 0);
                                    acc.suspend_minutes += Number(r?.suspend_minutes ?? 0);
                                    acc.suspend_minutes_5 += Number(r?.suspend_minutes_5 ?? 0);
                                    acc.count += Number(r?.count ?? 0);
                                    acc.count_5 += Number(r?.count_5 ?? 0);
                                    acc.suspend_count += Number(r?.suspend_count ?? 0);
                                    acc.suspend_count_5 += Number(r?.suspend_count_5 ?? 0);
                                    return acc;
                                },
                                {
                                    total_minutes: 0,
                                    total_minutes_5: 0,
                                    suspend_minutes: 0,
                                    suspend_minutes_5: 0,
                                    count: 0,
                                    count_5: 0,
                                    suspend_count: 0,
                                    suspend_count_5: 0,
                                }
                            );

                            const outsideAgg = outsideRows.reduce(
                                (acc: any, r: any) => {
                                    acc.total_minutes += Number(r?.total_minutes ?? 0);
                                    acc.total_minutes_5 += Number(r?.total_minutes_5 ?? 0);
                                    acc.suspend_minutes += Number(r?.suspend_minutes ?? 0);
                                    acc.suspend_minutes_5 += Number(r?.suspend_minutes_5 ?? 0);
                                    acc.count += Number(r?.count ?? 0);
                                    acc.count_5 += Number(r?.count_5 ?? 0);
                                    acc.suspend_count += Number(r?.suspend_count ?? 0);
                                    acc.suspend_count_5 += Number(r?.suspend_count_5 ?? 0);
                                    acc.expenses += Number(r?.expenses ?? 0);
                                    acc.expenses_5 += Number(r?.expenses_5 ?? 0);
                                    return acc;
                                },
                                {
                                    total_minutes: 0,
                                    total_minutes_5: 0,
                                    suspend_minutes: 0,
                                    suspend_minutes_5: 0,
                                    count: 0,
                                    count_5: 0,
                                    suspend_count: 0,
                                    suspend_count_5: 0,
                                    expenses: 0,
                                    expenses_5: 0,
                                }
                            );

                            const pickCreateByName = (v: unknown) => {
                                const n = v != null ? String(v).trim() : '';
                                return n || '';
                            };
                            let repairStaffNameFromCreateBy = pickCreateByName(equipment?.create_by_name);
                            if (!repairStaffNameFromCreateBy) {
                                const row =
                                    insideRows.find((r: any) => pickCreateByName(r?.create_by_name)) ||
                                    outsideRows.find((r: any) => pickCreateByName(r?.create_by_name));
                                repairStaffNameFromCreateBy = pickCreateByName(row?.create_by_name);
                            }
                            if (!repairStaffNameFromCreateBy) repairStaffNameFromCreateBy = '-';

                            const serviceReqs = [
                                {
                                    serviceReq_id: `INSIDE-${equipment.EquipID}`,
                                    ticket_no_assign: '-',
                                    serviceType_id: 0,
                                    assigned_date: '',
                                    finish_date: '',

                                    reporterName: '-',
                                    department: '-',
                                    problem_detail: '-',
                                    repairStaffName: repairStaffNameFromCreateBy,
                                    create_by_name: repairStaffNameFromCreateBy,
                                    score: '-',
                                    assessmentStar: 0,
                                    solution_detail: '-',

                                    repairStartDate: '',
                                    repairEndDate: '',
                                    suspendStartDate: '',
                                    suspendEndDate: '',
                                    maintStartDate: '',
                                    maintEndDate: '',

                                    repairCount: insideAgg.count,
                                    suspendCount: insideAgg.suspend_count + insideAgg.suspend_count_5,
                                    maintCount: insideAgg.count_5,

                                    totalMinutes: insideAgg.total_minutes,
                                    totalYMinutes: insideAgg.suspend_minutes + insideAgg.suspend_minutes_5,
                                    totalG2Minutes: insideAgg.total_minutes_5,

                                    outsideRepairCount: outsideAgg.count,
                                    outsideSuspendCount: outsideAgg.suspend_count + outsideAgg.suspend_count_5,
                                    outsideMaintCount: outsideAgg.count_5,

                                    outsideRepairMinutes: outsideAgg.total_minutes,
                                    outsideSuspendMinutes: outsideAgg.suspend_minutes + outsideAgg.suspend_minutes_5,
                                    outsideMaintMinutes: outsideAgg.total_minutes_5,

                                    outsideRepairCost: outsideAgg.expenses,
                                    outsideMaintCost: outsideAgg.expenses_5,
                                },
                            ];

                            return {
                                id: equipment.EquipID,
                                registration: equipment.xVehicleID_c,
                                number: equipment.Description,
                                serviceReqs,
                            };
                        }),
                    };
                })
                .flat()
                .filter(Boolean);

            // ถ้าไม่มีข้อมูล ให้แสดง "ไม่พบข้อมูล"
            if (formattedData.length === 0) {
                setData([{ noData: true, message: 'ไม่พบข้อมูล' }]);
                setTotalCount(0);
            } else {
                setData(formattedData);
                setTotalCount(formattedData.length);
            }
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
            try {
                setEquipmentDetailValue({
                    equipmentName: newFilters.equipmentDetailValue.option?.Description || '-',
                    departmentName: '-',
                    registerId: newFilters.equipmentDetailValue.option?.xVehicleID_c || '-',
                    model: newFilters.equipmentDetailValue.option?.Model || '-',
                    location: '-'
                });
            } catch (error) {
                console.error('Error setting equipmentDetailValue:', error);
            }
        } else {
            console.log('equipmentDetailValue does not exist');
        }
        setRefetchTrigger((prev) => prev + 1);
        fetchData(newFilters);
    };

    const exportToExcel = async () => {
        if (data.length === 0 || (data.length === 1 && (data[0] as any).noData)) {
            alert('ไม่มีข้อมูลให้ดาวน์โหลด');
            return;
        }

        try {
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

            const monthNames = [
                'มกราคม', 'กุมภาพันธ์', 'มีนาคม', 'เมษายน', 'พฤษภาคม', 'มิถุนายน',
                'กรกฎาคม', 'สิงหาคม', 'กันยายน', 'ตุลาคม', 'พฤศจิกายน', 'ธันวาคม'
            ];

            const monthYear = filters.month || dayjs().format('YYYY-MM');
            const [year, month] = monthYear.split('-');
            const monthName = monthNames[parseInt(month) - 1] || 'ไม่ระบุ';
            const thaiYear = (parseInt(year) + 543).toString();

            const meta = {
                month: monthName,
                year: thaiYear,
                monthYear: monthYear
            };

            await downloadExcel(data, meta, () => { }, { name: userName });

        } catch (error) {
            console.error('Excel Export Error:', error);
            alert('เกิดข้อผิดพลาดในการสร้างไฟล์ Excel');
        }
    };


    return (
        <div className="p-4">
            <PageBreadCrumb
                pageTitle="รายงานสรุปชั่วโมงการซ่อม/บำรุงรักษาประจำเดือน (FM-MT-15)"
                pageName={['รายงาน', 'รายงานสรุปชั่วโมงการซ่อม/บำรุงรักษาประจำเดือน']}
                paths={['', '']}
            />
            <div className="bg-white dark:bg-gray-800 rounded-lg shadow p-6">
                <SearchForm onSearch={handleSearch} />
                <div className="overflow-x-auto mt-4">
                    <div className="flex justify-between mt-2 mb-4">
                        <div className="flex items-center gap-2">
                            <div className="flex items-center gap-1">
                                <span className="border border-gray-300 text-center text-sm p-2 bg-green-600 font-bold flex items-center justify-center"><span className="text-white">Green</span></span>
                                <span>ดำเนินการซ่อม</span>
                            </div>
                            &nbsp; &nbsp; &nbsp;
                            <div className="flex items-center gap-1">
                                <span className="border border-gray-300 text-center text-sm p-2 bg-[#fdff00] font-bold flex items-center justify-center"><span className="text-black">Yellow</span></span>
                                <span>รออะไหล่</span>
                            </div>
                            &nbsp; &nbsp; &nbsp;
                            <div className="flex items-center gap-1">
                                <span className="border border-gray-300 text-center text-sm p-2 bg-[#808080] font-bold flex items-center justify-center"><span className="text-white">Gray</span></span>
                                <span>บำรุงรักษา</span>
                            </div>
                        </div>
                        <button
                            onClick={exportToExcel}
                            disabled={loading || (data.length === 1 && (data[0] as any).noData)}
                            className={`rounded px-4 py-2 text-sm font-medium text-white transition
                                ${loading || (data.length === 1 && (data[0] as any).noData)
                                    ? "bg-gray-400 cursor-not-allowed"
                                    : "bg-green-600 hover:bg-green-700"
                                }`}
                        >
                            Download Excel
                        </button>
                    </div>

                    <div className="mb-3 flex items-center gap-2">
                        <button
                            type="button"
                            className={`px-3 py-1 rounded border text-sm ${mode === "fit" ? "bg-blue-600 text-white border-blue-600" : "bg-white dark:bg-gray-800 border-gray-300"}`}
                            onClick={() => setMode("fit")}
                        >
                            ภาพรวม
                        </button>
                        <button
                            type="button"
                            className={`px-3 py-1 rounded border text-sm ${mode === "scroll" ? "bg-blue-600 text-white border-blue-600" : "bg-white dark:bg-gray-800 border-gray-300"}`}
                            onClick={() => setMode("scroll")}
                        >
                            ขยายตาราง
                        </button>
                    </div>

                    {mode === "fit" ? (
                        <FitToWidth forceContain minScale={0.3} maxScale={1} className="rounded border">
                            <DataTableMaintenanceHours data={data} monthYear={filters.month} loading={loading} />
                        </FitToWidth>
                    ) : (
                        // <HorizontalScroller maxHeight="70vh" wheelMode="zone" wheelZoneHeight={64} grabToPan></HorizontalScroller>
                        <HorizontalScroller className="rounded border" maxHeight="70vh" wheelMode="shift" grabToPan={true}>
                            <DataTableMaintenanceHours data={data} monthYear={filters.month} loading={loading} />
                        </HorizontalScroller>
                    )}

                </div>
            </div>

            {/* Ticket Details Modal */}
            <TicketDetailsInlineModal
                open={ticketModalOpen}
                onClose={() => setTicketModalOpen(false)}
                ticketNo={ticketNo}
            />
        </div>
    );
}