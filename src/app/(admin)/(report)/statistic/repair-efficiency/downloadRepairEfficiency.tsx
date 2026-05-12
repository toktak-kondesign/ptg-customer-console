'use client';

import ExcelJS from 'exceljs';
import dayjs from 'dayjs';
import buddhistEra from 'dayjs/plugin/buddhistEra';
import 'dayjs/locale/th';
import { RowData } from './DataTableRepairEfficiency';

dayjs.extend(buddhistEra);
dayjs.locale('th');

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

function monthlyCategoryAgg(row: RowData) {
    const pm = row.subRows[0];
    const fx = row.subRows[1];
    const catTotal = (pm?.total ?? 0) + (fx?.total ?? 0);
    const catCompleted = (pm?.completed ?? 0) + (fx?.completed ?? 0);
    const catPending = Math.max(0, catTotal - catCompleted);
    const catKpi = catTotal > 0 ? (catCompleted / catTotal) * 100 : 0;
    return { pm, fx, catTotal, catCompleted, catPending, catKpi };
}

function resolveMonthDisplay(filters: any): string {
    if (filters?.monthDisplay) return String(filters.monthDisplay);
    if (filters?.month) {
        const parsed = dayjs(String(filters.month), 'YYYY-MM', true);
        if (parsed.isValid()) return parsed.format('MMMM BBBB');
    }
    return '-';
}

async function downloadRepairEfficiencyMonthly(
    data: RowData[],
    meta: { activeTab: string; filters: any },
    userInfo?: { name?: string }
): Promise<void> {
    const workbook = new ExcelJS.Workbook();
    const ws = workbook.addWorksheet('ประสิทธิภาพการซ่อม');

    ws.views = [{ state: 'frozen', ySplit: 3 }];

    const lastCol = 'H';
    const headerFill = { type: 'pattern' as const, pattern: 'solid' as const, fgColor: { argb: 'FFFFE599' } };
    const footerFill = { type: 'pattern' as const, pattern: 'solid' as const, fgColor: { argb: 'FFFCE4D6' } };
    const cellBorderStyle: any = {
        top: { style: 'thin' },
        left: { style: 'thin' },
        bottom: { style: 'thin' },
        right: { style: 'thin' },
    };

    ws.mergeCells(`A1:${lastCol}1`);
    ws.getCell('A1').value = 'สรุปประสิทธิภาพการซ่อมและการบำรุงรักษา';
    ws.getCell('A1').font = { bold: true, size: 16 };
    ws.getCell('A1').alignment = { horizontal: 'center', vertical: 'middle' };

    ws.mergeCells(`A2:${lastCol}2`);
    ws.getCell('A2').value = `ประจำเดือน/ปี ${resolveMonthDisplay(meta.filters)}`;
    ws.getCell('A2').font = { bold: true, size: 12 };
    ws.getCell('A2').alignment = { horizontal: 'center', vertical: 'middle' };

    const hdrRow = 3;
    const heads = ['ลำดับ', 'ประเภทงานซ่อม', 'ประเภท', 'จำนวน', 'รวมทั้งหมด', 'ปิดงานแล้ว', 'ค้าง', 'KPI'];
    heads.forEach((label, i) => {
        const cell = ws.getCell(hdrRow, i + 1);
        cell.value = label;
        cell.font = { bold: true, size: 10 };
        cell.alignment = { horizontal: 'center', vertical: 'middle', wrapText: true };
        cell.fill = headerFill;
        cell.border = cellBorderStyle;
    });

    let r = 4;
    data.forEach((row) => {
        const { pm, fx, catTotal, catCompleted, catPending, catKpi } = monthlyCategoryAgg(row);

        ws.mergeCells(`A${r}:A${r + 1}`);
        ws.mergeCells(`B${r}:B${r + 1}`);
        ws.mergeCells(`E${r}:E${r + 1}`);
        ws.mergeCells(`F${r}:F${r + 1}`);
        ws.mergeCells(`G${r}:G${r + 1}`);
        ws.mergeCells(`H${r}:H${r + 1}`);

        ws.getCell(`A${r}`).value = row.id;
        ws.getCell(`B${r}`).value = row.title;
        ws.getCell(`E${r}`).value = catTotal;
        ws.getCell(`F${r}`).value = catCompleted;
        ws.getCell(`G${r}`).value = catPending;
        ws.getCell(`H${r}`).value = Number(catKpi.toFixed(2));
        ws.getCell(`H${r}`).numFmt = '0.00';

        [`A${r}`, `B${r}`, `E${r}`, `F${r}`, `G${r}`, `H${r}`].forEach((addr) => {
            const c = ws.getCell(addr);
            c.border = cellBorderStyle;
            c.alignment = { horizontal: 'center', vertical: 'middle', wrapText: true };
        });
        ws.getCell(`B${r}`).alignment = { horizontal: 'left', vertical: 'middle', wrapText: true };

        ws.getCell(`C${r}`).value = 'PM';
        ws.getCell(`C${r}`).fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: 'FF808080' } };
        ws.getCell(`C${r}`).font = { bold: true, color: { argb: 'FFFFFFFF' } };
        ws.getCell(`C${r}`).alignment = { horizontal: 'center', vertical: 'middle' };
        ws.getCell(`C${r}`).border = cellBorderStyle;

        ws.getCell(`D${r}`).value = pm?.newWork ?? 0;
        ws.getCell(`D${r}`).alignment = { horizontal: 'center', vertical: 'middle' };
        ws.getCell(`D${r}`).border = cellBorderStyle;

        ws.getCell(`C${r + 1}`).value = 'การซ่อม';
        ws.getCell(`C${r + 1}`).fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: 'FF16A34A' } };
        ws.getCell(`C${r + 1}`).font = { bold: true, color: { argb: 'FFFFFFFF' } };
        ws.getCell(`C${r + 1}`).alignment = { horizontal: 'center', vertical: 'middle' };
        ws.getCell(`C${r + 1}`).border = cellBorderStyle;

        ws.getCell(`D${r + 1}`).value = fx?.newWork ?? 0;
        ws.getCell(`D${r + 1}`).alignment = { horizontal: 'center', vertical: 'middle' };
        ws.getCell(`D${r + 1}`).border = cellBorderStyle;

        r += 2;
    });

    let sumPmAmount = 0;
    let sumFxAmount = 0;
    let grandTotal = 0;
    let grandCompleted = 0;
    data.forEach((row) => {
        const { pm, fx } = monthlyCategoryAgg(row);
        sumPmAmount += pm?.newWork ?? 0;
        sumFxAmount += fx?.newWork ?? 0;
        grandTotal += (pm?.total ?? 0) + (fx?.total ?? 0);
        grandCompleted += (pm?.completed ?? 0) + (fx?.completed ?? 0);
    });
    const grandPending = Math.max(0, grandTotal - grandCompleted);
    const grandKpi = grandTotal > 0 ? (grandCompleted / grandTotal) * 100 : 0;

    ws.mergeCells(`A${r}:B${r + 1}`);
    ws.mergeCells(`E${r}:E${r + 1}`);
    ws.mergeCells(`F${r}:F${r + 1}`);
    ws.mergeCells(`G${r}:G${r + 1}`);
    ws.mergeCells(`H${r}:H${r + 1}`);

    ws.getCell(`A${r}`).value = 'รวม';
    ws.getCell(`A${r}`).alignment = { horizontal: 'right', vertical: 'middle' };
    ws.getCell(`A${r}`).font = { bold: true };
    ws.getCell(`A${r}`).fill = footerFill;
    ws.getCell(`A${r}`).border = cellBorderStyle;

    ws.getCell(`E${r}`).value = grandTotal;
    ws.getCell(`F${r}`).value = grandCompleted;
    ws.getCell(`G${r}`).value = grandPending;
    ws.getCell(`H${r}`).value = Number(grandKpi.toFixed(2));
    ws.getCell(`H${r}`).numFmt = '0.00';

    [`E${r}`, `F${r}`, `G${r}`, `H${r}`].forEach((addr) => {
        const c = ws.getCell(addr);
        c.font = { bold: true };
        c.alignment = { horizontal: 'center', vertical: 'middle' };
        c.fill = footerFill;
        c.border = cellBorderStyle;
    });

    ws.getCell(`C${r}`).value = 'PM';
    ws.getCell(`C${r}`).fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: 'FF808080' } };
    ws.getCell(`C${r}`).font = { bold: true, color: { argb: 'FFFFFFFF' } };
    ws.getCell(`C${r}`).alignment = { horizontal: 'center', vertical: 'middle' };
    ws.getCell(`C${r}`).border = cellBorderStyle;

    ws.getCell(`D${r}`).value = sumPmAmount;
    ws.getCell(`D${r}`).font = { bold: true };
    ws.getCell(`D${r}`).alignment = { horizontal: 'center', vertical: 'middle' };
    ws.getCell(`D${r}`).fill = footerFill;
    ws.getCell(`D${r}`).border = cellBorderStyle;

    ws.getCell(`C${r + 1}`).value = 'การซ่อม';
    ws.getCell(`C${r + 1}`).fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: 'FF16A34A' } };
    ws.getCell(`C${r + 1}`).font = { bold: true, color: { argb: 'FFFFFFFF' } };
    ws.getCell(`C${r + 1}`).alignment = { horizontal: 'center', vertical: 'middle' };
    ws.getCell(`C${r + 1}`).border = cellBorderStyle;

    ws.getCell(`D${r + 1}`).value = sumFxAmount;
    ws.getCell(`D${r + 1}`).font = { bold: true };
    ws.getCell(`D${r + 1}`).alignment = { horizontal: 'center', vertical: 'middle' };
    ws.getCell(`D${r + 1}`).fill = footerFill;
    ws.getCell(`D${r + 1}`).border = cellBorderStyle;

    const footerRow = r + 3;
    ws.mergeCells(`A${footerRow}:H${footerRow}`);
    const userName = userInfo?.name || 'ผู้ใช้';
    const dateStr = dayjs().format('DD/MM/YYYY');
    const timeStr = dayjs().format('HH:mm');
    ws.getCell(`A${footerRow}`).value = `พิมพ์โดย ${userName} วันที่พิมพ์ : ${dateStr} เวลา ${timeStr} น.`;
    ws.getCell(`A${footerRow}`).font = { size: 10, italic: true };
    ws.getCell(`A${footerRow}`).alignment = { horizontal: 'right' };

    ws.columns = [
        { key: 'A', width: 8 },
        { key: 'B', width: 42 },
        { key: 'C', width: 12 },
        { key: 'D', width: 12 },
        { key: 'E', width: 14 },
        { key: 'F', width: 14 },
        { key: 'G', width: 12 },
        { key: 'H', width: 10 },
    ];

    const buffer = await workbook.xlsx.writeBuffer();
    const filename = `รายงานประสิทธิภาพการซ่อม_${meta.activeTab}_${dayjs().format('YYYYMMDD')}.xlsx`;
    downloadBlob(buffer, filename);
}

export async function downloadRepairEfficiencyReport(
    data: RowData[],
    meta: { activeTab: string; filters: any },
    userInfo?: { name?: string }
): Promise<void> {
    if (meta.activeTab === 'monthly') {
        await downloadRepairEfficiencyMonthly(data, meta, userInfo);
        return;
    }

    const workbook = new ExcelJS.Workbook();
    const ws = workbook.addWorksheet('ประสิทธิภาพการซ่อม');

    // Freeze headers (now 4 rows)
    ws.views = [{
        state: 'frozen',
        ySplit: 4
    }];

    const allColumns = ['A', 'B', 'C', 'D', 'E', 'F', 'G', 'H', 'I', 'J', 'K', 'L', 'M', 'N', 'O', 'P'];
    const columnWidths = [
        { key: 'A', width: 8 },  // ลำดับ
        { key: 'B', width: 45 }, // ประเภทงานซ่อม
        { key: 'C', width: 12 }, // ประเภท
        { key: 'D', width: 12 }, // ยอดยกมา
        { key: 'E', width: 15 }, // ใบงานใหม่
        { key: 'F', width: 12 }, // รวมทั้งหมด
        { key: 'G', width: 15 }, // รออนุมัติ
        { key: 'H', width: 15 }, // รอมอบหมาย
        { key: 'I', width: 15 }, // อยู่ระหว่างดำเนินการ
        { key: 'J', width: 12 }, // พักใบงาน
        { key: 'K', width: 10 }, // คืนงาน
        { key: 'L', width: 10 }, // ยกเลิก
        { key: 'M', width: 12 }, // ส่งซ่อมนอก
        { key: 'N', width: 15 }, // เสร็จสิ้น
        { key: 'O', width: 12 }, // ยอดยกไป
        { key: 'P', width: 10 }, // KPI
    ];

    ws.columns = columnWidths;

    const lastColumn = allColumns[allColumns.length - 1];

    // ===== หัวรายงาน =====
    // แถวที่ 1: ชื่อรายงาน
    ws.mergeCells(`A1:${lastColumn}1`);
    const title = ws.getCell('A1');
    title.value = 'รายงานประสิทธิภาพการซ่อมและการบำรุงรักษา';
    title.font = { bold: true, size: 16 };
    title.alignment = { horizontal: 'center', vertical: 'middle' };
    ws.getRow(1).height = 30;

    // แถวที่ 2: แสดงวันที่/เดือน/ปี
    ws.mergeCells(`A2:${lastColumn}2`);
    const periodCell = ws.getCell('A2');
    let periodText = '';
    if (meta.activeTab === 'daily') periodText = `ประจำวันที่ ${meta.filters.dateDisplay || '-'}`;
    else if (meta.activeTab === 'monthly') periodText = `ประจำเดือน ${meta.filters.monthDisplay || '-'}`;
    
    periodCell.value = periodText;
    periodCell.font = { bold: true, size: 12 };
    periodCell.alignment = { horizontal: 'center', vertical: 'middle' };
    ws.getRow(2).height = 25;

    // สไตล์สำหรับ Header
    const headerStyle: any = {
        font: { bold: true, size: 10 },
        alignment: { horizontal: 'center', vertical: 'middle', wrapText: true },
        fill: {
            type: 'pattern',
            pattern: 'solid',
            fgColor: { argb: 'FFFFE599' } // สีเหลือง #fee599
        },
        border: {
            top: { style: 'thin' },
            left: { style: 'thin' },
            bottom: { style: 'thin' },
            right: { style: 'thin' }
        }
    };

    // Header Row 1 (กลายเป็นแถว 3-4 แทน 2-3)
    ws.mergeCells('A3:A4');
    ws.getCell('A3').value = 'ลำดับ';
    Object.assign(ws.getCell('A3'), headerStyle);

    ws.mergeCells('B3:B4');
    ws.getCell('B3').value = 'ประเภทงานซ่อม';
    Object.assign(ws.getCell('B3'), headerStyle);

    ws.mergeCells('C3:C4');
    ws.getCell('C3').value = 'ประเภท';
    Object.assign(ws.getCell('C3'), headerStyle);

    ws.mergeCells('D3:D4');
    ws.getCell('D3').value = 'ยอดยกมา';
    Object.assign(ws.getCell('D3'), headerStyle);

    ws.mergeCells('E3:E4');
    const newWorkLabel = meta.activeTab === 'daily' ? 'ใบงานใหม่วันนี้' : 'ใบงานใหม่เดือนนี้';
    ws.getCell('E3').value = newWorkLabel;
    Object.assign(ws.getCell('E3'), headerStyle);

    ws.mergeCells('F3:F4');
    ws.getCell('F3').value = 'รวมทั้งหมด';
    Object.assign(ws.getCell('F3'), headerStyle);

    ws.mergeCells('G3:N3');
    ws.getCell('G3').value = 'สถานะดำเนินการ';
    Object.assign(ws.getCell('G3'), headerStyle);

    ws.mergeCells('O3:O4');
    ws.getCell('O3').value = 'ยอดยกไป';
    Object.assign(ws.getCell('O3'), headerStyle);

    ws.mergeCells('P3:P4');
    ws.getCell('P3').value = 'KPI';
    Object.assign(ws.getCell('P3'), headerStyle);

    // Header Row 2 (กลายเป็นแถว 4)
    const subHeaders = [
        { cell: 'G4', value: 'รออนุมัติเปิดใบแจ้งซ่อม' },
        { cell: 'H4', value: 'รอมอบหมายงานช่าง' },
        { cell: 'I4', value: 'อยู่ระหว่างดำเนินการ' },
        { cell: 'J4', value: 'พักใบงาน' },
        { cell: 'K4', value: 'คืนงาน' },
        { cell: 'L4', value: 'ยกเลิก' },
        { cell: 'M4', value: 'ส่งซ่อมนอก' },
        { cell: 'N4', value: 'ดำเนินการเสร็จแล้ว' },
    ];

    subHeaders.forEach(sh => {
        ws.getCell(sh.cell).value = sh.value;
        Object.assign(ws.getCell(sh.cell), headerStyle);
        ws.getCell(sh.cell).font = { bold: true, size: 9 };
    });

    ws.getRow(3).height = 25;
    ws.getRow(4).height = 35;

    // ===== ข้อมูล =====
    let currentRow = 5; // เริ่มที่แถว 5
    const cellBorderStyle: any = {
        top: { style: 'thin' },
        left: { style: 'thin' },
        bottom: { style: 'thin' },
        right: { style: 'thin' }
    };

    data.forEach((row) => {
        const startRow = currentRow;
        row.subRows.forEach((sub, subIdx) => {
            const r = currentRow;
            
            // ลำดับ และ ประเภทงานซ่อม (Merge if first subRow)
            if (subIdx === 0) {
                // We'll write them and merge later or just write them once
                ws.getCell(`A${r}`).value = row.id;
                ws.getCell(`A${r}`).alignment = { horizontal: 'center', vertical: 'middle' };
                ws.getCell(`A${r}`).border = cellBorderStyle;

                ws.getCell(`B${r}`).value = row.title;
                ws.getCell(`B${r}`).alignment = { horizontal: 'left', vertical: 'middle', wrapText: true };
                ws.getCell(`B${r}`).border = cellBorderStyle;
            } else {
                ws.getCell(`A${r}`).border = cellBorderStyle;
                ws.getCell(`B${r}`).border = cellBorderStyle;
            }

            // Color Logic
            const isPM = sub.type === 'PM';
            const rowBgColor = isPM ? 'FFF2F2F2' : 'FFE2EFDA'; // Light Gray vs Light Green
            const typeHeaderColor = isPM ? 'FF808080' : 'FF16A34A'; // Gray vs Green-600

            // ประเภท
            ws.getCell(`C${r}`).value = sub.type;
            ws.getCell(`C${r}`).alignment = { horizontal: 'center' };
            ws.getCell(`C${r}`).fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: typeHeaderColor } };
            ws.getCell(`C${r}`).font = { bold: true, color: { argb: 'FFFFFFFF' } };
            ws.getCell(`C${r}`).border = cellBorderStyle;

            // Data columns
            const cols = ['D', 'E', 'F', 'G', 'H', 'I', 'J', 'K', 'L', 'M', 'N', 'O', 'P'];
            const vals = [
                sub.broughtForward, sub.newWork, sub.total, 
                sub.waitingApprove, sub.waitingAssign, sub.inProgress, 
                sub.suspended, sub.returned, sub.cancelled, 
                sub.outsourced, sub.completed, sub.carriedForward, 
                sub.kpi
            ];

            cols.forEach((col, idx) => {
                const cell = ws.getCell(`${col}${r}`);
                cell.value = idx === 12 ? Number(vals[idx].toFixed(2)) : vals[idx];
                cell.alignment = { horizontal: 'center' };
                cell.border = cellBorderStyle;
                cell.fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: rowBgColor } };
                
                // Highlight Specific columns
                if (col === 'F' || col === 'O') cell.font = { bold: true };
                if (col === 'P') {
                    cell.font = { bold: true, color: { argb: 'FF2563EB' } };
                    cell.numFmt = '0.00';
                }
            });

            currentRow++;
        });

        // Merge Index and Title cells
        if (row.subRows.length > 1) {
            ws.mergeCells(`A${startRow}:A${currentRow - 1}`);
            ws.mergeCells(`B${startRow}:B${currentRow - 1}`);
        }
    });

    // ===== แถวรวม (Summary) =====
    const summaryRow = currentRow;
    ws.mergeCells(`A${summaryRow}:C${summaryRow}`);
    const sumLabel = ws.getCell(`A${summaryRow}`);
    sumLabel.value = 'รวม';
    sumLabel.alignment = { horizontal: 'right', vertical: 'middle' };
    sumLabel.font = { bold: true };
    sumLabel.fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: 'FFFCE4D6' } };
    sumLabel.border = cellBorderStyle;

    const totals = {
        broughtForward: 0, newWork: 0, total: 0,
        waitingApprove: 0, waitingAssign: 0, inProgress: 0,
        suspended: 0, returned: 0, cancelled: 0,
        outsourced: 0, completed: 0, carriedForward: 0
    };

    data.forEach(row => row.subRows.forEach(sub => {
        totals.broughtForward += sub.broughtForward;
        totals.newWork += sub.newWork;
        totals.total += sub.total;
        totals.waitingApprove += sub.waitingApprove;
        totals.waitingAssign += sub.waitingAssign;
        totals.inProgress += sub.inProgress;
        totals.suspended += sub.suspended;
        totals.returned += sub.returned;
        totals.cancelled += sub.cancelled;
        totals.outsourced += sub.outsourced;
        totals.completed += sub.completed;
        totals.carriedForward += sub.carriedForward;
    }));

    const sumCols = ['D', 'E', 'F', 'G', 'H', 'I', 'J', 'K', 'L', 'M', 'N', 'O', 'P'];
    const sumVals = [
        totals.broughtForward, totals.newWork, totals.total,
        totals.waitingApprove, totals.waitingAssign, totals.inProgress,
        totals.suspended, totals.returned, totals.cancelled,
        totals.outsourced, totals.completed, totals.carriedForward,
        totals.total > 0 ? (totals.completed / totals.total) * 100 : 0
    ];

    sumCols.forEach((col, idx) => {
        const cell = ws.getCell(`${col}${summaryRow}`);
        cell.value = idx === 12 ? Number(sumVals[idx].toFixed(2)) : sumVals[idx];
        cell.font = { bold: true };
        cell.alignment = { horizontal: 'center' };
        cell.fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: 'FFFCE4D6' } };
        cell.border = cellBorderStyle;
        if (col === 'P') {
            cell.numFmt = '0.00';
            cell.font = { bold: true, color: { argb: 'FF1D4ED8' } };
        }
    });

    ws.getRow(summaryRow).height = 25;

    // ===== Footer =====
    currentRow += 2;
    const footerRow = currentRow;
    const dateStr = dayjs().format('DD/MM/YYYY');
    const timeStr = dayjs().format('HH:mm');
    const userName = userInfo?.name || 'ผู้ใช้';
    
    ws.mergeCells(`A${footerRow}:${lastColumn}${footerRow}`);
    const footerCell = ws.getCell(`A${footerRow}`);
    footerCell.value = `พิมพ์โดย ${userName} วันที่พิมพ์ : ${dateStr} เวลา ${timeStr} น.`;
    footerCell.font = { size: 10, italic: true };
    footerCell.alignment = { horizontal: 'right' };

    // Generate File
    const buffer = await workbook.xlsx.writeBuffer();
    const filename = `รายงานประสิทธิภาพการซ่อม_${meta.activeTab}_${dayjs().format('YYYYMMDD')}.xlsx`;
    downloadBlob(buffer, filename);
}
