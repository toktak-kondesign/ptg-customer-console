import React, { useEffect, useRef } from "react";
import { formatNumThousand } from '@/utils/numberUtils';

interface ServiceReq {
    serviceReq_id: string;
    serviceType_id: number; // 2 = ซ่อม, 5 = PM
    assigned_date: string; // "YYYY-MM-DD"
    finish_date: string; // "YYYY-MM-DD"
    total_minutes?: number;
    total_minutes_5?: number;
    suspend_minutes?: number;
    suspend_minutes_5?: number;
    ticket_no_assign?: string;
    time_start?: string; // start time with date
    time_end?: string; // end time with date
}

interface VehicleData {
    id: number;
    registration: string;
    number: string;
    repairMinutes: number;
    pmMinutes: number;
    remarks?: string;
    remarksG?: string;
    remarksY?: string;
    /** minutes for day 1..31 (G row) */
    dailyHours: number[];
    /** minutes for day 1..31 (Y row) - optional */
    dailyHoursY?: number[];
    /** API data structure for new format */
    days?: DayStat[];
    /** Service requests for background color calculation */
    serviceReqs?: ServiceReq[];
}

interface SectionData {
    title: string;
    vehicles: VehicleData[];
}

/** ---------- Demo data (same structure as before) ---------- */
// ฟังก์ชันสร้าง mock data ที่ปรับตามจำนวนวัน
const createMockData = (dayCount: number): SectionData[] => {
    return [
        {
            title: "ประเภทรถ/เครื่องจักร : ซ่อม/บริการ รถคอนกรีตผสม (A5)",
            vehicles: [
                {
                    id: 1,
                    registration: "70-5286",
                    number: "C1-21",
                    repairMinutes: 270,
                    pmMinutes: 0,
                    remarks: "รหัสใหม่ B1-30",
                    dailyHours: [240, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 30, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0].slice(0, dayCount),
                    // ตัวอย่าง Y มีค่าเล็กน้อย
                    dailyHoursY: [0, 0, 0, 10, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0].slice(0, dayCount),
                    // ตัวอย่าง serviceReqs สำหรับทดสอบพื้นหลังสี (รวมช่วงวันที่)
                    serviceReqs: [
                        {
                            serviceReq_id: "SR001",
                            serviceType_id: 2, // ซ่อม
                            assigned_date: "2025-01-11",
                            finish_date: "2025-01-13",
                            total_minutes: 120,
                            total_minutes_5: 0,
                            suspend_minutes: 0,
                            suspend_minutes_5: 0
                        },
                        {
                            serviceReq_id: "SR002",
                            serviceType_id: 2, // ซ่อม (เหมือนกัน) - จะรวมช่วงวันที่
                            assigned_date: "2025-01-15",
                            finish_date: "2025-01-17",
                            total_minutes: 90,
                            total_minutes_5: 0,
                            suspend_minutes: 0,
                            suspend_minutes_5: 0
                        },
                        {
                            serviceReq_id: "SR003",
                            serviceType_id: 5, // PM
                            assigned_date: "2025-01-20",
                            finish_date: "2025-01-22",
                            total_minutes: 0,
                            total_minutes_5: 60,
                            suspend_minutes: 0,
                            suspend_minutes_5: 0
                        }
                    ]
                },
                {
                    id: 2,
                    registration: "70-5287",
                    number: "C1-22",
                    repairMinutes: 30,
                    pmMinutes: 0,
                    remarks: "รหัสใหม่ B1-32",
                    dailyHours: [0, 0, 0, 0, 0, 0, 0, 0, 30, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0].slice(0, dayCount),
                    // ตัวอย่าง Y มีค่า 45 นาทีวันที่ 6 และ 15 นาทีวันที่ 23
                    dailyHoursY: [0, 0, 0, 0, 0, 45, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 15, 0, 0, 0, 0, 0, 0, 0, 0].slice(0, dayCount),
                },
                {
                    id: 3,
                    registration: "70-5288",
                    number: "C1-23",
                    repairMinutes: 30,
                    pmMinutes: 0,
                    remarks: "รหัสใหม่ B1-40",
                    dailyHours: [0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 30, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0].slice(0, dayCount),
                },
                {
                    id: 4,
                    registration: "70-5289",
                    number: "C1-24",
                    repairMinutes: 270,
                    pmMinutes: 0,
                    remarks: "",
                    dailyHours: [0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 240, 0, 0, 0, 0, 0, 0, 0, 0, 0].slice(0, dayCount),
                },
                {
                    id: 5,
                    registration: "70-5290",
                    number: "C1-25",
                    repairMinutes: 0,
                    pmMinutes: 0,
                    remarks: "",
                    dailyHours: Array(dayCount).fill(0),
                },
                {
                    id: 6,
                    registration: "70-5291",
                    number: "C1-26",
                    repairMinutes: 30,
                    pmMinutes: 0,
                    remarks: "",
                    dailyHours: [0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 30, 0, 0, 0, 0].slice(0, dayCount),
                },
                {
                    id: 7,
                    registration: "70-5292",
                    number: "C1-27",
                    repairMinutes: 30,
                    pmMinutes: 0,
                    remarks: "",
                    dailyHours: [0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 30, 0, 0].slice(0, dayCount),
                    // ตัวอย่าง Y มีค่า 60 นาทีวันที่ 29 (ถ้ามี)
                    dailyHoursY: [0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 60, 0, 0].slice(0, dayCount),
                },
            ],
        },
    ];
};

/** ---------- Helpers ---------- */

/** คำนวณพื้นหลังสีตาม serviceReq และวันที่ (รวมช่วงวันที่ทั้งหมด) */
const getBackgroundColorForDate = (
    serviceReqs: ServiceReq[] | undefined,
    currentDate: string, // "YYYY-MM-DD"
    serviceType: "G" | "Y" | "PM"
): string => {
    if (!serviceReqs || serviceReqs.length === 0) return "";

    const targetServiceType = serviceType === "G" ? 2 : 5; // 2 = ซ่อม, 5 = PM
    const currentDateObj = new Date(currentDate);
    currentDateObj.setHours(0, 0, 0, 0);

    // ตรวจสอบทุก serviceReq ที่มี serviceType_id เดียวกัน
    for (const req of serviceReqs) {
        if (req.serviceType_id === targetServiceType) {
            const assignedDate = new Date(req.assigned_date);
            const finishDate = new Date(req.finish_date);

            // เปรียบเทียบแค่วัน ไม่ดูเวลา
            assignedDate.setHours(0, 0, 0, 0);
            finishDate.setHours(23, 59, 59, 999);

            // ถ้าวันที่อยู่ในช่วงใดช่วงหนึ่ง ให้แสดงพื้นหลังสี
            if (currentDateObj >= assignedDate && currentDateObj <= finishDate) {
                if (serviceType === "G") {
                    return "bg-green-600 text-white font-semibold";
                } else if (serviceType === "Y") {
                    return "bg-[#fdff00] font-semibold";
                } else if (serviceType === "PM") {
                    return "bg-[#808080] text-white font-semibold";
                }
            }
        }
    }

    return "";
};

/** คำนวณข้อมูลสำหรับ Merge cells */
const getMergeInfoForDate = (
    serviceReqs: ServiceReq[] | undefined,
    currentDate: string, // "YYYY-MM-DD"
    serviceType: "G" | "Y" | "PM",
    dayIndex: number,
    totalDays: number
): {
    value: number;
    showValue: boolean;
    isStart: boolean;
    isEnd: boolean;
    spanDays: number;
    isInRange: boolean;
    hasOverlap: boolean; // เพิ่มตัวแปรเช็คว่ามีการทับซ้อนหรือไม่
} => {
    if (!serviceReqs || serviceReqs.length === 0) return {
        value: 0,
        showValue: false,
        isStart: false,
        isEnd: false,
        spanDays: 0,
        isInRange: false,
        hasOverlap: false
    };

    const currentDateObj = new Date(currentDate);
    currentDateObj.setHours(0, 0, 0, 0);

    let isInRange = false;
    let isStart = false;
    let isEnd = false;
    let maxSpanDays = 0;
    let totalValue = 0;
    let showValue = false;
    let rangesInCurrentDate: Array<{ start: Date; end: Date; isStart: boolean }> = [];

    // ตรวจสอบทุก serviceReq
    for (const req of serviceReqs) {
        const assignedDate = new Date(req.assigned_date);
        const finishDate = new Date(req.finish_date);

        // เปรียบเทียบแค่วัน ไม่ดูเวลา
        assignedDate.setHours(0, 0, 0, 0);
        finishDate.setHours(23, 59, 59, 999);

        // ถ้าวันที่อยู่ในช่วงใดช่วงหนึ่ง
        if (currentDateObj >= assignedDate && currentDateObj <= finishDate) {
            let shouldProcess = false;
            let minutes = 0;

            // กำหนดค่าตาม serviceType
            if (serviceType === "G") {
                // แถว G: ใช้ total_minutes จาก serviceType_id = 2 (ซ่อม)
                if (req.serviceType_id === 2) {
                    minutes = req.total_minutes || 0;
                    // แสดงเฉพาะถ้ามีค่ามากกว่า 0
                    if (minutes > 0) {
                        shouldProcess = true;
                    }
                }
            } else if (serviceType === "Y") {
                // แถว Y: ใช้ suspend_minutes จาก serviceType_id = 2 (ซ่อม)
                if (req.serviceType_id === 2) {
                    minutes = req.suspend_minutes || 0;
                    // แสดงเฉพาะถ้า suspend_minutes มีค่ามากกว่า 0
                    if (minutes > 0) {
                        shouldProcess = true;
                    }
                }
            } else if (serviceType === "PM") {
                // แถว PM: ใช้ total_minutes_5 จาก serviceType_id = 5 (PM)
                if (req.serviceType_id === 5) {
                    minutes = req.total_minutes_5 || 0;
                    // แสดงเฉพาะถ้ามีค่ามากกว่า 0
                    if (minutes > 0) {
                        shouldProcess = true;
                    }
                }
            }

            if (shouldProcess) {
                isInRange = true;

                // คำนวณจำนวนวันทั้งหมดในช่วง
                const totalDaysInRange = Math.ceil((finishDate.getTime() - assignedDate.getTime()) / (1000 * 60 * 60 * 24)) + 1;
                maxSpanDays = Math.max(maxSpanDays, totalDaysInRange);

                // ตรวจสอบว่าเป็นวันเริ่มต้นหรือไม่
                const reqIsStart = currentDateObj.getTime() === assignedDate.getTime();

                // ตรวจสอบว่าเป็นวันสิ้นสุดหรือไม่
                const reqIsEnd = currentDateObj.getTime() === finishDate.getTime();

                // เก็บข้อมูลช่วงเวลาที่อยู่ในวันนี้
                rangesInCurrentDate.push({
                    start: assignedDate,
                    end: finishDate,
                    isStart: reqIsStart
                });

                if (reqIsStart) {
                    isStart = true;
                    totalValue = minutes; // แสดงค่าของ request ที่เริ่มในวันนี้
                    showValue = true;
                }

                if (reqIsEnd) {
                    isEnd = true;
                }
            }
        }
    }

    // ตรวจสอบว่ามีการทับซ้อนหรือไม่
    // ถ้ามีมากกว่า 1 ช่วงในวันนี้ แสดงว่ามีการทับซ้อน
    const hasOverlap = rangesInCurrentDate.length > 1;

    return {
        value: totalValue,
        showValue: showValue,
        isStart,
        isEnd,
        spanDays: maxSpanDays,
        isInRange,
        hasOverlap
    };
};

/** คำนวณพื้นหลังสีสำหรับช่วงวันที่ (ข้ามวัน) */
const getBackgroundColorForDateRange = (
    serviceReqs: ServiceReq[] | undefined,
    startDate: string, // "YYYY-MM-DD"
    endDate: string, // "YYYY-MM-DD"
    serviceType: "G" | "Y" | "PM"
): string => {
    if (!serviceReqs || serviceReqs.length === 0) return "";

    const targetServiceType = serviceType === "G" ? 2 : 5;

    for (const req of serviceReqs) {
        if (req.serviceType_id === targetServiceType) {
            const reqAssignedDate = new Date(req.assigned_date);
            const reqFinishDate = new Date(req.finish_date);
            const checkStartDate = new Date(startDate);
            const checkEndDate = new Date(endDate);

            // เปรียบเทียบแค่วัน ไม่ดูเวลา
            reqAssignedDate.setHours(0, 0, 0, 0);
            reqFinishDate.setHours(23, 59, 59, 999);
            checkStartDate.setHours(0, 0, 0, 0);
            checkEndDate.setHours(23, 59, 59, 999);

            // ตรวจสอบว่าช่วงวันที่ทับซ้อนกันหรือไม่
            if (checkStartDate <= reqFinishDate && checkEndDate >= reqAssignedDate) {
                if (serviceType === "G") {
                    return "bg-green-600 text-white font-semibold";
                } else if (serviceType === "Y") {
                    return "bg-[#fdff00] font-semibold";
                } else if (serviceType === "PM") {
                    return "bg-[#808080] text-white font-semibold";
                }
            }
        }
    }

    return "";
};

/** ---------- Types ---------- */
export type DayStat = {
    date: string;              // "YYYY-MM-DD"
    total_minutes?: number;      // G - งานซ่อม
    total_minutes_5?: number;    // G - งาน PM
    count?: number;
    suspend_minutes?: number;    // Y - งานซ่อม
    suspend_minutes_5?: number;  // Y - งาน PM
};

/** ป้องกัน undefined/NaN และตัดทศนิยม และแปลงค่าติดลบเป็นค่าสัมบูรณ์ */
const num = (v?: number) => {
    if (typeof v === "number" && !isNaN(v)) {
        const absValue = Math.abs(v);
        return Math.floor(absValue);
    }
    return 0;
};
const sum = (arr: number[]) => arr.reduce((a, b) => a + b, 0);

/** ค่าโชว์ในช่องรายวัน */
export function getCellValue(day: DayStat, mode: "G" | "Y"): number {
    if (mode === "G") {
        // แถว G: (total_minutes + total_minutes_5)
        const result = num(day.total_minutes) + num(day.total_minutes_5);
        return result; // num() ฟังก์ชันจะจัดการค่าติดลบแล้ว
    } else {
        // แถว Y: suspend_minutes + suspend_minutes_5
        const result = num(day.suspend_minutes) + num(day.suspend_minutes_5);
        return result; // num() ฟังก์ชันจะจัดการค่าติดลบแล้ว
    }
}

// ----- Duration formatter (นาที -> ไทย) -----
// 1) "... น." (< 60 นาที)
// 2) "... ชม. ... น." (>= 60 นาที but < 24 ชม.)
// 3) "... วัน ... ชม. ... น." (>= 24 ชม.)
function formatThaiDuration(totalMinutes: number): string {
    const minutes = Math.max(0, Math.floor(totalMinutes || 0));
    const days = Math.floor(minutes / (24 * 60));
    const remainderAfterDays = minutes % (24 * 60);
    const hours = Math.floor(remainderAfterDays / 60);
    const mins = remainderAfterDays % 60;

    if (minutes <= 0) return '0';
    if (days > 0) {
        if (hours === 0 && mins === 0) return `${days} วัน`;
        if (mins === 0) return `${days} วัน ${hours} ชม.`;
        return `${days} วัน ${hours} ชม. ${mins} น.`;
    }
    if (hours > 0) {
        if (mins === 0) return `${hours} ชม.`;
        return `${hours} ชม. ${mins} น.`;
    }
    return `${mins} น.`;
}

/** ยอดรวมประจำแถว (คอลัมน์สรุปด้านขวา) */
export function getRowTotals(days: DayStat[], mode: "G" | "Y") {
    if (mode === "G") {
        // แถว G: รวมงานซ่อม = total_minutes
        const sumRepair = sum(days.map(d => num(d.total_minutes)));

        // แถว G: รวมงาน PM = total_minutes_5
        const sumPM = sum(days.map(d => num(d.total_minutes_5)));

        return {
            sumRepair,
            sumPM,
        };
    } else {
        // แถว Y: รวมงานซ่อม = suspend_minutes
        const sumRepair = sum(days.map(d => num(d.suspend_minutes)));

        // แถว Y: รวมงาน PM = suspend_minutes_5
        const sumPM = sum(days.map(d => num(d.suspend_minutes_5)));

        return {
            sumRepair,
            sumPM,
        };
    }
}

/** (ออปชัน) รวมทั้งเซ็กชัน/ทั้งหน้า */
export function accumulateTotals(rows: { days: DayStat[] }[], mode: "G" | "Y") {
    return rows.reduce(
        (acc, r) => {
            const t = getRowTotals(r.days, mode);
            acc.sumRepair += t.sumRepair;
            acc.sumPM += t.sumPM;
            return acc;
        },
        { sumRepair: 0, sumPM: 0 }
    );
}

// คำนวณจำนวนวันในเดือนที่เลือก
const getDaysInMonth = (monthYear: string): number => {
    if (!monthYear) return 30; // default fallback

    try {
        const [year, month] = monthYear.split('-').map(Number);
        if (isNaN(year) || isNaN(month)) return 30;

        // สร้าง Date object สำหรับวันที่ 1 ของเดือนถัดไป แล้วลบ 1 วัน
        const nextMonth = new Date(year, month, 0);
        return nextMonth.getDate();
    } catch (error) {
        return 30; // fallback
    }
};

// แสดงตัวเลขทศนิยมไม่เกิน 2 ตำแหน่ง
const formatNumber = (value: number): string => {
    if (!Number.isFinite(value)) return '0';
    const rounded = Math.round((value + Number.EPSILON) * 100) / 100;
    return parseFloat(rounded.toFixed(2)).toString();
};

// รับ props สำหรับเดือนและปี
interface DataTableMaintenanceHoursProps {
    data?: SectionData[];
    monthYear?: string; // format: "2025-02"
    loading?: boolean;
}

const getSectionTotals = (vehicles: VehicleData[], dayCount: number) => {
    const dailyTotalsG = Array.from({ length: dayCount }, (_, i) =>
        vehicles.reduce((sum, v) => {
            const days = (v as any).days as DayStat[] | undefined;
            if (days?.[i]) return sum + num(days[i].total_minutes);
            return sum + (v.dailyHours?.[i] || 0);
        }, 0)
    );

    const dailyTotalsGPM = Array.from({ length: dayCount }, (_, i) =>
        vehicles.reduce((sum, v) => {
            const days = (v as any).days as DayStat[] | undefined;
            if (days?.[i]) return sum + num(days[i].total_minutes_5);
            return sum + 0; // PM data not available in old format
        }, 0)
    );

    const dailyTotalsY = Array.from({ length: dayCount }, (_, i) =>
        vehicles.reduce((sum, v) => {
            const days = (v as any).days as DayStat[] | undefined;
            if (days?.[i]) return sum + getCellValue(days[i], "Y");
            return sum + (v.dailyHoursY?.[i] || 0);
        }, 0)
    );

    const totalRepair = vehicles.reduce((s, v) => {
        const days = (v as any).days as DayStat[] | undefined;
        return s + (days ? sum(days.map(d => num(d.total_minutes))) : (v.repairMinutes || 0));
    }, 0);

    const totalPM = vehicles.reduce((s, v) => {
        const days = (v as any).days as DayStat[] | undefined;
        return s + (days ? sum(days.map(d => num(d.total_minutes_5))) : (v.pmMinutes || 0));
    }, 0);

    const totalRepairY = vehicles.reduce((s, v) => {
        const days = (v as any).days as DayStat[] | undefined;
        if (days) return s + getRowTotals(days, "Y").sumRepair;
        const y = v.dailyHoursY || [];
        return s + y.reduce((a, b) => a + (b || 0), 0);
    }, 0);

    const totalPMY = vehicles.reduce((s, v) => {
        const days = (v as any).days as DayStat[] | undefined;
        return s + (days ? getRowTotals(days, "Y").sumPM : 0);
    }, 0);


    return {
        dailyTotalsG,
        dailyTotalsGPM,
        dailyTotalsY,
        totalRepair,
        totalPM,
        totalRepairY,
        totalPMY,
    };
};

const DataTableMaintenanceHours: React.FC<DataTableMaintenanceHoursProps> = ({ data, monthYear, loading }) => {
    // คำนวณจำนวนวันในเดือนที่เลือก
    const dayCount = getDaysInMonth(monthYear || '');
    const tableRef = useRef<HTMLDivElement>(null);

    // คำนวณความกว้างของคอลัมน์ No. และตั้งค่า CSS custom property
    useEffect(() => {
        if (!tableRef.current) return;

        // สร้าง element ชั่วคราวเพื่อวัดความกว้างของข้อความ
        const tempElement = document.createElement('div');
        tempElement.style.position = 'absolute';
        tempElement.style.visibility = 'hidden';
        tempElement.style.whiteSpace = 'nowrap';
        tempElement.style.fontSize = '14px'; // text-sm
        tempElement.style.padding = '8px'; // p-2
        tempElement.style.border = '1px solid #d1d5db'; // border-gray-300
        document.body.appendChild(tempElement);

        let maxWidth = 120; // default width

        // วัดความกว้างของหัวตาราง
        tempElement.textContent = 'No.';
        maxWidth = Math.max(maxWidth, tempElement.scrollWidth);

        // วัดความกว้างของข้อมูลในแต่ละแถว
        const currentData = data || createMockData(dayCount);

        // ตรวจสอบว่า currentData มีค่าและเป็น array
        if (currentData && Array.isArray(currentData)) {
            currentData.forEach((section: SectionData) => {
                if (section && section.vehicles && Array.isArray(section.vehicles)) {
                    section.vehicles.forEach((vehicle: VehicleData) => {
                        tempElement.textContent = vehicle.number;
                        maxWidth = Math.max(maxWidth, tempElement.scrollWidth);
                    });
                }
            });
        }

        // วัดความกว้างของข้อความสรุป
        tempElement.textContent = 'สรุปเวลารวม';
        maxWidth = Math.max(maxWidth, tempElement.scrollWidth);

        document.body.removeChild(tempElement);

        // ตั้งค่า CSS custom property
        document.documentElement.style.setProperty('--no-column-width', `${maxWidth}px`);
        // ตั้งค่าความกว้างขั้นต่ำของคอลัมน์วัน (รองรับ 5 ตัวอักษร)
        document.documentElement.style.setProperty('--day-column-min-width', '5ch');
    }, [data, dayCount]);





    // ฟังก์ชันจัดการ tooltip positioning
    useEffect(() => {
        const handleMouseEnter = (e: MouseEvent) => {
            const target = e.target as HTMLElement;
            if (target && target.classList && target.classList.contains('tooltip-trigger')) {
                const rect = target.getBoundingClientRect();
                const tooltipText = target.getAttribute('data-tooltip');

                // สร้าง tooltip element
                let tooltipEl = document.getElementById('custom-tooltip');
                if (!tooltipEl) {
                    tooltipEl = document.createElement('div');
                    tooltipEl.id = 'custom-tooltip';
                    tooltipEl.style.cssText = `
                        position: fixed;
                        background: rgba(0, 0, 0, 0.95);
                        color: white;
                        padding: 10px 14px;
                        border-radius: 8px;
                        font-size: 13px;
                        font-weight: 500;
                        white-space: pre-line;
                        z-index: 9999;
                        pointer-events: none;
                        box-shadow: 0 4px 12px rgba(0, 0, 0, 0.4);
                        text-align: center;
                        line-height: 1.5;
                        max-width: 200px;
                        word-wrap: break-word;
                        opacity: 0;
                        transition: opacity 0.15s ease-out;
                    `;
                    document.body.appendChild(tooltipEl);
                }

                tooltipEl.textContent = tooltipText || '';
                tooltipEl.style.left = `${rect.left + rect.width / 2}px`;
                tooltipEl.style.top = `${rect.top - 60}px`;
                tooltipEl.style.transform = 'translateX(-50%)';
                tooltipEl.style.opacity = '1';
            }
        };

        const handleMouseLeave = (e: MouseEvent) => {
            const target = e.target as HTMLElement;
            if (target && target.classList && target.classList.contains('tooltip-trigger')) {
                const tooltipEl = document.getElementById('custom-tooltip');
                if (tooltipEl) {
                    tooltipEl.style.opacity = '0';
                }
            }
        };

        const handleClick = (e: MouseEvent) => {
            const target = e.target as HTMLElement;
            if (!target) return;

            // ตรวจสอบว่าเป็น scroll container หรือไม่
            if (target.classList.contains('overflow-x-auto') || target.classList.contains('overflow-y-auto')) {
                // หา tooltip-trigger elements ที่อยู่ใกล้กับจุดคลิก
                const tooltipTriggers = document.querySelectorAll('.tooltip-trigger');

                // ตรวจสอบว่า mouse position อยู่ในขอบเขตของ tooltip-trigger ใดหรือไม่
                const mouseX = e.clientX;
                const mouseY = e.clientY;

                for (let i = 0; i < tooltipTriggers.length; i++) {
                    const trigger = tooltipTriggers[i] as HTMLElement;
                    const rect = trigger.getBoundingClientRect();

                    if (mouseX >= rect.left && mouseX <= rect.right &&
                        mouseY >= rect.top && mouseY <= rect.bottom) {

                        const tooltipText = trigger.getAttribute('data-tooltip') || '';
                        const match = tooltipText.match(/Ticket\s*:\s*(.+)/);
                        const ticket = match ? match[1].split('\n')[0].trim() : '';

                        if (ticket && ticket !== '-') {
                            // เปิด modal โดยใช้ CustomEvent
                            try {
                                const evt = new CustomEvent('open-ticket-modal', {
                                    detail: { ticket },
                                    bubbles: true,
                                    cancelable: true
                                });

                                // ลอง dispatch ทั้ง window และ document
                                window.dispatchEvent(evt);
                                document.dispatchEvent(evt);
                            } catch (error) {
                                console.error('Error dispatching open-ticket-modal event:', error);
                            }
                        }
                        return;
                    }
                }
                return;
            }

            // ตรวจสอบว่าเป็น tooltip-trigger หรือไม่
            if (target.classList.contains('tooltip-trigger')) {
                const tooltipText = target.getAttribute('data-tooltip');
                if (tooltipText) {
                    // ดึง ticket number จาก tooltip text
                    const match = tooltipText.match(/Ticket\s*:\s*(.+)/);
                    const ticket = match ? match[1].split('\n')[0].trim() : '';
                    if (ticket && ticket !== '-') {
                        // ส่ง event เพื่อเปิด modal
                        try {
                            const evt = new CustomEvent('open-ticket-modal', {
                                detail: { ticket },
                                bubbles: true,
                                cancelable: true
                            });

                            // ลอง dispatch ทั้ง window และ document
                            window.dispatchEvent(evt);
                            document.dispatchEvent(evt);
                        } catch (error) {
                            console.error('Error dispatching open-ticket-modal event:', error);
                        }
                    }
                }
                return;
            }

            // ใช้ closest เพื่อรองรับคลิกภายในแท่งสี
            const trigger = target.closest('.tooltip-trigger') as HTMLElement | null;
            if (trigger) {
                const tooltipText = trigger.getAttribute('data-tooltip');
                if (tooltipText) {
                    // ดึง ticket number จาก tooltip text
                    const match = tooltipText.match(/Ticket\s*:\s*(.+)/);
                    const ticket = match ? match[1].split('\n')[0].trim() : '';
                    if (ticket && ticket !== '-') {
                        // ส่ง event เพื่อเปิด modal
                        try {
                            const evt = new CustomEvent('open-ticket-modal', {
                                detail: { ticket },
                                bubbles: true,
                                cancelable: true
                            });

                            // ลอง dispatch ทั้ง window และ document
                            window.dispatchEvent(evt);
                            document.dispatchEvent(evt);
                        } catch (error) {
                            console.error('Error dispatching open-ticket-modal event:', error);
                        }
                    }
                }
            }
        };

        document.addEventListener('mouseenter', handleMouseEnter, true);
        document.addEventListener('mouseleave', handleMouseLeave, true);
        document.addEventListener('click', handleClick, true);

        return () => {
            document.removeEventListener('mouseenter', handleMouseEnter, true);
            document.removeEventListener('mouseleave', handleMouseLeave, true);
            document.removeEventListener('click', handleClick, true);
            const tooltipEl = document.getElementById('custom-tooltip');
            if (tooltipEl) {
                tooltipEl.remove();
            }
        };
    }, []);

    return (
        <div className="w-full overflow-x-auto">
            <div className="min-w-[1600px] relative">
                <div className="border border-gray-300 bg-white" ref={tableRef}>
                    {/* ===== Header ===== */}
                    <div
                        className="
                            grid
                            [grid-template-rows:44px_34px]
                            bg-gray-100 sticky top-0 z-30
                        "
                        style={{
                            gridTemplateColumns: `48px 192px var(--no-column-width, 120px) 48px 1fr 140px 140px 140px 160px`,
                            position: 'sticky',
                            top: 0
                        }}
                    >
                        {/* left, row-span */}
                        <div className="border border-gray-300 text-center font-bold text-sm p-2 flex items-center justify-center row-span-2 sticky left-0 bg-gray-100 z-10">ที่</div>
                        <div className="border border-gray-300 text-center font-bold text-sm p-2 flex items-center justify-center row-span-2 sticky left-[48px] bg-gray-100 z-10">ทะเบียนรถ/ทะเบียนเครื่องจักร</div>
                        <div className="border border-gray-300 text-center font-bold text-sm p-2 flex items-center justify-center row-span-2 sticky left-[240px] bg-gray-100 z-10 whitespace-nowrap" data-no-column>No.</div>
                        <div className="border border-gray-300 text-center font-bold text-sm p-2 flex items-center justify-center row-span-2 sticky bg-gray-100 z-10" style={{ left: 'calc(48px + 192px + var(--no-column-width, 120px))' }}>สี</div>

                        <div className="border border-gray-300 border-r-0 text-center font-bold text-sm p-2 flex items-center justify-center">
                            ระบุชั่วโมงการซ่อม/บำรุงรักษา
                        </div>
                        {/* <div className="border border-gray-300 border-l-0 col-span-2"></div>
                        <div className="border border-gray-300 text-center font-bold text-xs md:text-sm px-4 flex items-center justify-center row-span-2 whitespace-nowrap">
                            หมายเหตุ
                        </div> */}
                        {/* days */}
                        {/* <div className={`border border-gray-300 grid`} style={{ gridTemplateColumns: `repeat(${dayCount}, minmax(var(--day-column-min-width, 5ch), 1fr))` }}>
                            {Array.from({ length: dayCount }, (_, i) => (
                                <div key={i} className="border border-gray-300 text-center font-bold text-xs p-1.5 flex items-center justify-center">
                                    {i + 1}
                                </div>
                            ))}
                        </div>

                        <div className="border border-gray-300 border-l-0 border-r-0 text-center font-bold text-xs md:text-sm px-6 py-1.5 flex items-center justify-center whitespace-nowrap">
                            รวมงานซ่อม (นาที)
                        </div>
                        <div className="border border-gray-300 text-center font-bold text-xs md:text-sm px-6 py-1.5 flex items-center justify-center whitespace-nowrap">
                            รวมงาน PM (นาที)
                        </div> */}
                        <div className="border border-gray-300 border-l-0 col-span-2"></div>
                        <div className="border border-gray-300 text-center font-bold text-xs md:text-sm px-4 flex items-center justify-center row-span-2 whitespace-nowrap">
                            ผลรวม
                        </div>
                        <div className="border border-gray-300 text-center font-bold text-xs md:text-sm px-4 flex items-center justify-center row-span-2 whitespace-nowrap">
                            หมายเหตุ
                        </div>
                        <div className="border border-gray-300 grid" style={{ gridTemplateColumns: `repeat(${dayCount}, minmax(var(--day-column-min-width, 5ch), 1fr))` }}>
                            {Array.from({ length: dayCount }, (_, i) => (
                                <div key={i} className="border border-gray-300 text-center font-bold text-xs p-1.5 flex items-center justify-center">
                                    {i + 1}
                                </div>
                            ))}
                        </div>

                        {/* แถวล่าง: 2 คอลัมน์สรุป G */}
                        <div className="border border-gray-300 border-l-0 border-r-0 text-center font-bold text-xs md:text-sm px-6 py-1.5 flex items-center justify-center whitespace-nowrap">
                            รวมงานซ่อม
                        </div>
                        <div className="border border-gray-300 text-center font-bold text-xs md:text-sm px-6 py-1.5 flex items-center justify-center whitespace-nowrap">
                            รวมงาน PM
                        </div>
                    </div>

                    {/* ===== Sections ===== */}
                    {loading ? (
                        <div className="text-center py-8 text-gray-500 font-semibold">
                            <div className="flex flex-col items-center space-y-2">
                                <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-blue-500"></div>
                                <p>กำลังโหลด...</p>
                            </div>
                        </div>
                    ) : data && data.length === 1 && (data[0] as any).noData ? (
                        <div className="text-center py-8 text-gray-500 font-semibold">
                            {(data[0] as any).message || 'ไม่พบข้อมูล'}
                        </div>
                    ) : (
                        (data || createMockData(dayCount)).map((section: SectionData, sectionIdx: number) => {
                            const totals = getSectionTotals(section.vehicles, dayCount);
                            const sectionCombined =
                                totals.totalRepair +
                                totals.totalPM +
                                totals.totalRepairY +
                                totals.totalPMY;

                            return (
                                <React.Fragment key={sectionIdx}>
                                    {/* section title */}
                                    <div
                                        className="grid sticky top-0 z-20"
                                        style={{
                                            gridTemplateColumns: `48px 192px var(--no-column-width, 120px) 48px 1fr 140px 140px 140px 160px`,
                                            position: 'sticky',
                                            top: 0
                                        }}
                                    >
                                        <div className="col-span-4 sticky left-0 z-20 border-start border-gray-300 text-left font-bold text-sm p-2 bg-[#fde9d9] whitespace-nowrap">
                                            {section.title}
                                        </div>
                                        <div className="col-span-5 border-b border-gray-300 bg-[#fde9d9]" />
                                    </div>

                                    {/* vehicles */}
                                    {section.vehicles.map((v: VehicleData, rowIndex: number) => {
                                        const remarkG = v.remarksG ?? v.remarks ?? "";
                                        const remarkY = v.remarksY ?? "";
                                        const yHours = v.dailyHoursY || Array(dayCount).fill(0);
                                        const yTotal = yHours.reduce((s: number, m: number) => s + (m || 0), 0);

                                        // Get API data if available
                                        const apiDays = (v as any).days as DayStat[] | undefined;
                                        const serviceReqs = (v as any).serviceReqs as ServiceReq[] | undefined;

                                        const gDaily = apiDays?.length
                                            ? apiDays.map((d: DayStat) => num(d.total_minutes))
                                            : v.dailyHours;

                                        const gDailyPM = apiDays?.length
                                            ? apiDays.map((d: DayStat) => num(d.total_minutes_5))
                                            : Array(dayCount).fill(0);

                                        const yDaily = apiDays?.length
                                            ? apiDays.map((d: DayStat) => getCellValue(d, "Y"))
                                            : yHours;

                                        const gSum = apiDays?.length
                                            ? { sumRepair: sum(apiDays.map(d => num(d.total_minutes))), sumPM: sum(apiDays.map(d => num(d.total_minutes_5))) }
                                            : { sumRepair: v.repairMinutes, sumPM: v.pmMinutes };

                                        const ySum = apiDays?.length
                                            ? getRowTotals(apiDays, "Y")
                                            : { sumRepair: yTotal, sumPM: 0 };

                                        const combinedTotal =
                                            (gSum.sumRepair || 0) +
                                            (gSum.sumPM || 0) +
                                            (ySum.sumRepair || 0) +
                                            (ySum.sumPM || 0);
                                        // ตรวจสอบว่ามีค่าหรือไม่ (G หรือ Y ต้องมีค่าอย่างน้อย 1)
                                        const hasGValue = gSum.sumRepair > 0 || gSum.sumPM > 0 || gDaily.some(val => val > 0);
                                        const hasYValue = ySum.sumRepair > 0 || ySum.sumPM > 0 || yDaily.some(val => val > 0);

                                        // ถ้าไม่มีค่าเลยทั้ง G และ Y ให้ข้าม
                                        if (!hasGValue && !hasYValue) {
                                            return null;
                                        }

                                        return (
                                            <div
                                                key={v.id}
                                                className="
                                                grid
                                                [grid-template-rows:auto_auto_auto]
                                            "
                                                style={{
                                                    gridTemplateColumns: `48px 192px var(--no-column-width, 120px) 48px 1fr 140px 140px 140px 160px`
                                                }}
                                            >
                                                {/* ซ้ายรวมสามแถว */}
                                                <div className="border border-gray-300 text-center text-sm p-2 flex items-center justify-center row-span-3 sticky left-0 bg-white z-10">
                                                    {rowIndex + 1}
                                                </div>
                                                <div className="border border-gray-300 text-center text-sm p-2 flex items-center justify-center row-span-3 sticky left-[48px] bg-white z-10">
                                                    {v.registration}
                                                </div>
                                                <div className="border border-gray-300 text-center text-sm p-2 flex items-center justify-center row-span-3 sticky left-[240px] bg-white z-10 whitespace-nowrap" data-no-column>
                                                    {v.number}
                                                </div>

                                                {/* ----- แถวที่ 1 : G ----- */}
                                                <div
                                                    className={
                                                        "border border-gray-300 text-center text-sm p-0 flex items-center justify-center bg-green-600 text-white sticky z-10"
                                                    }
                                                    style={{ left: 'calc(48px + 192px + var(--no-column-width, 120px))' }}
                                                >
                                                    G
                                                </div>

                                                <div className="grid gap-0" style={{ gridTemplateColumns: `repeat(${dayCount}, minmax(var(--day-column-min-width, 5ch), 1fr))` }}>
                                                    {gDaily.map((m: number, i: number) => {
                                                        // สร้างวันที่สำหรับตรวจสอบ
                                                        const currentMonthYear = monthYear || '';
                                                        const [year, month] = currentMonthYear.split('-');
                                                        const currentDate = `${year}-${month.padStart(2, '0')}-${(i + 1).toString().padStart(2, '0')}`;

                                                        // ตรวจสอบข้อมูล Merge
                                                        const mergeInfo = getMergeInfoForDate(serviceReqs, currentDate, "G", i, dayCount);

                                                        // ถ้ามี serviceReqs ให้ใช้ข้อมูลจาก mergeInfo เท่านั้น
                                                        // ถ้าไม่มี serviceReqs ให้ใช้ข้อมูลเดิมจาก m
                                                        const hasServiceReqs = serviceReqs && serviceReqs.length > 0;
                                                        const displayValue = hasServiceReqs
                                                            ? mergeInfo.value
                                                            : (mergeInfo.showValue ? mergeInfo.value : m);
                                                        const showValue = hasServiceReqs
                                                            ? mergeInfo.showValue
                                                            : (mergeInfo.showValue || m > 0);
                                                        const isInRange = mergeInfo.isInRange;
                                                        const isStart = mergeInfo.isStart;
                                                        const isEnd = mergeInfo.isEnd;
                                                        const hasOverlap = mergeInfo.hasOverlap;

                                                        // กำหนด CSS classes สำหรับ Merge
                                                        let mergeClasses = "border border-gray-300 ";
                                                        if (isInRange) {
                                                            mergeClasses += "bg-green-600 text-white font-semibold";
                                                            // เปลี่ยนสี border ให้เป็นสีเดียวกับพื้นหลังเพื่อให้ดูเนียน
                                                            mergeClasses += " !border-t-gray-300 !border-b-gray-300";

                                                            // ถ้าเป็นจุดเริ่มต้นแต่มีการทับซ้อน ไม่ต้องแสดง border ซ้าย
                                                            if (!isStart || hasOverlap) {
                                                                mergeClasses += " !border-l-green-600";
                                                            } else {
                                                                mergeClasses += " !border-l-gray-300";
                                                            }
                                                            if (!isEnd) {
                                                                mergeClasses += " !border-r-green-600";
                                                            } else {
                                                                mergeClasses += " !border-r-gray-300";
                                                            }
                                                        } else if (showValue && !hasServiceReqs) {
                                                            // ถ้าไม่มี serviceReqs และมีค่า ให้แสดงพื้นหลังแบบเดิม
                                                            mergeClasses += "bg-green-600 text-white font-semibold rounded-md";
                                                        }

                                                        return (
                                                            <div
                                                                key={i}
                                                                className={
                                                                    mergeClasses + " text-center text-xs p-1.5 flex items-center justify-center" + (displayValue > 0 ? " tooltip-trigger cursor-pointer" : "")
                                                                }
                                                                data-tooltip={displayValue > 0 ? (() => {
                                                                    // หาข้อมูลจาก serviceReqs ที่มีอยู่
                                                                    const serviceReqs = (v as any).serviceReqs as any[] | undefined;
                                                                    let ticketNo = '-';
                                                                    let startDate = '';
                                                                    let endDate = '';

                                                                    if (serviceReqs && serviceReqs.length > 0) {
                                                                        // หา serviceReq ที่ตรงกับวันที่
                                                                        const currentDate = `${monthYear}-${(i + 1).toString().padStart(2, '0')}`;
                                                                        const matchingReq = serviceReqs.find(req => {
                                                                            const assignedDate = req.assigned_date?.split(' ')[0];
                                                                            const finishDate = req.finish_date?.split(' ')[0];
                                                                            return assignedDate === currentDate || finishDate === currentDate;
                                                                        });

                                                                        if (matchingReq) {
                                                                            ticketNo = matchingReq.ticket_no_assign ?? '-';

                                                                            // แปลง assigned_date เป็นรูปแบบไทย
                                                                            if (matchingReq.assigned_date) {
                                                                                const assigned = new Date(matchingReq.assigned_date);
                                                                                const day = assigned.getDate().toString().padStart(2, '0');
                                                                                const month = (assigned.getMonth() + 1).toString().padStart(2, '0');
                                                                                const year = (assigned.getFullYear() + 543).toString();
                                                                                const hours = assigned.getHours().toString().padStart(2, '0');
                                                                                const minutes = assigned.getMinutes().toString().padStart(2, '0');
                                                                                const time = `${hours}.${minutes}`;
                                                                                startDate = `${day}/${month}/${year} ${time}`;
                                                                            }

                                                                            // แปลง finish_date เป็นรูปแบบไทย
                                                                            if (matchingReq.finish_date) {
                                                                                const finish = new Date(matchingReq.finish_date);
                                                                                const day = finish.getDate().toString().padStart(2, '0');
                                                                                const month = (finish.getMonth() + 1).toString().padStart(2, '0');
                                                                                const year = (finish.getFullYear() + 543).toString();
                                                                                const hours = finish.getHours().toString().padStart(2, '0');
                                                                                const minutes = finish.getMinutes().toString().padStart(2, '0');
                                                                                const time = `${hours}.${minutes}`;
                                                                                endDate = `${day}/${month}/${year} ${time}`;
                                                                            }
                                                                        }
                                                                    }

                                                                    // ถ้าไม่มีข้อมูลจริง ให้ใช้ข้อมูลวันที่ปัจจุบัน
                                                                    if (!startDate) {
                                                                        const currentMonthYear = monthYear || '';
                                                                        const [year, month] = currentMonthYear.split('-');
                                                                        const thaiYear = parseInt(year) + 543;
                                                                        const day = (i + 1).toString().padStart(2, '0');
                                                                        const thaiMonth = month.padStart(2, '0');
                                                                        startDate = `${day}/${thaiMonth}/${thaiYear} 09.15`;
                                                                        endDate = `${day}/${thaiMonth}/${thaiYear} 23.29`;
                                                                    }

                                                                    return `Ticket : ${ticketNo}\nเริ่ม : ${startDate}\nสิ้นสุด : ${endDate}\n${formatThaiDuration(displayValue)}`;
                                                                })() : undefined}
                                                            >
                                                                {showValue
                                                                    ? formatThaiDuration(displayValue)
                                                                    : (isInRange ? "" : (displayValue > 0 ? formatThaiDuration(displayValue) : 0))}
                                                            </div>
                                                        );
                                                    })}
                                                </div>
                                                <div className="border border-gray-300 text-center text-sm p-2 font-semibold flex items-center justify-center">
                                                    {gSum.sumRepair > 0 ? formatThaiDuration(gSum.sumRepair) : 0}
                                                </div>
                                                <div className="border border-gray-300 text-center text-sm p-2 font-semibold flex items-center justify-center">
                                                    0
                                                </div>
                                                <div className="border border-gray-300 text-center text-sm p-2 font-bold flex items-center justify-center bg-gray-200">
                                                    {gSum.sumRepair > 0 ? formatThaiDuration(gSum.sumRepair) : 0}
                                                </div>
                                                <div className="border border-gray-300 text-sm p-2">{remarkG}</div>

                                                {/* ----- แถวที่ 2 : Y ----- */}
                                                <div
                                                    className={
                                                        "border border-gray-300 text-center text-sm p-0 flex items-center justify-center bg-[#fdff00] sticky z-10"
                                                    }
                                                    style={{ left: 'calc(48px + 192px + var(--no-column-width, 120px))' }}
                                                >
                                                    Y
                                                </div>

                                                <div className="grid gap-0" style={{ gridTemplateColumns: `repeat(${dayCount}, minmax(var(--day-column-min-width, 5ch), 1fr))` }}>
                                                    {yDaily.map((m: number, i: number) => {
                                                        // สร้างวันที่สำหรับตรวจสอบ
                                                        const currentMonthYear = monthYear || '';
                                                        const [year, month] = currentMonthYear.split('-');
                                                        const currentDate = `${year}-${month.padStart(2, '0')}-${(i + 1).toString().padStart(2, '0')}`;

                                                        // ตรวจสอบข้อมูล Merge
                                                        const mergeInfo = getMergeInfoForDate(serviceReqs, currentDate, "Y", i, dayCount);

                                                        // ถ้ามี serviceReqs ให้ใช้ข้อมูลจาก mergeInfo เท่านั้น
                                                        // ถ้าไม่มี serviceReqs ให้ใช้ข้อมูลเดิมจาก m
                                                        const hasServiceReqs = serviceReqs && serviceReqs.length > 0;
                                                        const displayValue = hasServiceReqs
                                                            ? mergeInfo.value
                                                            : (mergeInfo.showValue ? mergeInfo.value : m);
                                                        const showValue = hasServiceReqs
                                                            ? mergeInfo.showValue
                                                            : (mergeInfo.showValue || m > 0);
                                                        const isInRange = mergeInfo.isInRange;
                                                        const isStart = mergeInfo.isStart;
                                                        const isEnd = mergeInfo.isEnd;
                                                        const hasOverlap = mergeInfo.hasOverlap;

                                                        // กำหนด CSS classes สำหรับ Merge
                                                        let mergeClasses = "border border-gray-300 ";
                                                        if (isInRange) {
                                                            mergeClasses += "bg-[#fdff00] font-semibold";
                                                            // เปลี่ยนสี border ให้เป็นสีเดียวกับพื้นหลังเพื่อให้ดูเนียน
                                                            mergeClasses += " !border-t-gray-300 !border-b-gray-300";

                                                            // ถ้าเป็นจุดเริ่มต้นแต่มีการทับซ้อน ไม่ต้องแสดง border ซ้าย
                                                            if (!isStart || hasOverlap) {
                                                                mergeClasses += " !border-l-[#fdff00]";
                                                            } else {
                                                                mergeClasses += " !border-l-gray-300";
                                                            }
                                                            if (!isEnd) {
                                                                mergeClasses += " !border-r-[#fdff00]";
                                                            } else {
                                                                mergeClasses += " !border-r-gray-300";
                                                            }
                                                        } else if (showValue && !hasServiceReqs) {
                                                            // ถ้าไม่มี serviceReqs และมีค่า ให้แสดงพื้นหลังแบบเดิม
                                                            mergeClasses += "bg-[#fdff00] font-semibold rounded-md";
                                                        }

                                                        return (
                                                            <div
                                                                key={i}
                                                                className={
                                                                    mergeClasses + " text-center text-xs p-1.5 flex items-center justify-center" + (displayValue > 0 ? " tooltip-trigger cursor-pointer" : "")
                                                                }
                                                                data-tooltip={displayValue > 0 ? (() => {
                                                                    // หาข้อมูลจาก serviceReqs ที่มีอยู่
                                                                    const serviceReqs = (v as any).serviceReqs as any[] | undefined;
                                                                    let ticketNo = '-';
                                                                    let startDate = '';
                                                                    let endDate = '';

                                                                    if (serviceReqs && serviceReqs.length > 0) {
                                                                        // หา serviceReq ที่ตรงกับวันที่
                                                                        const currentDate = `${monthYear}-${(i + 1).toString().padStart(2, '0')}`;

                                                                        const matchingReq = serviceReqs.find(req => {
                                                                            const assignedDate = req.assigned_date?.split(' ')[0];
                                                                            const finishDate = req.finish_date?.split(' ')[0];
                                                                            return assignedDate === currentDate || finishDate === currentDate;
                                                                        });

                                                                        if (matchingReq) {
                                                                            ticketNo = matchingReq.ticket_no_assign || matchingReq.serviceReq_id || '-';

                                                                            // ใช้ time_start และ time_end ถ้ามี
                                                                            if (matchingReq.time_start) {
                                                                                const assigned = new Date(matchingReq.time_start);
                                                                                const day = assigned.getDate().toString().padStart(2, '0');
                                                                                const month = (assigned.getMonth() + 1).toString().padStart(2, '0');
                                                                                const year = (assigned.getFullYear() + 543).toString();
                                                                                const hours = assigned.getHours().toString().padStart(2, '0');
                                                                                const minutes = assigned.getMinutes().toString().padStart(2, '0');
                                                                                const time = `${hours}.${minutes}`;
                                                                                startDate = `${day}/${month}/${year} ${time}`;
                                                                            } else if (matchingReq.assigned_date) {
                                                                                const assigned = new Date(matchingReq.assigned_date);
                                                                                const day = assigned.getDate().toString().padStart(2, '0');
                                                                                const month = (assigned.getMonth() + 1).toString().padStart(2, '0');
                                                                                const year = (assigned.getFullYear() + 543).toString();
                                                                                const hours = assigned.getHours().toString().padStart(2, '0');
                                                                                const minutes = assigned.getMinutes().toString().padStart(2, '0');
                                                                                const time = `${hours}.${minutes}`;
                                                                                startDate = `${day}/${month}/${year} ${time}`;
                                                                            }

                                                                            if (matchingReq.time_end) {
                                                                                const finish = new Date(matchingReq.time_end);
                                                                                const day = finish.getDate().toString().padStart(2, '0');
                                                                                const month = (finish.getMonth() + 1).toString().padStart(2, '0');
                                                                                const year = (finish.getFullYear() + 543).toString();
                                                                                const hours = finish.getHours().toString().padStart(2, '0');
                                                                                const minutes = finish.getMinutes().toString().padStart(2, '0');
                                                                                const time = `${hours}.${minutes}`;
                                                                                endDate = `${day}/${month}/${year} ${time}`;
                                                                            } else if (matchingReq.finish_date) {
                                                                                const finish = new Date(matchingReq.finish_date);
                                                                                const day = finish.getDate().toString().padStart(2, '0');
                                                                                const month = (finish.getMonth() + 1).toString().padStart(2, '0');
                                                                                const year = (finish.getFullYear() + 543).toString();
                                                                                const hours = finish.getHours().toString().padStart(2, '0');
                                                                                const minutes = finish.getMinutes().toString().padStart(2, '0');
                                                                                const time = `${hours}.${minutes}`;
                                                                                endDate = `${day}/${month}/${year} ${time}`;
                                                                            }
                                                                        }
                                                                    }

                                                                    // ถ้าไม่มีข้อมูลจริง ให้ใช้ข้อมูลวันที่ปัจจุบัน
                                                                    if (!startDate) {
                                                                        const currentMonthYear = monthYear || '';
                                                                        const [year, month] = currentMonthYear.split('-');
                                                                        const thaiYear = parseInt(year) + 543;
                                                                        const day = (i + 1).toString().padStart(2, '0');
                                                                        const thaiMonth = month.padStart(2, '0');
                                                                        startDate = `${day}/${thaiMonth}/${thaiYear} 09.15`;
                                                                        endDate = `${day}/${thaiMonth}/${thaiYear} 23.29`;
                                                                    }

                                                                    return `Ticket : ${ticketNo}\nเริ่ม : ${startDate}\nสิ้นสุด : ${endDate}\n${formatThaiDuration(displayValue)}`;
                                                                })() : undefined}
                                                            >
                                                                {showValue
                                                                    ? formatThaiDuration(displayValue)
                                                                    : (isInRange ? "" : (displayValue > 0 ? formatThaiDuration(displayValue) : 0))}
                                                            </div>
                                                        );
                                                    })}
                                                </div>

                                                <div className="border border-gray-300 text-center text-sm p-2 font-semibold flex items-center justify-center">
                                                    {ySum.sumRepair > 0 ? formatThaiDuration(ySum.sumRepair) : 0}
                                                </div>
                                                <div className="border border-gray-300 text-center text-sm p-2 font-semibold flex items-center justify-center">
                                                    {ySum.sumPM > 0 ? formatThaiDuration(ySum.sumPM) : 0}
                                                </div>
                                                <div className="border border-gray-300 text-center text-sm p-2 font-bold flex items-center justify-center bg-gray-200">
                                                    {ySum.sumRepair + ySum.sumPM > 0 ? formatThaiDuration(ySum.sumRepair + ySum.sumPM) : 0}
                                                </div>
                                                <div className="border border-gray-300 text-sm p-2">{remarkY}</div>

                                                {/* ----- แถวที่ 3 : G (สีเทา) ----- */}
                                                <div
                                                    className={
                                                        "border border-gray-300 text-center text-sm p-0 flex items-center justify-center bg-[#808080] text-white sticky z-10"
                                                    }
                                                    style={{ left: 'calc(48px + 192px + var(--no-column-width, 120px))' }}
                                                >
                                                    G
                                                </div>

                                                <div className="grid gap-0" style={{ gridTemplateColumns: `repeat(${dayCount}, minmax(var(--day-column-min-width, 5ch), 1fr))` }}>
                                                    {gDailyPM.map((m: number, i: number) => {
                                                        // สร้างวันที่สำหรับตรวจสอบ
                                                        const currentMonthYear = monthYear || '';
                                                        const [year, month] = currentMonthYear.split('-');
                                                        const currentDate = `${year}-${month.padStart(2, '0')}-${(i + 1).toString().padStart(2, '0')}`;

                                                        // ตรวจสอบข้อมูล Merge
                                                        const mergeInfo = getMergeInfoForDate(serviceReqs, currentDate, "PM", i, dayCount);

                                                        // ถ้ามี serviceReqs ให้ใช้ข้อมูลจาก mergeInfo เท่านั้น
                                                        // ถ้าไม่มี serviceReqs ให้ใช้ข้อมูลเดิมจาก m
                                                        const hasServiceReqs = serviceReqs && serviceReqs.length > 0;
                                                        const displayValue = hasServiceReqs
                                                            ? mergeInfo.value
                                                            : (mergeInfo.showValue ? mergeInfo.value : m);
                                                        const showValue = hasServiceReqs
                                                            ? mergeInfo.showValue
                                                            : (mergeInfo.showValue || m > 0);
                                                        const isInRange = mergeInfo.isInRange;
                                                        const isStart = mergeInfo.isStart;
                                                        const isEnd = mergeInfo.isEnd;
                                                        const hasOverlap = mergeInfo.hasOverlap;

                                                        // กำหนด CSS classes สำหรับ Merge
                                                        let mergeClasses = "border border-gray-300 ";
                                                        if (isInRange) {
                                                            mergeClasses += "bg-[#808080] text-white font-semibold";
                                                            // เปลี่ยนสี border ให้เป็นสีเดียวกับพื้นหลังเพื่อให้ดูเนียน
                                                            mergeClasses += " !border-t-gray-300 !border-b-gray-300";

                                                            // ถ้าเป็นจุดเริ่มต้นแต่มีการทับซ้อน ไม่ต้องแสดง border ซ้าย
                                                            if (!isStart || hasOverlap) {
                                                                mergeClasses += " !border-l-[#808080]";
                                                            } else {
                                                                mergeClasses += " !border-l-gray-300";
                                                            }
                                                            if (!isEnd) {
                                                                mergeClasses += " !border-r-[#808080]";
                                                            } else {
                                                                mergeClasses += " !border-r-gray-300";
                                                            }
                                                        } else if (showValue && !hasServiceReqs) {
                                                            // ถ้าไม่มี serviceReqs และมีค่า ให้แสดงพื้นหลังแบบเดิม
                                                            mergeClasses += "bg-[#808080] text-white font-semibold rounded-md";
                                                        }

                                                        return (
                                                            <div
                                                                key={i}
                                                                className={
                                                                    mergeClasses + " text-center text-xs p-1.5 flex items-center justify-center" + (displayValue > 0 ? " tooltip-trigger cursor-pointer" : "")
                                                                }
                                                                data-tooltip={displayValue > 0 ? (() => {
                                                                    // หาข้อมูลจาก serviceReqs ที่มีอยู่
                                                                    const serviceReqs = (v as any).serviceReqs as any[] | undefined;
                                                                    let ticketNo = '-';
                                                                    let startDate = '';
                                                                    let endDate = '';

                                                                    if (serviceReqs && serviceReqs.length > 0) {
                                                                        // หา serviceReq ที่ตรงกับวันที่
                                                                        const currentDate = `${monthYear}-${(i + 1).toString().padStart(2, '0')}`;

                                                                        const matchingReq = serviceReqs.find(req => {
                                                                            const assignedDate = req.assigned_date?.split(' ')[0];
                                                                            const finishDate = req.finish_date?.split(' ')[0];
                                                                            return assignedDate === currentDate || finishDate === currentDate;
                                                                        });

                                                                        if (matchingReq) {
                                                                            ticketNo = matchingReq.ticket_no_assign || matchingReq.serviceReq_id || '-';

                                                                            // ใช้ time_start และ time_end ถ้ามี
                                                                            if (matchingReq.time_start) {
                                                                                const assigned = new Date(matchingReq.time_start);
                                                                                const day = assigned.getDate().toString().padStart(2, '0');
                                                                                const month = (assigned.getMonth() + 1).toString().padStart(2, '0');
                                                                                const year = (assigned.getFullYear() + 543).toString();
                                                                                const hours = assigned.getHours().toString().padStart(2, '0');
                                                                                const minutes = assigned.getMinutes().toString().padStart(2, '0');
                                                                                const time = `${hours}.${minutes}`;
                                                                                startDate = `${day}/${month}/${year} ${time}`;
                                                                            } else if (matchingReq.assigned_date) {
                                                                                const assigned = new Date(matchingReq.assigned_date);
                                                                                const day = assigned.getDate().toString().padStart(2, '0');
                                                                                const month = (assigned.getMonth() + 1).toString().padStart(2, '0');
                                                                                const year = (assigned.getFullYear() + 543).toString();
                                                                                const hours = assigned.getHours().toString().padStart(2, '0');
                                                                                const minutes = assigned.getMinutes().toString().padStart(2, '0');
                                                                                const time = `${hours}.${minutes}`;
                                                                                startDate = `${day}/${month}/${year} ${time}`;
                                                                            }

                                                                            if (matchingReq.time_end) {
                                                                                const finish = new Date(matchingReq.time_end);
                                                                                const day = finish.getDate().toString().padStart(2, '0');
                                                                                const month = (finish.getMonth() + 1).toString().padStart(2, '0');
                                                                                const year = (finish.getFullYear() + 543).toString();
                                                                                const hours = finish.getHours().toString().padStart(2, '0');
                                                                                const minutes = finish.getMinutes().toString().padStart(2, '0');
                                                                                const time = `${hours}.${minutes}`;
                                                                                endDate = `${day}/${month}/${year} ${time}`;
                                                                            } else if (matchingReq.finish_date) {
                                                                                const finish = new Date(matchingReq.finish_date);
                                                                                const day = finish.getDate().toString().padStart(2, '0');
                                                                                const month = (finish.getMonth() + 1).toString().padStart(2, '0');
                                                                                const year = (finish.getFullYear() + 543).toString();
                                                                                const hours = finish.getHours().toString().padStart(2, '0');
                                                                                const minutes = finish.getMinutes().toString().padStart(2, '0');
                                                                                const time = `${hours}.${minutes}`;
                                                                                endDate = `${day}/${month}/${year} ${time}`;
                                                                            }
                                                                        }
                                                                    }

                                                                    // ถ้าไม่มีข้อมูลจริง ให้ใช้ข้อมูลวันที่ปัจจุบัน
                                                                    if (!startDate) {
                                                                        const currentMonthYear = monthYear || '';
                                                                        const [year, month] = currentMonthYear.split('-');
                                                                        const thaiYear = parseInt(year) + 543;
                                                                        const day = (i + 1).toString().padStart(2, '0');
                                                                        const thaiMonth = month.padStart(2, '0');
                                                                        startDate = `${day}/${thaiMonth}/${thaiYear} 09.15`;
                                                                        endDate = `${day}/${thaiMonth}/${thaiYear} 23.29`;
                                                                    }

                                                                    return `Ticket : ${ticketNo}\nเริ่ม : ${startDate}\nสิ้นสุด : ${endDate}\n${formatThaiDuration(displayValue)}`;
                                                                })() : undefined}
                                                            >
                                                                {showValue
                                                                    ? formatThaiDuration(displayValue)
                                                                    : (isInRange ? "" : (displayValue > 0 ? formatThaiDuration(displayValue) : 0))}
                                                            </div>
                                                        );
                                                    })}
                                                </div>

                                                <div className="border border-gray-300 text-center text-sm p-2 font-semibold flex items-center justify-center">
                                                    0
                                                </div>
                                                <div className="border border-gray-300 text-center text-sm p-2 font-semibold flex items-center justify-center">
                                                    {gSum.sumPM > 0 ? formatThaiDuration(gSum.sumPM) : 0}
                                                </div>
                                                <div className="border border-gray-300 text-center text-sm p-2 font-bold flex items-center justify-center bg-gray-200">
                                                    {gSum.sumPM > 0 ? formatThaiDuration(gSum.sumPM) : 0}
                                                </div>
                                                <div className="border border-gray-300 text-sm p-2">{remarkG}</div>
                                            </div>
                                        );
                                    })}

                                    {/* ===== SUMMARY (รวมช่องซ้าย + G/Y/G) ===== */}
                                    <div
                                        className="
                                        grid
                                        [grid-template-rows:auto_auto_auto]
                                        bg-gray-50
                                    "
                                        style={{
                                            gridTemplateColumns: `48px 192px var(--no-column-width, 120px) 48px 1fr 140px 140px 140px 160px`
                                        }}
                                    >
                                        {/* left merged */}
                                        <div className="border border-gray-300 text-sm p-2 font-bold flex items-center justify-center col-span-3 row-span-3 sticky left-0 bg-gray-50 z-10" data-no-column>
                                            สรุปเวลารวม
                                        </div>

                                        {/* G totals */}
                                        <div className="border border-gray-300 text-center text-sm py-1 flex items-center justify-center bg-green-600 text-white font-bold sticky z-10" style={{ left: 'calc(48px + 192px + var(--no-column-width, 120px))' }}>
                                            G
                                        </div>
                                        <div className="grid gap-0" style={{ gridTemplateColumns: `repeat(${dayCount}, minmax(var(--day-column-min-width, 5ch), 1fr))` }}>
                                            {totals.dailyTotalsG.map((m: number, i: number) => (
                                                <div key={i} className="border border-gray-300 text-center text-xs p-1.5 font-bold flex items-center justify-center">
                                                    {m === 0 ? 0 : formatThaiDuration(m)}
                                                </div>
                                            ))}
                                        </div>
                                        <div className="border border-gray-300 text-center text-sm p-2 bg-[#008001] text-white font-bold flex items-center justify-center">
                                            {totals.totalRepair > 0 ? formatThaiDuration(totals.totalRepair) : 0}
                                        </div>
                                        <div className="border border-gray-300 text-center text-sm p-2 bg-[#808080] text-white font-bold flex items-center justify-center">
                                            {formatNumber(0)}
                                        </div>

                                        <div className="border border-gray-300 text-center text-sm p-2 font-bold bg-gray-200">
                                            {totals.totalRepair > 0 ? formatThaiDuration(totals.totalRepair) : 0}
                                        </div>


                                        <div className="border border-gray-300 text-sm p-2 font-bold" />

                                        {/* Y totals (จาก dailyHoursY) */}
                                        <div className="border border-gray-300 text-center text-sm py-1 flex items-center justify-center bg-[#fdff00] text-black font-bold sticky z-10" style={{ left: 'calc(48px + 192px + var(--no-column-width, 120px))' }}>
                                            Y
                                        </div>
                                        <div className="grid gap-0" style={{ gridTemplateColumns: `repeat(${dayCount}, minmax(var(--day-column-min-width, 5ch), 1fr))` }}>
                                            {totals.dailyTotalsY.map((m: number, i: number) => (
                                                <div
                                                    key={i}
                                                    className={
                                                        "border border-gray-300 text-center text-xs p-1.5 font-bold flex items-center justify-center"
                                                    }
                                                >
                                                    {m === 0 ? 0 : formatThaiDuration(m)}
                                                </div>
                                            ))}
                                        </div>
                                        {/* รวมงานซ่อม/PM ของ Y */}
                                        <div className="border border-gray-300 text-center text-sm p-2 bg-[#fdff00] font-bold flex items-center justify-center">
                                            {totals.totalRepairY > 0 ? formatThaiDuration(totals.totalRepairY) : 0}
                                        </div>
                                        <div className="border border-gray-300 text-center text-sm p-2 bg-[#fdff00] font-bold flex items-center justify-center">
                                            {totals.totalPMY > 0 ? formatThaiDuration(totals.totalPMY) : 0}
                                        </div>
                                        <div className="border border-gray-300 text-center text-sm p-2 font-bold bg-gray-200">
                                            {totals.totalRepairY + totals.totalPMY > 0 ? formatThaiDuration(totals.totalRepairY + totals.totalPMY) : 0}
                                        </div>
                                        <div className="border border-gray-300 text-sm p-2 font-bold" />

                                        {/* G totals (สีเทา) */}
                                        <div className="border border-gray-300 text-center text-sm py-1 flex items-center justify-center bg-[#808080] text-white font-bold sticky z-10" style={{ left: 'calc(48px + 192px + var(--no-column-width, 120px))' }}>
                                            G
                                        </div>
                                        <div className="grid gap-0" style={{ gridTemplateColumns: `repeat(${dayCount}, minmax(var(--day-column-min-width, 5ch), 1fr))` }}>
                                            {totals.dailyTotalsGPM.map((m: number, i: number) => (
                                                <div key={i} className="border border-gray-300 text-center text-xs p-1.5 font-bold flex items-center justify-center">
                                                    {m === 0 ? 0 : formatThaiDuration(m)}
                                                </div>
                                            ))}
                                        </div>
                                        <div className="border border-gray-300 text-center text-sm p-2 bg-[#808080] text-white font-bold flex items-center justify-center">
                                            {formatNumber(0)}
                                        </div>
                                        <div className="border border-gray-300 text-center text-sm p-2 bg-[#808080] text-white font-bold flex items-center justify-center">
                                            {totals.totalPM > 0 ? formatThaiDuration(totals.totalPM) : 0}
                                        </div>
                                        <div className="border border-gray-300 text-center text-sm p-2 font-bold bg-gray-200">
                                            {totals.totalPM > 0 ? formatThaiDuration(totals.totalPM) : 0}
                                        </div>
                                        <div className="border border-gray-300 text-sm p-2 font-bold" />
                                    </div>
                                </React.Fragment>
                            );
                        })
                    )}
                </div>
            </div>
        </div>
    );
};

export default DataTableMaintenanceHours;