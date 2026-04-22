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
                data: any[];
            }>(`/v1/report/maintenance-hours?${params}`, "GET");

            // ตรวจสอบ status จาก API
            if (!response.status) {
                setData([{ noData: true, message: 'ไม่พบข้อมูล' }]);
                setTotalCount(0);
                return;
            }

            // จัดรูปแบบข้อมูลจาก API ให้เป็น set ตาม equip_types
            const formattedData = response.data.map((repairType: any) => {
                return repairType.equip_types.map((equipType: any) => {
                    // กรอง equipments ที่มี service_requests
                    const equipmentsWithData = equipType.equipments.filter((equipment: any) =>
                        equipment.service_requests && equipment.service_requests.length > 0
                    );

                    // ถ้าไม่มี equipments ที่มีข้อมูล ให้ return null
                    if (equipmentsWithData.length === 0) {
                        return null;
                    }

                    return {
                        title: `${repairType.type_name} : ${equipType.equipType_code} | ${equipType.equipType_name}`,
                        vehicles: equipmentsWithData.map((equipment: any) => {
                            // คำนวณจำนวนวันในเดือนที่เลือก
                            const getDaysInMonth = (monthYear: string): number => {
                                if (!monthYear) return 30;
                                try {
                                    const [year, month] = monthYear.split('-').map(Number);
                                    if (isNaN(year) || isNaN(month)) return 30;
                                    const nextMonth = new Date(year, month, 0);
                                    return nextMonth.getDate();
                                } catch (error) {
                                    return 30;
                                }
                            };

                            const dayCount = getDaysInMonth(searchFilters.month || '');

                            // สร้าง array สำหรับจำนวนวันในเดือน
                            const dailyHours = Array(dayCount).fill(0);
                            const dailyHoursY = Array(dayCount).fill(0);

                            // สร้าง days array สำหรับ API data structure
                            const days = Array.from({ length: dayCount }, (_, index) => {
                                const dayNumber = index + 1;
                                const monthYear = searchFilters.month || '';
                                const [year, month] = monthYear.split('-');
                                const date = `${year}-${month.padStart(2, '0')}-${dayNumber.toString().padStart(2, '0')}`;

                                return {
                                    date: date,
                                    total_minutes: 0,
                                    total_minutes_5: 0,
                                    suspend_minutes: 0,
                                    suspend_minutes_5: 0,
                                    count: 0
                                };
                            });

                            // จัดข้อมูลจาก service_requests ตามวันที่
                            equipment.service_requests.forEach((request: any) => {
                                const date = new Date(request.date);
                                const dayOfMonth = date.getDate() - 1; // array index เริ่มจาก 0

                                if (dayOfMonth >= 0 && dayOfMonth < dayCount) {
                                    dailyHours[dayOfMonth] = request.total_minutes + request.total_minutes_5; // G
                                    dailyHoursY[dayOfMonth] = request.total_minutes_5 + request.suspend_minutes_5; // Y

                                    // อัพเดท days array สำหรับ API data structure
                                    if (days[dayOfMonth]) {
                                        days[dayOfMonth].total_minutes = request.total_minutes || 0;
                                        days[dayOfMonth].total_minutes_5 = request.total_minutes_5 || 0;
                                        days[dayOfMonth].suspend_minutes = request.suspend_minutes || 0;
                                        days[dayOfMonth].suspend_minutes_5 = request.suspend_minutes_5 || 0;
                                        days[dayOfMonth].count = request.count || 1;
                                    }
                                }
                            });

                            // แปลง service_requests ให้เป็นรูปแบบ ServiceReq[]
                            const serviceReqs = equipment.service_requests.map((req: any) => {
                                const srDetail = req.serviceReq?.[0] || req.service_req?.[0] || req;
                                const suspendInfo = srDetail?.serviceReq_assignSuspend?.[0] || srDetail?.service_req_assign_suspend?.[0];

                                return {
                                    serviceReq_id: srDetail?.serviceReq_id || srDetail?.service_req_id || `SR-${req.date}`,
                                    ticket_no_assign: srDetail?.ticket_no_assign || req.ticket_no_assign || '-',
                                    serviceType_id: srDetail?.serviceType_id || srDetail?.service_type_id || 2, // 2 = ซ่อม, 5 = PM
                                    assigned_date: srDetail?.assigned_date || srDetail?.assign_date || req.assign_date || req.date,
                                    finish_date: srDetail?.finish_date || srDetail?.finish_date || req.finish_date || req.date,
                                    
                                    // Detailed fields for the new view
                                    reporterName: srDetail?.staff_name || srDetail?.reporter_name || '-',
                                    department: srDetail?.part_name || srDetail?.department_name || '-',
                                    problem_detail: srDetail?.problem_detail || '-',
                                    repairStaffName: `${srDetail?.staff_firstName || srDetail?.staff_first_name || ''} ${srDetail?.staff_lastName || srDetail?.staff_last_name || ''}`.trim() || srDetail?.staff_name || srDetail?.staff_name || '-',
                                    score: srDetail?.score || '-',
                                    assessmentStar: srDetail?.assessment_star || srDetail?.assessment_star || 0,
                                    
                                    // Timing fields for sub-rows
                                    repairStartDate: srDetail?.assigned_date || srDetail?.assign_date || req.assign_date || req.date,
                                    repairEndDate: srDetail?.finish_date || srDetail?.finish_date || req.finish_date || req.date,
                                    suspendStartDate: suspendInfo?.suspend_StartDate || suspendInfo?.suspend_start_date || '',
                                    suspendEndDate: suspendInfo?.suspend_EndDate || suspendInfo?.suspend_end_date || '',
                                    maintStartDate: srDetail?.assigned_date || srDetail?.assign_date || '', // Placeholder for PM start
                                    maintEndDate: srDetail?.finish_date || '', // Placeholder for PM end
                                    
                                    totalMinutes: req.total_minutes || 0,
                                    totalYMinutes: (req.suspend_minutes || 0) + (req.suspend_minutes_5 || 0),
                                    totalG2Minutes: req.total_minutes_5 || 0,
                                };
                            });

                            return {
                                id: equipment.EquipID,
                                registration: equipment.xVehicleID_c, // ทะเบียนรถ/ทะเบียนเครื่องจักร
                                number: equipment.Description, // No.
                                serviceReqs: serviceReqs,
                            };
                        })
                    };
                }).flat().filter(Boolean);
            }).flat().filter(Boolean); // กรอง null values ออก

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

{/* 
                     <div className="mb-3 flex items-center gap-2">
                         <button
                             className={`px-3 py-1 rounded border ${mode === "fit" ? "bg-blue-600 text-white" : "bg-white"}`}
                             onClick={() => setMode("fit")}
                         >
                             ภาพรวม
                         </button>
                         <button
                             className={`px-3 py-1 rounded border ${mode === "scroll" ? "bg-blue-600 text-white" : "bg-white"}`}
                             onClick={() => setMode("scroll")}
                         >
                             ขยายตาราง
                         </button>
                     </div>
*/}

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