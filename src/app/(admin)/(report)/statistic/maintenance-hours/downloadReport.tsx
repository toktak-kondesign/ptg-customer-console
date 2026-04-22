'use client';

import ExcelJS from 'exceljs';
import dayjs from 'dayjs';

export type ServiceReq = {
    serviceReq_id: string;
    serviceType_id: number;
    assigned_date: string;
    finish_date: string;
    reporterName?: string;
    department?: string;
    problem_detail?: string;
    repairStaffName?: string;
    score?: number | string;
    assessmentStar?: number;
    solution_detail?: string;
    repairStartDate?: string;
    repairEndDate?: string;
    suspendStartDate?: string;
    suspendEndDate?: string;
    maintStartDate?: string;
    maintEndDate?: string;
    totalTimeStr?: string;
    totalMinutes?: number;
    totalYMinutes?: number;
    totalG2Minutes?: number;
};

export type EquipmentData = {
    id: string;
    registration: string;
    number: string;
    serviceReqs: ServiceReq[];
};

export type MaintenanceSection = {
    title: string;
    vehicles: EquipmentData[];
};

export type MaintenanceMeta = {
    month?: string;
    year?: string;
    monthYear?: string;
};

export type UserInfo = {
    name?: string;
};

export const formatDuration = (totalMinutes: number): string => {
    if (!totalMinutes || isNaN(totalMinutes)) return '-';
    
    const roundedMins = Math.round(totalMinutes);
    const days = Math.floor(roundedMins / (24 * 60));
    const remainingMinutesAfterDays = roundedMins % (24 * 60);
    const hours = Math.floor(remainingMinutesAfterDays / 60);
    const minutes = remainingMinutesAfterDays % 60;
    
    return `${days}วัน ${hours}ชม. ${minutes}น.`;
};

const safeMergeCells = (ws: any, range: string) => {
    try {
        ws.mergeCells(range);
        return true;
    } catch (error) {
        return false;
    }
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
        document.body.appendChild(a);
        a.click();
        document.body.removeChild(a);
        setTimeout(() => URL.revokeObjectURL(url), 500);
    } catch (error) {
        console.error('Error in downloadBlob:', error);
        throw error;
    }
}

export async function downloadExcel(
    sections: MaintenanceSection[],
    meta: MaintenanceMeta = {},
    onProgress?: (msg: string) => void,
    userInfo?: UserInfo
) {
    try {
        const workbook = new ExcelJS.Workbook();
        const ws = workbook.addWorksheet('FM-MT-15');

        // Columns: ที่ | ทะเบียนรถ/เครื่องจักร | No. | ชื่อผู้รับผิดชอบ | ประเภท | จำนวน | เวลา | หมายเหตุ
        const columns = [
            { header: 'ที่', key: 'no', width: 8 },
            { header: 'ทะเบียนรถ/เครื่องจักร', key: 'registration', width: 20 },
            { header: 'No.', key: 'number', width: 25 },
            { header: 'ชื่อผู้รับผิดชอบ', key: 'responsible', width: 22 },
            { header: 'ประเภท', key: 'type', width: 14 },
            { header: 'จำนวน', key: 'count', width: 10 },
            { header: 'เวลา', key: 'time', width: 20 },
            { header: 'หมายเหตุ', key: 'remarks', width: 25 }
        ];

        ws.columns = columns.map(c => ({ header: '', key: c.key, width: c.width }));

        // Title Row
        safeMergeCells(ws, 'A1:H1');
        const titleCell = ws.getCell('A1');
        titleCell.value = 'รายงานสรุปชั่วโมงการซ่อม/บำรุงรักษาประจำเดือน (FM-MT-15)';
        titleCell.font = { bold: true, size: 16 };
        titleCell.alignment = { horizontal: 'center', vertical: 'middle' };

        // Meta (Month/Year)
        safeMergeCells(ws, 'A2:H2');
        const metaCell = ws.getCell('A2');
        metaCell.value = `ประจำเดือน: ${meta.month || '-'} ${meta.year || '-'}`;
        metaCell.font = { bold: true };
        metaCell.alignment = { horizontal: 'center', vertical: 'middle' };

        // Header Row 1 (2 rows header)
        const borderStyle = { top: { style: 'thin' as const }, left: { style: 'thin' as const }, bottom: { style: 'thin' as const }, right: { style: 'thin' as const } };
        const headerFill = { type: 'pattern' as const, pattern: 'solid' as const, fgColor: { argb: 'FFF2F2F2' } };
        const headerFont = { bold: true };
        const headerAlign = { horizontal: 'center' as const, vertical: 'middle' as const, wrapText: true };

        // Row 3: ที่(rowspan2) | ทะเบียนรถ/เครื่องจักร(rowspan2) | No.(rowspan2) | ชื่อผู้รับผิดชอบ(rowspan2) | รายการ(colspan3) | หมายเหตุ(rowspan2)
        ws.getRow(3).height = 30;
        ws.getRow(4).height = 25;

        // Merged header cells
        safeMergeCells(ws, 'A3:A4'); // ที่
        safeMergeCells(ws, 'B3:B4'); // ทะเบียนรถ/เครื่องจักร
        safeMergeCells(ws, 'C3:C4'); // No.
        safeMergeCells(ws, 'D3:D4'); // ชื่อผู้รับผิดชอบ
        safeMergeCells(ws, 'E3:G3'); // รายการ (colspan 3)
        safeMergeCells(ws, 'H3:H4'); // หมายเหตุ

        // Set header values
        const headerCells = [
            { cell: 'A3', value: 'ที่' },
            { cell: 'B3', value: 'ทะเบียนรถ/\nเครื่องจักร' },
            { cell: 'C3', value: 'No.' },
            { cell: 'D3', value: 'ชื่อผู้รับผิดชอบ' },
            { cell: 'E3', value: 'รายการ' },
            { cell: 'E4', value: 'ประเภท' },
            { cell: 'F4', value: 'จำนวน' },
            { cell: 'G4', value: 'เวลา' },
            { cell: 'H3', value: 'หมายเหตุ' }
        ];

        headerCells.forEach(({ cell, value }) => {
            const c = ws.getCell(cell);
            c.value = value;
            c.font = headerFont;
            c.alignment = headerAlign;
            c.fill = headerFill;
            c.border = borderStyle;
        });

        // Apply borders to all header cells in rows 3-4
        for (let row = 3; row <= 4; row++) {
            for (let col = 1; col <= 8; col++) {
                const cell = ws.getCell(row, col);
                if (!cell.border) cell.border = borderStyle;
                if (!cell.fill || !(cell.fill as any).fgColor) cell.fill = headerFill;
            }
        }

        let currentRow = 5;

        sections.forEach(section => {
            let sectionIdx = 0;
            // Section Title (orange background)
            safeMergeCells(ws, `A${currentRow}:H${currentRow}`);
            const sectionCell = ws.getCell(`A${currentRow}`);
            sectionCell.value = section.title;
            sectionCell.font = { bold: true };
            sectionCell.fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: 'FFFFE699' } };
            sectionCell.border = borderStyle;
            sectionCell.alignment = { horizontal: 'left', vertical: 'middle' };
            currentRow++;

            section.vehicles.forEach((equipment) => {
                equipment.serviceReqs.forEach((ticket) => {
                    sectionIdx++;
                    const baseRow = currentRow;

                    const repairCount = (ticket.totalMinutes || 0) > 0 ?
                        (ticket.score && ticket.score !== '-' ? Number(ticket.score) : 1) : 0;
                    const suspendCount = (ticket.totalYMinutes || 0) > 0 ? 1 : 0;
                    const maintCount = (ticket.totalG2Minutes || 0) > 0 ? 1 : 0;
                    
                    // Add 3 rows for each ticket
                    for (let i = 0; i < 3; i++) {
                        const row = ws.getRow(currentRow + i);
                        row.height = 22;
                        for (let j = 1; j <= 8; j++) {
                            const cell = row.getCell(j);
                            cell.border = borderStyle;
                            cell.alignment = { vertical: 'top', horizontal: 'center' };
                        }
                    }

                    // Merged Columns (A-D) - Across the 3 status rows
                    ['A', 'B', 'C', 'D'].forEach(col => {
                        safeMergeCells(ws, `${col}${baseRow}:${col}${baseRow + 2}`);
                    });

                    // Set Main Ticket Data
                    ws.getCell(`A${baseRow}`).value = sectionIdx;
                    ws.getCell(`B${baseRow}`).value = equipment.registration || '-';
                    ws.getCell(`B${baseRow}`).alignment = { vertical: 'top', horizontal: 'left', wrapText: true };
                    ws.getCell(`C${baseRow}`).value = equipment.number || '-';
                    ws.getCell(`C${baseRow}`).alignment = { vertical: 'top', horizontal: 'left', wrapText: true };
                    ws.getCell(`D${baseRow}`).value = ticket.repairStaffName || '-';
                    ws.getCell(`D${baseRow}`).font = { color: { argb: 'FF2563EB' } };
                    ws.getCell(`D${baseRow}`).alignment = { vertical: 'top', horizontal: 'left', wrapText: true };
                    ws.getCell(`H${baseRow}`).alignment = { vertical: 'top', horizontal: 'left', wrapText: true };

                    // Row 1: Repair (Green)
                    ws.getCell(`E${baseRow}`).value = 'งานซ่อม';
                    ws.getCell(`E${baseRow}`).fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: 'FF16A34A' } };
                    ws.getCell(`E${baseRow}`).font = { color: { argb: 'FFFFFFFF' }, bold: true };
                    ws.getCell(`F${baseRow}`).value = repairCount;
                    ws.getCell(`F${baseRow}`).fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: 'FFE2EFDA' } };
                    ws.getCell(`G${baseRow}`).value = (ticket.totalMinutes || 0) > 0 ? formatDuration(ticket.totalMinutes || 0) : '-';
                    ws.getCell(`G${baseRow}`).fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: 'FFE2EFDA' } };
                    ws.getCell(`H${baseRow}`).fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: 'FFE2EFDA' } };

                    // Row 2: Pending (Yellow)
                    ws.getCell(`E${baseRow + 1}`).value = 'รออะไหล่';
                    ws.getCell(`E${baseRow + 1}`).fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: 'FFFDFF00' } };
                    ws.getCell(`E${baseRow + 1}`).font = { color: { argb: 'FF000000' }, bold: true };
                    ws.getCell(`F${baseRow + 1}`).value = suspendCount;
                    ws.getCell(`F${baseRow + 1}`).fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: 'FFFFF2CC' } };
                    ws.getCell(`G${baseRow + 1}`).value = (ticket.totalYMinutes || 0) > 0 ? formatDuration(ticket.totalYMinutes || 0) : '-';
                    ws.getCell(`G${baseRow + 1}`).fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: 'FFFFF2CC' } };
                    ws.getCell(`H${baseRow + 1}`).fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: 'FFFFF2CC' } };

                    // Row 3: Maintenance (Gray)
                    ws.getCell(`E${baseRow + 2}`).value = 'บำรุงรักษา';
                    ws.getCell(`E${baseRow + 2}`).fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: 'FF808080' } };
                    ws.getCell(`E${baseRow + 2}`).font = { color: { argb: 'FFFFFFFF' }, bold: true };
                    ws.getCell(`F${baseRow + 2}`).value = maintCount;
                    ws.getCell(`F${baseRow + 2}`).fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: 'FFF2F2F2' } };
                    ws.getCell(`G${baseRow + 2}`).value = (ticket.totalG2Minutes || 0) > 0 ? formatDuration(ticket.totalG2Minutes || 0) : '-';
                    ws.getCell(`G${baseRow + 2}`).fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: 'FFF2F2F2' } };
                    ws.getCell(`H${baseRow + 2}`).fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: 'FFF2F2F2' } };

                    currentRow += 3;
                });
            });
        });

        // Footer
        currentRow++;
        ws.getCell(`A${currentRow}`).value = `พิมพ์โดย ${userInfo?.name || 'ผู้ใช้'} วันที่พิมพ์ : ${dayjs().format('DD/MM/YYYY')} เวลา ${dayjs().format('HH:mm')} น.`;
        safeMergeCells(ws, `A${currentRow}:H${currentRow}`);

        // Write and Download
        const buffer = await workbook.xlsx.writeBuffer();
        const firstMonth = meta.month || 'report';
        downloadBlob(buffer, `รายงานสรุปชั่วโมงการซ่อม_${firstMonth}_${meta.year || ''}.xlsx`);

    } catch (error) {
        console.error('Excel Export Error:', error);
        alert('เกิดข้อผิดพลาดในการสร้างไฟล์ Excel');
    }
}
