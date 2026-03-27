'use client';

import ExcelJS from 'exceljs';
import dayjs from 'dayjs';
import { formatNumThousand } from '@/utils/numberUtils';

// Interface สำหรับ serviceReq
interface ServiceReq {
    serviceReq_id: string;
    serviceType_id: number; // 2 = ซ่อม, 5 = PM
    assigned_date: string; // "YYYY-MM-DD"
    finish_date: string; // "YYYY-MM-DD"
    total_minutes?: number;
    total_minutes_5?: number;
    suspend_minutes?: number;
    suspend_minutes_5?: number;
}

export type MaintenanceData = {
    id?: number;
    vehicle_id?: string;
    no?: string;
    // เก็บข้อมูล G และ Y แยกกัน
    gDailyMinutes?: { [key: string]: number }; // วันที่ -> นาที (G)
    yDailyMinutes?: { [key: string]: number }; // วันที่ -> นาที (Y)
    gRepairMinutes?: number;
    gPmMinutes?: number;
    yRepairMinutes?: number;
    yPmMinutes?: number;
    gNote?: string;
    yNote?: string;
    /** Service requests for background color calculation */
    serviceReqs?: ServiceReq[];
};

export type MaintenanceSection = {
    title: string;
    data: MaintenanceData[];
};

export type MaintenanceMeta = {
    month?: string;
    year?: string;
    monthYear?: string; // format: "2025-02"
};

// Types สำหรับ API data structure
export type DayStat = {
    date: string;              // "YYYY-MM-DD"
    total_minutes?: number;      // G - งานซ่อม
    total_minutes_5?: number;    // G - งาน PM
    count?: number;
    suspend_minutes?: number;    // Y - งานซ่อม
    suspend_minutes_5?: number;  // Y - งาน PM
};

// ป้องกัน undefined/NaN และตัดทศนิยม และแปลงค่าติดลบเป็นค่าสัมบูรณ์
const num = (v?: number) => {
    if (typeof v === "number" && !isNaN(v)) {
        const absValue = Math.abs(v);
        return Math.floor(absValue);
    }
    return 0;
};

// แปลงนาทีเป็นรูปแบบไทย: น., ชม. น., วัน ชม. น.
function formatThaiDuration(minutesTotal: number): string {
    const minutes = Math.max(0, Math.floor(minutesTotal || 0));
    if (minutes <= 0) return '0';
    const days = Math.floor(minutes / (24 * 60));
    const remainderAfterDays = minutes % (24 * 60);
    const hours = Math.floor(remainderAfterDays / 60);
    const mins = remainderAfterDays % 60;
    if (days > 0) {
        if (hours === 0 && mins === 0) return `${days} วัน`;
        if (mins === 0) return `${days} วัน ${hours} ชม.`;
        return `${days} วัน ${hours} ชม. ${mins} น.`;
    }
    if (hours > 0) return mins === 0 ? `${hours} ชม.` : `${hours} ชม. ${mins} น.`;
    return `${mins} น.`;
}

/** คำนวณข้อมูลสำหรับ Merge cells ใน Excel */
const getMergeInfoForExcel = (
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
    hasOverlap: boolean;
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
                    return "green"; // สีเขียว
                } else if (serviceType === "Y") {
                    return "yellow"; // สีเหลือง
                } else if (serviceType === "PM") {
                    return "gray"; // สีเทา
                }
            }
        }
    }

    return "";
};

// ค่าโชว์ในช่องรายวัน
function getCellValue(day: DayStat, mode: "G" | "Y"): number {
    if (mode === "G") {
        // แถว G: ใช้เฉพาะ total_minutes (ไม่รวม PM)
        const result = num(day.total_minutes)
        return result; // num() ฟังก์ชันจะจัดการค่าติดลบแล้ว
    } else {
        // แถว Y: suspend_minutes + suspend_minutes_5
        const result = num(day.suspend_minutes) + num(day.suspend_minutes_5);
        return result; // num() ฟังก์ชันจะจัดการค่าติดลบแล้ว
    }
}

// ยอดรวมประจำแถว (คอลัมน์สรุปด้านขวา)
function getRowTotals(days: DayStat[], mode: "G" | "Y") {
    if (mode === "G") {
        // แถว G: รวมงานซ่อม = total_minutes
        const sumRepair = days.reduce((sum, d) => sum + num(d.total_minutes), 0);

        // แถว G: รวมงาน PM = total_minutes_5
        const sumPM = days.reduce((sum, d) => sum + num(d.total_minutes_5), 0);

        return {
            sumRepair,
            sumPM,
        };
    } else {
        // แถว Y: รวมงานซ่อม = suspend_minutes
        const sumRepair = days.reduce((sum, d) => sum + num(d.suspend_minutes), 0);

        // แถว Y: รวมงาน PM = suspend_minutes_5
        const sumPM = days.reduce((sum, d) => sum + num(d.suspend_minutes_5), 0);

        return {
            sumRepair,
            sumPM,
        };
    }
}

function downloadBlob(buffer: ArrayBuffer, filename: string) {
    const blob = new Blob([buffer], {
        type: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',
    });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = filename;
    a.click();
    setTimeout(() => URL.revokeObjectURL(url), 500);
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

export async function downloadExcel(
    sections: MaintenanceSection[],
    meta: MaintenanceMeta = {},
    onProgress?: (msg: string) => void,
    userInfo?: { name?: string }
) {
    try {
        onProgress?.('start');

        // คำนวณจำนวนวันในเดือน
        const dayCount = getDaysInMonth(meta.monthYear || '');

        const wb = new ExcelJS.Workbook();
        const ws = wb.addWorksheet('Report', {
            properties: { defaultColWidth: 8 },
            pageSetup: { paperSize: 9, orientation: 'landscape' },
            views: [{ state: 'frozen', ySplit: 6 }],
        });

        // ใส่ครั้งเดียวด้านบนไฟล์ (ถ้าปิด gridlines อยู่แล้วข้ามได้)
        ws.views = [{ showGridLines: false }];
        const OUTER = { style: 'thin' as const, color: { argb: 'FF000000' } }; // กรอบนอกสีดำ

        // ทำให้ "เส้นขอบ" กลืนกับพื้นหลัง
        function applySeamVertical(cell: ExcelJS.Cell, fillArgb: string, isStart: boolean, isEnd: boolean) {
            const inner = { style: 'thin' as const, color: { argb: fillArgb } };

            cell.border = {
                top: inner,                    // ใช้สีพื้นหลัง
                bottom: inner,                 // ใช้สีพื้นหลัง
                left: isStart ? OUTER : inner,  // เริ่มช่วง = กรอบนอก, ภายในช่วง = สีพื้นหลัง
                right: isEnd ? OUTER : inner,  // จบช่วง = กรอบนอก, ภายในช่วง = สีพื้นหลัง
            };
        }

        function fillSolid(cell: ExcelJS.Cell, argb: string) {
            cell.fill = { type: 'pattern', pattern: 'solid', fgColor: { argb } };
        }

        // กำหนดความกว้างคอลัมน์
        const columnWidths = [
            { key: 'A', width: 6 },  // ที่
            { key: 'B', width: 20 }, // ทะเบียนรถ/ทะเบียนเครื่องจักร
            { key: 'C', width: 10 }, // No.
            { key: 'D', width: 8 },  // สถานะ
        ];

        // สร้างคอลัมน์วันที่ตามจำนวนวันในเดือน
        const allColumns = ['A', 'B', 'C', 'D', 'E', 'F', 'G', 'H', 'I', 'J', 'K', 'L', 'M', 'N', 'O', 'P', 'Q', 'R', 'S', 'T', 'U', 'V', 'W', 'X', 'Y', 'Z', 'AA', 'AB', 'AC', 'AD', 'AE', 'AF', 'AG', 'AH', 'AI', 'AJ', 'AK', 'AL', 'AM', 'AN', 'AO', 'AP', 'AQ', 'AR', 'AS', 'AT', 'AU', 'AV', 'AW', 'AX', 'AY', 'AZ'];

        // เพิ่มคอลัมน์วันที่ตามจำนวนวันในเดือน
        const dayColumns = allColumns.slice(4, 4 + dayCount); // เริ่มจาก E (index 4)
        dayColumns.forEach(col => {
            columnWidths.push({ key: col, width: 6 });
        });

        // เพิ่มคอลัมน์สรุป
        const summaryStartCol = allColumns[4 + dayCount]; // คอลัมน์ถัดจากวันสุดท้าย
        const summaryCols = allColumns.slice(4 + dayCount, 4 + dayCount + 4); // 4 คอลัมน์สรุป (เพิ่มผลรวม)
        summaryCols.forEach(col => {
            columnWidths.push({ key: col, width: 15 });
        });

        ws.columns = columnWidths;

        // คำนวณคอลัมน์สุดท้าย
        const lastColumn = allColumns[4 + dayCount + 3]; // A, B, C, D + วันที่ + 3 คอลัมน์สรุป

        // ===== หัวรายงาน =====
        ws.mergeCells(`A1:${lastColumn}1`);
        const title = ws.getCell('A1');
        title.value = 'รายงานสรุปชั่วโมงการซ่อม/บำรุงรักษาประจำเดือน (FM-MT-15)';
        title.font = { bold: true, size: 16 };
        title.alignment = { horizontal: 'center', vertical: 'middle' };
        ws.getRow(1).height = 24;

        // คำอธิบายสี
        ws.getCell('A2').value = 'Green';
        ws.getCell('A2').fill = {
            type: 'pattern',
            pattern: 'solid',
            fgColor: { argb: 'FF008001' } // เขียวเข้ม #008001
        };
        ws.getCell('A2').font = { color: { argb: 'FFFFFFFF' }, bold: true };
        ws.getCell('A2').alignment = { horizontal: 'center', vertical: 'middle' };
        ws.getCell('A2').border = {
            top: { style: 'thin', color: { argb: 'FF000000' } },
            left: { style: 'thin', color: { argb: 'FF000000' } },
            bottom: { style: 'thin', color: { argb: 'FF000000' } },
            right: { style: 'thin', color: { argb: 'FF000000' } }
        };

        ws.getCell('B2').value = ': ดำเนินการซ่อม';
        ws.getCell('B2').font = { bold: true };

        ws.getCell('C2').value = 'Yellow';
        ws.getCell('C2').fill = {
            type: 'pattern',
            pattern: 'solid',
            fgColor: { argb: 'FFFEFF00' } // เหลือง #feff00
        };
        ws.getCell('C2').font = { color: { argb: 'FF000000' }, bold: true };
        ws.getCell('C2').alignment = { horizontal: 'center', vertical: 'middle' };
        ws.getCell('C2').border = {
            top: { style: 'thin', color: { argb: 'FF000000' } },
            left: { style: 'thin', color: { argb: 'FF000000' } },
            bottom: { style: 'thin', color: { argb: 'FF000000' } },
            right: { style: 'thin', color: { argb: 'FF000000' } }
        };

        ws.getCell('D2').value = ': รออะไหล่';
        ws.getCell('D2').font = { bold: true };

        ws.getCell('E2').value = 'Gray';
        ws.getCell('E2').fill = {
            type: 'pattern',
            pattern: 'solid',
            fgColor: { argb: '808081' }
        };
        ws.getCell('E2').font = { color: { argb: 'FFFFFFFF' }, bold: true };
        ws.getCell('E2').alignment = { horizontal: 'center', vertical: 'middle' };
        ws.getCell('E2').border = {
            top: { style: 'thin', color: { argb: 'FF000000' } },
            left: { style: 'thin', color: { argb: 'FF000000' } },
            bottom: { style: 'thin', color: { argb: 'FF000000' } },
            right: { style: 'thin', color: { argb: 'FF000000' } }
        };

        ws.getCell('F2').value = ': บำรุงรักษา';
        ws.getCell('F2').font = { bold: true };

        // ข้อความประจำเดือน
        ws.getCell('A3').value = 'ประจำเดือน';
        ws.getCell('A3').font = { bold: true };
        ws.getCell('A3').alignment = { horizontal: 'right', vertical: 'middle' };
        ws.getCell('B3').value = `: ${meta.month} ${meta.year}`;
        ws.getCell('B3').font = { bold: true };
        ws.getCell('B3').alignment = { horizontal: 'left', vertical: 'middle' };

        // หัวตาราง - แถว 4-5 (รวมช่อง A4-A5)
        ws.mergeCells('A4:A5');
        ws.getCell('A4').value = 'ที่';
        ws.getCell('A4').font = { bold: true };
        ws.getCell('A4').alignment = { horizontal: 'center', vertical: 'middle' };
        ws.getCell('A4').fill = {
            type: 'pattern',
            pattern: 'solid',
            fgColor: { argb: 'FFF2F2F2' } // สี #f2f2f2
        };
        ws.getCell('A4').border = {
            top: { style: 'thin', color: { argb: 'FF000000' } },
            left: { style: 'thin', color: { argb: 'FF000000' } },
            bottom: { style: 'thin', color: { argb: 'FF000000' } },
            right: { style: 'thin', color: { argb: 'FF000000' } }
        };
        ws.getRow(4).height = 20;
        ws.getRow(5).height = 20;

        // หัวตาราง - แถว 4-5 (รวมช่อง B4-B5)
        ws.mergeCells('B4:B5');
        ws.getCell('B4').value = 'ทะเบียนรถ/ทะเบียนเครื่องจักร';
        ws.getCell('B4').font = { bold: true };
        ws.getCell('B4').alignment = { horizontal: 'center', vertical: 'middle' };
        ws.getCell('B4').fill = {
            type: 'pattern',
            pattern: 'solid',
            fgColor: { argb: 'FFF2F2F2' } // สี #f2f2f2
        };
        ws.getCell('B4').border = {
            top: { style: 'thin', color: { argb: 'FF000000' } },
            left: { style: 'thin', color: { argb: 'FF000000' } },
            bottom: { style: 'thin', color: { argb: 'FF000000' } },
            right: { style: 'thin', color: { argb: 'FF000000' } }
        };

        // หัวตาราง - แถว 4-5 (รวมช่อง C4-C5)
        ws.mergeCells('C4:C5');
        ws.getCell('C4').value = 'No.';
        ws.getCell('C4').font = { bold: true };
        ws.getCell('C4').alignment = { horizontal: 'center', vertical: 'middle' };
        ws.getCell('C4').fill = {
            type: 'pattern',
            pattern: 'solid',
            fgColor: { argb: 'FFF2F2F2' } // สี #f2f2f2
        };
        ws.getCell('C4').border = {
            top: { style: 'thin', color: { argb: 'FF000000' } },
            left: { style: 'thin', color: { argb: 'FF000000' } },
            bottom: { style: 'thin', color: { argb: 'FF000000' } },
            right: { style: 'thin', color: { argb: 'FF000000' } }
        };

        // หัวตาราง - แถว 4-5 (รวมช่อง D4-D5)
        ws.mergeCells('D4:D5');
        ws.getCell('D4').value = 'สี';
        ws.getCell('D4').font = { bold: true };
        ws.getCell('D4').alignment = { horizontal: 'center', vertical: 'middle' };
        ws.getCell('D4').fill = {
            type: 'pattern',
            pattern: 'solid',
            fgColor: { argb: 'FFF2F2F2' } // สี #f2f2f2
        };
        ws.getCell('D4').border = {
            top: { style: 'thin', color: { argb: 'FF000000' } },
            left: { style: 'thin', color: { argb: 'FF000000' } },
            bottom: { style: 'thin', color: { argb: 'FF000000' } },
            right: { style: 'thin', color: { argb: 'FF000000' } }
        };

        // หัวตาราง - แถว 4 (รวมช่องวันที่ + ช่องว่าง 2 ช่อง)
        ws.mergeCells(`${dayColumns[0]}4:${summaryCols[1]}4`);
        ws.getCell(`${dayColumns[0]}4`).value = 'ระบุชั่วโมงการซ่อม/บำรุงรักษา';
        ws.getCell(`${dayColumns[0]}4`).font = { bold: true };
        ws.getCell(`${dayColumns[0]}4`).alignment = { horizontal: 'center', vertical: 'middle' };
        ws.getCell(`${dayColumns[0]}4`).fill = {
            type: 'pattern',
            pattern: 'solid',
            fgColor: { argb: 'FFF2F2F2' } // สี #f2f2f2
        };
        ws.getCell(`${dayColumns[0]}4`).border = {
            top: { style: 'thin', color: { argb: 'FF000000' } },
            left: { style: 'thin', color: { argb: 'FF000000' } },
            bottom: { style: 'thin', color: { argb: 'FF000000' } },
            right: { style: 'thin', color: { argb: 'FF000000' } }
        };

        // หัวตาราง - แถว 5 (วันที่ 1-30)
        for (let day = 1; day <= dayCount; day++) {
            const columnIndex = day - 1;
            const columnLetter = dayColumns[columnIndex];
            if (columnLetter) {
                const dayCell = ws.getCell(`${columnLetter}5`);
                dayCell.value = day.toString();
                dayCell.font = { bold: true };
                dayCell.alignment = { horizontal: 'center', vertical: 'middle' };
                dayCell.fill = {
                    type: 'pattern',
                    pattern: 'solid',
                    fgColor: { argb: 'FFF2F2F2' } // สี #f2f2f2
                };
                dayCell.border = {
                    top: { style: 'thin', color: { argb: 'FF000000' } },
                    left: { style: 'thin', color: { argb: 'FF000000' } },
                    bottom: { style: 'thin', color: { argb: 'FF000000' } },
                    right: { style: 'thin', color: { argb: 'FF000000' } }
                };
            }
        }

        // คอลัมน์สรุป - แถว 5
        ws.getCell(`${summaryCols[0]}5`).value = 'รวมงานซ่อม';
        ws.getCell(`${summaryCols[0]}5`).font = { bold: true };
        ws.getCell(`${summaryCols[0]}5`).alignment = { horizontal: 'center', vertical: 'middle' };
        ws.getCell(`${summaryCols[0]}5`).fill = {
            type: 'pattern',
            pattern: 'solid',
            fgColor: { argb: 'FFF2F2F2' } // สี #f2f2f2
        };
        ws.getCell(`${summaryCols[0]}5`).border = {
            top: { style: 'thin', color: { argb: 'FF000000' } },
            left: { style: 'thin', color: { argb: 'FF000000' } },
            bottom: { style: 'thin', color: { argb: 'FF000000' } },
            right: { style: 'thin', color: { argb: 'FF000000' } }
        };

        ws.getCell(`${summaryCols[1]}5`).value = 'รวมงาน PM';
        ws.getCell(`${summaryCols[1]}5`).font = { bold: true };
        ws.getCell(`${summaryCols[1]}5`).alignment = { horizontal: 'center', vertical: 'middle' };
        ws.getCell(`${summaryCols[1]}5`).fill = {
            type: 'pattern',
            pattern: 'solid',
            fgColor: { argb: 'FFF2F2F2' } // สี #f2f2f2
        };
        ws.getCell(`${summaryCols[1]}5`).border = {
            top: { style: 'thin', color: { argb: 'FF000000' } },
            left: { style: 'thin', color: { argb: 'FF000000' } },
            bottom: { style: 'thin', color: { argb: 'FF000000' } },
            right: { style: 'thin', color: { argb: 'FF000000' } }
        };

        // หัวตาราง - แถว 4-5 (รวมช่อง ผลรวม)
        ws.mergeCells(`${summaryCols[2]}4:${summaryCols[2]}5`);
        ws.getCell(`${summaryCols[2]}4`).value = 'ผลรวม';
        ws.getCell(`${summaryCols[2]}4`).font = { bold: true };
        ws.getCell(`${summaryCols[2]}4`).alignment = { horizontal: 'center', vertical: 'middle' };
        ws.getCell(`${summaryCols[2]}4`).fill = {
            type: 'pattern',
            pattern: 'solid',
            fgColor: { argb: 'FFF2F2F2' } // สี #f2f2f2
        };
        ws.getCell(`${summaryCols[2]}4`).border = {
            top: { style: 'thin', color: { argb: 'FF000000' } },
            left: { style: 'thin', color: { argb: 'FF000000' } },
            bottom: { style: 'thin', color: { argb: 'FF000000' } },
            right: { style: 'thin', color: { argb: 'FF000000' } }
        };

        // หัวตาราง - แถว 4-5 (รวมช่อง หมายเหตุ)
        ws.mergeCells(`${summaryCols[3]}4:${summaryCols[3]}5`);
        ws.getCell(`${summaryCols[3]}4`).value = 'หมายเหตุ';
        ws.getCell(`${summaryCols[3]}4`).font = { bold: true };
        ws.getCell(`${summaryCols[3]}4`).alignment = { horizontal: 'center', vertical: 'middle' };
        ws.getCell(`${summaryCols[3]}4`).fill = {
            type: 'pattern',
            pattern: 'solid',
            fgColor: { argb: 'FFF2F2F2' } // สี #f2f2f2
        };
        ws.getCell(`${summaryCols[3]}4`).border = {
            top: { style: 'thin', color: { argb: 'FF000000' } },
            left: { style: 'thin', color: { argb: 'FF000000' } },
            bottom: { style: 'thin', color: { argb: 'FF000000' } },
            right: { style: 'thin', color: { argb: 'FF000000' } }
        };

        // ตรึงแถว 1-5 ไว้
        ws.views = [{
            state: 'frozen',
            ySplit: 5, // ตรึงแถว 1-5
            topLeftCell: 'A6'
        }];

        let currentRow = 6;
        let totalRepairMinutes = 0;
        let totalPmMinutes = 0;

        // ===== สร้างตารางสำหรับแต่ละส่วน =====
        sections.forEach((section, sectionIndex) => {
            // หัวข้อส่วน
            ws.mergeCells(`A${currentRow}:${lastColumn}${currentRow}`);
            ws.getCell(`A${currentRow}`).value = `ประเภทเครื่อง/เครื่องจักร: ${section.title}`;
            ws.getCell(`A${currentRow}`).font = { bold: true, size: 12 };
            ws.getCell(`A${currentRow}`).alignment = { horizontal: 'left', vertical: 'middle' };
            ws.getCell(`A${currentRow}`).fill = {
                type: 'pattern',
                pattern: 'solid',
                fgColor: { argb: 'FFFEEAD9' } // สี #feead9
            };
            ws.getRow(currentRow).height = 20;
            currentRow++;


            // ข้อมูลแต่ละรายการ (3 แถวต่อรถ: G, Y, และ G สีเทา)
            section.data.forEach((item, itemIndex) => {
                // รวมช่อง A, B, C สำหรับแถว G, Y, และ G สีเทา
                ws.mergeCells(`A${currentRow}:A${currentRow + 2}`);
                ws.mergeCells(`B${currentRow}:B${currentRow + 2}`);
                ws.mergeCells(`C${currentRow}:C${currentRow + 2}`);

                // ===== แถว G (เขียว) =====
                const gRow = ws.getRow(currentRow);

                // ที่ (รวม 3 แถว)
                gRow.getCell(1).value = itemIndex + 1;
                gRow.getCell(1).alignment = { horizontal: 'center', vertical: 'middle' };
                gRow.getCell(1).font = { bold: false };
                gRow.getCell(1).border = {
                    top: { style: 'thin', color: { argb: 'FF000000' } },
                    left: { style: 'thin', color: { argb: 'FF000000' } },
                    bottom: { style: 'thin', color: { argb: 'FF000000' } },
                    right: { style: 'thin', color: { argb: 'FF000000' } }
                };

                // ทะเบียนรถ/ทะเบียนเครื่องจักร (รวม 3 แถว)
                gRow.getCell(2).value = item.vehicle_id || '-';
                gRow.getCell(2).alignment = { horizontal: 'center', vertical: 'middle' };
                gRow.getCell(2).font = { bold: false };
                gRow.getCell(2).border = {
                    top: { style: 'thin', color: { argb: 'FF000000' } },
                    left: { style: 'thin', color: { argb: 'FF000000' } },
                    bottom: { style: 'thin', color: { argb: 'FF000000' } },
                    right: { style: 'thin', color: { argb: 'FF000000' } }
                };

                // No. (รวม 3 แถว)
                gRow.getCell(3).value = item.no || '-';
                gRow.getCell(3).alignment = { horizontal: 'center', vertical: 'middle' };
                gRow.getCell(3).font = { bold: false };
                gRow.getCell(3).border = {
                    top: { style: 'thin', color: { argb: 'FF000000' } },
                    left: { style: 'thin', color: { argb: 'FF000000' } },
                    bottom: { style: 'thin', color: { argb: 'FF000000' } },
                    right: { style: 'thin', color: { argb: 'FF000000' } }
                };

                // สถานะ G
                const gStatusCell = gRow.getCell(4);
                gStatusCell.value = 'G';
                gStatusCell.alignment = { horizontal: 'center', vertical: 'middle' };
                gStatusCell.font = { bold: true, color: { argb: 'FFFFFFFF' } };
                gStatusCell.fill = {
                    type: 'pattern',
                    pattern: 'solid',
                    fgColor: { argb: 'FF008001' } // เขียวเข้ม #008001
                };
                gStatusCell.border = {
                    top: { style: 'thin', color: { argb: 'FF000000' } },
                    left: { style: 'thin', color: { argb: 'FF000000' } },
                    bottom: { style: 'thin', color: { argb: 'FF000000' } },
                    right: { style: 'thin', color: { argb: 'FF000000' } }
                };

                // ข้อมูลรายวัน G (แสดง total_minutes) - แบบเชื่อมสีพื้นหลัง
                const serviceReqs = (item as any).serviceReqs as ServiceReq[] | undefined;
                const monthYear = meta.monthYear || '';
                const [year, month] = monthYear.split('-');

                for (let day = 1; day <= dayCount; day++) {
                    const dayKey = day.toString();
                    const currentDate = `${year}-${month.padStart(2, '0')}-${day.toString().padStart(2, '0')}`;

                    // ตรวจสอบข้อมูล Merge
                    const mergeInfo = getMergeInfoForExcel(serviceReqs, currentDate, "G", day - 1, dayCount);

                    // ใช้ข้อมูลจาก mergeInfo หรือข้อมูลเดิม
                    const apiDays = (item as any).days as DayStat[] | undefined;
                    const minutes = apiDays?.[day - 1]
                        ? num(apiDays[day - 1].total_minutes)
                        : (item.gDailyMinutes?.[dayKey] || 0);

                    const displayValue = mergeInfo.showValue ? mergeInfo.value : 0;
                    const showValue = mergeInfo.showValue;
                    const isInRange = mergeInfo.isInRange;
                    const isStart = mergeInfo.isStart;
                    const isEnd = mergeInfo.isEnd;
                    const hasOverlap = mergeInfo.hasOverlap;

                    const columnIndex = day - 1;
                    const columnLetter = dayColumns[columnIndex];

                    if (columnLetter) {
                        const dayCell = ws.getCell(`${columnLetter}${currentRow}`);

                        // แสดงค่า: ถ้าเป็นจุดเริ่มต้นแสดงตัวเลข, ถ้าอยู่ในช่วงแต่ไม่ใช่จุดเริ่มต้นเว้นว่าง, ถ้าไม่มีข้อมูลแสดง 0
                        if (showValue) {
                            dayCell.value = displayValue > 0 ? formatThaiDuration(displayValue) : '0';
                        } else if (isInRange) {
                            dayCell.value = ''; // ช่องที่อยู่ในช่วงพื้นหลังสีแต่ไม่ใช่จุดเริ่มต้น - เว้นว่าง
                        } else {
                            dayCell.value = 0; // ช่องปกติที่ไม่มีข้อมูล - แสดง 0
                        }

                        // กำหนดสไตล์
                        dayCell.alignment = { horizontal: 'center', vertical: 'middle' };
                        dayCell.font = { bold: false };

                        // กำหนดสีพื้นหลัง - ทำให้เชื่อมกันตลอดช่วง
                        if (isInRange) {
                            // 1) ลงพื้นเขียว
                            fillSolid(dayCell, 'FF008001');

                            // 2) ปรับเฉพาะเส้นซ้าย/ขวาให้กลืนกับพื้นหลัง
                            applySeamVertical(dayCell, 'FF008001', isStart, isEnd);

                            // 3) กำหนด font
                            dayCell.font = { bold: true, color: { argb: 'FFFFFFFF' } };
                        } else {
                            // ช่องปกติใช้เส้นขอบสีดำ
                            dayCell.border = {
                                top: { style: 'thin', color: { argb: 'FF000000' } },
                                left: { style: 'thin', color: { argb: 'FF000000' } },
                                bottom: { style: 'thin', color: { argb: 'FF000000' } },
                                right: { style: 'thin', color: { argb: 'FF000000' } }
                            };
                        }
                    }
                }

                // รายงานซ่อม G
                const repairMinutes = item.gRepairMinutes || 0;
                const gRepairCell = ws.getCell(`${summaryCols[0]}${currentRow}`);
                const repairValue = repairMinutes > 0 ? repairMinutes : 0;
                gRepairCell.value = repairValue > 0 ? formatThaiDuration(repairValue) : '0';
                // แสดงทศนิยมเฉพาะเมื่อมีค่าทศนิยม
                if (repairValue > 0 && repairValue % 1 !== 0) {
                    gRepairCell.numFmt = '0.00';
                }
                gRepairCell.alignment = { horizontal: 'center', vertical: 'middle' };
                gRepairCell.font = { bold: true };
                gRepairCell.border = {
                    top: { style: 'thin', color: { argb: 'FF000000' } },
                    left: { style: 'thin', color: { argb: 'FF000000' } },
                    bottom: { style: 'thin', color: { argb: 'FF000000' } },
                    right: { style: 'thin', color: { argb: 'FF000000' } }
                };
                // ไม่ใส่สีพื้นหลัง

                // รายงาน PM G (แสดง 0)
                const gPmCell = ws.getCell(`${summaryCols[1]}${currentRow}`);
                gPmCell.value = 0;
                gPmCell.alignment = { horizontal: 'center', vertical: 'middle' };
                gPmCell.font = { bold: true };
                gPmCell.border = {
                    top: { style: 'thin', color: { argb: 'FF000000' } },
                    left: { style: 'thin', color: { argb: 'FF000000' } },
                    bottom: { style: 'thin', color: { argb: 'FF000000' } },
                    right: { style: 'thin', color: { argb: 'FF000000' } }
                };

                // ผลรวม G (เฉพาะงานซ่อม)
                const gTotalCell = ws.getCell(`${summaryCols[2]}${currentRow}`);
                const gTotalValue = item.gRepairMinutes || 0;
                gTotalCell.value = gTotalValue > 0 ? formatThaiDuration(gTotalValue) : '0';
                gTotalCell.alignment = { horizontal: 'center', vertical: 'middle' };
                gTotalCell.font = { bold: true };
                gTotalCell.fill = {
                    type: 'pattern',
                    pattern: 'solid',
                    fgColor: { argb: 'FFE6E6E6' } // สีเทาอ่อน
                };
                gTotalCell.border = {
                    top: { style: 'thin', color: { argb: 'FF000000' } },
                    left: { style: 'thin', color: { argb: 'FF000000' } },
                    bottom: { style: 'thin', color: { argb: 'FF000000' } },
                    right: { style: 'thin', color: { argb: 'FF000000' } }
                };

                // หมายเหตุ G
                const gNoteCell = ws.getCell(`${summaryCols[3]}${currentRow}`);
                gNoteCell.value = item.gNote || ''; // ใช้ข้อมูลจาก gNote
                gNoteCell.alignment = { horizontal: 'left', vertical: 'middle' };
                gNoteCell.font = { bold: false };
                gNoteCell.border = {
                    top: { style: 'thin', color: { argb: 'FF000000' } },
                    left: { style: 'thin', color: { argb: 'FF000000' } },
                    bottom: { style: 'thin', color: { argb: 'FF000000' } },
                    right: { style: 'thin', color: { argb: 'FF000000' } }
                };
                // ไม่ใส่สีพื้นหลัง

                currentRow++;

                // ===== แถว Y (เหลือง) =====
                const yRow = ws.getRow(currentRow);

                // สถานะ Y
                const yStatusCell = yRow.getCell(4);
                yStatusCell.value = 'Y';
                yStatusCell.alignment = { horizontal: 'center', vertical: 'middle' };
                yStatusCell.font = { bold: true, color: { argb: 'FF000000' } };
                yStatusCell.fill = {
                    type: 'pattern',
                    pattern: 'solid',
                    fgColor: { argb: 'FFFEFF00' } // เหลือง #feff00
                };
                yStatusCell.border = {
                    top: { style: 'thin', color: { argb: 'FF000000' } },
                    left: { style: 'thin', color: { argb: 'FF000000' } },
                    bottom: { style: 'thin', color: { argb: 'FF000000' } },
                    right: { style: 'thin', color: { argb: 'FF000000' } }
                };

                // ข้อมูลรายวัน Y - แบบเชื่อมสีพื้นหลัง
                for (let day = 1; day <= dayCount; day++) {
                    const dayKey = day.toString();
                    const serviceReqs = (item as any).serviceReqs as ServiceReq[] | undefined;
                    const monthYear = meta.monthYear || '';
                    const [year, month] = monthYear.split('-');
                    const currentDate = `${year}-${month.padStart(2, '0')}-${day.toString().padStart(2, '0')}`;

                    // ตรวจสอบข้อมูล Merge
                    const mergeInfo = getMergeInfoForExcel(serviceReqs, currentDate, "Y", day - 1, dayCount);

                    const displayValue = mergeInfo.showValue ? mergeInfo.value : 0;
                    const showValue = mergeInfo.showValue;
                    const isInRange = mergeInfo.isInRange;
                    const isStart = mergeInfo.isStart;
                    const isEnd = mergeInfo.isEnd;
                    const hasOverlap = mergeInfo.hasOverlap;

                    const columnIndex = day - 1;
                    const columnLetter = dayColumns[columnIndex];

                    if (columnLetter) {
                        const dayCell = ws.getCell(`${columnLetter}${currentRow}`);

                        // แสดงค่า: ถ้าเป็นจุดเริ่มต้นแสดงตัวเลข, ถ้าอยู่ในช่วงแต่ไม่ใช่จุดเริ่มต้นเว้นว่าง, ถ้าไม่มีข้อมูลแสดง 0
                        if (showValue) {
                            dayCell.value = displayValue > 0 ? formatThaiDuration(displayValue) : '0';
                        } else if (isInRange) {
                            dayCell.value = ''; // ช่องที่อยู่ในช่วงพื้นหลังสีแต่ไม่ใช่จุดเริ่มต้น - เว้นว่าง
                        } else {
                            dayCell.value = 0; // ช่องปกติที่ไม่มีข้อมูล - แสดง 0
                        }

                        // กำหนดสไตล์
                        dayCell.alignment = { horizontal: 'center', vertical: 'middle' };
                        dayCell.font = { bold: false };

                        // กำหนดสีพื้นหลัง - ทำให้เชื่อมกันตลอดช่วง
                        if (isInRange) {
                            // 1) ลงพื้นเหลือง
                            fillSolid(dayCell, 'FFFEFF00');

                            // 2) ปรับเฉพาะเส้นซ้าย/ขวาให้กลืนกับพื้นหลัง
                            applySeamVertical(dayCell, 'FFFEFF00', isStart, isEnd);

                            // 3) กำหนด font
                            dayCell.font = { bold: true, color: { argb: 'FF000000' } };
                        } else {
                            // ช่องปกติใช้เส้นขอบสีดำ
                            dayCell.border = {
                                top: { style: 'thin', color: { argb: 'FF000000' } },
                                left: { style: 'thin', color: { argb: 'FF000000' } },
                                bottom: { style: 'thin', color: { argb: 'FF000000' } },
                                right: { style: 'thin', color: { argb: 'FF000000' } }
                            };
                        }
                    }
                }

                // รายงานซ่อม Y
                const yRepairMinutes = item.yRepairMinutes || 0;
                const yRepairCell = ws.getCell(`${summaryCols[0]}${currentRow}`);
                const yRepairValue = yRepairMinutes > 0 ? yRepairMinutes : 0;
                yRepairCell.value = yRepairValue > 0 ? formatThaiDuration(yRepairValue) : '0';
                // แสดงทศนิยมเฉพาะเมื่อมีค่าทศนิยม
                if (yRepairValue > 0 && yRepairValue % 1 !== 0) {
                    yRepairCell.numFmt = '0.00';
                }
                yRepairCell.alignment = { horizontal: 'center', vertical: 'middle' };
                yRepairCell.font = { bold: true };
                yRepairCell.border = {
                    top: { style: 'thin', color: { argb: 'FF000000' } },
                    left: { style: 'thin', color: { argb: 'FF000000' } },
                    bottom: { style: 'thin', color: { argb: 'FF000000' } },
                    right: { style: 'thin', color: { argb: 'FF000000' } }
                };
                // ไม่ใส่สีพื้นหลัง

                // รายงาน PM Y
                const yPmMinutes = item.yPmMinutes || 0;
                const yPmCell = ws.getCell(`${summaryCols[1]}${currentRow}`);
                const yPmValue = yPmMinutes > 0 ? yPmMinutes : 0;
                yPmCell.value = yPmValue > 0 ? formatThaiDuration(yPmValue) : '0';
                // แสดงทศนิยมเฉพาะเมื่อมีค่าทศนิยม
                if (yPmValue > 0 && yPmValue % 1 !== 0) {
                    yPmCell.numFmt = '0.00';
                }
                yPmCell.alignment = { horizontal: 'center', vertical: 'middle' };
                yPmCell.font = { bold: true };
                yPmCell.border = {
                    top: { style: 'thin', color: { argb: 'FF000000' } },
                    left: { style: 'thin', color: { argb: 'FF000000' } },
                    bottom: { style: 'thin', color: { argb: 'FF000000' } },
                    right: { style: 'thin', color: { argb: 'FF000000' } }
                };
                // ไม่ใส่สีพื้นหลัง

                // ผลรวม Y
                const yTotalCell = ws.getCell(`${summaryCols[2]}${currentRow}`);
                const yTotalValue = (item.yRepairMinutes || 0) + (item.yPmMinutes || 0);
                yTotalCell.value = yTotalValue > 0 ? formatThaiDuration(yTotalValue) : '0';
                yTotalCell.alignment = { horizontal: 'center', vertical: 'middle' };
                yTotalCell.font = { bold: true };
                yTotalCell.fill = {
                    type: 'pattern',
                    pattern: 'solid',
                    fgColor: { argb: 'FFE6E6E6' }
                };
                yTotalCell.border = {
                    top: { style: 'thin', color: { argb: 'FF000000' } },
                    left: { style: 'thin', color: { argb: 'FF000000' } },
                    bottom: { style: 'thin', color: { argb: 'FF000000' } },
                    right: { style: 'thin', color: { argb: 'FF000000' } }
                };

                // หมายเหตุ Y
                const yNoteCell = ws.getCell(`${summaryCols[3]}${currentRow}`);
                yNoteCell.value = item.yNote || ''; // ใช้ข้อมูลจาก yNote
                yNoteCell.alignment = { horizontal: 'left', vertical: 'middle' };
                yNoteCell.font = { bold: false };
                yNoteCell.border = {
                    top: { style: 'thin', color: { argb: 'FF000000' } },
                    left: { style: 'thin', color: { argb: 'FF000000' } },
                    bottom: { style: 'thin', color: { argb: 'FF000000' } },
                    right: { style: 'thin', color: { argb: 'FF000000' } }
                };
                // ไม่ใส่สีพื้นหลัง

                currentRow++;

                // ===== แถว G สีเทา (PM) =====
                const gGrayRow = ws.getRow(currentRow);

                // สถานะ G สีเทา
                const gGrayStatusCell = gGrayRow.getCell(4);
                gGrayStatusCell.value = 'G';
                gGrayStatusCell.alignment = { horizontal: 'center', vertical: 'middle' };
                gGrayStatusCell.font = { bold: true, color: { argb: 'FFFFFFFF' } };
                gGrayStatusCell.fill = {
                    type: 'pattern',
                    pattern: 'solid',
                    fgColor: { argb: 'FF808080' } // สีเทา #808080
                };
                gGrayStatusCell.border = {
                    top: { style: 'thin', color: { argb: 'FF000000' } },
                    left: { style: 'thin', color: { argb: 'FF000000' } },
                    bottom: { style: 'thin', color: { argb: 'FF000000' } },
                    right: { style: 'thin', color: { argb: 'FF000000' } }
                };

                // ข้อมูลรายวัน G สีเทา (แสดง total_minutes_5) - แบบเชื่อมสีพื้นหลัง
                for (let day = 1; day <= dayCount; day++) {
                    const serviceReqs = (item as any).serviceReqs as ServiceReq[] | undefined;
                    const monthYear = meta.monthYear || '';
                    const [year, month] = monthYear.split('-');
                    const currentDate = `${year}-${month.padStart(2, '0')}-${day.toString().padStart(2, '0')}`;

                    // ตรวจสอบข้อมูล Merge
                    const mergeInfo = getMergeInfoForExcel(serviceReqs, currentDate, "PM", day - 1, dayCount);

                    const displayValue = mergeInfo.showValue ? mergeInfo.value : 0;
                    const showValue = mergeInfo.showValue;
                    const isInRange = mergeInfo.isInRange;
                    const isStart = mergeInfo.isStart;
                    const isEnd = mergeInfo.isEnd;
                    const hasOverlap = mergeInfo.hasOverlap;

                    const columnIndex = day - 1;
                    const columnLetter = dayColumns[columnIndex];

                    if (columnLetter) {
                        const dayCell = ws.getCell(`${columnLetter}${currentRow}`);

                        // แสดงค่า: ถ้าเป็นจุดเริ่มต้นแสดงตัวเลข, ถ้าอยู่ในช่วงแต่ไม่ใช่จุดเริ่มต้นเว้นว่าง, ถ้าไม่มีข้อมูลแสดง 0
                        if (showValue) {
                            dayCell.value = displayValue > 0 ? formatThaiDuration(displayValue) : '0';
                        } else if (isInRange) {
                            dayCell.value = ''; // ช่องที่อยู่ในช่วงพื้นหลังสีแต่ไม่ใช่จุดเริ่มต้น - เว้นว่าง
                        } else {
                            dayCell.value = 0; // ช่องปกติที่ไม่มีข้อมูล - แสดง 0
                        }

                        // กำหนดสไตล์
                        dayCell.alignment = { horizontal: 'center', vertical: 'middle' };
                        dayCell.font = { bold: false };

                        // กำหนดสีพื้นหลัง - ทำให้เชื่อมกันตลอดช่วง
                        if (isInRange) {
                            // 1) ลงพื้นเทา
                            fillSolid(dayCell, 'FF808080');

                            // 2) ปรับเฉพาะเส้นซ้าย/ขวาให้กลืนกับพื้นหลัง
                            applySeamVertical(dayCell, 'FF808080', isStart, isEnd);

                            // 3) กำหนด font
                            dayCell.font = { bold: true, color: { argb: 'FFFFFFFF' } };
                        } else {
                            // ช่องปกติใช้เส้นขอบสีดำ
                            dayCell.border = {
                                top: { style: 'thin', color: { argb: 'FF000000' } },
                                left: { style: 'thin', color: { argb: 'FF000000' } },
                                bottom: { style: 'thin', color: { argb: 'FF000000' } },
                                right: { style: 'thin', color: { argb: 'FF000000' } }
                            };
                        }
                    }
                }

                // รายงานซ่อม G สีเทา (แสดง 0)
                const gGrayRepairCell = ws.getCell(`${summaryCols[0]}${currentRow}`);
                gGrayRepairCell.value = 0;
                gGrayRepairCell.alignment = { horizontal: 'center', vertical: 'middle' };
                gGrayRepairCell.font = { bold: true };
                gGrayRepairCell.border = {
                    top: { style: 'thin', color: { argb: 'FF000000' } },
                    left: { style: 'thin', color: { argb: 'FF000000' } },
                    bottom: { style: 'thin', color: { argb: 'FF000000' } },
                    right: { style: 'thin', color: { argb: 'FF000000' } }
                };

                // รายงาน PM G สีเทา (แสดง PM)
                const pmMinutes = item.gPmMinutes || 0;
                const gGrayPmCell = ws.getCell(`${summaryCols[1]}${currentRow}`);
                const pmValue = pmMinutes > 0 ? pmMinutes : 0;
                gGrayPmCell.value = pmValue > 0 ? formatThaiDuration(pmValue) : '0';
                // แสดงทศนิยมเฉพาะเมื่อมีค่าทศนิยม
                if (pmValue > 0 && pmValue % 1 !== 0) {
                    gGrayPmCell.numFmt = '0.00';
                }
                gGrayPmCell.alignment = { horizontal: 'center', vertical: 'middle' };
                gGrayPmCell.font = { bold: true };
                gGrayPmCell.border = {
                    top: { style: 'thin', color: { argb: 'FF000000' } },
                    left: { style: 'thin', color: { argb: 'FF000000' } },
                    bottom: { style: 'thin', color: { argb: 'FF000000' } },
                    right: { style: 'thin', color: { argb: 'FF000000' } }
                };

                // ผลรวม G สีเทา (เฉพาะ PM)
                const gGrayTotalCell = ws.getCell(`${summaryCols[2]}${currentRow}`);
                gGrayTotalCell.value = pmValue > 0 ? formatThaiDuration(pmValue) : '0';
                gGrayTotalCell.alignment = { horizontal: 'center', vertical: 'middle' };
                gGrayTotalCell.font = { bold: true };
                gGrayTotalCell.fill = {
                    type: 'pattern',
                    pattern: 'solid',
                    fgColor: { argb: 'FFE6E6E6' } // สีเทาอ่อน
                };
                gGrayTotalCell.border = {
                    top: { style: 'thin', color: { argb: 'FF000000' } },
                    left: { style: 'thin', color: { argb: 'FF000000' } },
                    bottom: { style: 'thin', color: { argb: 'FF000000' } },
                    right: { style: 'thin', color: { argb: 'FF000000' } }
                };

                // หมายเหตุ G สีเทา
                const gGrayNoteCell = ws.getCell(`${summaryCols[3]}${currentRow}`);
                gGrayNoteCell.value = item.gNote || ''; // ใช้ข้อมูลจาก gNote
                gGrayNoteCell.alignment = { horizontal: 'left', vertical: 'middle' };
                gGrayNoteCell.font = { bold: false };
                gGrayNoteCell.border = {
                    top: { style: 'thin', color: { argb: 'FF000000' } },
                    left: { style: 'thin', color: { argb: 'FF000000' } },
                    bottom: { style: 'thin', color: { argb: 'FF000000' } },
                    right: { style: 'thin', color: { argb: 'FF000000' } }
                };

                totalRepairMinutes += (repairMinutes + yRepairMinutes);
                totalPmMinutes += (pmMinutes + yPmMinutes);
                currentRow++;
            });

            // สรุปเวลารวมสำหรับส่วนนี้ (3 แถว: G, Y, และ G สีเทา)

            // รวมช่อง A, B, C สำหรับแถวสรุป
            ws.mergeCells(`A${currentRow}:C${currentRow + 2}`);

            // ===== แถวสรุป G =====
            const gSummaryRow = ws.getRow(currentRow);
            gSummaryRow.getCell(1).value = 'สรุปเวลารวม';
            gSummaryRow.getCell(1).font = { bold: false };
            gSummaryRow.getCell(1).alignment = { horizontal: 'center', vertical: 'middle' };
            gSummaryRow.getCell(1).fill = {
                type: 'pattern',
                pattern: 'solid',
                fgColor: { argb: 'FFF9FAFB' } // สี #f9fafb
            };
            gSummaryRow.getCell(1).border = {
                top: { style: 'thin', color: { argb: 'FF000000' } },
                left: { style: 'thin', color: { argb: 'FF000000' } },
                bottom: { style: 'thin', color: { argb: 'FF000000' } },
                right: { style: 'thin', color: { argb: 'FF000000' } }
            };

            // สถานะ G
            const gSummaryStatusCell = gSummaryRow.getCell(4);
            gSummaryStatusCell.value = 'G';
            gSummaryStatusCell.alignment = { horizontal: 'center', vertical: 'middle' };
            gSummaryStatusCell.font = { bold: true, color: { argb: 'FFFFFFFF' } };
            gSummaryStatusCell.fill = {
                type: 'pattern',
                pattern: 'solid',
                fgColor: { argb: 'FF008001' } // เขียวเข้ม #008001
            };

            // คำนวณสรุปรายวัน G (total_minutes)
            for (let day = 1; day <= dayCount; day++) {
                const dayKey = day.toString();
                let dayTotal = 0;
                section.data.forEach(item => {
                    const apiDays = (item as any).days as DayStat[] | undefined;
                    if (apiDays?.[day - 1]) {
                        dayTotal += num(apiDays[day - 1].total_minutes);
                    } else {
                        dayTotal += item.gDailyMinutes?.[dayKey] || 0;
                    }
                });

                const columnIndex = day - 1;
                const columnLetter = dayColumns[columnIndex];

                if (columnLetter) {
                    const dayCell = ws.getCell(`${columnLetter}${currentRow}`);
                    dayCell.value = dayTotal > 0 ? formatThaiDuration(dayTotal) : '0';
                    // แสดงทศนิยมเฉพาะเมื่อมีค่าทศนิยม
                    if (dayTotal > 0 && dayTotal % 1 !== 0) {
                        dayCell.numFmt = '0.00';
                        // ขยายความกว้างคอลัมน์เฉพาะเมื่อมีค่าทศนิยม
                        const currentWidth = ws.getColumn(columnLetter).width || 6;
                        const cellWidth = Math.max(dayTotal.toString().length * 1.2, currentWidth);
                        ws.getColumn(columnLetter).width = Math.min(cellWidth, 15);
                    }
                    dayCell.alignment = { horizontal: 'center', vertical: 'middle' };
                    dayCell.font = { bold: true };
                    dayCell.fill = {
                        type: 'pattern',
                        pattern: 'solid',
                        fgColor: { argb: 'FFF9FAFB' } // สี #f9fafb
                    };
                    dayCell.border = {
                        top: { style: 'thin', color: { argb: 'FF000000' } },
                        left: { style: 'thin', color: { argb: 'FF000000' } },
                        bottom: { style: 'thin', color: { argb: 'FF000000' } },
                        right: { style: 'thin', color: { argb: 'FF000000' } }
                    };
                }
            }

            // สรุปรวมรายงานซ่อม G
            const sectionRepairTotal = section.data.reduce((sum, item) => sum + (item.gRepairMinutes || 0), 0);
            const gRepairCell = ws.getCell(`${summaryCols[0]}${currentRow}`);
            gRepairCell.value = sectionRepairTotal > 0 ? formatThaiDuration(sectionRepairTotal) : '0';
            // แสดงทศนิยมเฉพาะเมื่อมีค่าทศนิยม
            if (sectionRepairTotal > 0 && sectionRepairTotal % 1 !== 0) {
                gRepairCell.numFmt = '0.00';
            }
            gRepairCell.alignment = { horizontal: 'center', vertical: 'middle' };
            gRepairCell.font = { bold: true, color: { argb: 'FFFFFFFF' } };
            gRepairCell.fill = {
                type: 'pattern',
                pattern: 'solid',
                fgColor: { argb: 'FF008001' } // เขียว #008001
            };
            gRepairCell.border = {
                top: { style: 'thin', color: { argb: 'FF000000' } },
                left: { style: 'thin', color: { argb: 'FF000000' } },
                bottom: { style: 'thin', color: { argb: 'FF000000' } },
                right: { style: 'thin', color: { argb: 'FF000000' } }
            };

            // สรุปรวมรายงาน PM G (แสดง 0)
            const gPmCell = ws.getCell(`${summaryCols[1]}${currentRow}`);
            gPmCell.value = 0;
            gPmCell.alignment = { horizontal: 'center', vertical: 'middle' };
            gPmCell.font = { bold: true, color: { argb: 'FFFFFFFF' } };
            gPmCell.fill = {
                type: 'pattern',
                pattern: 'solid',
                fgColor: { argb: 'FF808080' } // เทา #808080
            };
            gPmCell.border = {
                top: { style: 'thin', color: { argb: 'FF000000' } },
                left: { style: 'thin', color: { argb: 'FF000000' } },
                bottom: { style: 'thin', color: { argb: 'FF000000' } },
                right: { style: 'thin', color: { argb: 'FF000000' } }
            };

            // ผลรวม G (เฉพาะงานซ่อม)
            const gTotalCell = ws.getCell(`${summaryCols[2]}${currentRow}`);
            const gTotalValue = sectionRepairTotal;
            gTotalCell.value = gTotalValue > 0 ? formatThaiDuration(gTotalValue) : '0';
            gTotalCell.alignment = { horizontal: 'center', vertical: 'middle' };
            gTotalCell.font = { bold: true };
            gTotalCell.fill = {
                type: 'pattern',
                pattern: 'solid',
                fgColor: { argb: 'FFE6E6E6' } // สีเทาอ่อน
            };
            gTotalCell.border = {
                top: { style: 'thin', color: { argb: 'FF000000' } },
                left: { style: 'thin', color: { argb: 'FF000000' } },
                bottom: { style: 'thin', color: { argb: 'FF000000' } },
                right: { style: 'thin', color: { argb: 'FF000000' } }
            };

            // หมายเหตุ G
            const gNoteCell = ws.getCell(`${summaryCols[3]}${currentRow}`);
            gNoteCell.value = '';
            gNoteCell.alignment = { horizontal: 'left', vertical: 'middle' };
            gNoteCell.font = { bold: false };
            gNoteCell.fill = {
                type: 'pattern',
                pattern: 'solid',
                fgColor: { argb: 'FFF9FAFB' } // สี #f9fafb
            };
            gNoteCell.border = {
                top: { style: 'thin', color: { argb: 'FF000000' } },
                left: { style: 'thin', color: { argb: 'FF000000' } },
                bottom: { style: 'thin', color: { argb: 'FF000000' } },
                right: { style: 'thin', color: { argb: 'FF000000' } }
            };

            currentRow++;

            // ===== แถวสรุป Y =====
            const ySummaryRow = ws.getRow(currentRow);

            // สถานะ Y
            const ySummaryStatusCell = ySummaryRow.getCell(4);
            ySummaryStatusCell.value = 'Y';
            ySummaryStatusCell.alignment = { horizontal: 'center', vertical: 'middle' };
            ySummaryStatusCell.font = { bold: true };
            ySummaryStatusCell.fill = {
                type: 'pattern',
                pattern: 'solid',
                fgColor: { argb: 'FFFEFF00' } // เหลือง #feff00
            };

            // คำนวณสรุปรายวัน Y
            for (let day = 1; day <= dayCount; day++) {
                const dayKey = day.toString();
                let dayTotal = 0;
                section.data.forEach(item => {
                    dayTotal += item.yDailyMinutes?.[dayKey] || 0;
                });

                const columnIndex = day - 1;
                const columnLetter = dayColumns[columnIndex];

                if (columnLetter) {
                    const dayCell = ws.getCell(`${columnLetter}${currentRow}`);
                    dayCell.value = dayTotal > 0 ? formatThaiDuration(dayTotal) : '0';
                    // แสดงทศนิยมเฉพาะเมื่อมีค่าทศนิยม
                    if (dayTotal > 0 && dayTotal % 1 !== 0) {
                        dayCell.numFmt = '0.00';
                        // ขยายความกว้างคอลัมน์เฉพาะเมื่อมีค่าทศนิยม
                        const currentWidth = ws.getColumn(columnLetter).width || 6;
                        const cellWidth = Math.max(dayTotal.toString().length * 1.2, currentWidth);
                        ws.getColumn(columnLetter).width = Math.min(cellWidth, 15);
                    }
                    dayCell.alignment = { horizontal: 'center', vertical: 'middle' };
                    dayCell.font = { bold: true };
                    dayCell.fill = {
                        type: 'pattern',
                        pattern: 'solid',
                        fgColor: { argb: 'FFF9FAFB' } // สี #f9fafb
                    };
                    dayCell.border = {
                        top: { style: 'thin', color: { argb: 'FF000000' } },
                        left: { style: 'thin', color: { argb: 'FF000000' } },
                        bottom: { style: 'thin', color: { argb: 'FF000000' } },
                        right: { style: 'thin', color: { argb: 'FF000000' } }
                    };
                }
            }

            // สรุปรวมรายงานซ่อม Y
            const sectionYRepairTotal = section.data.reduce((sum, item) => sum + (item.yRepairMinutes || 0), 0);
            const yRepairCell = ws.getCell(`${summaryCols[0]}${currentRow}`);
            yRepairCell.value = sectionYRepairTotal > 0 ? formatThaiDuration(sectionYRepairTotal) : '0';
            // แสดงทศนิยมเฉพาะเมื่อมีค่าทศนิยม
            if (sectionYRepairTotal > 0 && sectionYRepairTotal % 1 !== 0) {
                yRepairCell.numFmt = '0.00';
            }
            yRepairCell.alignment = { horizontal: 'center', vertical: 'middle' };
            yRepairCell.font = { bold: true };
            yRepairCell.fill = {
                type: 'pattern',
                pattern: 'solid',
                fgColor: { argb: 'FFFEFF00' } // เหลือง #FFFEFF00
            };
            yRepairCell.border = {
                top: { style: 'thin', color: { argb: 'FF000000' } },
                left: { style: 'thin', color: { argb: 'FF000000' } },
                bottom: { style: 'thin', color: { argb: 'FF000000' } },
                right: { style: 'thin', color: { argb: 'FF000000' } }
            };

            // สรุปรวมรายงาน PM Y
            const sectionYPmTotal = section.data.reduce((sum, item) => sum + (item.yPmMinutes || 0), 0);
            const yPmCell = ws.getCell(`${summaryCols[1]}${currentRow}`);
            yPmCell.value = sectionYPmTotal > 0 ? formatThaiDuration(sectionYPmTotal) : '0';
            // แสดงทศนิยมเฉพาะเมื่อมีค่าทศนิยม
            if (sectionYPmTotal > 0 && sectionYPmTotal % 1 !== 0) {
                yPmCell.numFmt = '0.00';
            }
            yPmCell.alignment = { horizontal: 'center', vertical: 'middle' };
            yPmCell.font = { bold: true };
            yPmCell.fill = {
                type: 'pattern',
                pattern: 'solid',
                fgColor: { argb: 'FFFEFF00' } // เหลือง #FFFEFF00
            };
            yPmCell.border = {
                top: { style: 'thin', color: { argb: 'FF000000' } },
                left: { style: 'thin', color: { argb: 'FF000000' } },
                bottom: { style: 'thin', color: { argb: 'FF000000' } },
                right: { style: 'thin', color: { argb: 'FF000000' } }
            };

            // ผลรวม Y
            const yTotalCell = ws.getCell(`${summaryCols[2]}${currentRow}`);
            const yTotalValue = sectionYRepairTotal + sectionYPmTotal;
            yTotalCell.value = yTotalValue > 0 ? formatThaiDuration(yTotalValue) : '0';
            yTotalCell.alignment = { horizontal: 'center', vertical: 'middle' };
            yTotalCell.font = { bold: true };
            yTotalCell.fill = {
                type: 'pattern',
                pattern: 'solid',
                fgColor: { argb: 'FFE6E6E6' } // สีเหลืองอ่อน
            };
            yTotalCell.border = {
                top: { style: 'thin', color: { argb: 'FF000000' } },
                left: { style: 'thin', color: { argb: 'FF000000' } },
                bottom: { style: 'thin', color: { argb: 'FF000000' } },
                right: { style: 'thin', color: { argb: 'FF000000' } }
            };

            // หมายเหตุ Y
            const yNoteCell = ws.getCell(`${summaryCols[3]}${currentRow}`);
            yNoteCell.value = '';
            yNoteCell.alignment = { horizontal: 'left', vertical: 'middle' };
            yNoteCell.font = { bold: false };
            yNoteCell.fill = {
                type: 'pattern',
                pattern: 'solid',
                fgColor: { argb: 'FFF9FAFB' } // สี #f9fafb
            };
            yNoteCell.border = {
                top: { style: 'thin', color: { argb: 'FF000000' } },
                left: { style: 'thin', color: { argb: 'FF000000' } },
                bottom: { style: 'thin', color: { argb: 'FF000000' } },
                right: { style: 'thin', color: { argb: 'FF000000' } }
            };

            currentRow++;

            // ===== แถวสรุป G สีเทา (PM) =====
            const gGraySummaryRow = ws.getRow(currentRow);

            // สถานะ G สีเทา
            const gGraySummaryStatusCell = gGraySummaryRow.getCell(4);
            gGraySummaryStatusCell.value = 'G';
            gGraySummaryStatusCell.alignment = { horizontal: 'center', vertical: 'middle' };
            gGraySummaryStatusCell.font = { bold: true, color: { argb: 'FFFFFFFF' } };
            gGraySummaryStatusCell.fill = {
                type: 'pattern',
                pattern: 'solid',
                fgColor: { argb: 'FF808080' } // สีเทา #808080
            };

            // คำนวณสรุปรายวัน G สีเทา (total_minutes_5)
            for (let day = 1; day <= dayCount; day++) {
                const columnIndex = day - 1;
                const columnLetter = dayColumns[columnIndex];

                if (columnLetter) {
                    const dayCell = ws.getCell(`${columnLetter}${currentRow}`);
                    let dayTotal = 0;
                    section.data.forEach(item => {
                        const apiDays = (item as any).days as DayStat[] | undefined;
                        if (apiDays?.[day - 1]) {
                            dayTotal += num(apiDays[day - 1].total_minutes_5);
                        }
                    });
                    dayCell.value = dayTotal > 0 ? formatThaiDuration(dayTotal) : '0';
                    // แสดงทศนิยมเฉพาะเมื่อมีค่าทศนิยม
                    if (dayTotal > 0 && dayTotal % 1 !== 0) {
                        dayCell.numFmt = '0.00';
                        // ขยายความกว้างคอลัมน์เฉพาะเมื่อมีค่าทศนิยม
                        const currentWidth = ws.getColumn(columnLetter).width || 6;
                        const cellWidth = Math.max(dayTotal.toString().length * 1.2, currentWidth);
                        ws.getColumn(columnLetter).width = Math.min(cellWidth, 15);
                    }
                    dayCell.alignment = { horizontal: 'center', vertical: 'middle' };
                    dayCell.font = { bold: true };
                    dayCell.fill = {
                        type: 'pattern',
                        pattern: 'solid',
                        fgColor: { argb: 'FFF9FAFB' } // สี #f9fafb
                    };
                    dayCell.border = {
                        top: { style: 'thin', color: { argb: 'FF000000' } },
                        left: { style: 'thin', color: { argb: 'FF000000' } },
                        bottom: { style: 'thin', color: { argb: 'FF000000' } },
                        right: { style: 'thin', color: { argb: 'FF000000' } }
                    };
                }
            }

            // สรุปรวมรายงานซ่อม G สีเทา (แสดง 0)
            const gGrayRepairCell = ws.getCell(`${summaryCols[0]}${currentRow}`);
            gGrayRepairCell.value = 0;
            gGrayRepairCell.alignment = { horizontal: 'center', vertical: 'middle' };
            gGrayRepairCell.font = { bold: true };
            gGrayRepairCell.fill = {
                type: 'pattern',
                pattern: 'solid',
                fgColor: { argb: 'FF808080' } // สีเทา #808080
            };
            gGrayRepairCell.border = {
                top: { style: 'thin', color: { argb: 'FF000000' } },
                left: { style: 'thin', color: { argb: 'FF000000' } },
                bottom: { style: 'thin', color: { argb: 'FF000000' } },
                right: { style: 'thin', color: { argb: 'FF000000' } }
            };

            // สรุปรวมรายงาน PM G สีเทา (แสดง PM)
            const sectionPmTotal = section.data.reduce((sum, item) => sum + (item.gPmMinutes || 0), 0);
            const gGrayPmCell = ws.getCell(`${summaryCols[1]}${currentRow}`);
            gGrayPmCell.value = sectionPmTotal > 0 ? formatThaiDuration(sectionPmTotal) : '0';
            // แสดงทศนิยมเฉพาะเมื่อมีค่าทศนิยม
            if (sectionPmTotal > 0 && sectionPmTotal % 1 !== 0) {
                gGrayPmCell.numFmt = '0.00';
            }
            gGrayPmCell.alignment = { horizontal: 'center', vertical: 'middle' };
            gGrayPmCell.font = { bold: true, color: { argb: 'FFFFFFFF' } };
            gGrayPmCell.fill = {
                type: 'pattern',
                pattern: 'solid',
                fgColor: { argb: 'FF808080' } // สีเทา #808080
            };
            gGrayPmCell.border = {
                top: { style: 'thin', color: { argb: 'FF000000' } },
                left: { style: 'thin', color: { argb: 'FF000000' } },
                bottom: { style: 'thin', color: { argb: 'FF000000' } },
                right: { style: 'thin', color: { argb: 'FF000000' } }
            };

            // ผลรวม G สีเทา (เฉพาะ PM)
            const gGrayTotalCell = ws.getCell(`${summaryCols[2]}${currentRow}`);
            gGrayTotalCell.value = sectionPmTotal > 0 ? formatThaiDuration(sectionPmTotal) : '0';
            gGrayTotalCell.alignment = { horizontal: 'center', vertical: 'middle' };
            gGrayTotalCell.font = { bold: true };
            gGrayTotalCell.fill = {
                type: 'pattern',
                pattern: 'solid',
                fgColor: { argb: 'FFE6E6E6' } // สีเทาอ่อน
            };
            gGrayTotalCell.border = {
                top: { style: 'thin', color: { argb: 'FF000000' } },
                left: { style: 'thin', color: { argb: 'FF000000' } },
                bottom: { style: 'thin', color: { argb: 'FF000000' } },
                right: { style: 'thin', color: { argb: 'FF000000' } }
            };

            // หมายเหตุ G สีเทา
            const gGrayNoteCell = ws.getCell(`${summaryCols[3]}${currentRow}`);
            gGrayNoteCell.value = '';
            gGrayNoteCell.alignment = { horizontal: 'left', vertical: 'middle' };
            gGrayNoteCell.font = { bold: false };
            gGrayNoteCell.fill = {
                type: 'pattern',
                pattern: 'solid',
                fgColor: { argb: 'FFF9FAFB' } // สี #f9fafb
            };
            gGrayNoteCell.border = {
                top: { style: 'thin', color: { argb: 'FF000000' } },
                left: { style: 'thin', color: { argb: 'FF000000' } },
                bottom: { style: 'thin', color: { argb: 'FF000000' } },
                right: { style: 'thin', color: { argb: 'FF000000' } }
            };

            currentRow++; // ไม่เว้นแถวระหว่างส่วน
        });

        // เส้นกรอบรอบตาราง
        const lastRow = currentRow - 1;
        const borderColumns = ['A', 'B', 'C', 'D', ...dayColumns, ...summaryCols];
        for (let r = 5; r <= lastRow; r++) {
            borderColumns.forEach(col => {
                const cell = ws.getCell(`${col}${r}`);
                const prev = cell.border || {};
                // Preserve any pre-colored borders; only set missing sides to thin
                cell.border = {
                    top: prev.top ?? { style: 'thin' as const },
                    left: prev.left ?? { style: 'thin' as const },
                    bottom: prev.bottom ?? { style: 'thin' as const },
                    right: prev.right ?? { style: 'thin' as const },
                };
            });
        }

        // ตั้งค่าความกว้างของคอลัมน์ให้พอดีกับเนื้อหา
        ws.getColumn('A').width = 15; // ที่ (ขยายจาก 8 เป็น 15)
        ws.getColumn('B').width = 25; // ทะเบียนรถ/เครื่องจักร (ขยายจาก 20 เป็น 25)
        ws.getColumn('C').width = 20; // No. (ขยายจาก 15 เป็น 20)
        ws.getColumn('D').width = 10; // สี (ขยายจาก 8 เป็น 10)

        // ตั้งค่าความกว้างของคอลัมน์รายวัน
        dayColumns.forEach(col => {
            ws.getColumn(col).width = 6;
        });

        // ตั้งค่าความกว้างของคอลัมน์สรุป
        summaryCols.forEach(col => {
            ws.getColumn(col).width = 12;
        });

        // เพิ่มข้อความ FM-MT-15,Rev.05 หลังจากแถวสุดท้าย 1 แถว
        const footerRow = lastRow + 2; // หลังจากแถวสุดท้าย 1 แถว
        const currentDate = dayjs().format('DD/MM/BBBB');
        // ws.getCell(`A${footerRow}`).value = `FM-MT-15,Rev.00, ${currentDate}`;
        ws.getCell(`A${footerRow}`).value = `FM-MT-15,Rev.00, 23/06/61`;
        ws.getCell(`A${footerRow}`).font = { size: 10 };
        ws.getCell(`A${footerRow}`).alignment = { horizontal: 'left', vertical: 'middle' };

        // เพิ่มข้อความพิมพ์โดยในแถวเดียวกัน ช่อง 5 สุดท้าย (นับจากข้างหลัง)
        const printDate = dayjs().format('DD/MM/BBBB');
        const printTime = dayjs().format('HH.mm');
        const userName = userInfo?.name || 'ผู้ใช้';
        const printText = `พิมพ์โดย ${userName}  วันที่พิมพ์ : ${printDate} เวลา ${printTime} น.`;

        // คำนวณช่อง 5 สุดท้าย (นับจากข้างหลัง) ถึงช่องสุดท้าย
        const lastColumnIndex = 4 + dayCount + 3; // คอลัมน์สุดท้าย
        const startPrintCol = allColumns[lastColumnIndex - 4]; // ช่อง 5 สุดท้าย
        const endPrintCol = allColumns[lastColumnIndex]; // ช่องสุดท้าย

        ws.mergeCells(`${startPrintCol}${footerRow}:${endPrintCol}${footerRow}`);
        ws.getCell(`${startPrintCol}${footerRow}`).value = printText;
        ws.getCell(`${startPrintCol}${footerRow}`).font = { size: 10 };
        ws.getCell(`${startPrintCol}${footerRow}`).alignment = { horizontal: 'left', vertical: 'middle' };

        // ตั้งค่าให้ข้อความชิดขอบซ้ายของช่องเริ่มต้น
        ws.getColumn(startPrintCol).width = 12; // กำหนดความกว้างช่องเริ่มต้น
        ws.getCell(`${startPrintCol}${footerRow}`).alignment = { horizontal: 'left', vertical: 'middle' };

        const filename = `รายงานสรุปชั่วโมงการซ่อม/บำรุงรักษาประจำเดือน_${dayjs().format('YYYYMMDD_HHmmss')}.xlsx`;

        const buf = await wb.xlsx.writeBuffer();

        downloadBlob(buf, filename);
        onProgress?.('done');
    } catch (error) {
        console.error('Error in downloadExcel:', error);
        onProgress?.('error');
        throw error;
    }
}
