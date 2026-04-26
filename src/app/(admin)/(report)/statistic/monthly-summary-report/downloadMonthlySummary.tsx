'use client';

import ExcelJS from 'exceljs';
import dayjs from 'dayjs';
import { MonthlyReportItem } from './DataTableMonthlySummary';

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

export async function downloadMonthlySummaryReport(
    data: MonthlyReportItem[],
    meta: { filters: any },
    userInfo?: { name?: string }
): Promise<void> {
    const workbook = new ExcelJS.Workbook();
    const ws = workbook.addWorksheet('รายงานสรุปประจำเดือน');

    // Column configuration
    ws.columns = [
        { key: 'A', width: 8 },  // ที่
        { key: 'B', width: 40 }, // ชื่อ-นามสกุล
        { key: 'C', width: 15 }, // จำนวนวันทำงาน
        { key: 'D', width: 15 }, // จำนวนใบแจ้งซ่อม
        { key: 'E', width: 15 }, // คะแนน
        { key: 'F', width: 15 }, // ค่าเฉลี่ย/วัน/คน
        { key: 'G', width: 18 }, // ความพึงพอใจ/ค่าเฉลี่ย
        { key: 'H', width: 25 }, // หมายเหตุ
    ];

    const lastColumn = 'H';

    // ===== Title =====
    ws.mergeCells(`A1:${lastColumn}1`);
    const title = ws.getCell('A1');
    title.value = 'รายงานสรุปผลการปฏิบัติงานซ่อมและบำรุงรักษาประจำเดือน';
    title.font = { bold: true, size: 16 };
    title.alignment = { horizontal: 'center', vertical: 'middle' };
    ws.getRow(1).height = 30;

    // ===== Period =====
    ws.mergeCells(`A2:${lastColumn}2`);
    const period = ws.getCell('A2');
    period.value = `ประจำเดือน ${meta.filters.monthDisplay || '-'}`;
    period.font = { bold: true, size: 12 };
    period.alignment = { horizontal: 'center', vertical: 'middle' };
    ws.getRow(2).height = 25;

    // ===== Header Style =====
    const headerStyle: any = {
        font: { bold: true, size: 10 },
        alignment: { horizontal: 'center', vertical: 'middle', wrapText: true },
        fill: {
            type: 'pattern',
            pattern: 'solid',
            fgColor: { argb: 'FFDEEAF6' } // Blue headers from image
        },
        border: {
            top: { style: 'thin' },
            left: { style: 'thin' },
            bottom: { style: 'thin' },
            right: { style: 'thin' }
        }
    };

    const headers = [
        ['A3', 'ลำดับ'], ['B3', 'ชื่อ-นามสกุล'], ['C3', 'จำนวนวันทำงาน'], ['D3', 'จำนวนใบแจ้งซ่อม'],
        ['E3', 'คะแนน'], ['F3', 'ค่าเฉลี่ย/วัน/คน'], ['G3', 'ความพึงพอใจ/ค่าเฉลี่ย'], ['H3', 'หมายเหตุ']
    ];

    headers.forEach(([cell, val]) => {
        const c = ws.getCell(cell);
        c.value = val;
        Object.assign(c, headerStyle);
    });
    ws.getRow(3).height = 35;

    // ===== Data Rendering =====
    let currentRow = 4;
    const cellBorderStyle: any = {
        top: { style: 'thin' },
        left: { style: 'thin' },
        bottom: { style: 'thin' },
        right: { style: 'thin' }
    };

    data.forEach((group) => {
        if (!group.users || group.users.length === 0) return;

        // Group Title (Orange background)
        ws.mergeCells(`A${currentRow}:${lastColumn}${currentRow}`);
        const groupCell = ws.getCell(`A${currentRow}`);
        groupCell.value = group.type_name;
        groupCell.font = { bold: true };
        groupCell.fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: 'FFF4B084' } };
        groupCell.border = cellBorderStyle;
        currentRow++;

        // Calculate totals for summary rows
        const groupTotalDays = group.users.reduce((sum, u) => sum + u.working_days, 0);
        const groupTotalTickets = group.users.reduce((sum, u) => sum + u.total_tickets, 0);
        const groupTotalScore = group.users.reduce((sum, u) => sum + u.total_score, 0);
        const groupTotalAvgScoreKind = group.users.reduce((sum, u) => sum + u.avg_score_per_day, 0);
        const groupTotalAvgSatis = group.users.reduce((sum, u) => sum + u.avg_satisfaction, 0);

        group.users.forEach((user, idx) => {
            const r = currentRow;
            ws.getCell(`A${r}`).value = idx + 1;
            ws.getCell(`B${r}`).value = user.staff_name;
            ws.getCell(`C${r}`).value = user.working_days;
            ws.getCell(`D${r}`).value = user.total_tickets;
            ws.getCell(`E${r}`).value = user.total_score;
            ws.getCell(`F${r}`).value = user.avg_score_per_day;
            ws.getCell(`G${r}`).value = user.avg_satisfaction;
            
            ['A','B','C','D','E','F','G','H'].forEach(col => {
                const cell = ws.getCell(`${col}${r}`);
                cell.border = cellBorderStyle;
                cell.alignment = { horizontal: col === 'B' ? 'left' : 'center', vertical: 'middle' };
                if (['E','F','G'].includes(col)) cell.numFmt = '0.00';
            });
            currentRow++;
        });

        // Sum Row
        const sumRow = currentRow;
        ws.mergeCells(`A${sumRow}:B${sumRow}`);
        ws.getCell(`A${sumRow}`).value = 'รวมคะแนน';
        ws.getCell(`C${sumRow}`).value = groupTotalDays;
        ws.getCell(`D${sumRow}`).value = groupTotalTickets;
        ws.getCell(`E${sumRow}`).value = groupTotalScore;
        ws.getCell(`F${sumRow}`).value = groupTotalAvgScoreKind;
        ws.getCell(`G${sumRow}`).value = groupTotalAvgSatis;

        ['A','B','C','D','E','F','G', 'H'].forEach(col => {
            const cell = ws.getCell(`${col}${sumRow}`);
            cell.border = cellBorderStyle;
            cell.font = { bold: true };
            cell.fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: 'FFFCE4D6' } };
            cell.alignment = { horizontal: 'center' };
        });
        currentRow++;

        // Avg Row
        const avgUsers = group.users.length;
        const avgRow = currentRow;
        ws.mergeCells(`A${avgRow}:B${avgRow}`);
        ws.getCell(`A${avgRow}`).value = 'รวมคะแนน (เฉลี่ย)';
        ws.getCell(`C${avgRow}`).value = groupTotalDays / avgUsers;
        ws.getCell(`D${avgRow}`).value = groupTotalTickets / avgUsers;
        ws.getCell(`E${avgRow}`).value = groupTotalScore / avgUsers;
        ws.getCell(`F${avgRow}`).value = groupTotalAvgScoreKind / avgUsers;
        ws.getCell(`G${avgRow}`).value = groupTotalAvgSatis / avgUsers;

        ['A','B','C','D','E','F','G', 'H'].forEach(col => {
            const cell = ws.getCell(`${col}${avgRow}`);
            cell.border = cellBorderStyle;
            cell.font = { bold: true };
            cell.fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: 'FFFCE4D6' } };
            cell.alignment = { horizontal: 'center' };
            if (['C','D','E','F','G'].includes(col)) cell.numFmt = '0.00';
        });
        currentRow++;
    });

    // ===== Footer =====
    currentRow += 1;
    const dateStr = dayjs().format('DD/MM/YYYY');
    const timeStr = dayjs().format('HH:mm');
    const userName = userInfo?.name || 'ผู้ใช้';
    
    ws.mergeCells(`A${currentRow}:${lastColumn}${currentRow}`);
    const footerCell = ws.getCell(`A${currentRow}`);
    footerCell.value = `พิมพ์โดย ${userName} วันที่พิมพ์ : ${dateStr} เวลา ${timeStr} น.`;
    footerCell.font = { size: 10, italic: true };
    footerCell.alignment = { horizontal: 'right' };

    // Generate File
    const buffer = await workbook.xlsx.writeBuffer();
    const filename = `รายงานสรุปประจำเดือน_${dayjs().format('YYYYMMDD_HHmm')}.xlsx`;
    downloadBlob(buffer, filename);
}
