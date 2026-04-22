'use client';

import PageBreadCrumb from "@/components/common/PageBreadCrumb";
import { useCallback, useState } from "react";
import SearchForm from "./searchForm";
import callApi from "@/services/api";
import FitToWidth from "./FitToWidth";
import HorizontalScroller from "./HorizontalScroller";
import DataTableEvaluationScore from "../evaluation-score/dataTableEvaluationScore";
import DataTableDailyMaintenanceRepair from "./dataTableDailyMaintenanceRepair";
import { downloadDailyMaintenanceRepairExcel, transformApiDataForDownload } from "./downloadReport";
import React from "react";
import TicketDetailsInlineModal from "@/components/modals/TicketDetailsInlineModal";

// API Response interfaces
interface ServiceAssignment {
    running_no: number;
    serviceReq_assignList_id: string;
    serviceReq_assign: string;
    EquipID: string;
    EquipDescription: string;
    xVehicleID_c: string;
    repair_type_id: string;
    repair_list_id: string;
    problem_detail: string;
    create_date: string;
    serviceReq_id: string;
    serviceReqAssign_id: string;
    ticket_no_assign: string;
    serviceReq_date: string;
    assigned_date: string;
    estimate_date: string;
    finish_date: string | null;
    staff_id: string;
    diagnosis: string;
    carry_out_repairs: string;
    part_name: string;
    solution_detail: string | null;
    serviceStatus_id: number;
    estimate_work_time: number;
    time_slot: string;
    total_work_minutes: number;
    staff_firstName: string;
    staff_lastName: string;
    [key: string]: any; // For other fields
}

interface StaffAssignment {
    staff_id: string;
    staff_name: string;
    total_hours: number;
    total_hours_5: number;
    count: number;
    suspend_hours: number;
    suspend_hours_5: number;
    service_assign_list: ServiceAssignment[];
    part_name: string;
}

interface Equipment {
    equipType_code: string;
    EquipID: string;
    xVehicleID_c: string;
    Description: string;
    service_assign_list: StaffAssignment[];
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
    part_name?: string | null;
    repairType: string;
    solution_detail?: string | null;
    timeSlots: number[]; // ข้อมูลชั่วโมง 7.00-8.00, 8.00-9.00, etc.
    segments?: { start: number; end: number; sum: number }[]; // segments สำหรับการแสดงผลแบบต่อเนื่อง
    total: number;
    remarks: string;
    // เพิ่มข้อมูลสำหรับ Y และ G2
    segmentsY?: { start: number; end: number; sum: number }[];
    segmentsG2?: { start: number; end: number; sum: number }[];
    totalY?: number;
    totalG2?: number;
    
    // เพ่ิมข้อมูลสำหรับการแสดงผลแบบรายการ (Screenshot 2)
    ticketNo?: string;
    requestDate?: string;
    problemDetail?: string;
    repairStaffName?: string;
    startDate?: string;
    endDate?: string;
    totalTimeStr?: string;
    repairScore?: number;
    satisfaction?: number;
    status?: string;
    assignments?: ServiceAssignment[]; // ส่งข้อมูล assignments ทั้งหมดไปให้ Component จัดการ
}

interface SectionData {
    title: string;
    vehicles: VehicleData[];
}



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
            const transformedData = transformApiDataForDownload(apiData, filters.date);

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
            const transformedData = transformApiDataForDownload(apiData, filters.date);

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


    const [ticketModalOpen, setTicketModalOpen] = useState(false);
    const [ticketNo, setTicketNo] = useState<string | undefined>(undefined);

    React.useEffect(() => {
        const handler = (e: any) => {
            const t = e?.detail?.ticket as string | undefined;
            if (t) {
                setTicketNo(t);
                setTicketModalOpen(true);
            } else {
                console.log('🎯 No ticket found in event');
            }
        };


        // เพิ่ม event listener ทั้งใน window และ document
        window.addEventListener('open-ticket-modal', handler as any, true);
        document.addEventListener('open-ticket-modal', handler as any, true);

        // เพิ่ม event listener สำหรับ click events ทั่วไป
        const clickHandler = (e: any) => {
            console.log('🎯 General click event:', e);
        };
        document.addEventListener('click', clickHandler, true);

        return () => {
            window.removeEventListener('open-ticket-modal', handler as any, true);
            document.removeEventListener('open-ticket-modal', handler as any, true);
            document.removeEventListener('click', clickHandler, true);
        };
    }, []);

    return (
        <div className="p-4">
            <PageBreadCrumb
                pageTitle="รายงานการซ่อมและบำรุงรักษาประจำวัน (FM-MT-14)"
                pageName={["รายงาน", "รายงานการซ่อมและบำรุงรักษาประจำวัน"]}
                paths={["", ""]}
            />
            <div className="bg-white dark:bg-gray-800 rounded-lg shadow p-6">
                <SearchForm onSearch={handleSearch} onClear={handleClear} />
                <div className="overflow-x-auto mt-4">

                    {/* iframe modal (สำรอง) */}
                    {/* <TicketDetailsModal
                        open={ticketModalOpen}
                        onClose={() => setTicketModalOpen(false)}
                        ticketNo={ticketNo}
                    /> */}

                    <div className="flex justify-between mt-2 mb-4">
                        <div className="flex items-center gap-2">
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
                            <DataTableDailyMaintenanceRepair apiData={apiData} date={filters.date} loading={loading} onHasDataChange={setHasTableData} />
                        </FitToWidth>
                    ) : (
                        <HorizontalScroller className="rounded border" maxHeight="70vh" wheelMode="shift" grabToPan={true}>
                            <DataTableDailyMaintenanceRepair apiData={apiData} date={filters.date} loading={loading} onHasDataChange={setHasTableData} />
                        </HorizontalScroller>
                    )}
                </div>
            </div>

            {/* Inline modal (API) - ใช้แทน iframe ถ้าต้องการตัดส่วน UI อื่นทิ้งทั้งหมด */}
            <TicketDetailsInlineModal
                open={ticketModalOpen}
                onClose={() => setTicketModalOpen(false)}
                ticketNo={ticketNo}
            />
        </div>
    );
}