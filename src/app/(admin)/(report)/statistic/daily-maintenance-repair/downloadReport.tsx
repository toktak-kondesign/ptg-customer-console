'use client';

import ExcelJS from 'exceljs';
import dayjs from 'dayjs';

export type VehicleData = {
    id: string;
    registration: string;
    reporterName: string;
    department: string;
    repairType: string;
    solution_detail?: string | null;
    timeSlots: number[];
    segments?: { start: number; end: number; sum: number }[];
    total: number;
    remarks: string;
};

export type SectionData = {
    title: string;
    vehicles: VehicleData[];
};

export type ReportMeta = {
    date?: string;
    dateDisplay?: string;
};

export type UserInfo = {
    name?: string;
};

function downloadBlob(buffer: ArrayBuffer, filename: string) {
    try {
        const blob = new Blob([buffer], {
            type: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',
        });

        const url = URL.createObjectURL(blob);

        const a = document.createElement('a');
        a.href = url;
        a.download = filename;
        document.body.appendChild(a); // เพิ่ม element เข้า DOM
        a.click();
        document.body.removeChild(a); // ลบ element ออกจาก DOM
        setTimeout(() => URL.revokeObjectURL(url), 500);
    } catch (error) {
        console.error('Error in downloadBlob:', error);
        throw error;
    }
}

// Helper function สำหรับ merge cells อย่างปลอดภัย
const safeMergeCells = (ws: any, range: string) => {
    try {
        ws.mergeCells(range);
        return true;
    } catch (error) {
        console.warn(`Cannot merge ${range}, already merged:`, error);
        return false;
    }
};

// แปลงวันที่เป็นรูปแบบไทย
const formatThaiDate = (dateStr?: string) => {
    if (!dateStr) return 'วันที่ไม่ระบุ';

    try {
        const date = new Date(dateStr);
        const day = date.getDate();
        const months = [
            "มกราคม", "กุมภาพันธ์", "มีนาคม", "เมษายน", "พฤษภาคม", "มิถุนายน",
            "กรกฎาคม", "สิงหาคม", "กันยายน", "ตุลาคม", "พฤศจิกายน", "ธันวาคม"
        ];
        const month = months[date.getMonth()];
        const year = date.getFullYear() + 543; // แปลงเป็น พ.ศ.

        return `${day} ${month} ${year}`;
    } catch (error) {
        return 'วันที่ไม่ถูกต้อง';
    }
};

// ฟังก์ชันแปลงข้อมูล timeSlots ให้รองรับจำนวนช่องเวลาที่เปลี่ยนแปลง
function convertTimeSlots(originalTimeSlots: number[], timeSlotMode: '30-slots' | '2-slots' = '2-slots') {
    if (timeSlotMode === '30-slots') {
        const out = new Array(300).fill(0); // 10 ชม. x 30
        const src = originalTimeSlots.length === 20
            ? originalTimeSlots
            : Array.from({ length: 20 }, (_, i) => originalTimeSlots[i] || 0);

        // 1 ช่อง (30 นาที) -> 15 ช่องย่อย (2 นาที)
        src.forEach((min, i) => {
            if (min > 0) {
                const start = i * 15;
                const fill = Math.ceil(min / 2);
                for (let k = 0; k < fill && start + k < 300; k++) out[start + k] = 2;
            }
        });
        return out;
    } else {
        const out = new Array(20).fill(0); // 10 ชม. x 2
        const src = originalTimeSlots.length === 20
            ? originalTimeSlots
            : Array.from({ length: 20 }, (_, i) => originalTimeSlots[i] || 0);
        src.forEach((min, i) => { if (min > 0) out[i] = 30; });
        return out;
    }
}

// สร้าง segment จากช่องที่มีค่า > 0
function buildSegments(
    arr: Array<number | string | null | undefined>,
    minutesPerSlot: number,          // 2 หรือ 30
    sumByMinutes = false             // ถ้าอยากรวมตามค่าจริงในช่อง ให้ส่ง true
) {
    function toNum(v: unknown): number {
        if (v == null) return 0;
        const n = typeof v === 'string' ? Number(v) : (v as number);
        return Number.isFinite(n) ? n : 0;
    }

    const a = arr.map(toNum);
    const segs: { start: number; end: number; sum: number }[] = [];
    let i = 0;
    while (i < a.length) {
        if (a[i] > 0) {
            const start = i;
            let sum = 0;
            while (i < a.length && a[i] > 0) {
                sum += sumByMinutes ? a[i] : minutesPerSlot;
                i++;
            }
            const end = i - 1;
            segs.push({ start, end, sum });
        } else {
            i++;
        }
    }
    return segs;
}

export async function downloadDailyMaintenanceRepairExcel(
    data: SectionData[],
    meta: ReportMeta = {},
    userInfo?: UserInfo
) {
    try {
        // Validate data
        if (!data || !Array.isArray(data)) {
            throw new Error('ข้อมูลไม่ถูกต้อง: data ต้องเป็น array');
        }

        const workbook = new ExcelJS.Workbook();
        const ws = workbook.addWorksheet('รายงานการซ่อมและบำรุงรักษาประจำวัน (FM-MT-14)');

        // สร้างคอลัมน์ทั้งหมด
        const allColumns = ['A', 'B', 'C', 'D', 'E', 'F', 'G', 'H', 'I', 'J', 'K', 'L', 'M', 'N', 'O', 'P', 'Q', 'R', 'S', 'T', 'U', 'V', 'W', 'X', 'Y', 'Z', 'AA', 'AB', 'AC', 'AD', 'AE', 'AF', 'AG', 'AH', 'AI', 'AJ', 'AK', 'AL', 'AM', 'AN', 'AO', 'AP', 'AQ', 'AR', 'AS', 'AT', 'AU', 'AV', 'AW', 'AX', 'AY', 'AZ'];

        // กำหนดความกว้างคอลัมน์
        const columnWidths: { key: string; width: number }[] = [];
        columnWidths.push({ key: 'A', width: 8 });   // ที่
        columnWidths.push({ key: 'B', width: 25 });  // ทะเบียนรถ/ทะเบียนเครื่องจักร
        columnWidths.push({ key: 'C', width: 8 });   // No.
        columnWidths.push({ key: 'D', width: 20 });  // ชื่อผู้แจ้งซ่อม
        columnWidths.push({ key: 'E', width: 15 });  // แผนก/ฝ่าย
        columnWidths.push({ key: 'F', width: 25 });  // ลักษณะงานซ่อม/กิจกรรมที่ปฏิบัติ

        // คอลัมน์เวลา 20 ช่อง (10 ชั่วโมง x 2)
        for (let i = 0; i < 20; i++) {
            columnWidths.push({ key: allColumns[6 + i], width: 8 });
        }

        columnWidths.push({ key: allColumns[26], width: 8 });  // OT (Z)
        columnWidths.push({ key: allColumns[27], width: 8 });  // รวม (AA)
        columnWidths.push({ key: allColumns[28], width: 20 }); // หมายเหตุ (AB)

        ws.columns = columnWidths;

        // คำนวณคอลัมน์สุดท้าย
        const lastColumn = allColumns[28]; // A-AC (28 คอลัมน์)

        // ===== หัวรายงาน =====
        safeMergeCells(ws, `A1:${lastColumn}1`);
        const title = ws.getCell('A1');
        title.value = 'รายงานการซ่อมและบำรุงรักษาประจำวัน (FM-MT-14)';
        title.font = { bold: true, size: 16 };
        title.alignment = { horizontal: 'center', vertical: 'middle' };
        ws.getRow(1).height = 24;

        // วันที่ - A2:B2 รวมกัน
        const reportDate = meta.date ? formatThaiDate(meta.date) : 'ไม่ระบุวันที่';
        safeMergeCells(ws, 'A2:B2');
        ws.getCell('A2').value = reportDate;
        ws.getCell('A2').font = { bold: true, size: 12 };
        ws.getCell('A2').alignment = { horizontal: 'left', vertical: 'middle' };
        ws.getRow(2).height = 20;

        // ===== หัวตาราง =====
        // Row 3 - Main headers
        safeMergeCells(ws, 'A3:A5');
        ws.getCell('A3').value = 'ที่';
        ws.getCell('A3').font = { bold: true };
        ws.getCell('A3').alignment = { horizontal: 'center', vertical: 'middle' };
        ws.getCell('A3').fill = {
            type: 'pattern',
            pattern: 'solid',
            fgColor: { argb: 'FFDCE7F3' }
        };
        ws.getCell('A3').border = {
            top: { style: 'thin', color: { argb: 'FF000000' } },
            left: { style: 'thin', color: { argb: 'FF000000' } },
            bottom: { style: 'thin', color: { argb: 'FF000000' } },
            right: { style: 'thin', color: { argb: 'FF000000' } }
        };

        safeMergeCells(ws, 'B3:B5');
        ws.getCell('B3').value = 'ทะเบียนรถ/ทะเบียนเครื่องจักร';
        ws.getCell('B3').font = { bold: true };
        ws.getCell('B3').alignment = { horizontal: 'center', vertical: 'middle' };
        ws.getCell('B3').fill = {
            type: 'pattern',
            pattern: 'solid',
            fgColor: { argb: 'FFDCE7F3' }
        };
        ws.getCell('B3').border = {
            top: { style: 'thin', color: { argb: 'FF000000' } },
            left: { style: 'thin', color: { argb: 'FF000000' } },
            bottom: { style: 'thin', color: { argb: 'FF000000' } },
            right: { style: 'thin', color: { argb: 'FF000000' } }
        };

        safeMergeCells(ws, 'C3:C5');
        ws.getCell('C3').value = 'No.';
        ws.getCell('C3').font = { bold: true };
        ws.getCell('C3').alignment = { horizontal: 'center', vertical: 'middle' };
        ws.getCell('C3').fill = {
            type: 'pattern',
            pattern: 'solid',
            fgColor: { argb: 'FFDCE7F3' }
        };
        ws.getCell('C3').border = {
            top: { style: 'thin', color: { argb: 'FF000000' } },
            left: { style: 'thin', color: { argb: 'FF000000' } },
            bottom: { style: 'thin', color: { argb: 'FF000000' } },
            right: { style: 'thin', color: { argb: 'FF000000' } }
        };

        // ผู้แจ้งซ่อม
        safeMergeCells(ws, 'D3:E3');
        ws.getCell('D3').value = 'ผู้แจ้งซ่อม';
        ws.getCell('D3').font = { bold: true };
        ws.getCell('D3').alignment = { horizontal: 'center', vertical: 'middle' };
        ws.getCell('D3').fill = {
            type: 'pattern',
            pattern: 'solid',
            fgColor: { argb: 'FFDCE7F3' }
        };
        ws.getCell('D3').border = {
            top: { style: 'thin', color: { argb: 'FF000000' } },
            left: { style: 'thin', color: { argb: 'FF000000' } },
            bottom: { style: 'thin', color: { argb: 'FF000000' } },
            right: { style: 'thin', color: { argb: 'FF000000' } }
        };

        safeMergeCells(ws, 'D4:D5');
        ws.getCell('D4').value = 'ชื่อผู้แจ้งซ่อม';
        ws.getCell('D4').font = { bold: true };
        ws.getCell('D4').alignment = { horizontal: 'center', vertical: 'middle' };
        ws.getCell('D4').fill = {
            type: 'pattern',
            pattern: 'solid',
            fgColor: { argb: 'FFDCE7F3' }
        };
        ws.getCell('D4').border = {
            top: { style: 'thin', color: { argb: 'FF000000' } },
            left: { style: 'thin', color: { argb: 'FF000000' } },
            bottom: { style: 'thin', color: { argb: 'FF000000' } },
            right: { style: 'thin', color: { argb: 'FF000000' } }
        };

        safeMergeCells(ws, 'E4:E5');
        ws.getCell('E4').value = 'แผนก/ฝ่าย';
        ws.getCell('E4').font = { bold: true };
        ws.getCell('E4').alignment = { horizontal: 'center', vertical: 'middle' };
        ws.getCell('E4').fill = {
            type: 'pattern',
            pattern: 'solid',
            fgColor: { argb: 'FFDCE7F3' }
        };
        ws.getCell('E4').border = {
            top: { style: 'thin', color: { argb: 'FF000000' } },
            left: { style: 'thin', color: { argb: 'FF000000' } },
            bottom: { style: 'thin', color: { argb: 'FF000000' } },
            right: { style: 'thin', color: { argb: 'FF000000' } }
        };

        safeMergeCells(ws, 'F3:F5');
        ws.getCell('F3').value = 'ลักษณะงานซ่อม/กิจกรรมที่ปฏิบัติ';
        ws.getCell('F3').font = { bold: true };
        ws.getCell('F3').alignment = { horizontal: 'center', vertical: 'middle' };
        ws.getCell('F3').fill = {
            type: 'pattern',
            pattern: 'solid',
            fgColor: { argb: 'FFDCE7F3' }
        };
        ws.getCell('F3').border = {
            top: { style: 'thin', color: { argb: 'FF000000' } },
            left: { style: 'thin', color: { argb: 'FF000000' } },
            bottom: { style: 'thin', color: { argb: 'FF000000' } },
            right: { style: 'thin', color: { argb: 'FF000000' } }
        };

        // ระบุแถบสีที่กำหนด
        safeMergeCells(ws, 'G3:AB3');
        ws.getCell('G3').value = 'ระบุแถบสีที่กำหนด (ชั่วโมงที่ 1 เริ่มที่เวลา 07.00 น.)';
        ws.getCell('G3').font = { bold: true };
        ws.getCell('G3').alignment = { horizontal: 'center', vertical: 'middle' };
        ws.getCell('G3').fill = {
            type: 'pattern',
            pattern: 'solid',
            fgColor: { argb: 'FFDCE7F3' }
        };
        ws.getCell('G3').border = {
            top: { style: 'thin', color: { argb: 'FF000000' } },
            left: { style: 'thin', color: { argb: 'FF000000' } },
            bottom: { style: 'thin', color: { argb: 'FF000000' } },
            right: { style: 'thin', color: { argb: 'FF000000' } }
        };

        // Time slots headers
        const timeLabels = [
            '7.00-8.00', '8.00-9.00', '9.00-10.00', '10.00-11.00', '11.00-12.00',
            '12.00-13.00', '13.00-14.00', '14.00-15.00', '15.00-16.00', '16.00-17.00'
        ];

        // Time slots header - แถว 4: ช่วงเวลา 1 ชั่วโมง (merge 2 คอลัมน์)
        timeLabels.forEach((label, index) => {
            const startCol = allColumns[6 + (index * 2)];
            const endCol = allColumns[6 + (index * 2) + 1];

            try {
                safeMergeCells(ws, `${startCol}4:${endCol}4`);
            } catch (error) {
                console.warn(`Cannot merge ${startCol}4:${endCol}4, already merged:`, error);
            }

            ws.getCell(`${startCol}4`).value = label;
            ws.getCell(`${startCol}4`).font = { bold: true, size: 10 };
            ws.getCell(`${startCol}4`).alignment = { horizontal: 'center', vertical: 'middle' };
            ws.getCell(`${startCol}4`).fill = {
                type: 'pattern',
                pattern: 'solid',
                fgColor: { argb: 'FFDCE7F3' }
            };
            ws.getCell(`${startCol}4`).border = {
                top: { style: 'thin', color: { argb: 'FF000000' } },
                left: { style: 'thin', color: { argb: 'FF000000' } },
                bottom: { style: 'thin', color: { argb: 'FF000000' } },
                right: { style: 'thin', color: { argb: 'FF000000' } }
            };
        });

        // 30 minute intervals - แถว 5: เลข "30" แนวตั้ง (แต่ละคอลัมน์แยกกัน)
        timeLabels.forEach((label, index) => {
            const col1 = allColumns[6 + (index * 2)];
            const col2 = allColumns[6 + (index * 2) + 1];

            // คอลัมน์แรก
            ws.getCell(`${col1}5`).value = '30';
            ws.getCell(`${col1}5`).font = { bold: true, size: 10 };
            ws.getCell(`${col1}5`).alignment = {
                horizontal: 'center',
                vertical: 'middle',
                textRotation: 90
            };
            ws.getCell(`${col1}5`).fill = {
                type: 'pattern',
                pattern: 'solid',
                fgColor: { argb: 'FFDCE7F3' }
            };
            ws.getCell(`${col1}5`).border = {
                top: { style: 'thin', color: { argb: 'FF000000' } },
                left: { style: 'thin', color: { argb: 'FF000000' } },
                bottom: { style: 'thin', color: { argb: 'FF000000' } },
                right: { style: 'thin', color: { argb: 'FF000000' } }
            };

            // คอลัมน์ที่สอง
            ws.getCell(`${col2}5`).value = '30';
            ws.getCell(`${col2}5`).font = { bold: true, size: 10 };
            ws.getCell(`${col2}5`).alignment = {
                horizontal: 'center',
                vertical: 'middle',
                textRotation: 90
            };
            ws.getCell(`${col2}5`).fill = {
                type: 'pattern',
                pattern: 'solid',
                fgColor: { argb: 'FFDCE7F3' }
            };
            ws.getCell(`${col2}5`).border = {
                top: { style: 'thin', color: { argb: 'FF000000' } },
                left: { style: 'thin', color: { argb: 'FF000000' } },
                bottom: { style: 'thin', color: { argb: 'FF000000' } },
                right: { style: 'thin', color: { argb: 'FF000000' } }
            };
        });

        // OT - 4AA กับ 5AA รวมกัน
        safeMergeCells(ws, 'AA4:AA5');
        ws.getCell('AA4').value = 'OT';
        ws.getCell('AA4').font = { bold: true };
        ws.getCell('AA4').alignment = { horizontal: 'center', vertical: 'middle' };
        ws.getCell('AA4').fill = {
            type: 'pattern',
            pattern: 'solid',
            fgColor: { argb: 'FFDCE7F3' }
        };
        ws.getCell('AA4').border = {
            top: { style: 'thin', color: { argb: 'FF000000' } },
            left: { style: 'thin', color: { argb: 'FF000000' } },
            bottom: { style: 'thin', color: { argb: 'FF000000' } },
            right: { style: 'thin', color: { argb: 'FF000000' } }
        };

        // รวม - 4AB
        ws.getCell('AB4').value = 'รวม';
        ws.getCell('AB4').font = { bold: true };
        ws.getCell('AB4').alignment = { horizontal: 'center', vertical: 'middle' };
        ws.getCell('AB4').fill = {
            type: 'pattern',
            pattern: 'solid',
            fgColor: { argb: 'FFDCE7F3' }
        };
        ws.getCell('AB4').border = {
            top: { style: 'thin', color: { argb: 'FF000000' } },
            left: { style: 'thin', color: { argb: 'FF000000' } },
            bottom: { style: 'thin', color: { argb: 'FF000000' } },
            right: { style: 'thin', color: { argb: 'FF000000' } }
        };

        // 600 - 5AB (ข้อความแนวตั้ง)
        ws.getCell('AB5').value = '600';
        ws.getCell('AB5').font = { bold: true, size: 10 };
        ws.getCell('AB5').alignment = {
            horizontal: 'center',
            vertical: 'middle',
            textRotation: 90
        };
        ws.getCell('AB5').fill = {
            type: 'pattern',
            pattern: 'solid',
            fgColor: { argb: 'FFDCE7F3' }
        };
        ws.getCell('AB5').border = {
            top: { style: 'thin', color: { argb: 'FF000000' } },
            left: { style: 'thin', color: { argb: 'FF000000' } },
            bottom: { style: 'thin', color: { argb: 'FF000000' } },
            right: { style: 'thin', color: { argb: 'FF000000' } }
        };

        // หมายเหตุ - 3AC, 4AC และ 5AC รวมกัน
        safeMergeCells(ws, 'AC3:AC5');
        ws.getCell('AC3').value = 'หมายเหตุ';
        ws.getCell('AC3').font = { bold: true };
        ws.getCell('AC3').alignment = { horizontal: 'center', vertical: 'middle' };
        ws.getCell('AC3').fill = {
            type: 'pattern',
            pattern: 'solid',
            fgColor: { argb: 'FFDCE7F3' }
        };
        ws.getCell('AC3').border = {
            top: { style: 'thin', color: { argb: 'FF000000' } },
            left: { style: 'thin', color: { argb: 'FF000000' } },
            bottom: { style: 'thin', color: { argb: 'FF000000' } },
            right: { style: 'thin', color: { argb: 'FF000000' } }
        };

        ws.getRow(3).height = 20;
        ws.getRow(4).height = 20;
        ws.getRow(5).height = 20;

        // Add data rows
        let rowIndex = 6;

        data.forEach((section) => {
            // Section title row
            safeMergeCells(ws, `A${rowIndex}:${lastColumn}${rowIndex}`);
            ws.getCell(`A${rowIndex}`).value = section.title;
            ws.getCell(`A${rowIndex}`).alignment = { horizontal: 'left', vertical: 'middle' };
            ws.getCell(`A${rowIndex}`).border = {
                top: { style: 'thin', color: { argb: 'FF000000' } },
                left: { style: 'thin', color: { argb: 'FF000000' } },
                bottom: { style: 'thin', color: { argb: 'FF000000' } },
                right: { style: 'thin', color: { argb: 'FF000000' } }
            };
            ws.getCell(`A${rowIndex}`).font = { bold: true, size: 11 };
            ws.getCell(`A${rowIndex}`).fill = {
                type: 'pattern',
                pattern: 'solid',
                fgColor: { argb: 'FFF8D9BF' }
            };
            ws.getRow(rowIndex).height = 20;
            rowIndex++;

            // Vehicle data rows
            section.vehicles.forEach((vehicle, vehicleIndex) => {
                const segs =
                    vehicle.segments && vehicle.segments.length > 0
                        ? vehicle.segments
                        : buildSegments(convertTimeSlots(vehicle.timeSlots || [], '2-slots'), 30, true);

                const TIME_START_COL = 6; // คอลัมน์ G เป็น index 6 (0-based)
                const TOTAL_SLOTS = 20;   // 20 ช่อง (07:00–17:00)

                // คอลัมน์คงที่ A..F
                ws.getCell(`A${rowIndex}`).value = vehicleIndex + 1;
                ws.getCell(`B${rowIndex}`).value = vehicle.registration;
                ws.getCell(`C${rowIndex}`).value = vehicle.id;
                ws.getCell(`D${rowIndex}`).value = vehicle.reporterName;
                ws.getCell(`E${rowIndex}`).value = vehicle.department || '';
                ws.getCell(`F${rowIndex}`).value = vehicle.repairType || '';

                // เคลียร์ค่า G..Z ก่อน
                for (let idx = 0; idx < TOTAL_SLOTS; idx++) {
                    const col = allColumns[TIME_START_COL + idx];
                    ws.getCell(`${col}${rowIndex}`).value = '';
                }

                // วางแท่งเขียว/merge ตาม segs (ไม่ต้อง *2)
                segs.forEach(seg => {
                    const startIdx = Math.max(0, Math.min(seg.start, TOTAL_SLOTS - 1));
                    const endIdx = Math.max(0, Math.min(seg.end, TOTAL_SLOTS - 1));

                    const startCol = allColumns[TIME_START_COL + startIdx];
                    const endCol = allColumns[TIME_START_COL + endIdx];

                    const cell = ws.getCell(`${startCol}${rowIndex}`);
                    cell.value = seg.sum;
                    cell.alignment = { horizontal: 'center', vertical: 'middle' };
                    cell.font = { size: 9, bold: true, color: { argb: 'FFFFFFFF' } };
                    cell.fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: 'FF16A34A' } };

                    if (endIdx > startIdx) {
                        safeMergeCells(ws, `${startCol}${rowIndex}:${endCol}${rowIndex}`);
                    }
                });

                // OT เว้นว่าง
                ws.getCell(`AA${rowIndex}`).value = '';

                // รวม (ใช้ vehicle.total ถ้ามี ไม่งั้นใช้ผลรวมจาก segs)
                const sumFromSegs = segs.reduce((s, g) => s + g.sum, 0);
                ws.getCell(`AB${rowIndex}`).value = vehicle.total > 0 ? vehicle.total : sumFromSegs;

                // หมายเหตุ - เว้นว่างไว้
                ws.getCell(`AC${rowIndex}`).value = '';


                // สไตล์/เส้นขอบทั้งแถว (เลี่ยงการลงสีซ้ำ G..Z อีกครั้ง)
                for (let col = 0; col <= 28; col++) {
                    const colLetter = allColumns[col];
                    const cell = ws.getCell(`${colLetter}${rowIndex}`);

                    const isTimeCol = col >= 6 && col <= 25; // G..Z
                    const keepFont = isTimeCol && (cell.fill as any)?.fgColor?.argb === 'FF16A34A';

                    if (keepFont) {
                        cell.font = { ...(cell.font || {}), size: 9, bold: true }; // preserve color
                    } else {
                        cell.font = colLetter === 'AB' ? { size: 9, bold: true } : { size: 9 };
                    }

                    cell.alignment =
                        ['B', 'C', 'D', 'E', 'F', 'AC'].includes(colLetter)
                            ? { horizontal: 'left', vertical: 'middle' }
                            : { horizontal: 'center', vertical: 'middle' };

                    cell.border = {
                        top: { style: 'thin', color: { argb: 'FF000000' } },
                        left: { style: 'thin', color: { argb: 'FF000000' } },
                        bottom: { style: 'thin', color: { argb: 'FF000000' } },
                        right: { style: 'thin', color: { argb: 'FF000000' } },
                    };
                }

                ws.getRow(rowIndex).height = 20;
                rowIndex++;
            });
        });

        // ===== Footer =====
        const footerRow = rowIndex + 1;
        const currentDate = dayjs().format('DD/MM/BBBB');
        ws.getCell(`A${footerRow}`).value = `FM-MT-14,Rev.00, ${currentDate}`;
        ws.getCell(`A${footerRow}`).font = { size: 10 };
        ws.getCell(`A${footerRow}`).alignment = { horizontal: 'left', vertical: 'middle' };

        // Print by text - 5 columns from the end
        const printDate = dayjs().format('DD/MM/BBBB');
        const printTime = dayjs().format('HH.mm');
        const userName = userInfo?.name || 'ผู้ใช้';
        const printText = `พิมพ์โดย ${userName}  วันที่พิมพ์ : ${printDate} เวลา ${printTime} น.`;

        // Calculate the last column index (AB = 28)
        const lastColumnIndex = 28; // A-AB (28 columns)
        const startPrintCol = allColumns[lastColumnIndex - 4]; // 5 columns from the end
        const endPrintCol = allColumns[lastColumnIndex]; // Last column
        safeMergeCells(ws, `${startPrintCol}${footerRow}:${endPrintCol}${footerRow}`);
        ws.getCell(`${startPrintCol}${footerRow}`).value = printText;
        ws.getCell(`${startPrintCol}${footerRow}`).font = { size: 10 };
        ws.getCell(`${startPrintCol}${footerRow}`).alignment = { horizontal: 'left', vertical: 'middle' };

        ws.getColumn(startPrintCol).width = 12;
        ws.getCell(`${startPrintCol}${footerRow}`).alignment = { horizontal: 'left', vertical: 'middle' };

        // Generate filename
        const dateStr = meta.date ? formatThaiDate(meta.date) : 'ไม่ระบุวันที่';
        const filename = `รายงานการซ่อมและบำรุงรักษาประจำวัน_${dateStr}.xlsx`;

        // Generate and download
        const buffer = await workbook.xlsx.writeBuffer();
        downloadBlob(buffer, filename);

    } catch (error) {
        console.error('Error in Excel export:', error);
        const errorMessage = error instanceof Error ? error.message : 'Unknown error';
        alert('เกิดข้อผิดพลาดในการสร้างไฟล์ Excel: ' + errorMessage);
    }
}
