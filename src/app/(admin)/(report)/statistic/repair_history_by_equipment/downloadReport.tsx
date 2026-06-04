'use client';

import ExcelJS from 'exceljs';
import dayjs from 'dayjs';
import { formatNumThousand } from '@/utils/numberUtils';
import { formatMinutesToThaiTime } from '@/utils/timeFormatUtils';

export type RowItem = {
    assign_create_date?: string | Date;
    assign_ticket_no_assign?: string;
    equipment_info?: string;
    list_problem_detail?: string;
    assignTask?: string;
    assign_solution_detail?: string;
    time_r?: number | string;
    time_p?: number | string;
    time_w?: number | string;
    staff_id?: string;
    // ถ้ามีฟิลด์อื่น ๆ ก็ใส่เพิ่มได้
};

export type Meta = {
    equipment?: string;   // เครื่องจักร
    department?: string;  // สังกัดหน่วยงาน
    register_id?: string; // ทะเบียน/ID
    model?: string;       // รุ่น
    location?: string;    // สถานที่
};

function pick(o: Record<string, any>, keys: string[], fallback = '') {
    for (const k of keys) if (o[k] !== undefined && o[k] !== null && o[k] !== '') return o[k];
    return fallback;
}

function fmtDate(v: any) {
    if (!v) return '';
    const d = dayjs(v);
    return d.isValid() ? d.format('DD/MM/YYYY HH:mm') : String(v);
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

// คืนค่าสตริงจาก cell.value (รองรับ richText/number/Date)
function getCellText(v: ExcelJS.CellValue | undefined): string {
    if (v == null) return '';
    if (typeof v === 'string') return v;
    if (typeof v === 'number' || typeof v === 'boolean') return String(v);
    if (v instanceof Date) return dayjs(v).format('YYYY-MM-DD HH:mm');
    if ((v as any).text) return String((v as any).text);
    // richText
    if ((v as any).richText) {
        return ((v as any).richText as Array<{ text: string }>).map(rt => rt.text).join('');
    }
    return String(v);
}

function enableWrapForBody(ws: ExcelJS.Worksheet, fromRow: number, toRow: number, cols: number[]) {
    for (let r = fromRow; r <= toRow; r++) {
        const row = ws.getRow(r);
        cols.forEach(c => {
            const cell = row.getCell(c);
            cell.alignment = {
                // คงค่าที่เคยตั้งไว้ (ถ้ามี)
                ...(cell.alignment || {}),
                wrapText: true,
                vertical: 'top',
                horizontal: 'left',
            };
        });
    }
}

export async function downloadExcel(
    rows: RowItem[],
    meta: Meta = {},
    onProgress?: (msg: string) => void,
    userInfo?: { name?: string }
) {
    onProgress?.('start');

    const wb = new ExcelJS.Workbook();
    const ws = wb.addWorksheet('Report', {
        properties: { defaultColWidth: 12 },
        pageSetup: { paperSize: 9, orientation: 'landscape' },
        views: [{ state: 'frozen', ySplit: 6 }],
    });

    // ความกว้างคอลัมน์ A..I
    ws.columns = [
        { key: 'A', width: 16 }, // วันที่
        { key: 'B', width: 22 }, // เลขที่ใบแจ้งซ่อม
        { key: 'C', width: 28 }, // เลขที่/ชื่ออุปกรณ์
        { key: 'D', width: 28 }, // สาเหตุ
        { key: 'E', width: 28 }, // การแก้ไข
        { key: 'F', width: 12 }, // R
        { key: 'G', width: 12 }, // P
        { key: 'H', width: 12 }, // W
        { key: 'I', width: 22 }, // ผู้ดำเนินการ
    ];

    // ===== หัวรายงาน =====
    ws.mergeCells('A1:I1');
    const title = ws.getCell('A1');
    title.value = 'รายงานประวัติการซ่อมและบำรุงรักษา (แยกตาม Equipment) (FM-MT-06)';
    title.font = { bold: true, size: 16 };
    title.alignment = { horizontal: 'center', vertical: 'middle' };
    ws.getRow(1).height = 24;

    // สไตล์ลิงก์ (น้ำเงิน)
    const linkFont = { color: { argb: 'FF2F75B5' } };

    // ตัวอักษรเว้นวรรคความกว้างศูนย์ (มองไม่เห็น แต่กัน overflow)
    const ZWSP = '\u200B';

    // --- แถว 2 ---
    ws.getCell('A2').value = {
        richText: [
            { text: 'เครื่องจักร: ', font: { bold: true } },
            { text: meta.equipment || '', font: linkFont },
        ],
    };
    ws.getCell('A2').alignment = { vertical: 'middle' };
    ws.getCell('B2').value = ZWSP;     // กัน A2 ไหลทับ B2

    ws.getCell('D2').value = {
        richText: [
            { text: 'ทะเบียน/ID: ', font: { bold: true } },
            { text: meta.register_id || '', font: linkFont },
        ],
    };
    ws.getCell('D2').alignment = { vertical: 'middle' };
    ws.getCell('E2').value = ZWSP;     // กัน E2 ไหลทับ F2

    ws.getCell('F2').value = {
        richText: [
            { text: 'รุ่น: ', font: { bold: true } },
            { text: meta.model || '', font: linkFont },
        ],
    };
    ws.getCell('F2').alignment = { vertical: 'middle' };
    ws.getCell('G2').value = ZWSP;     // กัน G2 ไหลทับ H2

    // --- แถว 3 ---
    ws.getCell('A3').value = {
        richText: [
            { text: 'สังกัดหน่วยงาน: ', font: { bold: true } },
            { text: meta.department || '', font: linkFont },
        ],
    };
    ws.getCell('A3').alignment = { vertical: 'middle' };
    ws.getCell('B3').value = ZWSP;     // กัน A3 ไหลทับ B3

    ws.getCell('F3').value = {
        richText: [
            { text: 'สถานที่: ', font: { bold: true } },
            { text: meta.location || '', font: linkFont },
        ],
    };
    ws.getCell('F3').alignment = { vertical: 'middle' };
    ws.getCell('G3').value = ZWSP;     // กัน G3 ไหลทับ H3

    ws.getRow(4).height = 6;


    const widthA = Math.min(
        Math.max(
            Math.max(getCellText(ws.getCell('A2').value).length, getCellText(ws.getCell('A3').value).length) + 2,
            18
        ),
        40
    );
    ws.getColumn(1).width = widthA;

    // ===== เฮดเดอร์ตาราง (แถว 5-6) =====
    ws.mergeCells('A5:A6'); ws.getCell('A5').value = 'วันที่';
    ws.mergeCells('B5:B6'); ws.getCell('B5').value = 'เลขที่ใบแจ้งซ่อม';
    ws.mergeCells('C5:C6'); ws.getCell('C5').value = 'เลขที่/ชื่ออุปกรณ์';
    ws.mergeCells('D5:D6'); ws.getCell('D5').value = 'สาเหตุ';
    ws.mergeCells('E5:E6'); ws.getCell('E5').value = 'การแก้ไข';
    ws.mergeCells('F5:H5'); ws.getCell('F5').value = 'เวลาในการปฏิบัติงาน';
    ws.mergeCells('I5:I6'); ws.getCell('I5').value = 'ผู้ดำเนินการ';

    ws.getCell('F6').value = 'เวลาซ่อม';
    ws.getCell('G6').value = 'บำรุงรักษา';
    ws.getCell('H6').value = 'รออะไหล่';

    const fillSolid = (argb: string): ExcelJS.Fill => ({
        type: 'pattern',
        pattern: 'solid',
        fgColor: { argb },
    });

    /** หัวกลุ่มเวลา — โทนอ่อน */
    ws.getCell('F5').fill = fillSolid('FFDEE6F7');

    /** หัวคอลัมน์ย่อย — สีเดียวกับหน้าเว็บ */
    ws.getCell('F6').fill = fillSolid('FF16A34A');
    ws.getCell('F6').font = { bold: true, color: { argb: 'FFFFFFFF' } };
    ws.getCell('G6').fill = fillSolid('FF808080');
    ws.getCell('G6').font = { bold: true, color: { argb: 'FFFFFFFF' } };
    ws.getCell('H6').fill = fillSolid('FFFDFF00');
    ws.getCell('H6').font = { bold: true, color: { argb: 'FF000000' } };

    ['A5', 'B5', 'C5', 'D5', 'E5', 'F5', 'I5', 'F6', 'G6', 'H6'].forEach(a => {
        const c = ws.getCell(a);
        if (!['F6', 'G6', 'H6'].includes(a)) {
            c.font = { ...(c.font || {}), bold: true };
        }
        c.alignment = { horizontal: 'center', vertical: 'middle', wrapText: true };
    });
    ws.getRow(5).height = 22;
    ws.getRow(6).height = 26;

    /** พื้นหลังคอลัมน์เวลาในแถวข้อมูล — โทนเดียวกับหน้าเว็บ */
    const bodyTimeRepairFill = fillSolid('FFE2EFDA');
    const bodyMaintFill = fillSolid('FFF2F2F2');
    const bodyWaitFill = fillSolid('FFFFF2CC');

    // ===== เติมข้อมูล (แถวเริ่มที่ 7) =====
    const startRow = 7;
    rows.forEach((row, i) => {
        const r = ws.getRow(startRow + i);
        const dateVal = fmtDate(pick(row as any, ['assign_create_date', 'created_at', 'createdAt', 'วันที่']));
        const noVal = pick(row as any, ['assign_ticket_no_assign', 'job_no', 'request_no', 'เลขที่ใบแจ้งซ่อม', 'เลขที่']);
        const equipmentInfo = (row as any).equipment_info || (() => {
            const xVehicleID = (row as any).xVehicleID_c;
            const equipDesc = (row as any).EquipDescription;
            return xVehicleID && equipDesc ? `${xVehicleID} | ${equipDesc}` : xVehicleID || equipDesc || '-';
        })();

        // รวมข้อมูลสาเหตุจาก repair_list และ list_problem_detail เหมือนหน้าบ้าน
        const repairList = (row as any).repair_list || [];
        const repairListText = repairList.map((r: any) => r.repair_list_name).join('\n');
        const problemDetail = pick(row as any, ['list_problem_detail', 'สาเหตุ', 'อาการเสีย', 'ปัญหา']);
        const cause = repairListText && problemDetail
            ? `${repairListText}\n${problemDetail}`
            : repairListText || problemDetail || '-';
        // ตารางหน้าบ้านใช้ column id "assignTask" — ต้องอ่านฟิลด์เดียวกันก่อน
        const fix = pick(row as any, ['assignTask', 'assign_solution_detail', 'การแก้ไข', 'ผลการซ่อม']);
        const serviceType = (row as any).serviceType_id;
        const estimateTime = (row as any).assign_estimate_work_time_new;
        const suspendMinutes = parseFloat(String((row as any).total_suspend_minutes || '').replace(',', ''));
        const owner = pick(row as any, ['staff_id', 'ผู้ดำเนินการ', 'ผู้ซ่อม']);

        r.getCell(1).value = dateVal ?? '-';
        r.getCell(2).value = noVal ?? '-';
        r.getCell(3).value = equipmentInfo;
        r.getCell(4).value = cause ?? '-';
        r.getCell(5).value = fix ?? '-';
        r.getCell(6).value = serviceType === 2 ? (estimateTime ? formatMinutesToThaiTime(parseFloat(String(estimateTime).replace(',', ''))) : '-') : '-';
        r.getCell(7).value = serviceType === 5 ? (estimateTime ? formatMinutesToThaiTime(parseFloat(String(estimateTime).replace(',', ''))) : '-') : '-';
        r.getCell(8).value = !isNaN(suspendMinutes) && suspendMinutes > 0 ? formatMinutesToThaiTime(suspendMinutes) : '-';
        r.getCell(9).value = owner ?? '-';

        r.getCell(1).alignment = { horizontal: 'center', vertical: 'middle' };
        [6, 7, 8].forEach(c => {
            r.getCell(c).alignment = { horizontal: 'center', vertical: 'middle' };
            r.getCell(c).numFmt = '0';
        });
        r.getCell(6).fill = bodyTimeRepairFill;
        r.getCell(7).fill = bodyMaintFill;
        r.getCell(8).fill = bodyWaitFill;
    });

    // เติมแถวว่างให้เหมือนฟอร์ม
    const MIN_BODY = 15;
    const total = Math.max(rows.length, MIN_BODY);
    for (let i = rows.length; i < total; i++) {
        const emptyRow = ws.getRow(startRow + i);
        emptyRow.height = 20;
        emptyRow.getCell(6).fill = bodyTimeRepairFill;
        emptyRow.getCell(7).fill = bodyMaintFill;
        emptyRow.getCell(8).fill = bodyWaitFill;
    }

    // เส้นกรอบรอบตาราง A5:I(last)
    const lastRow = startRow + total - 1;
    for (let r = 5; r <= lastRow; r++) {
        for (let c = 1; c <= 9; c++) {
            ws.getCell(r, c).border = {
                top: { style: 'thin' },
                left: { style: 'thin' },
                bottom: { style: 'thin' },
                right: { style: 'thin' },
            };
        }
    }

    enableWrapForBody(ws, startRow, lastRow, [2, 3, 4, 5, 9]);

    // เพิ่มข้อความ FM-MT-06,Rev.05 หลังจากแถวสุดท้าย 1 แถว
    const footerRow = lastRow + 2; // หลังจากแถวสุดท้าย 1 แถว
    const currentDate = dayjs().format('DD/MM/BBBB');
    // ws.getCell(`A${footerRow}`).value = `FM-MT-06,Rev.05, ${currentDate}`;
    ws.getCell(`A${footerRow}`).value = `FM-MT-06,Rev.05, 23/06/61`;
    ws.getCell(`A${footerRow}`).font = { size: 10 };
    ws.getCell(`A${footerRow}`).alignment = { horizontal: 'left', vertical: 'middle' };

    // เพิ่มข้อความพิมพ์โดยในแถวเดียวกัน ช่อง E-H
    const printDate = dayjs().format('DD/MM/BBBB');
    const printTime = dayjs().format('HH.mm');
    const userName = userInfo?.name || 'ผู้ใช้';
    const printText = `พิมพ์โดย ${userName}  วันที่พิมพ์ : ${printDate} เวลา ${printTime} น.`;

    ws.mergeCells(`F${footerRow}:I${footerRow}`);
    ws.getCell(`F${footerRow}`).value = printText;
    ws.getCell(`F${footerRow}`).font = { size: 10 };
    ws.getCell(`F${footerRow}`).alignment = { horizontal: 'left', vertical: 'middle' };

    // ตั้งค่าให้ข้อความชิดขอบซ้ายของช่อง F
    ws.getColumn('F').width = 12; // กำหนดความกว้างช่อง F
    ws.getCell(`F${footerRow}`).alignment = { horizontal: 'left', vertical: 'middle' };

    const filename = `ประวัติการซ่อมและบำรุงรักษา_${dayjs().format('YYYYMMDD_HHmmss')}.xlsx`;
    const buf = await wb.xlsx.writeBuffer();
    downloadBlob(buf, filename);
    onProgress?.('done');
}