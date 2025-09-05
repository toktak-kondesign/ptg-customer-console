'use client';

import PageBreadCrumb from "@/components/common/PageBreadCrumb";
import SearchForm from "./searchForm";
import { useCallback, useState } from "react";
import callApi from "@/services/api";
import DataTableMaintenanceHours from "./dataTableMaintenanceHours";
import FitToWidth from "./FitToWidth";
import HorizontalScroller from "./HorizontalScroller";

export default function MaintenanceHours() {
    const [mode, setMode] = useState<"scroll" | "fit">("fit");
    const [filters, setFilters] = useState<any>({});
    const [loading, setLoading] = useState(false);
    const [data, setData] = useState<any[]>([{ noData: true, message: 'ไม่พบข้อมูล' }]);
    const [totalCount, setTotalCount] = useState<number>(0);
    const [refetchTrigger, setRefetchTrigger] = useState(0);
    const [equipmentDetailValue, setEquipmentDetailValue] = useState<any>(null);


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

                            // จัดข้อมูลจาก service_requests ตามวันที่
                            equipment.service_requests.forEach((request: any) => {
                                const date = new Date(request.date);
                                const dayOfMonth = date.getDate() - 1; // array index เริ่มจาก 0

                                if (dayOfMonth >= 0 && dayOfMonth < dayCount) {
                                    dailyHours[dayOfMonth] = request.total_hours; // G
                                    dailyHoursY[dayOfMonth] = request.suspend_hours; // Y
                                }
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
                pageTitle="รายงานสรุปชั่วโมงการซ่อม/บำรุงรักษาประจำเดือน"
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