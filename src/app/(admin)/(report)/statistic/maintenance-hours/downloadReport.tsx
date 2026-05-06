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

    repairCount?: number;
    suspendCount?: number;
    maintCount?: number;

    outsideRepairCount?: number;
    outsideSuspendCount?: number;
    outsideMaintCount?: number;

    outsideRepairMinutes?: number;
    outsideSuspendMinutes?: number;
    outsideMaintMinutes?: number;

    outsideRepairCost?: number;
    outsideMaintCost?: number;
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

const formatDurationCombined = (totalMinutes: number): string => {
    const roundedMins = Math.round(totalMinutes || 0);
    const days = Math.floor(roundedMins / (24 * 60));
    const rem = roundedMins % (24 * 60);
    const hours = Math.floor(rem / 60);
    const minutes = rem % 60;
    return `${days}วัน ${hours}ชม. ${minutes}น.`;
};

const formatCountTh = (n: number) => Math.round(Number.isFinite(n) ? n : 0).toLocaleString('th-TH');

const formatResponsibleMultiline = (text: string | undefined, dash: string): string => {
    const raw = (text ?? '').trim() || dash;
    if (raw === dash || !raw.includes(',')) return raw;
    const segments = raw.split(',').map((s) => s.trim()).filter(Boolean);
    if (segments.length <= 1) return raw;
    return segments.map((seg, i) => (i < segments.length - 1 ? `${seg},` : seg)).join('\n');
};

const formatBahtTh = (n: number) =>
    (Number.isFinite(n) ? n : 0).toLocaleString('th-TH', { minimumFractionDigits: 0, maximumFractionDigits: 2 });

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

        const columns = [
            { header: '', key: 'no', width: 6 },
            { header: '', key: 'registration', width: 22 },
            { header: '', key: 'number', width: 24 },
            { header: '', key: 'responsible', width: 24 },
            { header: '', key: 'type', width: 12 },
            { header: '', key: 'in_qty', width: 8 },
            { header: '', key: 'in_time', width: 16 },
            { header: '', key: 'ex_cnt', width: 10 },
            { header: '', key: 'ex_time', width: 16 },
            { header: '', key: 'ex_cost', width: 12 },
            { header: '', key: 'tot_cnt', width: 12 },
            { header: '', key: 'tot_time', width: 12 },
            { header: '', key: 'tot_cost', width: 12 },
            { header: '', key: 'remarks', width: 14 },
        ];

        ws.columns = columns.map(c => ({ header: '', key: c.key, width: c.width }));

        // Title Row
        safeMergeCells(ws, 'A1:N1');
        const titleCell = ws.getCell('A1');
        titleCell.value = 'รายงานสรุปชั่วโมงการซ่อม/บำรุงรักษาประจำเดือน (FM-MT-15)';
        titleCell.font = { bold: true, size: 16 };
        titleCell.alignment = { horizontal: 'center', vertical: 'middle' };

        // Meta (Month/Year)
        safeMergeCells(ws, 'A2:N2');
        const metaCell = ws.getCell('A2');
        metaCell.value = `ประจำเดือน: ${meta.month || '-'} ${meta.year || '-'}`;
        metaCell.font = { bold: true };
        metaCell.alignment = { horizontal: 'center', vertical: 'middle' };

        // Header Row 1 (2 rows header)
        const borderStyle = { top: { style: 'thin' as const }, left: { style: 'thin' as const }, bottom: { style: 'thin' as const }, right: { style: 'thin' as const } };
        const headerFill = { type: 'pattern' as const, pattern: 'solid' as const, fgColor: { argb: 'FFD9E2F3' } };
        const headerFont = { bold: true };
        const headerAlign = { horizontal: 'center' as const, vertical: 'middle' as const, wrapText: true };

        ws.getRow(3).height = 32;
        ws.getRow(4).height = 26;

        // Merged header cells (FM-MT-15)
        safeMergeCells(ws, 'A3:A4'); // ลำดับ
        safeMergeCells(ws, 'B3:B4'); // ทะเบียนรถ/เครื่องจักร
        safeMergeCells(ws, 'C3:C4'); // No.
        safeMergeCells(ws, 'D3:D4'); // ชื่อผู้รับผิดชอบ
        safeMergeCells(ws, 'E3:E4'); // ประเภท
        safeMergeCells(ws, 'F3:G3'); // ซ่อม/บำรุงรักษาภายใน
        safeMergeCells(ws, 'H3:J3'); // ซ่อม/บำรุงรักษาภายนอก
        safeMergeCells(ws, 'K3:M3'); // รวมซ่อมและบำรุงรักษาทั้งหมด
        safeMergeCells(ws, 'N3:N4'); // หมายเหตุ

        const headerCells = [
            { cell: 'A3', value: 'ลำดับ' },
            { cell: 'B3', value: 'ทะเบียนรถ/\nเครื่องจักร' },
            { cell: 'C3', value: 'No.' },
            { cell: 'D3', value: 'ชื่อผู้รับผิดชอบ' },
            { cell: 'E3', value: 'ประเภท' },
            { cell: 'F3', value: 'ซ่อม/บำรุงรักษาภายใน' },
            { cell: 'H3', value: 'ซ่อม/บำรุงรักษาภายนอก' },
            { cell: 'K3', value: 'รวมซ่อมและบำรุงรักษาทั้งหมด' },
            { cell: 'N3', value: 'หมายเหตุ' },
            { cell: 'F4', value: 'จำนวน' },
            { cell: 'G4', value: 'เวลา' },
            { cell: 'H4', value: 'จำนวนครั้ง' },
            { cell: 'I4', value: 'เวลา' },
            { cell: 'J4', value: 'ค่าใช้จ่าย (บาท)' },
            { cell: 'K4', value: 'จำนวนครั้ง' },
            { cell: 'L4', value: 'เวลา' },
            { cell: 'M4', value: 'ค่าใช้จ่าย (บาท)' },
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
            for (let col = 1; col <= 14; col++) {
                const cell = ws.getCell(row, col);
                if (!cell.border) cell.border = borderStyle;
                if (!cell.fill || !(cell.fill as any).fgColor) cell.fill = headerFill;
            }
        }

        let currentRow = 5;

        sections.forEach(section => {
            let sectionIdx = 0;
            // Section Title (orange background)
            safeMergeCells(ws, `A${currentRow}:N${currentRow}`);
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

                    const repairCount = Math.max(0, Number(ticket.repairCount ?? 0));
                    const suspendCount = Math.max(0, Number(ticket.suspendCount ?? 0));
                    const maintCount = Math.max(0, Number(ticket.maintCount ?? 0));

                    const outRepairCount = Math.max(0, Number(ticket.outsideRepairCount ?? 0));
                    const outSuspendCount = Math.max(0, Number(ticket.outsideSuspendCount ?? 0));
                    const outMaintCount = Math.max(0, Number(ticket.outsideMaintCount ?? 0));
                    
                    // Add 3 rows for each ticket
                    const dash = '-';
                    for (let i = 0; i < 3; i++) {
                        const row = ws.getRow(currentRow + i);
                        row.height = 22;
                        for (let j = 1; j <= 14; j++) {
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
                    ws.getCell(`B${baseRow}`).value = equipment.registration || dash;
                    ws.getCell(`B${baseRow}`).alignment = { vertical: 'top', horizontal: 'left', wrapText: true };
                    ws.getCell(`C${baseRow}`).value = equipment.number || dash;
                    ws.getCell(`C${baseRow}`).alignment = { vertical: 'top', horizontal: 'left', wrapText: true };
                    ws.getCell(`D${baseRow}`).value = formatResponsibleMultiline(ticket.repairStaffName, dash);
                    ws.getCell(`D${baseRow}`).font = { color: { argb: 'FF2563EB' } };
                    ws.getCell(`D${baseRow}`).alignment = { vertical: 'top', horizontal: 'left', wrapText: true };
                    const repairTimeStr = (ticket.totalMinutes || 0) > 0 ? formatDuration(ticket.totalMinutes || 0) : dash;
                    const suspendTimeStr = (ticket.totalYMinutes || 0) > 0 ? formatDuration(ticket.totalYMinutes || 0) : dash;
                    const maintTimeStr = (ticket.totalG2Minutes || 0) > 0 ? formatDuration(ticket.totalG2Minutes || 0) : dash;

                    const outRepairTimeStr = (ticket.outsideRepairMinutes || 0) > 0 ? formatDuration(ticket.outsideRepairMinutes || 0) : dash;
                    const outSuspendTimeStr = (ticket.outsideSuspendMinutes || 0) > 0 ? formatDuration(ticket.outsideSuspendMinutes || 0) : dash;
                    const outMaintTimeStr = (ticket.outsideMaintMinutes || 0) > 0 ? formatDuration(ticket.outsideMaintMinutes || 0) : dash;

                    const outRepairCost = Number(ticket.outsideRepairCost ?? 0);
                    const outMaintCost = Number(ticket.outsideMaintCost ?? 0);
                    const outRepairCostDisplay = outRepairCost > 0 ? formatBahtTh(outRepairCost) : dash;
                    const outMaintCostDisplay = outMaintCost > 0 ? formatBahtTh(outMaintCost) : dash;

                    const ticketTotalCount =
                        repairCount + suspendCount + maintCount +
                        outRepairCount + outSuspendCount + outMaintCount;
                    const ticketTotalMinutes =
                        (ticket.totalMinutes || 0) +
                        (ticket.totalYMinutes || 0) +
                        (ticket.totalG2Minutes || 0) +
                        (ticket.outsideRepairMinutes || 0) +
                        (ticket.outsideSuspendMinutes || 0) +
                        (ticket.outsideMaintMinutes || 0);
                    const totalTimeDisplay = formatDurationCombined(ticketTotalMinutes);
                    const costDisplay = formatBahtTh(outRepairCost + outMaintCost);

                    // Row 1: Repair (Green)
                    ws.getCell(`E${baseRow}`).value = 'งานซ่อม';
                    ws.getCell(`E${baseRow}`).fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: 'FF16A34A' } };
                    ws.getCell(`E${baseRow}`).font = { color: { argb: 'FFFFFFFF' }, bold: true };
                    ws.getCell(`F${baseRow}`).value = repairCount > 0 ? formatCountTh(repairCount) : dash;
                    ws.getCell(`F${baseRow}`).fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: 'FFE2EFDA' } };
                    ws.getCell(`G${baseRow}`).value = repairTimeStr;
                    ws.getCell(`G${baseRow}`).fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: 'FFE2EFDA' } };
                    ws.getCell(`H${baseRow}`).value = outRepairCount > 0 ? formatCountTh(outRepairCount) : dash;
                    ws.getCell(`I${baseRow}`).value = outRepairTimeStr;
                    ws.getCell(`J${baseRow}`).value = outRepairCostDisplay;
                    ['H', 'I', 'J'].forEach((col) => {
                        ws.getCell(`${col}${baseRow}`).fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: 'FFE2EFDA' } };
                    });

                    // Row 2: Pending (Yellow)
                    ws.getCell(`E${baseRow + 1}`).value = 'รออะไหล่';
                    ws.getCell(`E${baseRow + 1}`).fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: 'FFFDFF00' } };
                    ws.getCell(`E${baseRow + 1}`).font = { color: { argb: 'FF000000' }, bold: true };
                    ws.getCell(`F${baseRow + 1}`).value = suspendCount > 0 ? formatCountTh(suspendCount) : dash;
                    ws.getCell(`F${baseRow + 1}`).fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: 'FFFFF2CC' } };
                    ws.getCell(`G${baseRow + 1}`).value = suspendTimeStr;
                    ws.getCell(`G${baseRow + 1}`).fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: 'FFFFF2CC' } };
                    ws.getCell(`H${baseRow + 1}`).value = outSuspendCount > 0 ? formatCountTh(outSuspendCount) : dash;
                    ws.getCell(`I${baseRow + 1}`).value = outSuspendTimeStr;
                    ws.getCell(`J${baseRow + 1}`).value = dash;
                    ['H', 'I', 'J'].forEach((col) => {
                        ws.getCell(`${col}${baseRow + 1}`).fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: 'FFFFF2CC' } };
                    });

                    // Row 3: Maintenance (Gray)
                    ws.getCell(`E${baseRow + 2}`).value = 'บำรุงรักษา';
                    ws.getCell(`E${baseRow + 2}`).fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: 'FF808080' } };
                    ws.getCell(`E${baseRow + 2}`).font = { color: { argb: 'FFFFFFFF' }, bold: true };
                    ws.getCell(`F${baseRow + 2}`).value = maintCount > 0 ? formatCountTh(maintCount) : dash;
                    ws.getCell(`F${baseRow + 2}`).fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: 'FFF2F2F2' } };
                    ws.getCell(`G${baseRow + 2}`).value = maintTimeStr;
                    ws.getCell(`G${baseRow + 2}`).fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: 'FFF2F2F2' } };
                    ws.getCell(`H${baseRow + 2}`).value = outMaintCount > 0 ? formatCountTh(outMaintCount) : dash;
                    ws.getCell(`I${baseRow + 2}`).value = outMaintTimeStr;
                    ws.getCell(`J${baseRow + 2}`).value = outMaintCostDisplay;
                    ['H', 'I', 'J'].forEach((col) => {
                        ws.getCell(`${col}${baseRow + 2}`).fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: 'FFF2F2F2' } };
                    });

                    // รวม: แต่ละคอลัมน์ merge แนวตั้ง 3 แถว แสดงค่ารวม
                    const mergedTotAlign = { horizontal: 'center' as const, vertical: 'middle' as const, wrapText: true };
                    safeMergeCells(ws, `K${baseRow}:K${baseRow + 2}`);
                    const kTot = ws.getCell(`K${baseRow}`);
                    kTot.value = formatCountTh(ticketTotalCount);
                    kTot.fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: 'FFFFFFFF' } };
                    kTot.alignment = mergedTotAlign;
                    kTot.border = borderStyle;

                    safeMergeCells(ws, `L${baseRow}:L${baseRow + 2}`);
                    const lTot = ws.getCell(`L${baseRow}`);
                    lTot.value = totalTimeDisplay;
                    lTot.fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: 'FFFFFFFF' } };
                    lTot.alignment = mergedTotAlign;
                    lTot.border = borderStyle;

                    safeMergeCells(ws, `M${baseRow}:M${baseRow + 2}`);
                    const mTot = ws.getCell(`M${baseRow}`);
                    mTot.value = costDisplay;
                    mTot.fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: 'FFFFFFFF' } };
                    mTot.alignment = mergedTotAlign;
                    mTot.border = borderStyle;

                    safeMergeCells(ws, `N${baseRow}:N${baseRow + 2}`);
                    const remarkBlock = ws.getCell(`N${baseRow}`);
                    remarkBlock.value = '';
                    remarkBlock.fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: 'FFFFFFFF' } };
                    remarkBlock.alignment = { horizontal: 'center', vertical: 'middle', wrapText: true };
                    remarkBlock.border = borderStyle;

                    [baseRow, baseRow + 1, baseRow + 2].forEach((r) => {
                        ws.getRow(r).height = 26;
                    });

                    currentRow += 3;
                });
            });
        });

        // Footer
        currentRow++;
        ws.getCell(`A${currentRow}`).value = `พิมพ์โดย ${userInfo?.name || 'ผู้ใช้'} วันที่พิมพ์ : ${dayjs().format('DD/MM/YYYY')} เวลา ${dayjs().format('HH:mm')} น.`;
        safeMergeCells(ws, `A${currentRow}:N${currentRow}`);

        // Write and Download
        const buffer = await workbook.xlsx.writeBuffer();
        const firstMonth = meta.month || 'report';
        downloadBlob(buffer, `รายงานสรุปชั่วโมงการซ่อม_${firstMonth}_${meta.year || ''}.xlsx`);

    } catch (error) {
        console.error('Excel Export Error:', error);
        alert('เกิดข้อผิดพลาดในการสร้างไฟล์ Excel');
    }
}
