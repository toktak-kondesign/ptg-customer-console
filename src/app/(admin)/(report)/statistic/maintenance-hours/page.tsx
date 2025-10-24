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

                            // Debug log
                            // console.log('Equipment:', equipment.Description, 'Days array:', days);

                            // แปลง service_requests ให้เป็นรูปแบบ ServiceReq[]
                            const serviceReqs = equipment.service_requests.map((req: any) => {
                                // ดึงข้อมูลจาก serviceReq array ถ้ามี
                                const serviceReqDetail = req.serviceReq?.[0];

                                return {
                                    serviceReq_id: serviceReqDetail?.serviceReq_id || `SR-${req.date}`,
                                    serviceType_id: serviceReqDetail?.serviceType_id || 2, // 2 = ซ่อม, 5 = PM
                                    assigned_date: serviceReqDetail?.assigned_date || req.assign_date || req.date,
                                    finish_date: serviceReqDetail?.finish_date || req.finish_date || req.date,
                                    ticket_no_assign: serviceReqDetail?.ticket_no_assign || serviceReqDetail?.serviceReq_id || `SR-${req.date}`,
                                    time_start: serviceReqDetail?.assigned_date || req.assign_date || req.date,
                                    time_end: serviceReqDetail?.finish_date || req.finish_date || req.date,
                                    total_minutes: req.total_minutes || 0,
                                    total_minutes_5: req.total_minutes_5 || 0,
                                    suspend_minutes: req.suspend_minutes || 0,
                                    suspend_minutes_5: req.suspend_minutes_5 || 0,
                                };
                            });

                            return {
                                id: equipment.EquipID,
                                registration: equipment.xVehicleID_c, // ทะเบียนรถ/ทะเบียนเครื่องจักร
                                number: equipment.Description, // No.
                                repairMinutes: equipment.service_requests.reduce((sum: number, req: any) => sum + req.total_hours, 0),
                                pmMinutes: 0,
                                remarks: equipment.remark || '', // หมายเหตุ (ยังไม่ได้ทำใน API)
                                dailyHours: dailyHours, // G ตามวันที่
                                dailyHoursY: dailyHoursY, // Y ตามวันที่
                                days: days, // API data structure for new format
                                serviceReqs: serviceReqs, // เพิ่ม serviceReqs สำหรับการแสดงผลแบบ merge
                            };
                        })
                    };
                });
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
            // ตรวจสอบว่าข้อมูลมีโครงสร้างที่ถูกต้องหรือไม่
            if (!Array.isArray(data) || data.length === 0) {
                throw new Error('ไม่มีข้อมูลให้ประมวลผล');
            }

            const sections: MaintenanceSection[] = data.map((section: any) => {
                // ตรวจสอบว่ามี vehicles หรือไม่
                if (!section.vehicles || !Array.isArray(section.vehicles)) {
                    console.warn('Section has no vehicles:', section);
                    return {
                        title: section.title || 'ไม่ระบุประเภท',
                        data: []
                    };
                }

                const maintenanceData = section.vehicles.map((vehicle: any) => {

                    // สร้างข้อมูล G row และ Y row ตามการคำนวณใหม่
                    const gDailyMinutes: { [key: string]: number } = {};
                    const yDailyMinutes: { [key: string]: number } = {};

                    // ถ้ามี API data (days array)
                    if (vehicle.days && Array.isArray(vehicle.days)) {
                        vehicle.days.forEach((day: any, index: number) => {
                            const dayKey = (index + 1).toString();

                            // คำนวณ G row: (total_minutes , total_minutes_5)
                            const gResult = Math.floor(day.total_minutes || 0);
                            gDailyMinutes[dayKey] = gResult < 0 ? Math.abs(gResult) : gResult;
                            gDailyMinutes[dayKey] = gResult < 0 ? Math.abs(gResult) : gResult;

                            // คำนวณ Y row: suspend_minutes + suspend_minutes_5
                            const yResult = Math.floor(day.suspend_minutes || 0) + Math.floor(day.suspend_minutes_5 || 0);
                            yDailyMinutes[dayKey] = yResult < 0 ? Math.abs(yResult) : yResult;
                        });
                    } else {
                        // ใช้ข้อมูลเดิมถ้าไม่มี API data
                        if (vehicle.dailyHours && Array.isArray(vehicle.dailyHours)) {
                            vehicle.dailyHours.forEach((hours: number, index: number) => {
                                gDailyMinutes[(index + 1).toString()] = hours || 0;
                            });
                        }

                        if (vehicle.dailyHoursY && Array.isArray(vehicle.dailyHoursY)) {
                            vehicle.dailyHoursY.forEach((hours: number, index: number) => {
                                yDailyMinutes[(index + 1).toString()] = hours || 0;
                            });
                        } else {
                            // ถ้าไม่มี dailyHoursY ให้สร้าง array ของ 0
                            for (let i = 1; i <= 31; i++) {
                                yDailyMinutes[i.toString()] = 0;
                            }
                        }
                    }

                    // ใช้การคำนวณใหม่เหมือนกับ dataTableMaintenanceHours.tsx
                    let gRepairTotal = 0;
                    let gPmTotal = 0;
                    let yRepairTotal = 0;
                    let yPmTotal = 0;

                    // ถ้ามี API data (days array)
                    if (vehicle.days && Array.isArray(vehicle.days)) {
                        // คำนวณ G row
                        gRepairTotal = vehicle.days.reduce((sum: number, day: any) => {
                            const result = Math.floor(day.total_minutes || 0);
                            return sum + (result < 0 ? Math.abs(result) : result);
                        }, 0);

                        gPmTotal = vehicle.days.reduce((sum: number, day: any) => {
                            const result = Math.floor(day.total_minutes_5 || 0);
                            return sum + (result < 0 ? Math.abs(result) : result);
                        }, 0);

                        // คำนวณ Y row
                        yRepairTotal = vehicle.days.reduce((sum: number, day: any) => {
                            const result = Math.floor(day.suspend_minutes || 0);
                            return sum + (result < 0 ? Math.abs(result) : result);
                        }, 0);

                        yPmTotal = vehicle.days.reduce((sum: number, day: any) => {
                            const result = Math.floor(day.suspend_minutes_5 || 0);
                            return sum + (result < 0 ? Math.abs(result) : result);
                        }, 0);
                    } else {
                        // ใช้ข้อมูลเดิมถ้าไม่มี API data
                        gRepairTotal = vehicle.dailyHours ? vehicle.dailyHours.reduce((sum: number, hours: number) => sum + (hours || 0), 0) : 0;
                        gPmTotal = vehicle.pmMinutes || 0;
                        yRepairTotal = vehicle.dailyHoursY ? vehicle.dailyHoursY.reduce((sum: number, hours: number) => sum + (hours || 0), 0) : 0;
                        yPmTotal = 0;
                    }

                    return {
                        id: vehicle.id || 0,
                        vehicle_id: vehicle.registration || '-',
                        no: vehicle.number || '-',
                        // เก็บข้อมูล G และ Y แยกกัน
                        gDailyMinutes: gDailyMinutes,
                        yDailyMinutes: yDailyMinutes,
                        gRepairMinutes: gRepairTotal,
                        gPmMinutes: gPmTotal,
                        yRepairMinutes: yRepairTotal,
                        yPmMinutes: yPmTotal,
                        gNote: vehicle.remarksG || vehicle.remarks || '',
                        yNote: vehicle.remarksY || '',
                        days: vehicle.days,
                        serviceReqs: vehicle.serviceReqs, // ✅ เพิ่ม serviceReqs สำหรับ merge logic ใน Excel
                    };
                }).filter((item: any) => {
                    // กรองแถวที่ไม่มีค่าเลย (0 ทั้งแถว G และ Y)
                    const hasGValue = item.gRepairMinutes > 0 || item.gPmMinutes > 0 || Object.values(item.gDailyMinutes).some((val: any) => val > 0);
                    const hasYValue = item.yRepairMinutes > 0 || item.yPmMinutes > 0 || Object.values(item.yDailyMinutes).some((val: any) => val > 0);

                    // ถ้าไม่มีค่าเลยทั้ง G และ Y ให้ข้าม
                    return hasGValue || hasYValue;
                });

                return {
                    title: section.title || 'ไม่ระบุประเภท',
                    data: maintenanceData
                };
            });

            // แปลงเดือนและปี
            const monthYear = filters.month || dayjs().format('YYYY-MM');
            const [year, month] = monthYear.split('-');
            const monthNames = [
                'มกราคม', 'กุมภาพันธ์', 'มีนาคม', 'เมษายน', 'พฤษภาคม', 'มิถุนายน',
                'กรกฎาคม', 'สิงหาคม', 'กันยายน', 'ตุลาคม', 'พฤศจิกายน', 'ธันวาคม'
            ];
            const monthName = monthNames[parseInt(month) - 1] || 'ไม่ระบุ';
            const thaiYear = (parseInt(year) + 543).toString();

            await downloadExcel(
                sections,
                { month: monthName, year: thaiYear, monthYear: monthYear },
                (msg) => console.log('Progress:', msg),
                { name: userName }
            );
        } catch (error) {
            console.error('Error exporting to Excel:', error);
            alert('เกิดข้อผิดพลาดในการดาวน์โหลด Excel');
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

                    {/* Ticket Details Modal */}
                    <TicketDetailsInlineModal
                        open={ticketModalOpen}
                        onClose={() => setTicketModalOpen(false)}
                        ticketNo={ticketNo}
                    />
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
        </div>
    );
}