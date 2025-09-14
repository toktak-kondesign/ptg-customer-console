'use client';

import PageBreadCrumb from "@/components/common/PageBreadCrumb";
import { useCallback, useState } from "react";
import SearchForm from "./searchForm";
import callApi from "@/services/api";
import FitToWidth from "./FitToWidth";
import HorizontalScroller from "./HorizontalScroller";
import DataTableEvaluationScore from "../evaluation-score/dataTableEvaluationScore";
import DataTableDailyMaintenanceRepair from "./dataTableDailyMaintenanceRepair";
import { downloadDailyMaintenanceRepairExcel } from "./downloadReport";

// API Response interfaces
interface ServiceRequest {
    date: string;
    total_hours: number;
    total_hours_5: number;
    count: number;
    suspend_hours: number;
    suspend_hours_5: number;
}

interface Equipment {
    equipType_code: string;
    EquipID: string;
    xVehicleID_c: string;
    Description: string;
    service_requests: ServiceRequest[];
}

interface EquipType {
    equipType_id: string;
    equipType_code: string;
    equipType_name: string;
    equipments: Equipment[];
    EquipID: string;
}

interface RepairType {
    repair_type_id: string;
    type_name: string;
    equip_types: EquipType[];
}

interface VehicleData {
    id: string;
    registration: string;
    reporterName: string;
    department: string;
    repairType: string;
    timeSlots: number[];
    segments?: { start: number; end: number; sum: number }[];
    total: number;
    remarks: string;
}

interface SectionData {
    title: string;
    vehicles: VehicleData[];
}

// Transform API data to table data function
const transformApiDataToTableData = (apiData: RepairType[]): SectionData[] => {
    if (!apiData || !Array.isArray(apiData)) {
        return [];
    }

    return apiData.map(repairType => {
        const sections: SectionData[] = [];

        if (!repairType.equip_types || !Array.isArray(repairType.equip_types)) {
            return sections;
        }

        repairType.equip_types.forEach(equipType => {
            if (!equipType.equipments || !Array.isArray(equipType.equipments) || equipType.equipments.length === 0) {
                return;
            }

            // ตรวจสอบว่ามี service_requests อย่างน้อย 1 ตัวที่มีข้อมูล
            const hasValidServiceRequests = equipType.equipments.some(equipment =>
                equipment.service_requests &&
                Array.isArray(equipment.service_requests) &&
                equipment.service_requests.length > 0 &&
                equipment.service_requests.some(sr => sr.total_hours > 0)
            );

            if (!hasValidServiceRequests) {
                return;
            }

            const vehicles: VehicleData[] = [];

            equipType.equipments.forEach(equipment => {
                if (!equipment.service_requests || !Array.isArray(equipment.service_requests) || equipment.service_requests.length === 0) {
                    return;
                }

                // สร้าง timeSlots array (20 ช่องสำหรับ 7.00-17.00, 2 ช่องต่อชั่วโมง)
                const timeSlots = new Array(20).fill(0);
                let totalHours = 0;
                let totalCount = 0;

                // รวมข้อมูลจาก service_requests ทั้งหมด
                equipment.service_requests.forEach(serviceRequest => {
                    totalHours += serviceRequest.total_hours || 0;
                    totalCount += serviceRequest.count || 0;
                });

                // แปลง total_hours เป็น timeSlots (แบบง่าย - กระจายตามสัดส่วน)
                if (totalHours > 0) {
                    // แปลงชั่วโมงเป็นนาที
                    const totalMinutes = totalHours * 60;
                    // กระจายใน 20 ช่อง (7.00-17.00 = 10 ชั่วโมง = 600 นาที)
                    const minutesPerSlot = 30; // 30 นาทีต่อช่อง
                    const slotsToFill = Math.min(Math.ceil(totalMinutes / minutesPerSlot), 20);
                    
                    for (let i = 0; i < slotsToFill; i++) {
                        timeSlots[i] = 30; // เติม 30 นาทีต่อช่อง
                    }
                }

                // สร้าง segments จาก timeSlots
                const segments: { start: number; end: number; sum: number }[] = [];
                let i = 0;
                while (i < timeSlots.length) {
                    if (timeSlots[i] > 0) {
                        const start = i;
                        let sum = 0;
                        while (i < timeSlots.length && timeSlots[i] > 0) {
                            sum += timeSlots[i];
                            i++;
                        }
                        const end = i - 1;
                        segments.push({ start, end, sum });
                    } else {
                        i++;
                    }
                }

                const total = segments.reduce((sum, g) => sum + g.sum, 0);

                vehicles.push({
                    id: equipment.Description || '',
                    registration: equipment.xVehicleID_c || '',
                    reporterName: `จำนวน ${totalCount} ครั้ง`, // แสดงจำนวนครั้งแทนชื่อพนักงาน
                    department: equipType.equipType_name || '',
                    repairType: `${totalHours.toFixed(2)} ชั่วโมง`, // แสดงจำนวนชั่วโมงรวม
                    timeSlots,
                    segments,
                    total,
                    remarks: `รวม ${totalCount} ครั้ง`, // แสดงจำนวนครั้งใน remarks
                });
            });

            if (vehicles.length > 0) {
                const title = `${repairType.type_name || 'ไม่ระบุ'} : ${equipType.equipType_code || 'ไม่ระบุ'} | ${equipType.equipType_name || 'ไม่ระบุ'}`;
                sections.push({
                    title: title,
                    vehicles: vehicles
                });
            }
        });

        return sections;
    }).flat();
};

export default function DailyMaintenanceRepair() {
    const [mode, setMode] = useState<"scroll" | "fit">("fit");
    const [hasData, setHasData] = useState(false);
    const [loading, setLoading] = useState(false);
    const [data, setData] = useState<any[]>([]);
    const [apiData, setApiData] = useState<any[]>([]);
    const [totalCount, setTotalCount] = useState<number>(0);
    const [refetchTrigger, setRefetchTrigger] = useState(0);
    const [filters, setFilters] = useState<any>({});
    const [hasSearched, setHasSearched] = useState(false);

    const [hasTableData, setHasTableData] = useState(false);

    const isDownloadDisabled = loading || !hasTableData;

    const handleExport = useCallback(() => {
        if (isDownloadDisabled) return;

        // ใช้ข้อมูลจาก API ที่แปลงแล้ว
        if (!apiData || !Array.isArray(apiData) || apiData.length === 0) {
            alert('ไม่มีข้อมูลสำหรับการส่งออก');
            return;
        }

        // ดึงข้อมูลผู้ใช้จาก local storage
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

        try {
            // แปลงข้อมูลจาก apiData เหมือนกับที่ทำใน DataTable component
            const transformedData = transformApiDataToTableData(apiData);

            downloadDailyMaintenanceRepairExcel(
                transformedData, // ใช้ข้อมูลที่แปลงแล้ว
                { // meta: ReportMeta
                    date: filters.date || new Date().toISOString().split('T')[0],
                    dateDisplay: filters.dateDisplay
                },
                { name: userName } // userInfo: UserInfo
            );
        } catch (error) {
            console.error('Error in handleExport:', error);
            alert('เกิดข้อผิดพลาดในการส่งออกไฟล์: ' + (error instanceof Error ? error.message : 'Unknown error'));
        }
    }, [isDownloadDisabled, filters, apiData]);


    const fetchData = useCallback(async (searchFilters: any = {}) => {
        setLoading(true);
        try {
            const params = new URLSearchParams({
                ...(searchFilters.date && { create_date: searchFilters.date }),
                ...(searchFilters.repair_type_id && { repair_type_id: searchFilters.repair_type_id }),
                ...(searchFilters.equipType_id && { equipType_id: searchFilters.equipType_id }),
            });
            const response = await callApi<{
                status: boolean;
                message: string;
                data: any[];
            }>(`/v1/report/maintenance-hours-daily?${params}`, "GET");

            if (!response.status || !response.data || response.data.length === 0) {
                setData([]);
                setApiData([]);
                setTotalCount(0);
                return;
            }


            setData(response.data);
            setApiData(response.data);
            setTotalCount(response.data.length);
        } catch (error) {
            console.error('Error fetching data:', error);
            setData([]);
            setApiData([]);
            setTotalCount(0);
        } finally {
            setLoading(false);
        }
    }, [refetchTrigger]);

    const exportToExcel = async () => {
        // ใช้ข้อมูลจาก API ที่แปลงแล้ว
        if (!apiData || apiData.length === 0) {
            alert('ไม่มีข้อมูลสำหรับการส่งออก');
            return;
        }

        try {
            // ใช้ข้อมูลจาก DataTable component ที่แปลงแล้ว
            // ต้องแปลงข้อมูลจาก apiData เหมือนกับที่ทำใน DataTable component
            const transformedData = transformApiDataToTableData(apiData);

            // Validate transformed data structure
            if (!transformedData || !Array.isArray(transformedData) || transformedData.length === 0) {
                throw new Error('ไม่มีข้อมูลที่แปลงแล้วสำหรับการส่งออก');
            }

            // ตรวจสอบข้อมูลแต่ละ section
            transformedData.forEach((section: any, index: any) => {
                if (!section || typeof section !== 'object') {
                    throw new Error(`Section ${index} ไม่ถูกต้อง - ไม่ใช่ object`);
                }
                if (!section.title || typeof section.title !== 'string') {
                    throw new Error(`Section ${index} ไม่มี title หรือ title ไม่ใช่ string`);
                }
                if (!section.vehicles || !Array.isArray(section.vehicles)) {
                    throw new Error(`Section ${index} ไม่มี vehicles หรือ vehicles ไม่ใช่ array`);
                }

                // ตรวจสอบข้อมูลแต่ละ vehicle
                section.vehicles.forEach((vehicle: any, vIndex: any) => {
                    if (!vehicle || typeof vehicle !== 'object') {
                        throw new Error(`Vehicle ${vIndex} ใน Section ${index} ไม่ถูกต้อง - ไม่ใช่ object`);
                    }
                    if (!vehicle.timeSlots || !Array.isArray(vehicle.timeSlots)) {
                        console.warn(`Vehicle ${vIndex} ใน Section ${index} ไม่มี timeSlots, ใช้ array ว่าง`);
                        vehicle.timeSlots = [];
                    }
                });
            });

            // ดึงข้อมูลผู้ใช้จาก local storage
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

            await downloadDailyMaintenanceRepairExcel(transformedData, {
                date: filters.date || new Date().toISOString().split('T')[0],
                dateDisplay: filters.dateDisplay
            }, { name: userName });
        } catch (error) {
            console.error('Error exporting to Excel:', error);
            const errorMessage = error instanceof Error ? error.message : 'Unknown error';
            alert('เกิดข้อผิดพลาดในการ export ไฟล์: ' + errorMessage);
        }
    };

    const handleSearch = (newFilters: any) => {
        setFilters(newFilters);
        setHasSearched(true);
        setRefetchTrigger((prev) => prev + 1);
        fetchData(newFilters);
    };

    const handleClear = () => {
        setFilters({});
        setHasSearched(false);
        setData([]);
        setApiData([]);
        setTotalCount(0);
    };


    return (
        <div className="p-4">
            <PageBreadCrumb
                pageTitle="รายงานการซ่อมและบำรุงรักษาประจำวัน"
                pageName={["รายงาน", "รายงานการซ่อมและบำรุงรักษาประจำวัน"]}
                paths={["", ""]}
            />
            <div className="bg-white dark:bg-gray-800 rounded-lg shadow p-6">
                <SearchForm onSearch={handleSearch} onClear={handleClear} />
                <div className="overflow-x-auto mt-4">

                    <div className="flex justify-between mt-2 mb-4">
                        <div className="flex items-center gap-2">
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
                        <button
                            onClick={handleExport}
                            disabled={isDownloadDisabled}
                            className={`rounded px-4 py-2 text-sm font-medium text-white transition
                            ${isDownloadDisabled
                                    ? "bg-gray-400 cursor-not-allowed"
                                    : "bg-green-600 hover:bg-green-700"
                                }`}
                        >
                            Download Excel
                        </button>
                    </div>


                    {hasSearched && (
                        <div className="mb-3 flex items-center gap-2">
                            <div className="flex items-center gap-2">
                                {filters.date ? (() => {
                                    const date = new Date(filters.date);
                                    const day = date.getDate();
                                    const month = date.toLocaleDateString('th-TH', { month: 'long' });
                                    const year = date.getFullYear() + 543; // แปลงเป็น พ.ศ.
                                    return `วันที่ ${day} เดือน ${month} ${year}`;
                                })() : 'วันที่ไม่ระบุ'}
                            </div>

                        </div>
                    )}

                    {mode === "fit" ? (
                        <FitToWidth forceContain minScale={0.3} maxScale={1} className="rounded border">
                            <DataTableDailyMaintenanceRepair data={data} apiData={apiData} date={filters.date} loading={loading} onHasDataChange={setHasTableData} />
                        </FitToWidth>
                    ) : (
                        <HorizontalScroller className="rounded border" maxHeight="70vh" wheelMode="shift" grabToPan={true}>
                            <DataTableDailyMaintenanceRepair data={data} apiData={apiData} date={filters.date} loading={loading} onHasDataChange={setHasTableData} />
                        </HorizontalScroller>
                    )}
                </div>
            </div>
        </div>
    );
}